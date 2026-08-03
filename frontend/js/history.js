/**
 * history.js
 * Full conversation history, built on the same real /chats endpoints as
 * chat.js's sidebar list, but as a proper searchable/paginated table.
 */
(function () {
  'use strict';

  const { qs, el, debounce, formatDate, downloadBlob } = window.Utils;
  const state = { page: 1, limit: 15, q: '', archived: false };

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;
    window.Sidebar.init(user);
    window.Navbar.init(user);

    qs('#history-search-input').addEventListener('input', debounce((e) => {
      state.q = e.target.value.trim();
      state.page = 1;
      load();
    }, 350));

    qs('#history-archived-toggle').addEventListener('change', (e) => {
      state.archived = e.target.checked;
      state.page = 1;
      load();
    });

    await load();
  }

  async function load() {
    const tbody = qs('#history-table-body');
    tbody.innerHTML = '';
    tbody.appendChild(el('tr', {}, [el('td', { colspan: '4' }, [
      el('div', { class: 'page-loader', style: 'min-height:120px;' }, [el('div', { class: 'spinner' }), 'Loading conversations…'])
    ])]));

    try {
      const result = await window.Api.chats.list({ page: state.page, limit: state.limit, search: state.q || undefined, archived: state.archived });
      const data = result.data || {};
      renderRows(data.chats || []);
      window.Utils.renderPagination(qs('#history-pagination'), {
        page: data.pagination?.page || 1,
        totalPages: data.pagination?.totalPages || 1,
        total: data.pagination?.total,
        onChange: (p) => { state.page = p; load(); }
      });
    } catch (err) {
      tbody.innerHTML = '';
      tbody.appendChild(el('tr', {}, [el('td', { colspan: '4' }, [
        el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['Could not load history']),
          el('div', { class: 'empty-state__message' }, [err.message || ''])
        ])
      ])]));
    }
  }

  function renderRows(chats) {
    const tbody = qs('#history-table-body');
    tbody.innerHTML = '';

    if (chats.length === 0) {
      tbody.appendChild(el('tr', {}, [el('td', { colspan: '4' }, [
        el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-clock empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No conversations found']),
          el('div', { class: 'empty-state__message' }, [state.q ? 'Try a different search term.' : 'Start a new chat to see it here.'])
        ])
      ])]));
      return;
    }

    chats.forEach((chat) => {
      const row = el('tr', {}, [
        el('td', {}, [
          el('a', { href: `chat.html?id=${chat._id}`, class: 'font-medium' }, [chat.title || 'Untitled conversation']),
          chat.isPinned ? el('span', { class: 'badge badge--accent', style: 'margin-left:6px;' }, ['Pinned']) : null
        ].filter(Boolean)),
        el('td', { class: 'text-sm text-secondary' }, [`${chat.metadata?.totalMessages ?? 0} messages`]),
        el('td', { class: 'text-xs text-secondary' }, [formatDate(chat.updatedAt, 'relative')]),
        el('td', {}, [el('div', { class: 'data-table__actions' }, [
          el('a', { href: `chat.html?id=${chat._id}`, class: 'btn btn--icon btn--sm btn--outline', title: 'Continue' }, [el('i', { class: 'fa-solid fa-arrow-right' })]),
          el('button', { type: 'button', class: 'btn btn--icon btn--sm btn--outline', title: 'Export', onClick: () => exportChat(chat._id, chat.title) }, [el('i', { class: 'fa-solid fa-download' })]),
          el('button', { type: 'button', class: 'btn btn--icon btn--sm btn--danger-outline', title: 'Delete', onClick: () => deleteChat(chat._id) }, [el('i', { class: 'fa-solid fa-trash' })])
        ])])
      ]);
      tbody.appendChild(row);
    });
  }

  async function exportChat(id, title) {
    try {
      const response = await window.Api.chats.export(id);
      const text = await response.text();
      downloadBlob(text, `${(title || 'conversation').replace(/[^a-z0-9]/gi, '_')}.md`, 'text/markdown');
    } catch (err) {
      window.Toast.error('Export failed', err.message);
    }
  }

  async function deleteChat(id) {
    const confirmed = await window.confirmAction({ title: 'Delete this conversation?', text: 'This cannot be undone.', confirmText: 'Delete' });
    if (!confirmed) return;
    try {
      await window.Api.chats.delete(id);
      window.Toast.success('Conversation deleted');
      await load();
    } catch (err) {
      window.Toast.error('Could not delete', err.message);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();