/**
 * dashboard.js
 * Pulls from the two REAL data sources currently in the backend
 * (GET /chats/stats, GET /documents/statistics — both backed by real
 * services) plus GET /bookmarks (currently a stub returning data:null).
 * Every section degrades independently: if one source fails or returns
 * null, that section shows its own empty state rather than blocking
 * the rest of the page.
 */
(function () {
  'use strict';

  const { qs, el, formatDate, formatBytes, escapeHtml } = window.Utils;
  let charts = { daily: null, acts: null };

  function themeColor(varName) {
    return getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  }

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    renderStatSkeletons();
    renderChartSkeletons();
    renderListSkeletons();

    const [chatStats, docStats, bookmarks, recentChats, recentDocs] = await Promise.allSettled([
      window.Api.chats.getStats(),
      window.Api.documents.getStatistics(),
      window.Api.bookmarks.list({ limit: 1 }),
      window.Api.chats.list({ limit: 5 }),
      window.Api.documents.list({ limit: 5 })
    ]);

    renderStatCards({
      chatStats: unwrap(chatStats),
      docStats: unwrap(docStats),
      bookmarks: unwrap(bookmarks)
    });

    renderDailyChatChart(unwrap(chatStats));
    renderPopularActsChart(unwrap(docStats));

    renderRecentActivity(unwrap(recentChats));
    renderRecentUploads(unwrap(recentDocs));

    window.addEventListener('themechange', () => {
      renderDailyChatChart(unwrap(chatStats));
      renderPopularActsChart(unwrap(docStats));
    });
  }

  function unwrap(settledResult) {
    if (settledResult.status !== 'fulfilled') return null;
    return settledResult.value && settledResult.value.data ? settledResult.value.data : null;
  }

  // ---------------------------------------------------------------------
  // Stat cards
  // ---------------------------------------------------------------------

  const STAT_DEFS = [
    { key: 'totalDocuments', label: 'Total Documents', icon: 'fa-solid fa-file-pdf' },
    { key: 'indexedDocuments', label: 'Indexed Documents', icon: 'fa-solid fa-database' },
    { key: 'totalChats', label: 'Total Conversations', icon: 'fa-solid fa-comments' },
    { key: 'totalBookmarks', label: 'Bookmarks', icon: 'fa-solid fa-bookmark' },
    { key: 'storageUsedBytes', label: 'Storage Used', icon: 'fa-solid fa-server', isBytes: true }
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

  function renderStatCards({ chatStats, docStats, bookmarks }) {
    const grid = qs('#stat-cards');
    if (!grid) return;

    const values = {
      totalDocuments: docStats?.totalDocuments,
      indexedDocuments: docStats?.indexedDocuments,
      totalChats: chatStats?.totalChats,
      totalBookmarks: bookmarks?.pagination?.total ?? bookmarks?.total,
      storageUsedBytes: docStats?.storageUsedBytes
    };

    grid.innerHTML = '';
    STAT_DEFS.forEach((def) => {
      const raw = values[def.key];
      const hasValue = raw !== undefined && raw !== null;
      const display = hasValue ? (def.isBytes ? formatBytes(raw) : Number(raw).toLocaleString('en-IN')) : '—';

      grid.appendChild(el('div', { class: 'stat-card' }, [
        el('div', { class: 'stat-card__top' }, [
          el('span', { class: 'stat-card__label' }, [def.label]),
          el('div', { class: 'stat-card__icon' }, [el('i', { class: def.icon })])
        ]),
        el('div', { class: 'stat-card__value' }, [display])
      ]));
    });
  }

  // ---------------------------------------------------------------------
  // Charts
  // ---------------------------------------------------------------------

  function renderChartSkeletons() {
    ['#chart-daily-chats', '#chart-popular-acts'].forEach((sel) => {
      const body = qs(sel)?.closest('.chart-card')?.querySelector('.chart-card__body');
      // canvas already in markup; nothing to skeleton beyond the card border itself
    });
  }

  function renderDailyChatChart(chatStats) {
    const canvas = qs('#chart-daily-chats');
    const emptyState = qs('#chart-daily-chats-empty');
    if (!canvas) return;

    const points = chatStats?.dailyActivity;
    if (!Array.isArray(points) || points.length === 0) {
      canvas.classList.add('hidden');
      emptyState.classList.remove('hidden');
      return;
    }
    canvas.classList.remove('hidden');
    emptyState.classList.add('hidden');

    if (charts.daily) charts.daily.destroy();
    charts.daily = new Chart(canvas, {
      type: 'line',
      data: {
        labels: points.map((p) => formatDate(p.date)),
        datasets: [{
          label: 'Conversations',
          data: points.map((p) => p.count),
          borderColor: themeColor('--color-accent'),
          backgroundColor: themeColor('--color-accent-soft'),
          tension: 0.35,
          fill: true,
          pointRadius: 0
        }]
      },
      options: chartBaseOptions()
    });
  }

  function renderPopularActsChart(docStats) {
    const canvas = qs('#chart-popular-acts');
    const emptyState = qs('#chart-popular-acts-empty');
    if (!canvas) return;

    const bars = docStats?.byAct;
    if (!Array.isArray(bars) || bars.length === 0) {
      canvas.classList.add('hidden');
      emptyState.classList.remove('hidden');
      return;
    }
    canvas.classList.remove('hidden');
    emptyState.classList.add('hidden');

    const top = [...bars].sort((a, b) => b.count - a.count).slice(0, 6);

    if (charts.acts) charts.acts.destroy();
    charts.acts = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: top.map((a) => a.actName),
        datasets: [{
          label: 'Documents',
          data: top.map((a) => a.count),
          backgroundColor: themeColor('--color-primary'),
          borderRadius: 4,
          maxBarThickness: 22
        }]
      },
      options: { ...chartBaseOptions(), indexAxis: 'y' }
    });
  }

  function chartBaseOptions() {
    const gridColor = themeColor('--color-border');
    const textColor = themeColor('--color-text-secondary');
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 } } },
        y: { grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 } }, beginAtZero: true }
      }
    };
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

  function renderRecentActivity(data) {
    const container = qs('#recent-activity-list');
    if (!container) return;
    const chats = data?.items || data?.chats || (Array.isArray(data) ? data : null);

    if (!chats || chats.length === 0) {
      container.innerHTML = '';
      container.appendChild(emptyRow('fa-regular fa-comment-dots', 'No conversations yet', 'Start a chat to see recent activity here.'));
      return;
    }

    container.innerHTML = '';
    chats.forEach((chat) => {
      container.appendChild(el('a', { href: `chat.html?id=${chat._id || chat.id || ''}`, class: 'list-row' }, [
        el('div', { class: 'list-row__icon' }, [el('i', { class: 'fa-solid fa-comments' })]),
        el('div', { class: 'list-row__body' }, [
          el('div', { class: 'list-row__title truncate' }, [chat.title || 'Untitled conversation']),
          el('div', { class: 'list-row__meta' }, [`${chat.metadata?.totalMessages ?? chat.messageCount ?? 0} messages`])
        ]),
        el('div', { class: 'list-row__time' }, [formatDate(chat.updatedAt || chat.metadata?.lastMessageAt, 'relative')])
      ]));
    });
  }

  function renderRecentUploads(data) {
    const container = qs('#recent-uploads-list');
    if (!container) return;
    const docs = data?.items || (Array.isArray(data) ? data : null);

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