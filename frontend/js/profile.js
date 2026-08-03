/**
 * profile.js
 * User profile management.
 */
(function () {
  'use strict';

  const { qs, el, initials } = window.Utils;

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    await loadProfile();
    bindEvents();
  }

  async function loadProfile() {
    try {
      const result = await window.Api.users.getProfile();
      const user = result.data || {};
      renderProfile(user);
    } catch (err) {
      window.Toast.error('Could not load profile', err.message);
    }
  }

  function renderProfile(user) {
    // Personal info
    qs('#profile-name').value = user.name || '';
    qs('#profile-email').value = user.email || '';
    qs('#profile-role').value = user.role || 'user';
    qs('#profile-org').value = user.organization || '';

    // Avatar
    const name = user.name || 'User';
    qs('#profile-avatar').textContent = initials(name);
    qs('#profile-avatar-name').textContent = name;
    qs('#profile-avatar-email').textContent = user.email || '';
  }

  function bindEvents() {
    qs('#profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = qs('#profile-save-btn');
      btn.classList.add('is-loading');
      btn.disabled = true;

      try {
        const data = {
          name: qs('#profile-name').value.trim(),
          organization: qs('#profile-org').value.trim()
        };
        await window.Api.users.updateProfile(data);
        window.Toast.success('Profile updated');
        // Update sidebar/navbar
        const user = window.Api.session.getCurrentUser();
        if (user) {
          user.name = data.name;
          user.organization = data.organization;
          window.Api.session.setSession({ user });
          window.Navbar.init(user);
        }
      } catch (err) {
        window.Toast.error('Could not update profile', err.message);
      } finally {
        btn.classList.remove('is-loading');
        btn.disabled = false;
      }
    });

    // Password change
    qs('#change-password-btn').addEventListener('click', () => {
      qs('#password-modal-backdrop').classList.add('is-open');
    });
    qs('#password-modal-close').addEventListener('click', () => {
      qs('#password-modal-backdrop').classList.remove('is-open');
    });
    qs('#password-modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'password-modal-backdrop') {
        qs('#password-modal-backdrop').classList.remove('is-open');
      }
    });

    qs('#password-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const currentPassword = qs('#current-password').value;
      const newPassword = qs('#new-password').value;
      const confirmPassword = qs('#confirm-password').value;

      if (newPassword !== confirmPassword) {
        window.Toast.error('Passwords do not match');
        return;
      }

      const btn = qs('#password-submit-btn');
      btn.classList.add('is-loading');
      btn.disabled = true;

      try {
        await window.Api.users.changePassword(currentPassword, newPassword);
        window.Toast.success('Password updated');
        qs('#password-modal-backdrop').classList.remove('is-open');
        qs('#password-form').reset();
      } catch (err) {
        window.Toast.error('Could not update password', err.message);
      } finally {
        btn.classList.remove('is-loading');
        btn.disabled = false;
      }
    });

    qs('#profile-logout-btn').addEventListener('click', () => window.Auth.handleLogout());
  }

  document.addEventListener('DOMContentLoaded', init);
})();