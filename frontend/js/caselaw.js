/**
 * caselaw.js
 * Case law search and research.
 * Uses /search endpoints with filters for case law.
 */
(function () {
  'use strict';

  const { qs, el, formatDate, escapeHtml } = window.Utils;
  const state = { page: 1, limit: 20, query: '' };

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    bindEvents();
  }

  function bindEvents() {
    qs('#caselaw-search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const query = qs('#caselaw-query').value.trim();
      if (query) performSearch(query);
    });

    // Act browse buttons
    document.querySelectorAll('#act-browse-list [data-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act;
        qs('#caselaw-query').value = act;
        performSearch(act);
      });
    });

    qs('#case-modal-close').addEventListener('click', closeCaseModal);
    qs('#case-modal-close-btn').addEventListener('click', closeCaseModal);
    qs('#case-modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'case-modal-backdrop') closeCaseModal();
    });
  }

  async function performSearch(query) {
    state.query = query;
    const listEl = qs('#caselaw-list');
    const countEl = qs('#caselaw-count');
    listEl.innerHTML = '';

    // Show skeleton
    for (let i = 0; i < 3; i++) {
      listEl.appendChild(el('div', { class: 'card mb-3' }, [
        el('div', { class: 'skeleton', style: 'width:60%;height:16px;margin-bottom:8px;' }),
        el('div', { class: 'skeleton', style: 'width:100%;height:40px;' })
      ]));
    }

    try {
      // Use search endpoint with documentType filter
      const result = await window.Api.search.query({
        q: query,
        page: state.page,
        limit: state.limit,
        documentType: 'Judgment'
      });
      
      const data = result.data || {};
      const results = data.results || [];
      const pagination = data.pagination || {};

      renderResults(results, pagination);
    } catch (err) {
      listEl.innerHTML = '';
      listEl.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-scale-balanced empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Search failed']),
        el('div', { class: 'empty-state__message' }, [err.message])
      ]));
    }
  }

  function renderResults(results, pagination) {
    const listEl = qs('#caselaw-list');
    const countEl = qs('#caselaw-count');
    listEl.innerHTML = '';

    if (!results || results.length === 0) {
      countEl.textContent = '0 cases found';
      listEl.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-scale-balanced empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['No cases found']),
        el('div', { class: 'empty-state__message' }, ['Try adjusting your search terms.'])
      ]));
      return;
    }

    countEl.textContent = `${pagination.total || results.length} cases found`;

    results.forEach((doc) => {
      const card = el('div', { class: 'card mb-3', style: 'cursor:pointer;' }, [
        el('div', { class: 'flex justify-between items-start mb-2' }, [
          el('h4', { class: 'font-semibold text-accent' }, [
            doc.title || doc.documentName || 'Untitled Case'
          ]),
          el('span', { class: 'badge badge--neutral' }, [doc.documentType || 'Judgment'])
        ]),
        el('div', { class: 'flex flex-wrap gap-2 mb-2' }, [
          doc.actName ? el('span', { class: 'citation__act text-sm' }, [doc.actName]) : null,
          doc.section ? el('span', { class: 'citation__section text-sm' }, [`Sec. ${doc.section}`]) : null,
          doc.citation ? el('span', { class: 'text-sm text-secondary' }, [doc.citation]) : null
        ].filter(Boolean)),
        el('p', { class: 'text-sm text-secondary', style: 'display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;' }, [
          doc.summary || doc.content?.slice(0, 300) || 'No content available'
        ]),
        doc.keywords ? el('div', { class: 'mt-2 flex flex-wrap gap-1' },
          doc.keywords.slice(0, 3).map((kw) => el('span', { class: 'badge badge--neutral' }, [kw]))
        ) : null
      ]);

      card.addEventListener('click', () => openCaseModal(doc));
      listEl.appendChild(card);
    });

    window.Utils.renderPagination(qs('#caselaw-pagination'), {
      page: pagination.page || 1,
      totalPages: pagination.totalPages || 1,
      total: pagination.total,
      onChange: (p) => {
        state.page = p;
        performSearch(state.query);
      }
    });
  }

  function openCaseModal(doc) {
    const modal = qs('#case-modal-backdrop');
    qs('#case-modal-title').textContent = doc.title || doc.documentName || 'Case';
    qs('#case-modal-citation').textContent = `${doc.actName || ''} ${doc.section ? `· Sec. ${doc.section}` : ''} ${doc.citation ? `· ${doc.citation}` : ''}`;

    const body = qs('#case-modal-body');
    body.innerHTML = '';
    body.appendChild(el('div', { class: 'mb-4' }, [
      el('div', { class: 'flex flex-wrap gap-2 mb-3' }, [
        doc.documentType ? el('span', { class: 'badge badge--neutral' }, [doc.documentType]) : null,
        doc.actName ? el('span', { class: 'badge badge--accent' }, [doc.actName]) : null,
        doc.section ? el('span', { class: 'badge badge--accent' }, [`Sec. ${doc.section}`]) : null,
        doc.offenceType ? el('span', { class: 'badge badge--neutral' }, [doc.offenceType]) : null
      ].filter(Boolean)),
      doc.summary ? el('div', { class: 'text-sm mb-3' }, [
        el('h5', { class: 'font-medium mb-1' }, ['Summary']),
        el('p', {}, [doc.summary])
      ]) : null,
      el('div', { class: 'text-sm', style: 'white-space:pre-wrap;line-height:1.8;' }, [doc.content || 'No full text available.']),
      doc.examples ? el('div', { class: 'mt-4' }, [
        el('h5', { class: 'font-medium mb-2' }, ['Key Points']),
        el('ul', { class: 'text-sm list-disc pl-5' }, doc.examples.map((ex) => el('li', {}, [ex])))
      ]) : null,
      doc.complianceChecklist ? el('div', { class: 'mt-4' }, [
        el('h5', { class: 'font-medium mb-2' }, ['Compliance Impact']),
        el('ul', { class: 'text-sm list-disc pl-5' }, doc.complianceChecklist.map((item) => el('li', {}, [item])))
      ]) : null
    ]));

    const chatBtn = qs('#case-modal-chat-btn');
    chatBtn.href = `chat.html?q=${encodeURIComponent(`Explain the case of ${doc.title || doc.documentName || 'this case'} and its implications under ${doc.actName || 'cyber law'}`)}`;

    modal.classList.add('is-open');
  }

  function closeCaseModal() {
    qs('#case-modal-backdrop').classList.remove('is-open');
  }

  document.addEventListener('DOMContentLoaded', init);
})();