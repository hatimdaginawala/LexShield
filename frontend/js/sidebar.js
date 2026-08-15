/**
 * sidebar.js
 * Renders the persistent sidebar into <div id="sidebar-root"></div> and
 * wires up collapse (remembered in localStorage) + mobile drawer
 * behaviour. Every authenticated page includes this file and calls
 * Sidebar.init() after Auth.guard() succeeds.
 *
 * The nav map below is the single source of truth for the app's
 * information architecture — update it here, not per-page.
 */
(function (window) {
  'use strict';

  const { el, qs } = window.Utils;
  const COLLAPSE_KEY = 'cla_sidebar_collapsed';

// In sidebar.js, update NAV_GROUPS:

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { page: 'dashboard.html', icon: 'fa-solid fa-gauge', label: 'Dashboard' },
      { page: 'chat.html', icon: 'fa-solid fa-comments', label: 'AI Chat' },
      { page: 'search.html', icon: 'fa-solid fa-magnifying-glass', label: 'Search' }
    ]
  },
  {
    label: 'Security Operations',  // NEW GROUP
    items: [
      { page: 'incidents.html', icon: 'fa-solid fa-shield-halved', label: 'Incidents' }
    ]
  },
  {
    label: 'Legal Tools',
    items: [
      { page: 'policies.html', icon: 'fa-solid fa-file-shield', label: 'Policy Generator' },
      { page: 'compliance.html', icon: 'fa-solid fa-list-check', label: 'Compliance Checklist' },
      { page: 'caselaw.html', icon: 'fa-solid fa-scale-balanced', label: 'Case Law' },
      { page: 'documents.html', icon: 'fa-solid fa-file-pdf', label: 'Documents', role: 'admin' }
    ]
  },
  {
    label: 'My Activity',
    items: [
      { page: 'history.html', icon: 'fa-solid fa-clock-rotate-left', label: 'History' },
      { page: 'bookmarks.html', icon: 'fa-solid fa-bookmark', label: 'Bookmarks' }
    ]
  },
  {
    label: 'Account',
    items: [
      { page: 'profile.html', icon: 'fa-solid fa-user', label: 'Profile' },
      { page: 'admin.html', icon: 'fa-solid fa-shield-halved', label: 'Admin', role: 'admin' },
      { page: 'settings.html', icon: 'fa-solid fa-gear', label: 'Settings' }
    ]
  }
];

  function buildLink(item, currentPage) {
    const isActive = item.page === currentPage;
    return el('a', {
      href: item.page,
      class: `sidebar__link${isActive ? ' is-active' : ''}`,
      'aria-current': isActive ? 'page' : null
    }, [
      el('i', { class: item.icon }),
      el('span', {}, [item.label])
    ]);
  }

  function render(user) {
    const root = qs('#sidebar-root');
    if (!root) return;

    const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';
    const nav = el('nav', { class: 'sidebar__nav' });

    NAV_GROUPS.forEach((group) => {
      const visibleItems = group.items.filter((item) => !item.role || item.role === user?.role);
      if (visibleItems.length === 0) return;

      const groupEl = el('div', { class: 'sidebar__group' }, [
        el('div', { class: 'sidebar__group-label' }, [group.label]),
        ...visibleItems.map((item) => buildLink(item, currentPage))
      ]);
      nav.appendChild(groupEl);
    });

    const sidebar = el('div', { class: 'sidebar' }, [
      el('div', { class: 'sidebar__brand' }, [
        el('div', { class: 'sidebar__brand-mark' }, [el('i', { class: 'fa-solid fa-scale-balanced' })]),
        el('div', { class: 'sidebar__brand-text' }, ['LexShield AI', el('small', {}, ['Assistant'])])
      ]),
      nav,
      el('div', { class: 'sidebar__footer' }, [
        el('button', { type: 'button', class: 'sidebar__collapse-btn', id: 'sidebar-collapse-btn' }, [
          el('i', { class: 'fa-solid fa-angles-left' }),
          el('span', {}, ['Collapse'])
        ])
      ])
    ]);

    root.innerHTML = '';
    root.appendChild(sidebar);
    root.appendChild(el('div', { class: 'sidebar__mobile-overlay', id: 'sidebar-overlay' }));
  }

  function applyCollapsedState() {
    const shell = qs('.app-shell');
    if (!shell) return;
    const collapsed = window.Utils.storage.get(COLLAPSE_KEY, false);
    shell.classList.toggle('is-sidebar-collapsed', collapsed);
  }

  function bindEvents() {
    const collapseBtn = qs('#sidebar-collapse-btn');
    if (collapseBtn) {
      collapseBtn.addEventListener('click', () => {
        const shell = qs('.app-shell');
        const collapsed = !shell.classList.contains('is-sidebar-collapsed');
        shell.classList.toggle('is-sidebar-collapsed', collapsed);
        window.Utils.storage.set(COLLAPSE_KEY, collapsed);
      });
    }

    const overlay = qs('#sidebar-overlay');
    if (overlay) {
      overlay.addEventListener('click', () => {
        qs('.app-shell')?.classList.remove('is-mobile-nav-open');
      });
    }
  }

  /** Called by navbar.js's mobile toggle button */
  function toggleMobileNav() {
    qs('.app-shell')?.classList.toggle('is-mobile-nav-open');
  }

  function init(user) {
    render(user);
    applyCollapsedState();
    bindEvents();
  }

  window.Sidebar = { init, toggleMobileNav, NAV_GROUPS };
})(window);
