/**
 * documents.js
 * ⚠ POST /documents/ingest takes { filePath } — a path to a JSON knowledge-base
 * file already on the SERVER's disk (documentController.ingestKnowledgeBase
 * reads it with fs.readFileSync). There is no working multipart PDF upload
 * endpoint yet, so this page is honest about that: it's an "ingest a file
 * path on the server" tool, not a drag-and-drop uploader.
 * DELETE /documents/:documentId uses the `documentId` string field, not the
 * Mongo `_id`.
 */
(function () {
  'use strict';

  const { qs, el, debounce, formatDate } = window.Utils;
  const state = { page: 1, limit: 20, q: '', documentType: '', actName: '' };

  async function init() {
    const user = window.Auth.guard('admin');
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    bindToolbar();
    bindIngestPanel();

    await Promise.all([loadStats(), loadFilterOptions()]);
    await loadTable();
  }

  async function loadStats() {
    const grid = qs('#doc-stat-cards');
    grid.innerHTML = '';
    const defs = [
      { key: 'total', label: 'Total Documents', icon: 'fa-solid fa-file-pdf' },
      { key: 'indexed', label: 'Indexed', icon: 'fa-solid fa-database' },
      { key: 'unindexed', label: 'Pending Index', icon: 'fa-solid fa-hourglass-half' }
    ];
    defs.forEach((d) => grid.appendChild(el('div', { class: 'stat-card' }, [
      el('div', { class: 'stat-card__top' }, [el('span', { class: 'stat-card__label' }, [d.label]), el('div', { class: 'stat-card__icon' }, [el('i', { class: d.icon })])]),
      el('div', { class: 'skeleton stat-card__skeleton-value' })
    ])));

    try {
      const result = await window.Api.documents.getStatistics();
      const data = result.data || {};
      grid.innerHTML = '';
      defs.forEach((d) => grid.appendChild(el('div', { class: 'stat-card' }, [
        el('div', { class: 'stat-card__top' }, [el('span', { class: 'stat-card__label' }, [d.label]), el('div', { class: 'stat-card__icon' }, [el('i', { class: d.icon })])]),
        el('div', { class: 'stat-card__value' }, [data[d.key] !== undefined ? Number(data[d.key]).toLocaleString('en-IN') : '—'])
      ])));
    } catch (err) {
      window.Toast.error('Could not load document statistics', err.message);
    }
  }

  async function loadFilterOptions() {
    try {
      const [typesRes, actsRes] = await Promise.all([window.Api.documents.getTypes(), window.Api.documents.getActs()]);
      const typeSelect = qs('#filter-type');
      (typesRes.data || []).forEach((t) => typeSelect.appendChild(el('option', { value: t }, [t])));
      const actSelect = qs('#filter-act');
      (actsRes.data || []).forEach((a) => actSelect.appendChild(el('option', { value: a }, [a])));
    } catch (err) { /* filters are non-critical */ }
  }

  function bindToolbar() {
    qs('#doc-search-input').addEventListener('input', debounce((e) => {
      state.q = e.target.value.trim();
      state.page = 1;
      loadTable();
    }, 350));

    qs('#filter-type').addEventListener('change', (e) => { state.documentType = e.target.value; state.page = 1; loadTable(); });
    qs('#filter-act').addEventListener('change', (e) => { state.actName = e.target.value; state.page = 1; loadTable(); });

    qs('#rebuild-index-btn').addEventListener('click', async () => {
      const confirmed = await window.confirmAction({
        title: 'Rebuild the vector index?',
        text: 'This re-embeds and re-indexes the knowledge base. It may take a while depending on size.',
        confirmText: 'Rebuild',
        danger: false
      });
      if (!confirmed) return;
      try {
        await window.Api.admin.rebuildIndex();
        window.Toast.success('Rebuild started', 'This runs in the background on the server.');
      } catch (err) {
        window.Toast.error('Could not start rebuild', err.message);
      }
    });
  }

  function bindIngestPanel() {
    qs('#ingest-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const filePath = qs('#ingest-filepath').value.trim();
      if (!filePath) return;

      const btn = qs('#ingest-submit-btn');
      btn.classList.add('is-loading');
      btn.disabled = true;
      try {
        const result = await window.Api.documents.ingest(filePath);
        const data = result.data || {};
        window.Toast.success('Ingestion complete', `${data.indexed || 0} document(s) indexed.`);
        qs('#ingest-filepath').value = '';
        await Promise.all([loadStats(), loadTable()]);
      } catch (err) {
        window.Toast.error('Ingestion failed', err.message);
      } finally {
        btn.classList.remove('is-loading');
        btn.disabled = false;
      }
    });
  }

  async function loadTable() {
    const tbody = qs('#doc-table-body');
    tbody.innerHTML = '';
    tbody.appendChild(el('tr', {}, [el('td', { colspan: '6' }, [
      el('div', { class: 'page-loader', style: 'min-height:120px;' }, [el('div', { class: 'spinner' }), 'Loading documents…'])
    ])]));

    try {
      const result = await window.Api.documents.list({
        page: state.page, limit: state.limit, q: state.q || undefined,
        documentType: state.documentType || undefined, actName: state.actName || undefined
      });
      const docs = Array.isArray(result.data) ? result.data : [];
      renderRows(docs);
      window.Utils.renderPagination(qs('#doc-pagination'), {
        page: result.pagination?.page || 1,
        totalPages: result.pagination?.totalPages || 1,
        total: result.pagination?.total,
        onChange: (p) => { state.page = p; loadTable(); }
      });
    } catch (err) {
      tbody.innerHTML = '';
      tbody.appendChild(el('tr', {}, [el('td', { colspan: '6' }, [
        el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['Could not load documents']),
          el('div', { class: 'empty-state__message' }, [err.message || ''])
        ])
      ])]));
    }
  }

  function renderRows(docs) {
    const tbody = qs('#doc-table-body');
    tbody.innerHTML = '';

    if (docs.length === 0) {
      tbody.appendChild(el('tr', {}, [el('td', { colspan: '6' }, [
        el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-folder-open empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No documents found']),
          el('div', { class: 'empty-state__message' }, ['Try adjusting your filters, or ingest a knowledge base file below.'])
        ])
      ])]));
      return;
    }

    docs.forEach((doc) => {
      const row = el('tr', {}, [
        el('td', {}, [
          el('div', { class: 'font-medium truncate', style: 'max-width:260px;' }, [doc.documentName || doc.title || '—']),
          doc.section ? el('div', { class: 'citation text-xs text-tertiary' }, [`Sec. ${doc.section}`]) : null
        ].filter(Boolean)),
        el('td', {}, [el('span', { class: 'citation__act' }, [doc.actName || '—'])]),
        el('td', {}, [el('span', { class: 'badge badge--neutral' }, [doc.documentType || '—'])]),
        el('td', {}, [doc.isIndexed
          ? el('span', { class: 'badge badge--success' }, [el('span', { class: 'badge-dot' }), 'Indexed'])
          : el('span', { class: 'badge badge--warning' }, [el('span', { class: 'badge-dot' }), 'Pending'])]),
        el('td', { class: 'text-xs text-secondary' }, [formatDate(doc.createdAt)]),
        el('td', {}, [el('div', { class: 'data-table__actions' }, [
          el('button', { type: 'button', class: 'btn btn--icon btn--sm btn--danger-outline', title: 'Delete', onClick: () => deleteDoc(doc.documentId) }, [el('i', { class: 'fa-solid fa-trash' })])
        ])])
      ]);
      tbody.appendChild(row);
    });
  }

  async function deleteDoc(documentId) {
    const confirmed = await window.confirmAction({ title: 'Delete this document?', text: 'This removes it from the knowledge base.', confirmText: 'Delete' });
    if (!confirmed) return;
    try {
      await window.Api.documents.delete(documentId);
      window.Toast.success('Document deleted');
      await Promise.all([loadStats(), loadTable()]);
    } catch (err) {
      window.Toast.error('Could not delete', err.message);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();