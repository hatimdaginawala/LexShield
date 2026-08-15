/**
 * incidents.js
 * Incident management list view with stats, filters, and pagination.
 * Uses /incidents endpoints.
 */
(function () {
  'use strict';

  const { qs, el, formatDate, debounce } = window.Utils;
  const state = { page: 1, limit: 12, filters: {} };
  let currentStats = null;

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    bindEvents();
    await loadStats();
    await loadIncidents();

    const q = window.Utils.getParam('q');
    if (q) {
      qs('#incident-search').value = q;
      state.filters.search = q;
      await loadIncidents();
    }
  }

  // ============================================
  // Stats
  // ============================================

  async function loadStats() {
    const grid = qs('#incident-stat-cards');
    if (!grid) return;
    grid.innerHTML = '';

    const statDefs = [
      { key: 'total', label: 'Total Incidents', icon: 'fa-solid fa-list' },
      { key: 'open', label: 'Open Incidents', icon: 'fa-solid fa-circle-exclamation' },
      { key: 'critical', label: 'Critical', icon: 'fa-solid fa-bolt' },
      { key: 'high', label: 'High Severity', icon: 'fa-solid fa-flag' }
    ];

    statDefs.forEach((d) => {
      const card = el('div', { class: 'stat-card' }, [
        el('div', { class: 'stat-card__top' }, [
          el('span', { class: 'stat-card__label' }, [d.label]),
          el('div', { class: 'stat-card__icon' }, [el('i', { class: d.icon })])
        ]),
        el('div', { class: 'stat-card__value' }, ['—'])
      ]);
      grid.appendChild(card);
    });

    try {
      const result = await window.Api.incidents.getStats();
      const data = result.data || {};
      currentStats = data;

      grid.innerHTML = '';
      const values = {
        total: data.total || 0,
        open: data.open || 0,
        critical: data.bySeverity?.critical || 0,
        high: data.bySeverity?.high || 0
      };

      statDefs.forEach((d) => {
        const card = el('div', { class: 'stat-card' }, [
          el('div', { class: 'stat-card__top' }, [
            el('span', { class: 'stat-card__label' }, [d.label]),
            el('div', { class: 'stat-card__icon' }, [el('i', { class: d.icon })])
          ]),
          el('div', { class: 'stat-card__value' }, [String(values[d.key] || 0)])
        ]);
        grid.appendChild(card);
      });
    } catch (err) {
      console.error('Error loading stats:', err);
    }
  }

  // ============================================
  // Incident List
  // ============================================

  async function loadIncidents() {
    const grid = qs('#incident-grid');
    grid.innerHTML = '';
    for (let i = 0; i < 6; i++) {
      grid.appendChild(el('div', { class: 'card' }, [
        el('div', { class: 'skeleton', style: 'width:60%;height:14px;margin-bottom:10px;' }),
        el('div', { class: 'skeleton', style: 'width:30%;height:10px;margin-bottom:12px;' }),
        el('div', { class: 'skeleton', style: 'width:100%;height:60px;' })
      ]));
    }

    try {
      const params = {
        page: state.page,
        limit: state.limit,
        ...state.filters
      };

      Object.keys(params).forEach(k => {
        if (!params[k]) delete params[k];
      });

      const result = await window.Api.incidents.list(params);
      
      // Debug: log the response
      console.log('API Response:', result);
      
      // Extract incidents from the response
      let incidents = [];
      let pagination = {};
      
      if (result.data) {
        // If data has incidents property
        if (result.data.incidents && Array.isArray(result.data.incidents)) {
          incidents = result.data.incidents;
          pagination = result.data.pagination || {};
        } 
        // If data is directly an array
        else if (Array.isArray(result.data)) {
          incidents = result.data;
          pagination = result.pagination || {};
        }
        // If data is nested deeper
        else if (result.data.data && Array.isArray(result.data.data)) {
          incidents = result.data.data;
          pagination = result.data.pagination || {};
        }
      }
      
      console.log('Extracted incidents:', incidents);
      console.log('Pagination:', pagination);

      renderIncidents(incidents);
      renderPagination(pagination);
    } catch (err) {
      console.error('Error loading incidents:', err);
      grid.innerHTML = '';
      grid.appendChild(el('div', { class: 'empty-state', style: 'grid-column:1/-1;' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Could not load incidents']),
        el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
      ]));
    }
  }

function renderIncidents(incidents) {
  const grid = qs('#incident-grid');
  grid.innerHTML = '';

  if (!incidents || incidents.length === 0) {
    grid.appendChild(el('div', { class: 'empty-state', style: 'grid-column:1/-1; padding:64px 24px;' }, [
      el('i', { class: 'fa-regular fa-circle-exclamation empty-state__icon' }),
      el('div', { class: 'empty-state__title' }, ['No incidents found']),
      el('div', { class: 'empty-state__message' }, [
        state.filters.search ? 'Try adjusting your search or filters.' : 'Report your first incident to get started.'
      ])
    ]));
    return;
  }

  incidents.forEach((incident) => {
    const severityColor = {
      critical: 'danger',
      high: 'warning',
      medium: 'neutral',
      low: 'neutral'
    }[incident.severity] || 'neutral';

    const statusColor = {
      open: 'neutral',
      under_investigation: 'warning',
      legal_analysis: 'accent',
      compliance_review: 'accent',
      resolved: 'success',
      closed: 'neutral',
      archived: 'neutral'
    }[incident.status] || 'neutral';

    const typeLabel = incident.incidentType?.replace(/_/g, ' ') || 'Unknown';
    const caseId = incident.caseId || 'N/A';
    const title = incident.title || 'Untitled Incident';
    const description = incident.description?.slice(0, 120) || '';
    const evidenceCount = incident.evidenceCount || 0;
    const createdAt = formatDate(incident.createdAt);

    // Build the card using el() with proper children arrays
    const card = el('div', { class: 'card', style: 'cursor:pointer;' }, [
      el('div', { class: 'flex justify-between items-start mb-2 gap-2' }, [
        el('div', { class: 'flex-1 min-w-0' }, [
          el('div', { class: 'flex items-center gap-2 flex-wrap' }, [
            el('span', { class: 'badge badge--' + severityColor }, [incident.severity || 'medium']),
            el('span', { class: 'badge badge--' + statusColor }, [incident.status || 'open']),
            el('span', { class: 'text-xs text-tertiary font-mono' }, [caseId])
          ]),
          el('h3', { class: 'font-semibold text-base mt-1 truncate' }, [title])
        ]),
        el('span', { class: 'text-xs text-tertiary flex-shrink-0' }, [createdAt])
      ]),
      el('p', { class: 'text-sm text-secondary', style: 'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;' }, [description || 'No description']),
      el('div', { class: 'flex justify-between items-center mt-3 pt-2', style: 'border-top:1px solid var(--color-border);' }, [
        el('div', { class: 'flex items-center gap-3 text-xs text-tertiary' }, [
          el('span', {}, [el('i', { class: 'fa-regular fa-folder' }), ' ', typeLabel]),
          el('span', {}, [el('i', { class: 'fa-regular fa-file-shield' }), ' ', String(evidenceCount), ' evidence'])
        ]),
        el('a', { href: 'incident-detail.html?id=' + incident._id, class: 'btn btn--outline btn--sm' }, ['View'])
      ])
    ]);

    // Add click event to navigate to detail page
    card.addEventListener('click', function(e) {
      // Don't navigate if clicked on the link
      if (e.target.closest('a')) return;
      window.location.href = 'incident-detail.html?id=' + incident._id;
    });

    grid.appendChild(card);
  });
}

  function renderPagination(pagination) {
    const container = qs('#incident-pagination');
    if (!container) return;

    if (!pagination || pagination.totalPages <= 1) {
      container.innerHTML = '';
      if (pagination?.total) {
        container.appendChild(el('span', { class: 'text-xs text-secondary' }, [`${pagination.total} incident${pagination.total === 1 ? '' : 's'}`]));
      }
      return;
    }

    window.Utils.renderPagination(container, {
      page: pagination.page || 1,
      totalPages: pagination.totalPages || 1,
      total: pagination.total,
      onChange: (p) => {
        state.page = p;
        loadIncidents();
      }
    });
  }

  // ============================================
  // Event Binding
  // ============================================

  function bindEvents() {
    qs('#new-incident-btn').addEventListener('click', () => openNewIncidentModal());
    qs('#new-incident-modal-close').addEventListener('click', closeNewIncidentModal);
    qs('#new-incident-modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'new-incident-modal-backdrop') closeNewIncidentModal();
    });

    qs('#new-incident-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await createIncident();
    });

    const filterFields = ['#incident-search', '#filter-status', '#filter-severity', '#filter-type'];
    filterFields.forEach((selector) => {
      const el = qs(selector);
      if (el) {
        el.addEventListener('change', () => applyFilters());
        if (el.tagName === 'INPUT') {
          el.addEventListener('input', debounce(() => applyFilters(), 400));
        }
      }
    });

    qs('#clear-filters-btn').addEventListener('click', () => {
      qs('#incident-search').value = '';
      qs('#filter-status').value = '';
      qs('#filter-severity').value = '';
      qs('#filter-type').value = '';
      state.filters = {};
      state.page = 1;
      loadIncidents();
    });
  }

  function applyFilters() {
    state.filters = {
      search: qs('#incident-search').value.trim() || undefined,
      status: qs('#filter-status').value || undefined,
      severity: qs('#filter-severity').value || undefined,
      incidentType: qs('#filter-type').value || undefined
    };
    Object.keys(state.filters).forEach(k => {
      if (!state.filters[k]) delete state.filters[k];
    });
    state.page = 1;
    loadIncidents();
  }

  // ============================================
  // New Incident Modal
  // ============================================

  function openNewIncidentModal() {
    qs('#incident-title').value = '';
    qs('#incident-type').value = '';
    qs('#incident-description').value = '';
    
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0];
    qs('#incident-date').value = formattedDate;
    qs('#discovered-date').value = formattedDate;
    
    qs('#incident-severity').value = 'medium';
    qs('#org-name').value = '';
    qs('#org-industry').value = '';
    qs('#incident-tags').value = '';
    
    document.querySelectorAll('.form-error').forEach(el => {
      el.textContent = '';
      el.classList.remove('is-visible');
    });
    document.querySelectorAll('.form-control.is-invalid').forEach(el => {
      el.classList.remove('is-invalid');
    });
    
    qs('#new-incident-modal-backdrop').classList.add('is-open');
  }

  function closeNewIncidentModal() {
    qs('#new-incident-modal-backdrop').classList.remove('is-open');
  }

  // ============================================
  // Create Incident
  // ============================================

  async function createIncident() {
    const title = qs('#incident-title').value.trim();
    const type = qs('#incident-type').value;
    const description = qs('#incident-description').value.trim();
    const incidentDate = qs('#incident-date').value;
    const discoveredDate = qs('#discovered-date').value;
    const severity = qs('#incident-severity').value;
    const orgName = qs('#org-name').value.trim();
    const orgIndustry = qs('#org-industry').value.trim();
    const tags = qs('#incident-tags').value.split(',').map(t => t.trim()).filter(Boolean);

    document.querySelectorAll('.form-error').forEach(el => {
      el.textContent = '';
      el.classList.remove('is-visible');
    });
    document.querySelectorAll('.form-control.is-invalid').forEach(el => {
      el.classList.remove('is-invalid');
    });

    let hasError = false;
    if (!title) {
      showFieldError('incident-title', 'Title is required');
      hasError = true;
    }
    if (!type) {
      showFieldError('incident-type', 'Incident type is required');
      hasError = true;
    }
    if (!description) {
      showFieldError('incident-description', 'Description is required');
      hasError = true;
    }
    if (!incidentDate) {
      showFieldError('incident-date', 'Incident date is required');
      hasError = true;
    }
    if (!discoveredDate) {
      showFieldError('discovered-date', 'Discovery date is required');
      hasError = true;
    }

    if (hasError) {
      window.Toast.warning('Please fix the highlighted fields');
      return;
    }

    const btn = qs('#incident-submit-btn');
    btn.classList.add('is-loading');
    btn.disabled = true;

    try {
      const incidentDateObj = new Date(incidentDate + 'T00:00:00.000Z');
      const discoveredDateObj = new Date(discoveredDate + 'T00:00:00.000Z');

      const payload = {
        title,
        incidentType: type,
        description,
        incidentDate: incidentDateObj.toISOString(),
        discoveredDate: discoveredDateObj.toISOString(),
        severity: severity || 'medium'
      };

      if (tags.length > 0) {
        payload.tags = tags;
      }

      if (orgName || orgIndustry) {
        let orgString = '';
        if (orgName) orgString += orgName;
        if (orgIndustry) orgString += orgString ? ` (${orgIndustry})` : orgIndustry;
        payload.organization = orgString;
      }

      console.log('Sending payload:', JSON.stringify(payload, null, 2));

      const result = await window.Api.incidents.create(payload);
      closeNewIncidentModal();
      window.Toast.success('Incident created', `Case ID: ${result.data?.caseId || ''}`);
      await loadStats();
      await loadIncidents();
    } catch (err) {
      console.error('Create incident error:', err);
      
      if (err.statusCode === 422 && err.errors) {
        err.errors.forEach((error) => {
          const fieldMap = {
            'title': 'incident-title',
            'incidentType': 'incident-type',
            'description': 'incident-description',
            'incidentDate': 'incident-date',
            'discoveredDate': 'discovered-date',
            'severity': 'incident-severity'
          };
          const fieldId = fieldMap[error.field];
          if (fieldId) {
            showFieldError(fieldId, error.message);
          } else {
            window.Toast.error(error.field, error.message);
          }
        });
        window.Toast.warning('Please fix the highlighted fields');
      } else if (err.message) {
        window.Toast.error('Could not create incident', err.message);
      } else {
        window.Toast.error('Could not create incident', 'Please check your input and try again.');
      }
    } finally {
      btn.classList.remove('is-loading');
      btn.disabled = false;
    }
  }

  // ============================================
  // Helper Functions
  // ============================================

  function showFieldError(fieldId, message) {
    const input = document.getElementById(fieldId);
    if (!input) return;
    
    input.classList.add('is-invalid');
    input.classList.remove('is-valid');
    
    const group = input.closest('.form-group');
    if (group) {
      const errorEl = group.querySelector('.form-error');
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.add('is-visible');
      }
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();