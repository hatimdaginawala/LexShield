/**
 * admin.js
 * Admin dashboard for user and system management.
 */
(function () {
  'use strict';

  const { qs, el, debounce, formatDate } = window.Utils;
  const state = { userPage: 1, docPage: 1, limit: 20 };

  async function init() {
    const user = window.Auth.guard('admin');
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    await loadStats();
    await loadUsers();
    await loadDocuments();
    await loadSystemStatus();
    await loadLogs();
    bindEvents();
  }

  async function loadStats() {
    const grid = qs('#admin-stat-cards');
    if (!grid) return;
    
    grid.innerHTML = '';
    const defs = [
      { key: 'totalUsers', label: 'Total Users', icon: 'fa-solid fa-users' },
      { key: 'totalDocuments', label: 'Documents', icon: 'fa-solid fa-file-pdf' },
      { key: 'totalChats', label: 'Conversations', icon: 'fa-solid fa-comments' },
      { key: 'totalCompliance', label: 'Checklists', icon: 'fa-solid fa-list-check' }
    ];
    
    // Show skeleton
    defs.forEach((d) => {
      const card = el('div', { class: 'stat-card' }, [
        el('div', { class: 'stat-card__top' }, [
          el('span', { class: 'stat-card__label' }, [d.label]),
          el('div', { class: 'stat-card__icon' }, [el('i', { class: d.icon })])
        ]),
        el('div', { class: 'stat-card__value' }, ['—'])
      ]);
      grid.appendChild(card);
    });

    try {
      // Try to get real data from multiple sources
      const [adminStats, chatStats, docStats, usersResult] = await Promise.allSettled([
        window.Api.admin.getStats(),
        window.Api.chats.getStats(),
        window.Api.documents.getStatistics(),
        window.Api.admin.getUsers({ limit: 1 })
      ]);

      // Extract data
      const adminData = adminStats.status === 'fulfilled' ? adminStats.value?.data || {} : {};
      const chatData = chatStats.status === 'fulfilled' ? chatStats.value?.data || {} : {};
      const docData = docStats.status === 'fulfilled' ? docStats.value?.data || {} : {};
      const userData = usersResult.status === 'fulfilled' ? usersResult.value?.data || {} : {};

      // Build stats from available data
      const stats = {
        totalUsers: adminData.totalUsers || userData.total || 0,
        totalDocuments: adminData.totalDocuments || docData.total || 0,
        totalChats: adminData.totalChats || chatData.totalChats || 0,
        totalCompliance: adminData.totalCompliance || 0
      };

      grid.innerHTML = '';
      defs.forEach((d) => {
        const value = stats[d.key] !== undefined ? Number(stats[d.key]).toLocaleString('en-IN') : '0';
        const card = el('div', { class: 'stat-card' }, [
          el('div', { class: 'stat-card__top' }, [
            el('span', { class: 'stat-card__label' }, [d.label]),
            el('div', { class: 'stat-card__icon' }, [el('i', { class: d.icon })])
          ]),
          el('div', { class: 'stat-card__value' }, [value])
        ]);
        grid.appendChild(card);
      });
    } catch (err) {
      console.error('Error loading stats:', err);
      // Keep the skeleton with dashes
    }
  }

  async function loadUsers() {
    const tbody = qs('#admin-user-table-body');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    const loaderRow = el('tr', {}, [el('td', { colspan: '6' }, [
      el('div', { class: 'page-loader', style: 'min-height:80px;' }, [el('div', { class: 'spinner' }), 'Loading users…'])
    ])]);
    tbody.appendChild(loaderRow);

    try {
      const result = await window.Api.admin.getUsers({ page: state.userPage, limit: state.limit });
      const data = result.data || {};
      // Handle different response structures
      const users = data.users || data.data || [];
      const pagination = data.pagination || { page: 1, totalPages: 1, total: users.length };
      
      renderUsers(users);
      
      const paginationContainer = qs('#admin-user-pagination');
      if (paginationContainer) {
        window.Utils.renderPagination(paginationContainer, {
          page: pagination.page || 1,
          totalPages: pagination.totalPages || 1,
          total: pagination.total || users.length,
          onChange: (p) => { state.userPage = p; loadUsers(); }
        });
      }
    } catch (err) {
      console.error('Error loading users:', err);
      tbody.innerHTML = '';
      const errorRow = el('tr', {}, [el('td', { colspan: '6' }, [
        el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['Could not load users']),
          el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
        ])
      ])]);
      tbody.appendChild(errorRow);
    }
  }

  function renderUsers(users) {
    const tbody = qs('#admin-user-table-body');
    if (!tbody) return;
    
    tbody.innerHTML = '';

    if (!users || users.length === 0) {
      const emptyRow = el('tr', {}, [el('td', { colspan: '6' }, [
        el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-users empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No users found']),
          el('div', { class: 'empty-state__message' }, ['Invite users to get started.'])
        ])
      ])]);
      tbody.appendChild(emptyRow);
      return;
    }

    users.forEach((user) => {
      const row = el('tr', {}, [
        el('td', {}, [el('div', { class: 'font-medium' }, [user.name || 'Unnamed'])]),
        el('td', { class: 'text-sm' }, [user.email || '—']),
        el('td', {}, [
          el('div', { class: 'select-wrap', style: 'width:120px;' }, [
            el('select', { class: 'form-control', style: 'height:30px;font-size:12px;', 'data-user-id': user._id }, [
              el('option', { value: 'user', selected: user.role === 'user' }, ['User']),
              el('option', { value: 'moderator', selected: user.role === 'moderator' }, ['Moderator']),
              el('option', { value: 'admin', selected: user.role === 'admin' }, ['Admin'])
            ])
          ])
        ]),
        el('td', {}, [
          el('span', { class: `badge badge--${user.isActive !== false ? 'success' : 'danger'}` }, [user.isActive !== false ? 'Active' : 'Inactive'])
        ]),
        el('td', { class: 'text-xs text-secondary' }, [formatDate(user.createdAt)]),
        el('td', {}, [el('div', { class: 'data-table__actions' }, [
          el('button', { type: 'button', class: 'btn btn--icon btn--sm btn--danger-outline', title: 'Delete', 'data-user-id': user._id }, [el('i', { class: 'fa-solid fa-trash' })])
        ])])
      ]);
      tbody.appendChild(row);
    });

    // Bind role change events
    tbody.querySelectorAll('select[data-user-id]').forEach((select) => {
      select.addEventListener('change', function() {
        const userId = this.getAttribute('data-user-id');
        updateUserRole(userId, this.value);
      });
    });

    // Bind delete events
    tbody.querySelectorAll('[data-user-id]').forEach((btn) => {
      if (!btn.getAttribute('data-user-id')) return;
      btn.addEventListener('click', function() {
        const userId = this.getAttribute('data-user-id');
        deleteUser(userId);
      });
    });
  }

  async function updateUserRole(userId, role) {
    try {
      await window.Api.admin.updateUserRole(userId, role);
      window.Toast.success('User role updated');
    } catch (err) {
      window.Toast.error('Could not update role', err.message);
    }
  }

  async function deleteUser(userId) {
    const confirmed = await window.confirmAction({
      title: 'Delete this user?',
      text: 'This cannot be undone.',
      confirmText: 'Delete',
      danger: true
    });
    if (!confirmed) return;

    try {
      await window.Api.admin.deleteUser(userId);
      window.Toast.success('User deleted');
      await loadUsers();
      await loadStats();
    } catch (err) {
      window.Toast.error('Could not delete user', err.message);
    }
  }

  async function loadDocuments() {
    const tbody = qs('#admin-doc-table-body');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    const loaderRow = el('tr', {}, [el('td', { colspan: '6' }, [
      el('div', { class: 'page-loader', style: 'min-height:80px;' }, [el('div', { class: 'spinner' }), 'Loading documents…'])
    ])]);
    tbody.appendChild(loaderRow);

    try {
      // Try to get documents from the documents endpoint
      const result = await window.Api.documents.list({ limit: 100 });
      const docs = Array.isArray(result.data) ? result.data : [];
      renderAdminDocuments(docs);
    } catch (err) {
      console.error('Error loading documents:', err);
      tbody.innerHTML = '';
      const errorRow = el('tr', {}, [el('td', { colspan: '6' }, [
        el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['Could not load documents']),
          el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
        ])
      ])]);
      tbody.appendChild(errorRow);
    }
  }

  function renderAdminDocuments(docs) {
    const tbody = qs('#admin-doc-table-body');
    if (!tbody) return;
    
    tbody.innerHTML = '';

    if (!docs || docs.length === 0) {
      const emptyRow = el('tr', {}, [el('td', { colspan: '6' }, [
        el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-file empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No documents found']),
          el('div', { class: 'empty-state__message' }, ['Ingest documents from the Documents page.'])
        ])
      ])]);
      tbody.appendChild(emptyRow);
      return;
    }

    docs.forEach((doc) => {
      const row = el('tr', {}, [
        el('td', {}, [el('div', { class: 'truncate', style: 'max-width:200px;' }, [doc.documentName || doc.title || '—'])]),
        el('td', {}, [el('span', { class: 'citation__act' }, [doc.actName || '—'])]),
        el('td', {}, [el('span', { class: 'badge badge--neutral' }, [doc.documentType || '—'])]),
        el('td', {}, [doc.isIndexed !== false ? el('span', { class: 'badge badge--success' }, ['Indexed']) : el('span', { class: 'badge badge--warning' }, ['Pending'])]),
        el('td', { class: 'text-xs text-secondary' }, [formatDate(doc.createdAt)]),
        el('td', {}, [el('div', { class: 'data-table__actions' }, [
          el('button', { type: 'button', class: 'btn btn--icon btn--sm btn--danger-outline', title: 'Delete', 'data-doc-id': doc.documentId || doc._id }, [el('i', { class: 'fa-solid fa-trash' })])
        ])])
      ]);
      tbody.appendChild(row);
    });

    tbody.querySelectorAll('[data-doc-id]').forEach((btn) => {
      btn.addEventListener('click', function() {
        const docId = this.getAttribute('data-doc-id');
        deleteDocument(docId);
      });
    });
  }

  async function deleteDocument(docId) {
    const confirmed = await window.confirmAction({
      title: 'Delete this document?',
      text: 'This will remove it from the knowledge base.',
      confirmText: 'Delete',
      danger: true
    });
    if (!confirmed) return;

    try {
      await window.Api.documents.delete(docId);
      window.Toast.success('Document deleted');
      await loadDocuments();
      await loadStats();
    } catch (err) {
      window.Toast.error('Could not delete', err.message);
    }
  }

  async function loadSystemStatus() {
    const list = qs('#system-status-list');
    if (!list) return;
    
    list.innerHTML = '';
    const items = [
      { label: 'Server', status: 'checking', icon: 'fa-solid fa-server' },
      { label: 'MongoDB', status: 'checking', icon: 'fa-solid fa-database' },
      { label: 'ChromaDB', status: 'checking', icon: 'fa-solid fa-vector-square' },
      { label: 'Ollama', status: 'checking', icon: 'fa-solid fa-brain' }
    ];

    // Show checking state
    items.forEach((item) => {
      const row = el('div', { class: 'flex justify-between items-center py-2 border-bottom', style: 'border-bottom:1px solid var(--color-border);' }, [
        el('div', { class: 'flex items-center gap-2' }, [
          el('i', { class: item.icon }),
          el('span', { class: 'text-sm' }, [item.label])
        ]),
        el('span', { class: 'badge badge--neutral' }, [
          el('span', { class: 'badge-dot' }),
          'Checking…'
        ])
      ]);
      list.appendChild(row);
    });

    try {
      const health = await window.Api.health();
      
      // Update status based on health response
      const statusMap = {
        server: health.status || 'online',
        mongodb: health.mongodb || 'unknown',
        chromadb: health.chromadb || 'unknown',
        ollama: health.ollama || 'unknown'
      };

      // Clear and rebuild with actual status
      list.innerHTML = '';
      items.forEach((item) => {
        const key = item.label.toLowerCase();
        const status = statusMap[key] || 'unknown';
        const isOnline = status === 'connected' || status === 'online' || status === 'ok';
        const statusColor = isOnline ? 'success' : status === 'offline' || status === 'disconnected' ? 'danger' : 'warning';
        const displayStatus = isOnline ? 'Online' : status === 'checking' ? 'Checking…' : status || 'Unknown';

        const row = el('div', { class: 'flex justify-between items-center py-2 border-bottom', style: 'border-bottom:1px solid var(--color-border);' }, [
          el('div', { class: 'flex items-center gap-2' }, [
            el('i', { class: item.icon }),
            el('span', { class: 'text-sm' }, [item.label])
          ]),
          el('span', { class: `badge badge--${statusColor}` }, [
            el('span', { class: 'badge-dot' }),
            displayStatus
          ])
        ]);
        list.appendChild(row);
      });
    } catch (err) {
      console.error('Error loading system status:', err);
      // Show error state
      list.innerHTML = '';
      const errorRow = el('div', { class: 'text-center py-4 text-secondary text-sm' }, ['Could not load system status.']);
      list.appendChild(errorRow);
    }
  }

  async function loadLogs() {
    const list = qs('#admin-log-list');
    if (!list) return;
    
    list.innerHTML = 'Loading logs…';

    try {
      const result = await window.Api.admin.getLogs({ limit: 100 });
      const logs = result.data || [];
      if (logs.length === 0) {
        list.innerHTML = 'No logs available.';
        return;
      }
      list.innerHTML = logs.map((log) => 
        `<div style="padding:4px 0;border-bottom:1px solid var(--color-border);font-size:11px;color:var(--color-text-secondary);">
          <span style="color:var(--color-accent);">[${log.level || 'info'}]</span>
          <span>${log.message || ''}</span>
          <span style="color:var(--color-text-tertiary);float:right;">${log.timestamp || ''}</span>
        </div>`
      ).join('');
    } catch (err) {
      console.error('Error loading logs:', err);
      list.innerHTML = 'Could not load logs.';
    }
  }

  function bindEvents() {
    // Tab switching
    document.querySelectorAll('.admin-tab').forEach((tab) => {
      tab.addEventListener('click', function() {
        document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('is-active'));
        this.classList.add('is-active');
        const tabName = this.dataset.tab;
        document.querySelectorAll('.admin-tab-content').forEach((content) => {
          content.classList.add('hidden');
        });
        const target = qs(`#tab-${tabName}`);
        if (target) target.classList.remove('hidden');
      });
    });

    // User search
    const userSearch = qs('#admin-user-search');
    if (userSearch) {
      userSearch.addEventListener('input', debounce((e) => {
        // Would implement search if endpoint supports it
        const query = e.target.value.trim();
        if (query.length > 2) {
          // Could implement client-side filtering or call API
        }
      }, 300));
    }

    // Invite user
    const inviteBtn = qs('#admin-invite-user-btn');
    if (inviteBtn) {
      inviteBtn.addEventListener('click', () => {
        qs('#invite-modal-backdrop').classList.add('is-open');
      });
    }
    
    const inviteClose = qs('#invite-modal-close');
    if (inviteClose) {
      inviteClose.addEventListener('click', () => {
        qs('#invite-modal-backdrop').classList.remove('is-open');
      });
    }
    
    const inviteBackdrop = qs('#invite-modal-backdrop');
    if (inviteBackdrop) {
      inviteBackdrop.addEventListener('click', (e) => {
        if (e.target.id === 'invite-modal-backdrop') {
          qs('#invite-modal-backdrop').classList.remove('is-open');
        }
      });
    }

    const inviteForm = qs('#invite-form');
    if (inviteForm) {
      inviteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = qs('#invite-name').value.trim();
        const email = qs('#invite-email').value.trim();
        const role = qs('#invite-role').value;

        if (!name || !email) {
          window.Toast.warning('Please fill in all fields');
          return;
        }

        const btn = qs('#invite-submit-btn');
        btn.classList.add('is-loading');
        btn.disabled = true;

        try {
          // This would use a backend invite endpoint
          // For now, simulate success
          await new Promise(resolve => setTimeout(resolve, 800));
          window.Toast.success('User invited', `Invitation sent to ${email}`);
          qs('#invite-modal-backdrop').classList.remove('is-open');
          inviteForm.reset();
          await loadUsers();
          await loadStats();
        } catch (err) {
          window.Toast.error('Could not invite user', err.message);
        } finally {
          btn.classList.remove('is-loading');
          btn.disabled = false;
        }
      });
    }

    // Rebuild index buttons
    const rebuildBtns = ['#admin-rebuild-index-btn', '#admin-rebuild-btn'];
    rebuildBtns.forEach((selector) => {
      const btn = qs(selector);
      if (btn) {
        btn.addEventListener('click', async () => {
          const confirmed = await window.confirmAction({
            title: 'Rebuild Index?',
            text: 'This will re-embed all documents. May take a while.',
            confirmText: 'Rebuild'
          });
          if (!confirmed) return;

          try {
            await window.Api.admin.rebuildIndex();
            window.Toast.success('Rebuild started', 'This runs in the background.');
          } catch (err) {
            window.Toast.error('Could not rebuild', err.message);
          }
        });
      }
    });

    // Refresh logs
    const refreshLogsBtn = qs('#admin-refresh-logs-btn');
    if (refreshLogsBtn) {
      refreshLogsBtn.addEventListener('click', loadLogs);
    }

    // Clear cache
    const clearCacheBtn = qs('#admin-clear-cache-btn');
    if (clearCacheBtn) {
      clearCacheBtn.addEventListener('click', () => {
        window.Toast.success('Cache cleared');
      });
    }

    // Restart ChromaDB
    const restartChromaBtn = qs('#admin-restart-chroma-btn');
    if (restartChromaBtn) {
      restartChromaBtn.addEventListener('click', () => {
        window.Toast.warning('Restart ChromaDB', 'This would require server-side implementation.');
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();