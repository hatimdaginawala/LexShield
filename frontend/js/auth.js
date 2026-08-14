/**
 * auth.js
 * Handles login/register form submission and protects pages that
 * require authentication (or a specific role). Every protected HTML
 * page includes this script and calls Auth.guard() (or Auth.guard('admin'))
 * as the first thing on DOMContentLoaded.
 */
(function (window) {
  'use strict';

  const { qs } = window.Utils;

  /**
   * Call at the top of every protected page. Redirects to login.html if
   * no session exists, or to 403.html if a role requirement isn't met.
   * Returns the current user object (or null, after redirecting).
   */
  function guard(requiredRole) {
    const user = window.Api.session.getCurrentUser();
    const token = window.Api.session.getToken();

    if (!token || !user) {
      console.warn('[Auth] guard() found no valid session — token:', !!token, 'user:', !!user);
      window.location.href = `login.html?next=${encodeURIComponent(window.location.pathname)}`;
      return null;
    }

    if (requiredRole && user.role !== requiredRole) {
      window.location.href = '403.html';
      return null;
    }

    return user;
  }

  /** Call on login/register pages to bounce already-authenticated users to the dashboard */
  function redirectIfAuthenticated() {
    if (window.Api.session.getToken()) {
      window.location.href = 'dashboard.html';
    }
  }

  async function handleLogout() {
    const confirmed = await window.confirmAction({
      title: 'Log out?',
      text: 'You will need to sign in again to continue.',
      confirmText: 'Log out',
      danger: false
    });
    if (!confirmed) return;

    try {
      await window.Api.auth.logout();
    } finally {
      window.Api.session.clearSession();
      window.location.href = 'login.html';
    }
  }

  function initLoginForm() {
    const form = qs('#login-form');
    if (!form) return;

    redirectIfAuthenticated();

    if (window.Utils.getParam('expired') === '1') {
      showAlert(form, 'Your session expired. Please sign in again.');
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideAlert(form);

      const email = form.email.value.trim();
      const password = form.password.value;

      const validEmail = window.Validators.validateField(form.email, [window.Validators.rules.required, window.Validators.rules.email]);
      const validPassword = window.Validators.validateField(form.password, [window.Validators.rules.required]);
      if (!validEmail || !validPassword) return;

      setLoading(form, true);
      try {
        const result = await window.Api.auth.login(email, password);
        const data = result.data || {};

        if (!data.accessToken) {
          console.error('[Auth] Login response did not include an accessToken. Full response:', result);
          showAlert(form, 'The server accepted the request but did not return a session token. Check the backend response shape (see console for details).');
          return;
        }

        // Store the token first so an immediate /users/me call (if needed) is authenticated.
        window.Api.session.setSession({ token: data.accessToken, refreshToken: data.refreshToken });

        let user = data.user || null;
        if (!user) {
          console.warn('[Auth] Login response had no `user` field — fetching GET /users/me separately.');
          try {
            const profileResult = await window.Api.users.getProfile();
            user = profileResult.data || null;
          } catch (profileErr) {
            console.error('[Auth] Fallback /users/me fetch also failed:', profileErr);
          }
        }

        if (!user) {
          window.Api.session.clearSession();
          showAlert(form, 'Signed in, but could not load your profile. Check the console and your /users/me endpoint.');
          return;
        }

        window.Api.session.setSession({ user });
        window.Toast.success('Welcome back', `Signed in as ${user.name || email}`);
        const next = window.Utils.getParam('next');
        window.location.href = next && next !== 'null' ? next : 'dashboard.html';
      } catch (err) {
        handleAuthError(form, err, 'Unable to sign in. Check your credentials and try again.');
      } finally {
        setLoading(form, false);
      }
    });
  }

  function initRegisterForm() {
    const form = qs('#register-form');
    if (!form) return;

    redirectIfAuthenticated();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideAlert(form);

      const { rules, validateField } = window.Validators;
      const validName = validateField(form.name, [rules.required, rules.minLength(2), rules.maxLength(50)]);
      const validEmail = validateField(form.email, [rules.required, rules.email]);
      const validPassword = validateField(form.password, [rules.required, rules.strongPassword]);
      const validConfirm = validateField(form.confirmPassword, [
        rules.required,
        rules.matches(() => form.password.value, 'password')
      ]);

      if (!validName || !validEmail || !validPassword || !validConfirm) return;

      setLoading(form, true);
      try {
        const result = await window.Api.auth.register({
          name: form.name.value.trim(),
          email: form.email.value.trim(),
          password: form.password.value
        });
        const data = result.data || {};

        if (data.accessToken) {
          window.Api.session.setSession({ token: data.accessToken, refreshToken: data.refreshToken });

          let user = data.user || null;
          if (!user) {
            try {
              const profileResult = await window.Api.users.getProfile();
              user = profileResult.data || null;
            } catch (profileErr) {
              console.error('[Auth] Fallback /users/me fetch failed after registration:', profileErr);
            }
          }

          if (user) {
            window.Api.session.setSession({ user });
            window.Toast.success('Account created', 'Welcome to LexShield AI Assistant');
            window.location.href = 'dashboard.html';
          } else {
            window.Api.session.clearSession();
            window.Toast.success('Account created', 'Please sign in to continue');
            window.location.href = 'login.html';
          }
        } else {
          window.Toast.success('Account created', 'Please sign in to continue');
          window.location.href = 'login.html';
        }
      } catch (err) {
        handleAuthError(form, err, 'Unable to create your account. Please try again.');
      } finally {
        setLoading(form, false);
      }
    });
  }

  function handleAuthError(form, err, fallbackMessage) {
    if (err instanceof window.Api.ApiError && err.statusCode === 422 && err.errors) {
      window.Validators.applyServerErrors(form, err.errors);
      showAlert(form, 'Please fix the highlighted fields.');
    } else {
      showAlert(form, (err && err.message) || fallbackMessage);
    }
  }

  function showAlert(form, message) {
    const alertEl = form.querySelector('.auth-alert');
    if (!alertEl) return;
    alertEl.querySelector('span')?.remove();
    const span = document.createElement('span');
    span.textContent = message;
    alertEl.appendChild(span);
    alertEl.classList.add('is-visible');
  }

  function hideAlert(form) {
    const alertEl = form.querySelector('.auth-alert');
    if (alertEl) alertEl.classList.remove('is-visible');
  }

  function setLoading(form, isLoading) {
    const btn = form.querySelector('button[type="submit"]');
    if (!btn) return;
    btn.classList.toggle('is-loading', isLoading);
    btn.disabled = isLoading;
  }

  window.Auth = { guard, redirectIfAuthenticated, handleLogout, initLoginForm, initRegisterForm };
})(window);