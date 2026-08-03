/**
 * navbar.js
 * Renders the top navigation bar into <div id="topnav-root"></div>.
 *
 * ⚠ NOTE: there is no notifications endpoint anywhere in the current
 * route files (no /notifications route on any router). The bell icon
 * is wired up as UI-only for now and shows an empty state. Wire
 * `loadNotifications()` up to a real endpoint once one exists.
 */
(function (window) {
  'use strict';

  const { el, qs, initials, escapeHtml } = window.Utils;

  function render(user) {
    const root = qs('#topnav-root');
    if (!root) return;

    const topnav = el('header', { class: 'topnav' }, [
      el('div', { class: 'topnav__left' }, [
        el('button', { type: 'button', class: 'topnav__mobile-toggle', 'aria-label': 'Open menu', onClick: () => window.Sidebar.toggleMobileNav() }, [
          el('i', { class: 'fa-solid fa-bars' })
        ])
      ]),
      el('div', { class: 'topnav__right' }, [
        el('button', { type: 'button', class: 'theme-toggle', 'aria-label': 'Toggle dark mode', id: 'theme-toggle-btn' }, [
          el('i', { class: 'fa-solid fa-moon' }),
          el('i', { class: 'fa-solid fa-sun' })
        ]),
        buildNotifDropdown(),
        el('div', { class: 'topnav__divider' }),
        buildProfileDropdown(user)
      ])
    ]);

    root.innerHTML = '';
    root.appendChild(topnav);

    // Bind theme toggle after rendering
    bindThemeToggle();
  }

  /**
   * Bind theme toggle functionality
   */
  function bindThemeToggle() {
    const themeBtn = qs('#theme-toggle-btn');
    if (!themeBtn) return;

    // Remove any existing listeners by cloning and replacing
    const newBtn = themeBtn.cloneNode(true);
    themeBtn.parentNode.replaceChild(newBtn, themeBtn);

    // Add click listener
    newBtn.addEventListener('click', function() {
      // Get current theme
      const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      
      // Apply theme
      document.documentElement.setAttribute('data-theme', newTheme);
      localStorage.setItem('cla_theme', newTheme);
      
      // Update button icons
      updateThemeIcons(newBtn, newTheme);
      
      // Dispatch event for charts and other components
      window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: newTheme } }));
    });

    // Set initial icon state
    const currentTheme = document.documentElement.getAttribute('data-theme') || 
                         localStorage.getItem('cla_theme') || 
                         'light';
    updateThemeIcons(newBtn, currentTheme);
  }

  /**
   * Update theme toggle button icons
   */
  function updateThemeIcons(btn, theme) {
    const icons = btn.querySelectorAll('i');
    if (icons.length >= 2) {
      if (theme === 'dark') {
        icons[0].style.display = 'none';  // moon
        icons[1].style.display = 'inline-block'; // sun
      } else {
        icons[0].style.display = 'inline-block'; // moon
        icons[1].style.display = 'none';  // sun
      }
    }
  }

  function buildNotifDropdown() {
    const panel = el('div', { class: 'dropdown__panel dropdown__panel--wide', id: 'notif-panel' }, [
      el('div', { class: 'dropdown__header' }, ['Notifications']),
      el('div', { class: 'notif-list' }, [
        el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-bell empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ["You're all caught up"]),
          el('div', { class: 'empty-state__message' }, ['New activity on your conversations and documents will show up here.'])
        ])
      ])
    ]);

    const trigger = el('button', { type: 'button', class: 'icon-btn', id: 'notif-trigger', 'aria-label': 'Notifications' }, [
      el('i', { class: 'fa-regular fa-bell' })
    ]);

    return el('div', { class: 'dropdown' }, [trigger, panel]);
  }

  function buildProfileDropdown(user) {
    const name = user?.name || 'User';
    const role = user?.role || 'user';

    const panel = el('div', { class: 'dropdown__panel', id: 'profile-panel' }, [
      el('div', { class: 'dropdown__header' }, [escapeHtml(name)]),
      el('a', { href: 'profile.html', class: 'dropdown__item' }, [el('i', { class: 'fa-solid fa-user' }), 'My profile']),
      el('a', { href: 'settings.html', class: 'dropdown__item' }, [el('i', { class: 'fa-solid fa-gear' }), 'Settings']),
      el('div', { class: 'dropdown__divider' }),
      el('button', { type: 'button', class: 'dropdown__item dropdown__item--danger', id: 'logout-btn' }, [el('i', { class: 'fa-solid fa-arrow-right-from-bracket' }), 'Log out'])
    ]);

    const trigger = el('button', { type: 'button', class: 'profile-trigger', id: 'profile-trigger' }, [
      el('div', { class: 'avatar' }, [initials(name)]),
      el('div', { class: 'profile-trigger__meta' }, [
        el('div', { class: 'profile-trigger__name' }, [name]),
        el('div', { class: 'profile-trigger__role' }, [role])
      ]),
      el('i', { class: 'fa-solid fa-chevron-down', style: 'font-size:10px;color:var(--color-text-tertiary)' })
    ]);

    return el('div', { class: 'dropdown' }, [trigger, panel]);
  }

  function bindEvents() {
    bindDropdown('#notif-trigger', '#notif-panel');
    bindDropdown('#profile-trigger', '#profile-panel');

    qs('#logout-btn')?.addEventListener('click', () => window.Auth.handleLogout());
  }

  function bindDropdown(triggerSelector, panelSelector) {
    const trigger = qs(triggerSelector);
    const panel = qs(panelSelector);
    if (!trigger || !panel) return;

    // Remove any existing listeners by cloning and replacing
    const newTrigger = trigger.cloneNode(true);
    trigger.parentNode.replaceChild(newTrigger, trigger);

    newTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !panel.classList.contains('is-open');
      window.Utils.qsa('.dropdown__panel').forEach((p) => p.classList.remove('is-open'));
      if (willOpen) panel.classList.add('is-open');
    });

    document.addEventListener('click', (e) => {
      if (!panel.contains(e.target)) panel.classList.remove('is-open');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') panel.classList.remove('is-open');
    });
  }

  function init(user) {
    render(user);
    bindEvents();
  }

  window.Navbar = { init };
})(window);