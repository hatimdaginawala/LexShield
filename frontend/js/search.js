/**
 * search.js
 * Advanced semantic search with filters.
 * Uses /search, /search/filters endpoints.
 */
(function () {
  'use strict';

  const { qs, qsa, el, debounce, formatDate, escapeHtml } = window.Utils;
  const state = { page: 1, limit: 20, query: '', filters: {} };

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    await loadFilterOptions();
    bindEvents();

    // Auto-search if query param exists
    const q = window.Utils.getParam('q');
    if (q) {
      qs('#search-query').value = q;
      performSearch(q);
    }
  }

  async function loadFilterOptions() {
    try {
      const result = await window.Api.search.filters();
      const data = result.data || {};
      
      const actSelect = qs('#filter-act-name');
      if (data.acts) {
        data.acts.forEach((act) => {
          actSelect.appendChild(el('option', { value: act }, [act]));
        });
      }
    } catch (err) {
      // Non-critical
    }
  }

  function bindEvents() {
    qs('#search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const query = qs('#search-query').value.trim();
      if (query) performSearch(query);
    });

    qs('#apply-filters-btn').addEventListener('click', () => {
      applyFilters();
      const query = qs('#search-query').value.trim();
      if (query) performSearch(query);
    });

    qs('#clear-filters-btn').addEventListener('click', () => {
      qs('#filter-act-name').value = '';
      qs('#filter-section').value = '';
      qs('#filter-type').value = '';
      qs('#filter-industry').value = '';
      state.filters = {};
      const query = qs('#search-query').value.trim();
      if (query) performSearch(query);
    });

    qs('#sort-by').addEventListener('change', () => {
      const query = qs('#search-query').value.trim();
      if (query) performSearch(query);
    });

    // Result detail modal
    qs('#result-modal-close').addEventListener('click', closeResultModal);
    qs('#result-modal-close-btn').addEventListener('click', closeResultModal);
    qs('#result-modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'result-modal-backdrop') closeResultModal();
    });
  }

  function applyFilters() {
    state.filters = {
      actName: qs('#filter-act-name').value || undefined,
      section: qs('#filter-section').value || undefined,
      documentType: qs('#filter-type').value || undefined,
      industry: qs('#filter-industry').value || undefined
    };
    // Remove empty values
    Object.keys(state.filters).forEach((k) => {
      if (!state.filters[k]) delete state.filters[k];
    });
    state.page = 1;
  }

  async function performSearch(query) {
    state.query = query;
    const resultsEl = qs('#results-list');
    resultsEl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      resultsEl.appendChild(el('div', { class: 'card mb-3' }, [
        el('div', { class: 'skeleton', style: 'width:70%;height:14px;margin-bottom:10px;' }),
        el('div', { class: 'skeleton', style: 'width:100%;height:60px;' })
      ]));
    }

    try {
      const params = {
        q: query,
        page: state.page,
        limit: state.limit,
        ...state.filters
      };
      const sort = qs('#sort-by').value;
      if (sort && sort !== 'relevance') params.sort = sort;

      const result = await window.Api.search.query(params);
      const data = result.data || {};
      const results = data.results || [];
      const pagination = data.pagination || {};

      renderResults(results, pagination);
    } catch (err) {
      resultsEl.innerHTML = '';
      resultsEl.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Search failed']),
        el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
      ]));
    }
  }

  function renderResults(results, pagination) {
    const listEl = qs('#results-list');
    const countEl = qs('#results-count');
    listEl.innerHTML = '';

    if (!results || results.length === 0) {
      countEl.textContent = '0 results';
      listEl.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-search empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['No results found']),
        el('div', { class: 'empty-state__message' }, ['Try adjusting your search terms or filters.'])
      ]));
      return;
    }

    countEl.textContent = `${pagination.total || results.length} results`;

    results.forEach((doc) => {
      const card = el('div', { class: 'card mb-3', style: 'cursor:pointer;' }, [
        el('div', { class: 'flex justify-between items-start mb-2' }, [
          el('h4', { class: 'font-semibold text-accent' }, [
            doc.title || doc.documentName || 'Untitled'
          ]),
          el('span', { class: 'badge badge--neutral' }, [doc.documentType || 'Document'])
        ]),
        el('div', { class: 'flex flex-wrap gap-2 mb-2' }, [
          doc.actName ? el('span', { class: 'citation__act text-sm' }, [doc.actName]) : null,
          doc.section ? el('span', { class: 'citation__section text-sm' }, [`Sec. ${doc.section}`]) : null
        ].filter(Boolean)),
        el('p', { class: 'text-sm text-secondary', style: 'display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;' }, [
          doc.content?.slice(0, 300) || 'No content available'
        ]),
        doc.examples ? el('div', { class: 'mt-2 flex flex-wrap gap-1' }, 
          doc.examples.slice(0, 2).map((ex) => el('span', { class: 'badge badge--neutral' }, [ex]))
        ) : null,
        el('div', { class: 'flex justify-between items-center mt-2 text-xs text-tertiary' }, [
          el('span', {}, [formatDate(doc.createdAt)]),
          el('span', {}, [`Similarity: ${Math.round((doc.similarityScore || 0) * 100)}%`])
        ])
      ]);

      card.addEventListener('click', () => openResultDetail(doc));
      listEl.appendChild(card);
    });

    // Pagination
    window.Utils.renderPagination(qs('#results-pagination'), {
      page: pagination.page || 1,
      totalPages: pagination.totalPages || 1,
      total: pagination.total,
      onChange: (p) => {
        state.page = p;
        performSearch(state.query);
      }
    });
  }

  function openResultDetail(doc) {
    const modal = qs('#result-modal-backdrop');
    qs('#result-modal-title').textContent = doc.title || doc.documentName || 'Document';
    qs('#result-modal-subtitle').textContent = `${doc.actName || ''} ${doc.section ? `· Sec. ${doc.section}` : ''}`;

    const body = qs('#result-modal-body');
    body.innerHTML = '';
    body.appendChild(el('div', { class: 'mb-4' }, [
      el('div', { class: 'flex flex-wrap gap-2 mb-3' }, [
        doc.documentType ? el('span', { class: 'badge badge--neutral' }, [doc.documentType]) : null,
        doc.actName ? el('span', { class: 'badge badge--accent' }, [doc.actName]) : null,
        doc.section ? el('span', { class: 'badge badge--accent' }, [`Sec. ${doc.section}`]) : null
      ].filter(Boolean)),
      el('div', { class: 'text-sm', style: 'white-space:pre-wrap;line-height:1.8;' }, [doc.content || 'No content available']),
      doc.examples ? el('div', { class: 'mt-4' }, [
        el('h5', { class: 'font-medium mb-2' }, ['Examples']),
        el('ul', { class: 'text-sm list-disc pl-5' }, doc.examples.map((ex) => el('li', {}, [ex])))
      ]) : null,
      doc.keywords ? el('div', { class: 'mt-4 flex flex-wrap gap-1' }, 
        doc.keywords.map((kw) => el('span', { class: 'badge badge--neutral' }, [kw]))
      ) : null
    ]));

    // Chat button
    const chatBtn = qs('#result-modal-chat-btn');
    chatBtn.href = `chat.html?q=${encodeURIComponent(`Tell me more about ${doc.title || doc.documentName || 'this document'}`)}`;

    modal.classList.add('is-open');
  }

  function closeResultModal() {
    qs('#result-modal-backdrop').classList.remove('is-open');
  }

  document.addEventListener('DOMContentLoaded', init);
})();