/**
 * compliance.js
 * Compliance checklist generation and management.
 * Uses /compliance endpoints.
 */
(function () {
  'use strict';

  const { qs, el, formatDate } = window.Utils;
  let currentChecklist = null;

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    bindListView();
    await loadStats();
    await loadList();
  }

 async function loadStats() {
  const grid = qs('#compliance-stat-cards');
  if (!grid) return;
  grid.innerHTML = '';
  
  // Define stat cards as objects with proper structure
  const statDefs = [
    { key: 'total', label: 'Total Checklists', icon: 'fa-solid fa-list-check' },
    { key: 'completed', label: 'Completed', icon: 'fa-solid fa-check-circle' },
    { key: 'inProgress', label: 'In Progress', icon: 'fa-solid fa-spinner' }
  ];

  // Create skeleton stat cards
  statDefs.forEach((d) => {
    const card = el('div', { class: 'stat-card' }, [
      el('div', { class: 'stat-card__top' }, [
        el('span', { class: 'stat-card__label' }, [d.label]),
        el('div', { class: 'stat-card__icon' }, [
          el('i', { class: d.icon })
        ])
      ]),
      el('div', { class: 'stat-card__value' }, ['—'])
    ]);
    grid.appendChild(card);
  });

  try {
    const result = await window.Api.compliance.list({ limit: 100 });
    let items = extractArray(result.data);

    const total = items.length;
    const completed = items.filter(c => c.metadata?.completionPercentage === 100).length;
    const inProgress = items.filter(c => c.metadata?.completionPercentage > 0 && c.metadata?.completionPercentage < 100).length;

    // Clear and rebuild with actual data
    grid.innerHTML = '';
    
    const statData = [
      { key: 'total', label: 'Total Checklists', icon: 'fa-solid fa-list-check', value: total },
      { key: 'completed', label: 'Completed', icon: 'fa-solid fa-check-circle', value: completed },
      { key: 'inProgress', label: 'In Progress', icon: 'fa-solid fa-spinner', value: inProgress }
    ];

    statData.forEach((d) => {
      const card = el('div', { class: 'stat-card' }, [
        el('div', { class: 'stat-card__top' }, [
          el('span', { class: 'stat-card__label' }, [d.label]),
          el('div', { class: 'stat-card__icon' }, [
            el('i', { class: d.icon })
          ])
        ]),
        el('div', { class: 'stat-card__value' }, [String(d.value)])
      ]);
      grid.appendChild(card);
    });
  } catch (err) {
    console.error('Error loading stats:', err);
    // Keep the skeleton with dashes
  }
}

  function bindListView() {
    qs('#new-compliance-btn').addEventListener('click', () => openGenerateModal());
    qs('#generate-modal-close').addEventListener('click', closeGenerateModal);
    qs('#generate-modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'generate-modal-backdrop') closeGenerateModal();
    });

    qs('#generate-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const orgType = qs('#generate-org-type').value;
      const orgName = qs('#generate-org-name').value.trim();
      const industry = qs('#generate-industry').value.trim();
      const employees = parseInt(qs('#generate-employees').value) || undefined;

      if (!orgType || !orgName) return;

      const btn = qs('#generate-submit-btn');
      btn.classList.add('is-loading');
      btn.disabled = true;

      try {
        const result = await window.Api.compliance.generate({
          organizationType: orgType,
          organizationName: orgName,
          industry: industry || undefined,
          employeeCount: employees
        });
        closeGenerateModal();
        window.Toast.success('Checklist generated');
        await loadStats();
        await loadList();
        if (result.data && result.data._id) {
          openDetail(result.data._id);
        }
      } catch (err) {
        window.Toast.error('Could not generate checklist', err.message);
      } finally {
        btn.classList.remove('is-loading');
        btn.disabled = false;
      }
    });

    qs('#back-to-list-btn').addEventListener('click', () => {
      currentChecklist = null;
      qs('#compliance-detail-view').classList.add('hidden');
      qs('#compliance-list-view').classList.remove('hidden');
    });

    // Add item modal
    qs('#add-item-modal-close').addEventListener('click', () => {
      qs('#add-item-modal-backdrop').classList.remove('is-open');
    });
    qs('#add-item-modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'add-item-modal-backdrop') {
        qs('#add-item-modal-backdrop').classList.remove('is-open');
      }
    });

    qs('#add-item-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentChecklist) return;

      const category = qs('#add-item-category').value.trim();
      const description = qs('#add-item-description').value.trim();
      const legalReference = qs('#add-item-legal-ref').value.trim();
      const priority = qs('#add-item-priority').value;

      if (!category || !description) return;

      const btn = qs('#add-item-submit-btn');
      btn.classList.add('is-loading');
      btn.disabled = true;

      try {
        await window.Api.compliance.addItem(currentChecklist._id, {
          category,
          description,
          legalReference: legalReference || undefined,
          priority
        });
        qs('#add-item-modal-backdrop').classList.remove('is-open');
        window.Toast.success('Item added');
        openDetail(currentChecklist._id);
      } catch (err) {
        window.Toast.error('Could not add item', err.message);
      } finally {
        btn.classList.remove('is-loading');
        btn.disabled = false;
      }
    });
  }

  function openGenerateModal() {
    qs('#generate-org-name').value = '';
    qs('#generate-org-type').value = '';
    qs('#generate-industry').value = '';
    qs('#generate-employees').value = '';
    qs('#generate-modal-backdrop').classList.add('is-open');
  }

  function closeGenerateModal() {
    qs('#generate-modal-backdrop').classList.remove('is-open');
  }

  /**
   * Safely extract an array from API response
   */
  function extractArray(data) {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (data.data && Array.isArray(data.data)) return data.data;
    if (data.items && Array.isArray(data.items)) return data.items;
    if (data.results && Array.isArray(data.results)) return data.results;
    if (data.checklists && Array.isArray(data.checklists)) return data.checklists;
    if (data.documents && Array.isArray(data.documents)) return data.documents;
    if (typeof data === 'object' && !Array.isArray(data)) {
      const values = Object.values(data);
      if (values.every(v => typeof v === 'object')) return values;
    }
    return [];
  }

  /**
   * Format legal reference for display
   */
  function formatLegalReference(ref) {
    if (!ref) return 'N/A';
    if (typeof ref === 'string') return ref;
    if (typeof ref === 'object') {
      const parts = [];
      if (ref.actName) parts.push(ref.actName);
      if (ref.section) parts.push(`Sec. ${ref.section}`);
      if (ref.rule) parts.push(`Rule ${ref.rule}`);
      if (ref.description && parts.length === 0) parts.push(ref.description);
      return parts.length > 0 ? parts.join(' · ') : 'N/A';
    }
    return 'N/A';
  }

  async function loadList() {
    const grid = qs('#compliance-grid');
    grid.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      grid.appendChild(el('div', { class: 'card' }, [
        el('div', { class: 'skeleton', style: 'width:70%;height:14px;margin-bottom:10px;' }),
        el('div', { class: 'skeleton', style: 'width:100%;height:40px;' })
      ]));
    }

    try {
      const result = await window.Api.compliance.list({ limit: 50 });
      let items = extractArray(result.data);

      grid.innerHTML = '';

      if (!items || items.length === 0) {
        grid.appendChild(el('div', { class: 'empty-state', style: 'grid-column:1/-1; padding:64px 24px;' }, [
          el('i', { class: 'fa-solid fa-list-check empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No checklists yet']),
          el('div', { class: 'empty-state__message' }, ['Generate your first compliance checklist from a template.'])
        ]));
        return;
      }

      items.forEach((c) => {
        const pct = c.metadata?.completionPercentage || 0;
        const totalItems = c.metadata?.totalItems || (c.items ? c.items.length : 0);
        const card = el('div', { class: 'card' }, [
          el('div', { class: 'flex justify-between items-start mb-2' }, [
            el('h3', { style: 'font-size:15px;' }, [c.title || 'Untitled Checklist']),
            el('span', { class: 'badge badge--neutral' }, [`${pct}%`])
          ]),
          el('div', { class: 'text-sm text-secondary mb-2' }, [c.organizationName || '']),
          el('div', { class: 'w-full bg-border rounded-full h-2 mb-2' }, [
            el('div', { class: 'bg-accent rounded-full h-2 transition-all', style: `width:${Math.min(pct, 100)}%;` })
          ]),
          el('div', { class: 'flex justify-between items-center text-xs text-tertiary' }, [
            el('span', {}, [`${totalItems} items`]),
            el('span', {}, [formatDate(c.updatedAt, 'relative')])
          ]),
          el('div', { class: 'flex gap-2 mt-4' }, [
            el('button', { type: 'button', class: 'btn btn--outline btn--sm btn--block', onClick: () => openDetail(c._id) }, ['Open']),
            el('button', { type: 'button', class: 'btn btn--icon btn--sm btn--danger-outline', onClick: () => removeChecklist(c._id) }, [el('i', { class: 'fa-solid fa-trash' })])
          ])
        ]);
        grid.appendChild(card);
      });
    } catch (err) {
      console.error('Error loading checklists:', err);
      grid.innerHTML = '';
      grid.appendChild(el('div', { class: 'empty-state', style: 'grid-column:1/-1;' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Could not load checklists']),
        el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
      ]));
    }
  }

  async function removeChecklist(id) {
    const confirmed = await window.confirmAction({
      title: 'Delete this checklist?',
      text: 'This cannot be undone.',
      confirmText: 'Delete'
    });
    if (!confirmed) return;

    try {
      await window.Api.compliance.delete(id);
      window.Toast.success('Checklist deleted');
      await loadStats();
      await loadList();
    } catch (err) {
      window.Toast.error('Could not delete', err.message);
    }
  }

async function openDetail(id) {
  qs('#compliance-list-view').classList.add('hidden');
  qs('#compliance-detail-view').classList.remove('hidden');
  qs('#compliance-detail-body').innerHTML = '';
  qs('#compliance-detail-body').appendChild(el('div', { class: 'page-loader' }, [el('div', { class: 'spinner' }), 'Loading checklist…']));

  try {
    const result = await window.Api.compliance.get(id);
    currentChecklist = result.data;
    
    if (currentChecklist) {
      // Ensure all items have proper status values
      if (currentChecklist.items && Array.isArray(currentChecklist.items)) {
        currentChecklist.items = currentChecklist.items.map(item => ({
          ...item,
          status: item.status || 'pending'
        }));
      }
      renderDetail();
    } else {
      throw new Error('No data returned');
    }
  } catch (err) {
    console.error('Error loading detail:', err);
    qs('#compliance-detail-body').innerHTML = '';
    qs('#compliance-detail-body').appendChild(el('div', { class: 'empty-state' }, [
      el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
      el('div', { class: 'empty-state__title' }, ['Could not load checklist']),
      el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
    ]));
  }
}

  function renderDetail() {
    const c = currentChecklist;
    if (!c) return;

    qs('#compliance-detail-title').textContent = c.title || 'Untitled Checklist';
    qs('#compliance-detail-org').textContent = c.organizationName || '';

    qs('#detail-industry').textContent = c.industry || 'General';
    qs('#detail-employees').textContent = c.employeeCount ? `${c.employeeCount} employees` : '';

    const pct = c.metadata?.completionPercentage || 0;
    qs('#completion-badge').textContent = `${Math.round(pct)}% complete`;

    qs('#compliance-export-btn').onclick = () => exportChecklist(c._id);
    qs('#compliance-delete-btn').onclick = () => removeChecklist(c._id).then(() => {
      qs('#back-to-list-btn').click();
    });
    qs('#add-item-btn').onclick = () => {
      qs('#add-item-category').value = '';
      qs('#add-item-description').value = '';
      qs('#add-item-legal-ref').value = '';
      qs('#add-item-priority').value = 'medium';
      qs('#add-item-modal-backdrop').classList.add('is-open');
    };

    const body = qs('#compliance-detail-body');
    body.innerHTML = '';

    let items = c.items || [];
    if (!Array.isArray(items)) {
      items = [];
    }

    if (items.length === 0) {
      body.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-list-check empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['No items yet']),
        el('div', { class: 'empty-state__message' }, ['Add your first compliance item using the button above.'])
      ]));
      return;
    }

    // Group by category
    const grouped = {};
    items.forEach((item) => {
      const cat = item.category || 'Uncategorized';
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(item);
    });

    Object.entries(grouped).forEach(([category, catItems]) => {
      body.appendChild(el('h4', { class: 'font-semibold mb-3 mt-4 text-accent' }, [category.replace('-', ' ').toUpperCase()]));
      catItems.forEach((item) => body.appendChild(renderItem(item)));
    });
  }

function renderItem(item) {
  // Status configuration with proper display labels
  const statusConfig = {
    'pending': { label: 'Pending', color: 'neutral' },
    'in-progress': { label: 'In Progress', color: 'warning' },
    'completed': { label: 'Completed', color: 'success' },
    'verified': { label: 'Verified', color: 'accent' },
    'not-applicable': { label: 'Not Applicable', color: 'neutral' }
  };

  // Get current status - default to 'pending' if undefined
  const currentStatus = item.status || 'pending';
  const statusInfo = statusConfig[currentStatus] || statusConfig['pending'];

  const itemId = item.itemId || item._id || `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Create a container for the badge that can be updated
  const badgeContainer = el('span', { 
    class: `badge badge--${statusInfo.color}`,
    'data-item-id': itemId
  }, [statusInfo.label]);

  // Create status select with proper capitalization
  const statusSelect = el('select', { class: 'form-control', style: 'height:30px;font-size:12px;width:auto;' }, [
    el('option', { value: 'pending', selected: currentStatus === 'pending' }, ['Pending']),
    el('option', { value: 'in-progress', selected: currentStatus === 'in-progress' }, ['In Progress']),
    el('option', { value: 'completed', selected: currentStatus === 'completed' }, ['Completed']),
    el('option', { value: 'verified', selected: currentStatus === 'verified' }, ['Verified']),
    el('option', { value: 'not-applicable', selected: currentStatus === 'not-applicable' }, ['Not Applicable'])
  ]);

  // Handle status change
  statusSelect.addEventListener('change', async function() {
    const newStatus = this.value;
    const oldBadge = badgeContainer.textContent;
    const oldColor = badgeContainer.className;

    try {
      // Update the badge immediately for better UX
      const newStatusInfo = statusConfig[newStatus] || statusConfig['pending'];
      badgeContainer.textContent = newStatusInfo.label;
      badgeContainer.className = `badge badge--${newStatusInfo.color}`;
      
      // Save to server
      await window.Api.compliance.updateItem(currentChecklist._id, itemId, newStatus);
      window.Toast.success('Status updated to ' + newStatusInfo.label);
      
      // Reload the checklist to get fresh data
      await openDetail(currentChecklist._id);
    } catch (err) {
      // Revert on error
      badgeContainer.textContent = oldBadge;
      badgeContainer.className = oldColor;
      window.Toast.error('Could not update status', err.message);
    }
  });

  // Format the legal reference properly
  const legalRef = formatLegalReference(item.legalReference);

  // Priority configuration with proper capitalization
  const priorityConfig = {
    'critical': { label: 'Critical', color: 'danger' },
    'high': { label: 'High', color: 'warning' },
    'medium': { label: 'Medium', color: 'neutral' },
    'low': { label: 'Low', color: 'neutral' }
  };
  const priorityInfo = priorityConfig[item.priority] || priorityConfig['medium'];

  // Format category with proper capitalization
  const categoryLabel = item.category 
    ? item.category.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
    : 'Uncategorized';

  // Build the reference display
  const referenceDisplay = el('div', { class: 'citation mt-1' }, [
    el('span', { class: 'citation__act text-xs', style: 'color:var(--color-text-secondary);' }, ['Reference: ']),
    el('span', { class: 'citation__act', style: 'font-size:12px;' }, [legalRef])
  ]);

  return el('div', { class: 'card mb-3' }, [
    el('div', { class: 'flex justify-between items-start gap-3' }, [
      el('div', { style: 'flex:1;' }, [
        el('div', { class: 'flex items-center gap-2 mb-1 flex-wrap' }, [
          badgeContainer,
          item.priority ? el('span', { class: `badge badge--${priorityInfo.color}` }, [priorityInfo.label]) : null,
          item.category ? el('span', { class: 'badge badge--neutral' }, [categoryLabel]) : null
        ]),
        el('p', { class: 'text-sm font-medium' }, [item.description || 'No description']),
        referenceDisplay
      ]),
      el('div', { class: 'flex gap-2 flex-shrink-0' }, [
        statusSelect,
        el('button', { 
          type: 'button', 
          class: 'btn btn--icon btn--sm btn--danger-outline', 
          onClick: () => removeItem(itemId) 
        }, [el('i', { class: 'fa-solid fa-trash' })])
      ])
    ])
  ]);
}
  async function removeItem(itemId) {
    const confirmed = await window.confirmAction({
      title: 'Remove this item?',
      confirmText: 'Remove'
    });
    if (!confirmed) return;

    try {
      await window.Api.compliance.removeItem(currentChecklist._id, itemId);
      window.Toast.success('Item removed');
      openDetail(currentChecklist._id);
    } catch (err) {
      window.Toast.error('Could not remove', err.message);
    }
  }

  async function exportChecklist(id) {
    try {
      const response = await window.Api.compliance.export(id, 'markdown');
      const text = await response.text();
      window.Utils.downloadBlob(text, `compliance_${id}.md`, 'text/markdown');
    } catch (err) {
      window.Toast.error('Export failed', err.message);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();