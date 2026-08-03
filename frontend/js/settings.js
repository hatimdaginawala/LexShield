/**
 * settings.js
 * User preferences and application settings.
 */
(function () {
  'use strict';

  const { qs } = window.Utils;

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    await loadPreferences();
    bindEvents();
  }

  async function loadPreferences() {
    try {
      const result = await window.Api.users.getPreferences();
      const prefs = result.data || {};
      renderPreferences(prefs);
    } catch (err) {
      // Use defaults if endpoint fails
      renderPreferences({});
    }
  }

  function renderPreferences(prefs) {
    // Theme
    const theme = prefs.theme || 'system';
    document.querySelectorAll('input[name="theme"]').forEach((radio) => {
      radio.checked = radio.value === theme;
    });

    // Notifications
    const notifPrefs = prefs.notifications || {};
    document.querySelectorAll('#notifications-form input[type="checkbox"]').forEach((checkbox) => {
      const key = checkbox.name;
      checkbox.checked = notifPrefs[key] !== false;
    });

    // Language
    const lang = prefs.language || 'en';
    qs('#language-select').value = lang;
  }

  function bindEvents() {
    // Appearance
    qs('#appearance-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = qs('#appearance-save-btn');
      btn.classList.add('is-loading');
      btn.disabled = true;

      try {
        const theme = document.querySelector('input[name="theme"]:checked').value;
        await window.Api.users.updatePreferences({ theme });
        window.Theme.applyTheme(theme === 'system' ? window.Theme.getPreferredTheme() : theme);
        window.Toast.success('Theme updated');
      } catch (err) {
        window.Toast.error('Could not save theme', err.message);
      } finally {
        btn.classList.remove('is-loading');
        btn.disabled = false;
      }
    });

    // Notifications
    qs('#notifications-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = qs('#notifications-save-btn');
      btn.classList.add('is-loading');
      btn.disabled = true;

      try {
        const notifications = {};
        document.querySelectorAll('#notifications-form input[type="checkbox"]').forEach((checkbox) => {
          notifications[checkbox.name] = checkbox.checked;
        });
        await window.Api.users.updatePreferences({ notifications });
        window.Toast.success('Notification preferences saved');
      } catch (err) {
        window.Toast.error('Could not save preferences', err.message);
      } finally {
        btn.classList.remove('is-loading');
        btn.disabled = false;
      }
    });

    // Language
    qs('#language-select').addEventListener('change', async () => {
      try {
        await window.Api.users.updatePreferences({ language: qs('#language-select').value });
        window.Toast.success('Language preference saved');
      } catch (err) {
        window.Toast.error('Could not save language', err.message);
      }
    });

    // Danger Zone
    qs('#clear-data-btn').addEventListener('click', async () => {
      const confirmed = await window.confirmAction({
        title: 'Clear All Data?',
        text: 'This will delete all your conversations, checklists, and policies. This cannot be undone.',
        confirmText: 'Clear Everything',
        danger: true
      });
      if (!confirmed) return;

      try {
        // Clear all user data
        // Note: This would need a backend endpoint; currently uses individual deletes
        window.Toast.warning('Data clearing', 'This feature requires backend implementation.');
      } catch (err) {
        window.Toast.error('Could not clear data', err.message);
      }
    });

    qs('#delete-account-btn').addEventListener('click', async () => {
      const confirmed = await window.confirmAction({
        title: 'Delete Account?',
        text: 'This will permanently delete your account and all associated data. This cannot be undone.',
        confirmText: 'Delete Account',
        danger: true
      });
      if (!confirmed) return;

      try {
        // Note: Would need DELETE /users/me endpoint
        window.Toast.warning('Account deletion', 'This feature requires backend implementation.');
      } catch (err) {
        window.Toast.error('Could not delete account', err.message);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();