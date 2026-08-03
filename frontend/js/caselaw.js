/**
 * caselaw.js
 * Case law research module.
 * Uses /caselaws endpoints (currently stubs, will work when implemented).
 */
(function () {
  'use strict';

  const { qs, el, escapeHtml, formatDate } = window.Utils;
  const state = { page: 1, limit: 20, query: '' };

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    bindEvents();

    // Act browse buttons
    document.querySelectorAll('#act-browse-list .btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act;
        if (act) searchByAct(act);
      });
    });

    // Case detail modal
    qs('#case-modal-close').addEventListener('click', closeCaseModal);
    qs('#case-modal-close-btn').addEventListener('click', closeCaseModal);
    qs('#case-modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'case-modal-backdrop') closeCaseModal();
    });
  }

  function bindEvents() {
    qs('#caselaw-search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const query = qs('#caselaw-query').value.trim();
      if (query) searchCases(query);
    });
  }

  async function searchCases(query) {
    state.query = query;
    state.page = 1;
    const listEl = qs('#caselaw-list');
    listEl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      listEl.appendChild(el('div', { class: 'card mb-3' }, [
        el('div', { class: 'skeleton', style: 'width:60%;height:14px;margin-bottom:10px;' }),
        el('div', { class: 'skeleton', style: 'width:100%;height:50px;' })
      ]));
    }

    try {
      const result = await window.Api.caseLaw.search({ q: query, page: state.page, limit: state.limit });
      const data = result.data || {};
      const cases = data.results || [];
      const pagination = data.pagination || {};
      renderCases(cases, pagination);
    } catch (err) {
      listEl.innerHTML = '';
      listEl.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Search failed']),
        el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
      ]));
    }
  }

  async function searchByAct(actName) {
    qs('#caselaw-query').value = actName;
    const listEl = qs('#caselaw-list');
    listEl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      listEl.appendChild(el('div', { class: 'card mb-3' }, [
        el('div', { class: 'skeleton', style: 'width:60%;height:14px;margin-bottom:10px;' }),
        el('div', { class: 'skeleton', style: 'width:100%;height:50px;' })
      ]));
    }

    try {
      const result = await window.Api.caseLaw.getByAct(actName);
      const cases = result.data || [];
      renderCases(cases, { page: 1, totalPages: 1, total: cases.length });
    } catch (err) {
      listEl.innerHTML = '';
      listEl.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Could not load cases']),
        el('div', { class: 'empty-state__message' }, [err.message || ''])
      ]));
    }
  }

  function renderCases(cases, pagination) {
    const listEl = qs('#caselaw-list');
    const countEl = qs('#caselaw-count');
    listEl.innerHTML = '';

    if (!cases || cases.length === 0) {
      countEl.textContent = '0 cases found';
      listEl.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-gavel empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['No cases found']),
        el('div', { class: 'empty-state__message' }, ['Try a different search term.'])
      ]));
      return;
    }

    countEl.textContent = `${pagination.total || cases.length} cases found`;

    cases.forEach((caseItem) => {
      const card = el('div', { class: 'card mb-3', style: 'cursor:pointer;' }, [
        el('div', { class: 'flex justify-between items-start mb-2' }, [
          el('h4', { class: 'font-semibold text-accent' }, [caseItem.title || 'Untitled case']),
          el('span', { class: 'badge badge--neutral' }, [caseItem.citation || ''])
        ]),
        el('div', { class: 'flex flex-wrap gap-2 mb-2' }, [
          caseItem.actName ? el('span', { class: 'citation__act text-sm' }, [caseItem.actName]) : null,
          caseItem.section ? el('span', { class: 'citation__section text-sm' }, [`Sec. ${caseItem.section}`]) : null,
          caseItem.court ? el('span', { class: 'badge badge--neutral' }, [caseItem.court]) : null
        ].filter(Boolean)),
        el('p', { class: 'text-sm text-secondary', style: 'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;' }, [
          caseItem.summary || caseItem.content?.slice(0, 200) || 'No summary available'
        ]),
        el('div', { class: 'flex justify-between items-center mt-2 text-xs text-tertiary' }, [
          el('span', {}, [caseItem.date ? formatDate(caseItem.date) : '']),
          el('span', {}, [caseItem.tags ? caseItem.tags.slice(0, 3).join(', ') : ''])
        ])
      ]);

      card.addEventListener('click', () => openCaseDetail(caseItem));
      listEl.appendChild(card);
    });

    window.Utils.renderPagination(qs('#caselaw-pagination'), {
      page: pagination.page || 1,
      totalPages: pagination.totalPages || 1,
      total: pagination.total,
      onChange: (p) => {
        state.page = p;
        if (state.query) searchCases(state.query);
      }
    });
  }

  function openCaseDetail(caseItem) {
    const modal = qs('#case-modal-backdrop');
    qs('#case-modal-title').textContent = caseItem.title || 'Case';
    qs('#case-modal-citation').textContent = `${caseItem.citation || ''} ${caseItem.court ? `· ${caseItem.court}` : ''}`;

    const body = qs('#case-modal-body');
    body.innerHTML = '';
    body.appendChild(el('div', {}, [
      el('div', { class: 'flex flex-wrap gap-2 mb-3' }, [
        caseItem.actName ? el('span', { class: 'badge badge--accent' }, [caseItem.actName]) : null,
        caseItem.section ? el('span', { class: 'badge badge--accent' }, [`Sec. ${caseItem.section}`]) : null,
        caseItem.court ? el('span', { class: 'badge badge--neutral' }, [caseItem.court]) : null,
        caseItem.judge ? el('span', { class: 'badge badge--neutral' }, [caseItem.judge]) : null
      ].filter(Boolean)),
      caseItem.summary ? el('div', { class: 'mb-3' }, [
        el('h5', { class: 'font-medium mb-1' }, ['Summary']),
        el('p', { class: 'text-sm' }, [caseItem.summary])
      ]) : null,
      caseItem.content ? el('div', { class: 'mb-3' }, [
        el('h5', { class: 'font-medium mb-1' }, ['Full Text']),
        el('div', { class: 'text-sm', style: 'white-space:pre-wrap;line-height:1.8;max-height:300px;overflow-y:auto;' }, [caseItem.content])
      ]) : null,
      caseItem.tags ? el('div', { class: 'flex flex-wrap gap-1' }, 
        caseItem.tags.map((tag) => el('span', { class: 'badge badge--neutral' }, [tag]))
      ) : null
    ]));

    // Chat button
    const chatBtn = qs('#case-modal-chat-btn');
    chatBtn.href = `chat.html?q=${encodeURIComponent(`Tell me more about the case ${caseItem.title || ''} under ${caseItem.actName || 'Indian cyber law'}`)}`;

    modal.classList.add('is-open');
  }

  function closeCaseModal() {
    qs('#case-modal-backdrop').classList.remove('is-open');
  }

  document.addEventListener('DOMContentLoaded', init);
})();