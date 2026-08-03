/**
 * bookmarks.js
 * ⚠ bookmarkController is entirely a stub (every method returns data:null).
 * This page calls the real routes and will start working automatically once
 * the backend is implemented — no frontend changes needed then. Until that
 * point it will always show the empty state.
 */
(function () {
  'use strict';

  const { qs, el, debounce } = window.Utils;
  let searchQuery = '';

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;
    window.Sidebar.init(user);
    window.Navbar.init(user);

    qs('#bookmark-search-input').addEventListener('input', debounce((e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      render(lastItems);
    }, 300));

    await load();
  }

  let lastItems = [];

  async function load() {
    const grid = qs('#bookmarks-grid');
    grid.innerHTML = '';
    for (let i = 0; i < 3; i++) grid.appendChild(el('div', { class: 'card' }, [
      el('div', { class: 'skeleton', style: 'width:60%;height:12px;margin-bottom:10px;' }),
      el('div', { class: 'skeleton', style: 'width:100%;height:40px;' })
    ]));

    try {
      const result = await window.Api.bookmarks.list({ limit: 100 });
      const data = result.data;
      lastItems = (data && (data.items || data.bookmarks)) || [];
      render(lastItems);
    } catch (err) {
      grid.innerHTML = '';
      grid.appendChild(el('div', { class: 'empty-state', style: 'grid-column:1/-1;' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Could not load bookmarks']),
        el('div', { class: 'empty-state__message' }, [err.message || ''])
      ]));
    }
  }

  function render(items) {
    const grid = qs('#bookmarks-grid');
    grid.innerHTML = '';

    const filtered = searchQuery
      ? items.filter((b) => (b.content || '').toLowerCase().includes(searchQuery) || (b.actName || '').toLowerCase().includes(searchQuery))
      : items;

    if (!filtered || filtered.length === 0) {
      grid.appendChild(el('div', { class: 'empty-state', style: 'grid-column:1/-1; padding:64px 24px;' }, [
        el('i', { class: 'fa-regular fa-bookmark empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, [searchQuery ? 'No matches' : 'No bookmarks yet']),
        el('div', { class: 'empty-state__message' }, [
          searchQuery ? 'Try a different search term.' : 'Bookmark answers from AI Chat to save them here for quick reference.'
        ])
      ]));
      return;
    }

    filtered.forEach((b) => {
      grid.appendChild(el('div', { class: 'card' }, [
        el('div', { class: 'flex justify-between items-center mb-2' }, [
          el('span', { class: 'citation__act' }, [b.actName || 'Bookmarked answer']),
          el('button', { type: 'button', class: 'btn btn--icon btn--sm btn--danger-outline', onClick: () => remove(b._id || b.id) }, [el('i', { class: 'fa-solid fa-trash' })])
        ]),
        el('p', { class: 'text-sm' }, [(b.content || '').slice(0, 220) + ((b.content || '').length > 220 ? '…' : '')]),
        b.chatId ? el('a', { href: `chat.html?id=${b.chatId}`, class: 'text-xs text-accent font-medium', style: 'margin-top:8px; display:inline-block;' }, ['View in conversation →']) : null
      ].filter(Boolean)));
    });
  }

  async function remove(id) {
    const confirmed = await window.confirmAction({ title: 'Remove bookmark?', confirmText: 'Remove' });
    if (!confirmed) return;
    try {
      await window.Api.del(`/bookmarks/${id}`);
      window.Toast.success('Bookmark removed');
      await load();
    } catch (err) {
      window.Toast.error('Could not remove', err.message);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();