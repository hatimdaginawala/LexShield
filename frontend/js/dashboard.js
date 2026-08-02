/**
 * dashboard.js
 * Data sources (all confirmed against real service code, not assumed):
 *   GET /chats/stats          -> { totalChats, totalMessages, lastChatAt }
 *   GET /documents/statistics -> { total, indexed, unindexed, byType:{}, byAct:{} }
 *   GET /chats?limit=5        -> { chats: [...], pagination }
 *   GET /documents?limit=5    -> [...] (array directly, paginated envelope)
 *   GET /bookmarks            -> still a stub (data:null) — bookmark count
 *                                shows "—" until bookmarkController is implemented.
 *
 * ⚠ chatService.getStats() currently always returns zeros due to a missing
 * `require('mongoose')` in that file — see the note in api.js. This page
 * will render 0 conversations until that's fixed backend-side; it's not
 * a frontend bug.
 *
 * Every section renders independently via Promise.allSettled — one failing
 * or null source never blocks the rest of the page.
 */
(function () {
  'use strict';

  const { qs, el, formatDate } = window.Utils;
  let charts = { byType: null, byAct: null };

  function themeColor(varName) {
    return getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  }

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    renderStatSkeletons();
    renderListSkeletons();

    const [chatStats, docStats, bookmarks, recentChats, recentDocs] = await Promise.allSettled([
      window.Api.chats.getStats(),
      window.Api.documents.getStatistics(),
      window.Api.bookmarks.list({ limit: 1 }),
      window.Api.chats.list({ limit: 5 }),
      window.Api.documents.list({ limit: 5 })
    ]);

    const chatData = unwrap(chatStats);
    const docData = unwrap(docStats);

    renderStatCards({ chatData, docData, bookmarkData: unwrap(bookmarks) });
    renderTypeChart(docData);
    renderActChart(docData);
    renderRecentActivity(unwrap(recentChats));
    renderRecentUploads(unwrap(recentDocs));

    window.addEventListener('themechange', () => {
      renderTypeChart(docData);
      renderActChart(docData);
    });
  }

  function unwrap(settledResult) {
    if (settledResult.status !== 'fulfilled') return null;
    return settledResult.value && settledResult.value.data !== undefined ? settledResult.value.data : null;
  }

  // ---------------------------------------------------------------------
  // Stat cards
  // ---------------------------------------------------------------------

  const STAT_DEFS = [
    { key: 'total', label: 'Total Documents', icon: 'fa-solid fa-file-pdf' },
    { key: 'indexed', label: 'Indexed Documents', icon: 'fa-solid fa-database' },
    { key: 'totalChats', label: 'Total Conversations', icon: 'fa-solid fa-comments' },
    { key: 'totalBookmarks', label: 'Bookmarks', icon: 'fa-solid fa-bookmark' }
  ];

  function renderStatSkeletons() {
    const grid = qs('#stat-cards');
    if (!grid) return;
    grid.innerHTML = '';
    STAT_DEFS.forEach((def) => {
      grid.appendChild(el('div', { class: 'stat-card' }, [
        el('div', { class: 'stat-card__top' }, [
          el('span', { class: 'stat-card__label' }, [def.label]),
          el('div', { class: 'stat-card__icon' }, [el('i', { class: def.icon })])
        ]),
        el('div', { class: 'skeleton stat-card__skeleton-value' })
      ]));
    });
  }

  function renderStatCards({ chatData, docData, bookmarkData }) {
    const grid = qs('#stat-cards');
    if (!grid) return;

    const values = {
      total: docData?.total,
      indexed: docData?.indexed,
      totalChats: chatData?.totalChats,
      totalBookmarks: bookmarkData?.pagination?.total ?? bookmarkData?.total
    };

    grid.innerHTML = '';
    STAT_DEFS.forEach((def) => {
      const raw = values[def.key];
      const hasValue = raw !== undefined && raw !== null;
      const display = hasValue ? Number(raw).toLocaleString('en-IN') : '—';

      const children = [
        el('div', { class: 'stat-card__top' }, [
          el('span', { class: 'stat-card__label' }, [def.label]),
          el('div', { class: 'stat-card__icon' }, [el('i', { class: def.icon })])
        ]),
        el('div', { class: 'stat-card__value' }, [display])
      ];

      if (def.key === 'indexed' && docData && typeof docData.unindexed === 'number') {
        children.push(el('div', { class: 'stat-card__trend stat-card__trend--flat' }, [
          `${docData.unindexed.toLocaleString('en-IN')} pending`
        ]));
      }
      if (def.key === 'totalBookmarks' && !hasValue) {
        children.push(el('div', { class: 'stat-card__trend stat-card__trend--flat' }, ['Coming soon']));
      }

      grid.appendChild(el('div', { class: 'stat-card' }, children));
    });
  }

  // ---------------------------------------------------------------------
  // Charts — Chart.js, built from byType / byAct plain objects
  // ---------------------------------------------------------------------

  function objectToSortedEntries(obj, limit) {
    if (!obj || typeof obj !== 'object') return [];
    return Object.entries(obj)
      .filter(([key]) => !!key && key !== 'null' && key !== 'undefined')
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit || 8);
  }

  function renderTypeChart(docData) {
    const canvas = qs('#chart-by-type');
    const emptyState = qs('#chart-by-type-empty');
    if (!canvas) return;

    const entries = objectToSortedEntries(docData?.byType, 8);
    if (entries.length === 0) {
      canvas.classList.add('hidden');
      emptyState.classList.remove('hidden');
      return;
    }
    canvas.classList.remove('hidden');
    emptyState.classList.add('hidden');

    if (charts.byType) charts.byType.destroy();
    charts.byType = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: entries.map(([type]) => type),
        datasets: [{
          data: entries.map(([, count]) => count),
          backgroundColor: chartPalette(entries.length),
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'right',
            labels: { color: themeColor('--color-text-secondary'), font: { size: 11 }, boxWidth: 10, padding: 12 }
          }
        }
      }
    });
  }

  function renderActChart(docData) {
    const canvas = qs('#chart-by-act');
    const emptyState = qs('#chart-by-act-empty');
    if (!canvas) return;

    const entries = objectToSortedEntries(docData?.byAct, 6);
    if (entries.length === 0) {
      canvas.classList.add('hidden');
      emptyState.classList.remove('hidden');
      return;
    }
    canvas.classList.remove('hidden');
    emptyState.classList.add('hidden');

    if (charts.byAct) charts.byAct.destroy();
    charts.byAct = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: entries.map(([act]) => act),
        datasets: [{
          data: entries.map(([, count]) => count),
          backgroundColor: themeColor('--color-accent'),
          borderRadius: 4,
          maxBarThickness: 22
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: themeColor('--color-border') }, ticks: { color: themeColor('--color-text-secondary'), font: { size: 11 } }, beginAtZero: true },
          y: { grid: { display: false }, ticks: { color: themeColor('--color-text-secondary'), font: { size: 11 } } }
        }
      }
    });
  }

  function chartPalette(count) {
    const base = [
      themeColor('--color-accent'),
      themeColor('--color-primary'),
      themeColor('--color-warning'),
      themeColor('--color-success'),
      themeColor('--color-danger'),
      '#94A3B8', '#0EA5E9', '#A855F7'
    ];
    return Array.from({ length: count }, (_, i) => base[i % base.length]);
  }

  // ---------------------------------------------------------------------
  // Recent activity / uploads
  // ---------------------------------------------------------------------

  function renderListSkeletons() {
    [['#recent-activity-list', 3], ['#recent-uploads-list', 3]].forEach(([sel, count]) => {
      const container = qs(sel);
      if (!container) return;
      container.innerHTML = '';
      for (let i = 0; i < count; i++) {
        container.appendChild(el('div', { class: 'list-row' }, [
          el('div', { class: 'skeleton', style: 'width:32px;height:32px;border-radius:6px;' }),
          el('div', { style: 'flex:1' }, [
            el('div', { class: 'skeleton', style: 'width:60%;height:12px;margin-bottom:6px;' }),
            el('div', { class: 'skeleton', style: 'width:35%;height:10px;' })
          ])
        ]));
      }
    });
  }

  function renderRecentActivity(chatListData) {
    const container = qs('#recent-activity-list');
    if (!container) return;
    // GET /chats -> data: { chats: [...], pagination }
    const chats = chatListData?.chats;

    if (!Array.isArray(chats) || chats.length === 0) {
      container.innerHTML = '';
      container.appendChild(emptyRow('fa-regular fa-comment-dots', 'No conversations yet', 'Start a chat to see recent activity here.'));
      return;
    }

    container.innerHTML = '';
    chats.forEach((chat) => {
      container.appendChild(el('a', { href: `chat.html?id=${chat._id || ''}`, class: 'list-row' }, [
        el('div', { class: 'list-row__icon' }, [el('i', { class: 'fa-solid fa-comments' })]),
        el('div', { class: 'list-row__body' }, [
          el('div', { class: 'list-row__title truncate' }, [chat.title || 'Untitled conversation']),
          el('div', { class: 'list-row__meta' }, [`${chat.metadata?.totalMessages ?? 0} messages`])
        ]),
        el('div', { class: 'list-row__time' }, [formatDate(chat.updatedAt, 'relative')])
      ]));
    });
  }

  function renderRecentUploads(docListData) {
    const container = qs('#recent-uploads-list');
    if (!container) return;
    // GET /documents -> data is the array directly (ApiResponse.paginated)
    const docs = Array.isArray(docListData) ? docListData : null;

    if (!docs || docs.length === 0) {
      container.innerHTML = '';
      container.appendChild(emptyRow('fa-regular fa-file', 'No documents yet', 'Uploaded Acts and Rules will appear here.'));
      return;
    }

    container.innerHTML = '';
    docs.forEach((doc) => {
      container.appendChild(el('div', { class: 'list-row' }, [
        el('div', { class: 'list-row__icon' }, [el('i', { class: 'fa-solid fa-file-pdf' })]),
        el('div', { class: 'list-row__body' }, [
          el('div', { class: 'list-row__title truncate' }, [doc.documentName || doc.title || 'Untitled document']),
          el('div', { class: 'list-row__meta citation' }, [
            el('span', { class: 'citation__act' }, [doc.actName || doc.documentType || '']),
            doc.section ? ` · Sec ${doc.section}` : ''
          ])
        ]),
        el('div', { class: 'list-row__time' }, [formatDate(doc.createdAt, 'relative')])
      ]));
    });
  }

  function emptyRow(icon, title, message) {
    return el('div', { class: 'empty-state', style: 'padding:32px 20px;' }, [
      el('i', { class: `${icon} empty-state__icon` }),
      el('div', { class: 'empty-state__title' }, [title]),
      el('div', { class: 'empty-state__message' }, [message])
    ]);
  }

  document.addEventListener('DOMContentLoaded', init);
})();