
/**
 * Case Law module
 * Uses the dedicated /caselaws API.
 */
(function () {
  'use strict';

  const { qs, el } = window.Utils;

  const state = {
    page: 1,
    limit: 10,
    query: '',
    actName: '',
    requestId: 0
  };

  const $ = (selector) => document.querySelector(selector);

  function text(value, fallback = '') {
    if (value === null || value === undefined || value === '') return fallback;
    if (typeof value === 'string' || typeof value === 'number') return String(value);
    return fallback;
  }

  function formatDate(value) {
    if (!value) return 'Date not available';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return text(value);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  function humanize(value) {
    return text(value)
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function normalizePerson(person) {
    if (!person) return '';

    if (typeof person === 'string' || typeof person === 'number') {
      return String(person);
    }

    if (typeof person === 'object') {
      return (
        person.name ||
        person.fullName ||
        person.judgeName ||
        person.displayName ||
        person.title ||
        person.designation ||
        person.value ||
        ''
      );
    }

    return '';
  }

  function normalizeList(value, formatter = text) {
    if (!value) return [];

    const items = Array.isArray(value) ? value : [value];

    return items
      .map((item) => formatter(item))
      .map((item) => String(item || '').trim())
      .filter(Boolean);
  }

  function appendText(parent, tag, className, value) {
    if (value === null || value === undefined || value === '') return null;

    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = String(value);
    parent.appendChild(node);
    return node;
  }

  function appendBadge(parent, value, variant = '') {
    if (!value) return;

    const badge = document.createElement('span');
    badge.className = `case-badge ${variant}`.trim();
    badge.textContent = value;
    parent.appendChild(badge);
  }

  function appendSection(parent, heading, content, options = {}) {
    if (
      content === null ||
      content === undefined ||
      content === '' ||
      (Array.isArray(content) && content.length === 0)
    ) {
      return;
    }

    const section = document.createElement('section');
    section.className = 'case-detail-section';

    const title = document.createElement('h3');
    title.className = 'case-detail-section__title';
    title.textContent = heading;
    section.appendChild(title);

    if (options.list) {
      const list = document.createElement('ul');
      list.className = 'case-detail-list';

      normalizeList(content, options.formatter || text).forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item;
        list.appendChild(li);
      });

      section.appendChild(list);
    } else if (options.people) {
      const people = normalizeList(content, normalizePerson);

      if (!people.length) return;

      const list = document.createElement('div');
      list.className = 'case-people-list';

      people.forEach((person) => {
        const chip = document.createElement('span');
        chip.className = 'case-person-chip';

        const icon = document.createElement('i');
        icon.className = 'fa-solid fa-user-tie';

        const name = document.createElement('span');
        name.textContent = person;

        chip.append(icon, name);
        list.appendChild(chip);
      });

      section.appendChild(list);
    } else {
      const paragraph = document.createElement('p');
      paragraph.className = 'case-detail-section__content';
      paragraph.textContent = String(content);
      section.appendChild(paragraph);
    }

    parent.appendChild(section);
  }

  function appendArguments(parent, args) {
    if (!args || typeof args !== 'object') return;

    const petitioner = args.petitioner;
    const respondent = args.respondent;

    if (!petitioner && !respondent) return;

    const section = document.createElement('section');
    section.className = 'case-detail-section';

    appendText(section, 'h3', 'case-detail-section__title', 'Arguments');

    const grid = document.createElement('div');
    grid.className = 'case-arguments-grid';

    [
      ['Petitioner', petitioner],
      ['Respondent', respondent]
    ].forEach(([heading, content]) => {
      if (!content) return;

      const card = document.createElement('div');
      card.className = 'case-argument-card';

      appendText(card, 'h4', '', heading);
      appendText(card, 'p', '', content);

      grid.appendChild(card);
    });

    section.appendChild(grid);
    parent.appendChild(section);
  }

  function extractPayload(response) {
    const data = response?.data ?? response;

    let cases = [];

    if (Array.isArray(data)) {
      cases = data;
    } else if (Array.isArray(data?.cases)) {
      cases = data.cases;
    } else if (Array.isArray(data?.results)) {
      cases = data.results;
    } else if (Array.isArray(data?.documents)) {
      cases = data.documents;
    }

    const pagination =
      response?.pagination ||
      data?.pagination ||
      response?.data?.pagination ||
      {};

    return { cases, pagination };
  }

  function getCaseIdentifier(caseData) {
    return caseData?._id || caseData?.id || caseData?.caseId;
  }

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    bindEvents();
    await loadCases();
  }

  function bindEvents() {
    const form = $('#caselaw-search-form');
    const input = $('#caselaw-query');

    form?.addEventListener('submit', (event) => {
      event.preventDefault();

      state.query = input.value.trim();
      state.actName = '';
      state.page = 1;

      loadCases();
    });

    document.querySelectorAll('#act-browse-list [data-act]').forEach((button) => {
      button.addEventListener('click', () => {
        state.actName = button.dataset.act || '';
        state.query = '';
        state.page = 1;

        if (input) input.value = '';

        document.querySelectorAll('#act-browse-list [data-act]').forEach((item) => {
          item.classList.toggle('is-active', item === button);
        });

        loadCases();
      });
    });

    $('#case-modal-close')?.addEventListener('click', closeCaseModal);
    $('#case-modal-close-btn')?.addEventListener('click', closeCaseModal);

    $('#case-modal-backdrop')?.addEventListener('click', (event) => {
      if (event.target.id === 'case-modal-backdrop') {
        closeCaseModal();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeCaseModal();
    });
  }

  async function loadCases() {
    const requestId = ++state.requestId;
    const list = $('#caselaw-list');
    const count = $('#caselaw-count');

    if (!list || !count) return;

    list.innerHTML = '';
    count.textContent = 'Loading cases...';

    for (let i = 0; i < 3; i++) {
      const skeleton = document.createElement('div');
      skeleton.className = 'case-skeleton';
      skeleton.innerHTML = `
        <div class="case-skeleton__line"></div>
        <div class="case-skeleton__line short"></div>
        <div class="case-skeleton__line"></div>
      `;
      list.appendChild(skeleton);
    }

    try {
      const params = {
        page: state.page,
        limit: state.limit
      };

      if (state.query) params.q = state.query;

      const response = state.actName
        ? await window.Api.caseLaw.getByAct(state.actName)
        : await window.Api.caseLaw.search(params);

      if (requestId !== state.requestId) return;

      const result = extractPayload(response);
      renderCases(result.cases, result.pagination);
    } catch (error) {
      if (requestId !== state.requestId) return;

      list.innerHTML = '';
      count.textContent = 'Unable to load cases';

      const message = document.createElement('div');
      message.className = 'case-empty-state';
      appendText(message, 'h3', '', 'Could not load case laws');
      appendText(message, 'p', '', error.message || 'Please try again.');
      list.appendChild(message);
    }
  }

  function renderCases(cases, pagination = {}) {
    const list = $('#caselaw-list');
    const count = $('#caselaw-count');

    list.innerHTML = '';

    if (!cases.length) {
      count.textContent = '0 cases found';

      const empty = document.createElement('div');
      empty.className = 'case-empty-state';

      appendText(empty, 'h3', '', 'No judgments found');
      appendText(
        empty,
        'p',
        '',
        'Try another case name, citation, Act, section or keyword.'
      );

      list.appendChild(empty);
      $('#caselaw-pagination').innerHTML = '';
      return;
    }

    const total = pagination.total ?? cases.length;
    count.textContent = `${total} ${total === 1 ? 'case' : 'cases'} found`;

    cases.forEach((caseData) => {
      const card = document.createElement('article');
      card.className = 'case-result-card';
      card.tabIndex = 0;
      card.setAttribute('role', 'button');

      const header = document.createElement('div');
      header.className = 'case-result-card__header';

      const title = document.createElement('h3');
      title.textContent = caseData.title || 'Untitled Case';

      const importance = caseData.importance
        ? humanize(caseData.importance)
        : '';

      if (importance) {
        appendBadge(header, importance, 'case-badge--importance');
      }

      header.appendChild(title);
      card.appendChild(header);

      const meta = document.createElement('div');
      meta.className = 'case-result-card__meta';

      [
        caseData.court,
        caseData.citation,
        caseData.judgmentDate ? formatDate(caseData.judgmentDate) : ''
      ].filter(Boolean).forEach((value) => {
        appendText(meta, 'span', '', value);
      });

      card.appendChild(meta);

      const tags = document.createElement('div');
      tags.className = 'case-result-card__tags';

      if (caseData.actName) appendBadge(tags, caseData.actName);
      if (caseData.section) appendBadge(tags, `Section ${caseData.section}`);
      if (caseData.category) appendBadge(tags, humanize(caseData.category));

      if (tags.childElementCount) card.appendChild(tags);

      appendText(
        card,
        'p',
        'case-result-card__summary',
        caseData.summary || 'No summary is available for this judgment.'
      );

      const footer = document.createElement('div');
      footer.className = 'case-result-card__footer';

      appendText(footer, 'span', '', 'View judgment details');

      const arrow = document.createElement('i');
      arrow.className = 'fa-solid fa-arrow-right';
      footer.appendChild(arrow);

      card.appendChild(footer);

      const identifier = getCaseIdentifier(caseData);

      card.addEventListener('click', () => openCase(caseData));
      card.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openCase(caseData);
        }
      });

      card.dataset.caseId = identifier || '';
      list.appendChild(card);
    });

    renderPagination(pagination);
  }

  function renderPagination(pagination = {}) {
    const container = $('#caselaw-pagination');
    if (!container) return;

    container.innerHTML = '';

    const currentPage = Number(pagination.page || state.page || 1);
    const totalPages = Number(pagination.totalPages || 1);

    if (totalPages <= 1) return;

    const previous = document.createElement('button');
    previous.className = 'btn btn--outline btn--sm';
    previous.textContent = 'Previous';
    previous.disabled = currentPage <= 1;
    previous.addEventListener('click', () => {
      state.page = currentPage - 1;
      loadCases();
    });

    const next = document.createElement('button');
    next.className = 'btn btn--outline btn--sm';
    next.textContent = 'Next';
    next.disabled = currentPage >= totalPages;
    next.addEventListener('click', () => {
      state.page = currentPage + 1;
      loadCases();
    });

    const label = document.createElement('span');
    label.className = 'case-pagination-label';
    label.textContent = `Page ${currentPage} of ${totalPages}`;

    container.append(previous, label, next);
  }

  async function openCase(caseData) {
    const modal = $('#case-modal-backdrop');
    const body = $('#case-modal-body');
    const title = $('#case-modal-title');
    const citation = $('#case-modal-citation');

    const identifier = getCaseIdentifier(caseData);

    title.textContent = caseData.title || 'Case Details';
    citation.textContent = caseData.citation || '';
    body.innerHTML = '<div class="case-loading">Loading judgment details...</div>';

    modal.classList.add('is-open');
    document.body.classList.add('case-modal-open');

    const requestId = ++state.requestId;

    try {
      let fullCase = caseData;

      if (identifier) {
        const response = await window.Api.caseLaw.get(identifier);
        const data = response?.data ?? response;

        fullCase =
          data?.case ||
          data?.caseLaw ||
          data?.data ||
          data ||
          caseData;
      }

      // Ignore stale responses when another case was opened or the modal was closed.
      if (
        requestId !== state.requestId ||
        !modal.classList.contains('is-open')
      ) return;

      renderCaseDetails(fullCase);
    } catch (error) {
      body.innerHTML = '';

      const message = document.createElement('div');
      message.className = 'case-empty-state';
      appendText(message, 'h3', '', 'Unable to load full judgment');
      appendText(message, 'p', '', error.message);
      body.appendChild(message);
    }

    const chatButton = $('#case-modal-chat-btn');
    const caseTitle = fullCase.title || 'this case';

    chatButton.href =
      `chat.html?q=${encodeURIComponent(
        `Explain the judgment in ${caseTitle}. Summarise its facts, legal issues, reasoning, holding and implications.`
      )}`;
  }

  function renderCaseDetails(caseData) {
    const body = $('#case-modal-body');
    const title = $('#case-modal-title');
    const citation = $('#case-modal-citation');

    body.innerHTML = '';

    title.textContent = caseData.title || 'Case Details';
    citation.textContent = caseData.citation || '';

    // Overview / hero
    const hero = document.createElement('div');
    hero.className = 'case-detail-hero';

    const badges = document.createElement('div');
    badges.className = 'case-detail-badges';

    if (caseData.category) appendBadge(badges, humanize(caseData.category));
    if (caseData.importance) appendBadge(badges, humanize(caseData.importance), 'case-badge--importance');
    if (caseData.outcome) appendBadge(badges, humanize(caseData.outcome), 'case-badge--outcome');

    hero.appendChild(badges);

    const metaGrid = document.createElement('div');
    metaGrid.className = 'case-detail-meta-grid';

    const metaItems = [
      ['Court', caseData.court],
      ['Judgment date', formatDate(caseData.judgmentDate)],
      ['Jurisdiction', humanize(caseData.jurisdiction)],
      ['Bench', caseData.bench],
      ['Act', caseData.actName],
      ['Section', caseData.section ? `Section ${caseData.section}` : '']
    ];

    metaItems.forEach(([label, value]) => {
      if (!value || value === 'Date not available') return;

      const item = document.createElement('div');
      item.className = 'case-meta-item';

      appendText(item, 'span', 'case-meta-item__label', label);
      appendText(item, 'strong', 'case-meta-item__value', value);

      metaGrid.appendChild(item);
    });

    hero.appendChild(metaGrid);
    body.appendChild(hero);

    appendSection(body, 'Case Summary', caseData.summary);
    appendSection(body, 'Facts of the Case', caseData.facts);
    appendSection(body, 'Legal Issues', caseData.issues, { list: true });

    appendArguments(body, caseData.arguments || caseData.caseArguments);

    appendSection(body, 'Court’s Reasoning', caseData.reasoning);
    appendSection(body, 'Decision', caseData.decision);
    appendSection(body, 'Holding', caseData.holding);
    appendSection(body, 'Ratio Decidendi', caseData.ratio);
    appendSection(body, 'Obiter Dicta', caseData.obiter);

    appendSection(body, 'Legal Principles', caseData.legalPrinciples, { list: true });
    appendSection(body, 'Penalties / Directions', caseData.penalties, { list: true });

    appendSection(body, 'Judges', caseData.judges, {
      people: true,
      formatter: normalizePerson
    });

    appendSection(body, 'Precedent Cases', caseData.precedentCases, { list: true });
    appendSection(body, 'Subsequent Cases', caseData.subsequentCases, { list: true });

    appendSection(body, 'Related Acts', caseData.relatedActs, { list: true });
    appendSection(body, 'Related Sections', caseData.relatedSections, { list: true });
    appendSection(body, 'Keywords', caseData.keywords, { list: true });
    appendSection(body, 'Tags', caseData.tags, { list: true });

    if (caseData.fullText) {
      appendSection(body, 'Full Judgment Text', caseData.fullText);
    }

    if (caseData.source?.url) {
      const sourceSection = document.createElement('section');
      sourceSection.className = 'case-detail-section';

      appendText(sourceSection, 'h3', 'case-detail-section__title', 'Source');

      const link = document.createElement('a');
      link.className = 'case-source-link';
      link.href = caseData.source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = caseData.source.name || 'View original source';

      sourceSection.appendChild(link);
      body.appendChild(sourceSection);
    }

    if (!body.children.length) {
      appendText(body, 'p', 'case-detail-section__content', 'No additional details are available.');
    }
  }

  function closeCaseModal() {
    $('#case-modal-backdrop')?.classList.remove('is-open');
    document.body.classList.remove('case-modal-open');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
