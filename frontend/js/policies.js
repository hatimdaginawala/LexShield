/**
 * policies.js
 * All endpoints here are real (policyController -> policyService -> Policy model).
 * Single page with two views: list and detail, toggled in JS rather than
 * separate pages, since a policy detail is really just a filtered view of
 * the same list resource.
 */
(function () {
  'use strict';

  const { qs, el, formatDate } = window.Utils;
  let templates = [];
  let currentPolicy = null;

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;
    window.Sidebar.init(user);
    window.Navbar.init(user);

    bindListView();
    await loadTemplates();
    await loadList();
  }

  async function loadTemplates() {
    try {
      const result = await window.Api.policies.getTemplates();
      templates = result.data || [];
      const select = qs('#generate-template-select');
      select.innerHTML = '<option value="">Select a policy type…</option>';
      templates.forEach((t) => select.appendChild(el('option', { value: t.type }, [`${t.title} (${t.sectionsCount} sections)`])));
    } catch (err) {
      window.Toast.error('Could not load templates', err.message);
    }
  }

  function bindListView() {
    qs('#new-policy-btn').addEventListener('click', () => openGenerateModal());
    qs('#generate-modal-close').addEventListener('click', closeGenerateModal);
    qs('#generate-modal-backdrop').addEventListener('click', (e) => { if (e.target.id === 'generate-modal-backdrop') closeGenerateModal(); });

    qs('#generate-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const type = qs('#generate-template-select').value;
      const organizationName = qs('#generate-org-name').value.trim();
      if (!type || !organizationName) return;

      const btn = qs('#generate-submit-btn');
      btn.classList.add('is-loading');
      btn.disabled = true;
      try {
        const result = await window.Api.policies.generate({ type, organizationName });
        closeGenerateModal();
        window.Toast.success('Policy generated');
        await loadList();
        openDetail(result.data._id);
      } catch (err) {
        window.Toast.error('Could not generate policy', err.message);
      } finally {
        btn.classList.remove('is-loading');
        btn.disabled = false;
      }
    });

    qs('#back-to-list-btn').addEventListener('click', () => {
      currentPolicy = null;
      qs('#policy-detail-view').classList.add('hidden');
      qs('#policy-list-view').classList.remove('hidden');
    });
  }

  function openGenerateModal() {
    qs('#generate-org-name').value = '';
    qs('#generate-template-select').value = '';
    qs('#generate-modal-backdrop').classList.add('is-open');
  }
  function closeGenerateModal() {
    qs('#generate-modal-backdrop').classList.remove('is-open');
  }

  async function loadList() {
    const grid = qs('#policy-grid');
    grid.innerHTML = '';
    for (let i = 0; i < 3; i++) grid.appendChild(el('div', { class: 'card' }, [el('div', { class: 'skeleton', style: 'width:70%;height:14px;margin-bottom:10px;' }), el('div', { class: 'skeleton', style: 'width:100%;height:40px;' })]));

    try {
      const result = await window.Api.policies.list({ limit: 50 });
      const policies = (result.data && result.data.policies) || [];
      grid.innerHTML = '';

      if (policies.length === 0) {
        grid.appendChild(el('div', { class: 'empty-state', style: 'grid-column:1/-1; padding:64px 24px;' }, [
          el('i', { class: 'fa-solid fa-file-shield empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No policies yet']),
          el('div', { class: 'empty-state__message' }, ['Generate your first policy from a template to get started.'])
        ]));
        return;
      }

      policies.forEach((p) => {
        const card = el('div', { class: 'card' }, [
          el('div', { class: 'flex justify-between items-start mb-2 gap-2' }, [
            el('h3', { style: 'font-size:15px;' }, [p.title]),
            el('span', { class: `badge badge--${statusColor(p.status)}` }, [p.status])
          ]),
          el('div', { class: 'text-sm text-secondary mb-3' }, [p.organizationName]),
          el('div', { class: 'flex justify-between items-center text-xs text-tertiary' }, [
            el('span', {}, [`${p.sections?.length ?? 0} sections`]),
            el('span', {}, [formatDate(p.updatedAt, 'relative')])
          ]),
          el('div', { class: 'flex gap-2 mt-4' }, [
            el('button', { type: 'button', class: 'btn btn--outline btn--sm btn--block', onClick: () => openDetail(p._id) }, ['Open']),
            el('button', { type: 'button', class: 'btn btn--icon btn--sm btn--danger-outline', onClick: () => removePolicy(p._id) }, [el('i', { class: 'fa-solid fa-trash' })])
          ])
        ]);
        grid.appendChild(card);
      });
    } catch (err) {
      grid.innerHTML = '';
      grid.appendChild(el('div', { class: 'empty-state', style: 'grid-column:1/-1;' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Could not load policies']),
        el('div', { class: 'empty-state__message' }, [err.message || ''])
      ]));
    }
  }

  function statusColor(status) {
    return { draft: 'neutral', review: 'warning', approved: 'accent', published: 'success', archived: 'neutral' }[status] || 'neutral';
  }

  async function removePolicy(id) {
    const confirmed = await window.confirmAction({ title: 'Delete this policy?', text: 'This cannot be undone.', confirmText: 'Delete' });
    if (!confirmed) return;
    try {
      await window.Api.policies.delete(id);
      window.Toast.success('Policy deleted');
      await loadList();
    } catch (err) {
      window.Toast.error('Could not delete', err.message);
    }
  }

  async function openDetail(id) {
    qs('#policy-list-view').classList.add('hidden');
    qs('#policy-detail-view').classList.remove('hidden');
    qs('#policy-detail-body').innerHTML = '';
    qs('#policy-detail-body').appendChild(el('div', { class: 'page-loader' }, [el('div', { class: 'spinner' }), 'Loading policy…']));

    try {
      const result = await window.Api.policies.get(id);
      currentPolicy = result.data;
      renderDetail();
    } catch (err) {
      qs('#policy-detail-body').innerHTML = '';
      qs('#policy-detail-body').appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Could not load policy']),
        el('div', { class: 'empty-state__message' }, [err.message || ''])
      ]));
    }
  }

  function renderDetail() {
    const p = currentPolicy;
    qs('#policy-detail-title').textContent = p.title;
    qs('#policy-detail-org').textContent = `${p.organizationName} · v${p.version}`;

    const statusSelect = qs('#policy-status-select');
    statusSelect.value = p.status;
    statusSelect.onchange = async () => {
      try {
        await window.Api.policies.update(p._id, { status: statusSelect.value });
        window.Toast.success('Status updated');
      } catch (err) {
        window.Toast.error('Could not update status', err.message);
      }
    };

    qs('#policy-export-md-btn').onclick = () => exportPolicy(p._id, 'markdown');
    qs('#policy-export-json-btn').onclick = () => exportPolicy(p._id, 'json');
    qs('#policy-delete-btn').onclick = () => removePolicy(p._id).then(() => qs('#back-to-list-btn').click());

    const body = qs('#policy-detail-body');
    body.innerHTML = '';
    (p.sections || []).forEach((section, index) => body.appendChild(renderSection(section, index)));

    body.appendChild(el('button', { type: 'button', class: 'btn btn--outline', onClick: addSection }, [el('i', { class: 'fa-solid fa-plus' }), ' Add section']));
  }

  function renderSection(section, index) {
    const contentArea = el('textarea', { class: 'form-control hidden', rows: '6' }, []);
    contentArea.value = section.content;
    const contentDisplay = el('div', { class: 'text-sm', style: 'white-space:pre-wrap; line-height:1.7;' }, [section.content]);

    const editBtn = el('button', { type: 'button', class: 'btn btn--ghost btn--sm' }, [el('i', { class: 'fa-solid fa-pen' }), ' Edit']);
    const saveBtn = el('button', { type: 'button', class: 'btn btn--primary btn--sm hidden' }, ['Save']);
    const removeBtn = el('button', { type: 'button', class: 'btn btn--icon btn--sm btn--danger-outline' }, [el('i', { class: 'fa-solid fa-trash' })]);

    editBtn.addEventListener('click', () => {
      contentDisplay.classList.add('hidden');
      contentArea.classList.remove('hidden');
      editBtn.classList.add('hidden');
      saveBtn.classList.remove('hidden');
    });

    saveBtn.addEventListener('click', async () => {
      try {
        await window.Api.policies.updateSection(currentPolicy._id, index, { content: contentArea.value });
        contentDisplay.textContent = contentArea.value;
        contentDisplay.classList.remove('hidden');
        contentArea.classList.add('hidden');
        saveBtn.classList.add('hidden');
        editBtn.classList.remove('hidden');
        window.Toast.success('Section saved');
      } catch (err) {
        window.Toast.error('Could not save section', err.message);
      }
    });

    removeBtn.addEventListener('click', async () => {
      const confirmed = await window.confirmAction({ title: 'Remove this section?', confirmText: 'Remove' });
      if (!confirmed) return;
      try {
        await window.Api.policies.removeSection(currentPolicy._id, index);
        window.Toast.success('Section removed');
        openDetail(currentPolicy._id);
      } catch (err) {
        window.Toast.error('Could not remove section', err.message);
      }
    });

    const refs = (section.legalReferences || []).map((ref) => el('span', { class: 'citation', style: 'margin-right:10px;' }, [
      el('span', { class: 'citation__act' }, [ref.actName]), ref.section ? el('span', { class: 'citation__section' }, [` Sec. ${ref.section}`]) : null
    ].filter(Boolean)));

    return el('div', { class: 'card mb-4' }, [
      el('div', { class: 'flex justify-between items-start mb-3' }, [
        el('h3', { style: 'font-size:14px;' }, [`${index + 1}. ${section.title}`]),
        el('div', { class: 'flex gap-2' }, [editBtn, saveBtn, removeBtn])
      ]),
      contentDisplay, contentArea,
      refs.length ? el('div', { class: 'mt-3 pt-3', style: 'border-top:1px solid var(--color-border);' }, refs) : null
    ].filter(Boolean));
  }

  async function addSection() {
    if (!window.Swal) return;
    const { value: formValues } = await Swal.fire({
      title: 'Add section',
      html: '<input id="swal-title" class="swal2-input" placeholder="Section title">' +
            '<textarea id="swal-content" class="swal2-textarea" placeholder="Section content"></textarea>',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: '#0F766E',
      preConfirm: () => ({
        title: document.getElementById('swal-title').value.trim(),
        content: document.getElementById('swal-content').value.trim()
      })
    });
    if (!formValues || !formValues.title || !formValues.content) return;

    try {
      await window.Api.policies.addSection(currentPolicy._id, formValues);
      window.Toast.success('Section added');
      openDetail(currentPolicy._id);
    } catch (err) {
      window.Toast.error('Could not add section', err.message);
    }
  }

  async function exportPolicy(id, format) {
    try {
      const response = await window.Api.policies.export(id, format);
      const text = await response.text();
      window.Utils.downloadBlob(text, `policy_${id}.${format === 'json' ? 'json' : 'md'}`, format === 'json' ? 'application/json' : 'text/markdown');
    } catch (err) {
      window.Toast.error('Export failed', err.message);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();