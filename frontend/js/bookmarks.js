/**
 * bookmarks.js
 * Bookmark management page - displays all saved bookmarks with search and delete functionality.
 */
(function () {
  'use strict';

  const { qs, el, debounce, formatDate } = window.Utils;
  let searchQuery = '';
  let lastItems = [];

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

  /**
   * Extract bookmarks from API response
   */
  function extractBookmarks(data) {
    if (!data) return [];
    
    // If data is already an array
    if (Array.isArray(data)) return data;
    
    // If data has a bookmarks property
    if (data.bookmarks && Array.isArray(data.bookmarks)) return data.bookmarks;
    
    // If data has an items property
    if (data.items && Array.isArray(data.items)) return data.items;
    
    // If data has a data property (nested)
    if (data.data && Array.isArray(data.data)) return data.data;
    
    // If data is the paginated response with pagination
    if (data.data && data.pagination) {
      return Array.isArray(data.data) ? data.data : [];
    }
    
    // If data has a results property
    if (data.results && Array.isArray(data.results)) return data.results;
    
    return [];
  }

  async function load() {
    const grid = qs('#bookmarks-grid');
    grid.innerHTML = '';
    
    // Show skeletons
    for (let i = 0; i < 3; i++) {
      grid.appendChild(el('div', { class: 'card' }, [
        el('div', { class: 'skeleton', style: 'width:60%;height:12px;margin-bottom:10px;' }),
        el('div', { class: 'skeleton', style: 'width:100%;height:40px;' })
      ]));
    }

    try {
      const result = await window.Api.bookmarks.list({ limit: 100 });
      
      // Extract bookmarks from the response
      const bookmarks = extractBookmarks(result.data);
      lastItems = bookmarks;
      
      render(lastItems);
    } catch (err) {
      console.error('Error loading bookmarks:', err);
      grid.innerHTML = '';
      grid.appendChild(el('div', { class: 'empty-state', style: 'grid-column:1/-1;' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Could not load bookmarks']),
        el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
      ]));
    }
  }

  /**
   * Format a bookmark for display
   */
  function formatBookmarkContent(content, maxLength = 220) {
    if (!content) return 'No content';
    // Remove markdown and extra whitespace
    const plainText = content
      .replace(/\*\*/g, '')
      .replace(/\n/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    if (plainText.length <= maxLength) return plainText;
    return plainText.substring(0, maxLength) + '…';
  }

  function render(items) {
    const grid = qs('#bookmarks-grid');
    grid.innerHTML = '';

    // Filter by search query
    const filtered = searchQuery
      ? items.filter((b) => {
          const searchable = [
            b.title || '',
            b.content || '',
            b.actName || '',
            b.section || '',
            b.caseName || '',
            (b.tags || []).join(' ')
          ].join(' ').toLowerCase();
          return searchable.includes(searchQuery);
        })
      : items;

    if (!filtered || filtered.length === 0) {
      grid.appendChild(el('div', { class: 'empty-state', style: 'grid-column:1/-1; padding:64px 24px;' }, [
        el('i', { class: 'fa-regular fa-bookmark empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, [searchQuery ? 'No matches found' : 'No bookmarks yet']),
        el('div', { class: 'empty-state__message' }, [
          searchQuery 
            ? 'Try a different search term.' 
            : 'Bookmark answers from AI Chat to save them here for quick reference.'
        ])
      ]));
      return;
    }

    filtered.forEach((b) => {
      const bookmarkId = b._id || b.id;
      const title = b.title || 'Untitled Bookmark';
      const actName = b.actName || 'General';
      const content = formatBookmarkContent(b.content);
      const createdAt = b.createdAt || b.created_at;
      const chatId = b.chatId || b.chat_id;
      const tags = b.tags || [];

      const card = el('div', { class: 'card' }, [
        // Header with title and act
        el('div', { class: 'flex justify-between items-start mb-2 gap-2' }, [
          el('div', { class: 'flex-1 min-w-0' }, [
            el('h4', { class: 'font-medium text-sm truncate', title: title }, [title]),
            el('div', { class: 'flex items-center gap-2 mt-1' }, [
              el('span', { class: 'citation__act text-xs' }, [actName]),
              b.section ? el('span', { class: 'citation__section text-xs' }, [`Sec. ${b.section}`]) : null
            ].filter(Boolean))
          ]),
          el('button', { 
            type: 'button', 
            class: 'btn btn--icon btn--sm btn--danger-outline flex-shrink-0',
            title: 'Delete bookmark',
            onClick: () => remove(bookmarkId) 
          }, [el('i', { class: 'fa-solid fa-trash' })])
        ]),
        
        // Content preview
        el('p', { class: 'text-sm text-secondary', style: 'display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;' }, [content]),
        
        // Tags
        tags.length > 0 ? el('div', { class: 'flex flex-wrap gap-1 mt-2' }, 
          tags.slice(0, 3).map((tag) => el('span', { class: 'badge badge--neutral text-xs' }, [tag]))
        ) : null,
        
        // Footer with date and actions
        el('div', { class: 'flex justify-between items-center mt-3 pt-2', style: 'border-top:1px solid var(--color-border);' }, [
          el('span', { class: 'text-xs text-tertiary' }, [createdAt ? formatDate(createdAt) : '']),
          el('div', { class: 'flex gap-2' }, [
            chatId ? el('a', { 
              href: `chat.html?id=${chatId}`, 
              class: 'text-xs text-accent font-medium hover:underline' 
            }, ['View in conversation →']) : null,
            b.documentId ? el('a', { 
              href: `documents.html?q=${encodeURIComponent(b.documentName || '')}`, 
              class: 'text-xs text-accent font-medium hover:underline' 
            }, ['View document →']) : null
          ].filter(Boolean))
        ])
      ]);

      grid.appendChild(card);
    });
  }

  async function remove(id) {
    if (!id) {
      window.Toast.error('Invalid bookmark ID');
      return;
    }

    const confirmed = await window.confirmAction({ 
      title: 'Remove bookmark?', 
      text: 'This will permanently delete this bookmark.',
      confirmText: 'Remove' 
    });
    
    if (!confirmed) return;
    
    try {
      // Use the proper API method
      await window.Api.bookmarks.delete(id);
      window.Toast.success('Bookmark removed');
      await load();
    } catch (err) {
      console.error('Error removing bookmark:', err);
      window.Toast.error('Could not remove bookmark', err.message || 'Please try again.');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();