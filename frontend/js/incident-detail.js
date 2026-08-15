/**
 * incident-detail.js
 * Detailed incident view with tabs: Overview, Evidence, Custody, Legal Analysis,
 * Risk Assessment, Compliance, Report.
 */
(function () {
  'use strict';

  const { qs, el, formatDate, formatBytes, downloadBlob } = window.Utils;
  let incidentId = null;
  let incidentData = null;
  let currentTab = 'overview';

  async function init() {
    const user = window.Auth.guard();
    if (!user) return;

    window.Sidebar.init(user);
    window.Navbar.init(user);

    incidentId = window.Utils.getParam('id');
    if (!incidentId) {
      window.Toast.error('No incident ID provided');
      qs('#incident-detail-title').textContent = 'Incident not found';
      return;
    }

    bindEvents();
    await loadIncident();
  }

  // ============================================
  // Load Incident
  // ============================================

  async function loadIncident() {
    try {
      const result = await window.Api.incidents.get(incidentId);
      incidentData = result.data;
      renderOverview(incidentData);
      loadEvidence();
      loadCustody();
      loadLegalAnalysis();
      loadRiskAssessment();
      loadCompliance();
      loadReport();
    } catch (err) {
      console.error('Error loading incident:', err);
      qs('#incident-overview-content').innerHTML = '';
      qs('#incident-overview-content').appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Could not load incident']),
        el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
      ]));
      window.Toast.error('Could not load incident', err.message);
    }
  }

  // ============================================
  // Overview Tab
  // ============================================

  function renderOverview(incident) {
    const container = qs('#incident-overview-content');
    container.innerHTML = '';

    qs('#incident-detail-title').textContent = incident.title || 'Untitled Incident';

    const caseId = incident.caseId || 'N/A';
    qs('#incident-detail-id').textContent = `Case ID: ${caseId}`;

    const statusColors = {
      open: 'neutral',
      under_investigation: 'warning',
      legal_analysis: 'accent',
      compliance_review: 'accent',
      resolved: 'success',
      closed: 'neutral',
      archived: 'neutral'
    };
    const statusColor = statusColors[incident.status] || 'neutral';
    qs('#incident-detail-status').className = `badge badge--${statusColor}`;
    qs('#incident-detail-status').textContent = incident.status?.replace(/_/g, ' ') || 'Unknown';

    const severityColors = {
      critical: 'danger',
      high: 'warning',
      medium: 'neutral',
      low: 'neutral'
    };
    const severityColor = severityColors[incident.severity] || 'neutral';
    qs('#incident-detail-severity').className = `badge badge--${severityColor}`;
    qs('#incident-detail-severity').textContent = incident.severity || 'Unknown';

    const overviewCard = el('div', {}, [
      el('div', { class: 'grid grid-cols-2 mb-6' }, [
        el('div', { class: 'card' }, [
          el('h4', { class: 'text-sm font-medium mb-3' }, ['Incident Details']),
          el('div', { class: 'flex flex-col gap-2 text-sm' }, [
            el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Type']), el('span', {}, [incident.incidentType?.replace(/_/g, ' ') || 'Unknown'])]),
            el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Severity']), el('span', { class: `text-${severityColor}` }, [incident.severity || 'Unknown'])]),
            el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Status']), el('span', {}, [incident.status?.replace(/_/g, ' ') || 'Unknown'])]),
            el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Priority']), el('span', {}, [incident.priority || 'Medium'])]),
            el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Incident Date']), el('span', {}, [formatDate(incident.incidentDate)])]),
            el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Discovery Date']), el('span', {}, [formatDate(incident.discoveredDate)])]),
            incident.resolvedAt ? el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Resolved At']), el('span', {}, [formatDate(incident.resolvedAt)])]) : null,
            incident.closedAt ? el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Closed At']), el('span', {}, [formatDate(incident.closedAt)])]) : null
          ].filter(Boolean))
        ]),

        el('div', { class: 'card' }, [
          el('h4', { class: 'text-sm font-medium mb-3' }, ['Organization']),
          el('div', { class: 'flex flex-col gap-2 text-sm' }, [
            el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Name']), el('span', {}, [incident.organization?.name || 'N/A'])]),
            el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Industry']), el('span', {}, [incident.organization?.industry || 'N/A'])]),
            el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Type']), el('span', {}, [incident.organization?.type || 'N/A'])]),
            incident.organization?.employeeCount ? el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Employees']), el('span', {}, [incident.organization.employeeCount])]) : null
          ].filter(Boolean))
        ])
      ]),

      incident.description ? el('div', { class: 'card mb-4' }, [
        el('h4', { class: 'text-sm font-medium mb-2' }, ['Description']),
        el('p', { class: 'text-sm text-secondary', style: 'white-space:pre-wrap;' }, [incident.description])
      ]) : null,

      incident.affectedSystems && incident.affectedSystems.length > 0 ? el('div', { class: 'card mb-4' }, [
        el('h4', { class: 'text-sm font-medium mb-2' }, ['Affected Systems']),
        el('div', { class: 'flex flex-wrap gap-2' }, incident.affectedSystems.map((sys) =>
          el('span', { class: 'badge badge--neutral' }, [sys.name || sys])
        ))
      ]) : null,

      incident.tags && incident.tags.length > 0 ? el('div', { class: 'card mb-4' }, [
        el('h4', { class: 'text-sm font-medium mb-2' }, ['Tags']),
        el('div', { class: 'flex flex-wrap gap-2' }, incident.tags.map((tag) =>
          el('span', { class: 'badge badge--neutral' }, [tag])
        ))
      ]) : null,

      el('div', { class: 'card' }, [
        el('h4', { class: 'text-sm font-medium mb-3' }, ['Timeline']),
        el('div', { class: 'flex flex-col gap-2 text-sm' }, [
          incident.createdAt ? el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Created']), el('span', {}, [formatDate(incident.createdAt)])]) : null,
          incident.assignedAt ? el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Assigned']), el('span', {}, [formatDate(incident.assignedAt)])]) : null,
          incident.resolvedAt ? el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Resolved']), el('span', {}, [formatDate(incident.resolvedAt)])]) : null,
          incident.closedAt ? el('div', { class: 'flex justify-between' }, [el('span', { class: 'text-secondary' }, ['Closed']), el('span', {}, [formatDate(incident.closedAt)])]) : null
        ].filter(Boolean))
      ])
    ]);

    container.appendChild(overviewCard);
    window._incidentData = incident;
  }

  // ============================================
  // Evidence Tab
  // ============================================

  async function loadEvidence() {
    const container = qs('#evidence-list');
    container.innerHTML = '<div class="page-loader"><div class="spinner"></div> Loading evidence…</div>';

    try {
      const result = await window.Api.evidence.list(incidentId, { limit: 50 });
      const evidence = result.data || [];

      if (evidence.length === 0) {
        container.innerHTML = '';
        container.appendChild(el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-file-shield empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No evidence uploaded']),
          el('div', { class: 'empty-state__message' }, ['Upload evidence to begin your investigation.'])
        ]));
        return;
      }

      container.innerHTML = '';
      evidence.forEach((item) => {
        const card = el('div', { class: 'card mb-3' }, [
          el('div', { class: 'flex justify-between items-start gap-3' }, [
            el('div', { class: 'flex-1' }, [
              el('div', { class: 'flex items-center gap-2 flex-wrap' }, [
                el('h4', { class: 'font-medium text-sm' }, [item.name || 'Untitled']),
                el('span', { class: 'badge badge--neutral' }, [item.evidenceType || 'Unknown']),
                item.status === 'verified' ? el('span', { class: 'badge badge--success' }, ['Verified']) : null,
                item.status === 'corrupted' ? el('span', { class: 'badge badge--danger' }, ['Corrupted']) : null
              ]),
              item.description ? el('p', { class: 'text-sm text-secondary mt-1' }, [item.description]) : null,
              el('div', { class: 'flex flex-wrap gap-3 mt-2 text-xs text-tertiary' }, [
                el('span', {}, ['SHA-256: ', item.sha256 ? item.sha256.substring(0, 16) + '…' : 'N/A']),
                el('span', {}, [formatBytes(item.fileSize)]),
                el('span', {}, ['Collected: ', formatDate(item.collectedAt)])
              ])
            ]),
            el('div', { class: 'flex gap-2 flex-shrink-0' }, [
              el('button', { type: 'button', class: 'btn btn--outline btn--sm', onClick: () => verifyEvidence(item._id) }, ['Verify']),
              el('button', { type: 'button', class: 'btn btn--outline btn--sm', onClick: () => downloadEvidence(item._id) }, [el('i', { class: 'fa-solid fa-download' })]),
              el('button', { type: 'button', class: 'btn btn--icon btn--sm btn--danger-outline', onClick: () => deleteEvidence(item._id) }, [el('i', { class: 'fa-solid fa-trash' })])
            ])
          ])
        ]);
        container.appendChild(card);
      });
    } catch (err) {
      console.error('Error loading evidence:', err);
      container.innerHTML = '';
      container.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Could not load evidence']),
        el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
      ]));
    }
  }

  async function verifyEvidence(id) {
    try {
      const result = await window.Api.evidence.verify(id);
      const isIntact = result.data?.isIntact;
      if (isIntact) {
        window.Toast.success('Evidence verified', 'Hash matches - evidence is intact');
      } else {
        window.Toast.error('Evidence verification failed', 'Hash mismatch - evidence may be corrupted');
      }
      await loadEvidence();
    } catch (err) {
      window.Toast.error('Could not verify evidence', err.message);
    }
  }

  async function downloadEvidence(id) {
    try {
      window.Toast.info('Downloading', 'Preparing file…');
      const response = await window.Api.evidence.download(id);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'evidence_' + id;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      window.Toast.error('Could not download', err.message);
    }
  }

  async function deleteEvidence(id) {
    const confirmed = await window.confirmAction({
      title: 'Delete evidence?',
      text: 'This will archive the evidence and remove it from the active list.',
      confirmText: 'Archive'
    });
    if (!confirmed) return;

    try {
      await window.Api.evidence.delete(id);
      window.Toast.success('Evidence archived');
      await loadEvidence();
    } catch (err) {
      window.Toast.error('Could not delete', err.message);
    }
  }

  // ============================================
  // Chain of Custody Tab
  // ============================================

  async function loadCustody() {
    const container = qs('#custody-timeline');
    container.innerHTML = '<div class="page-loader"><div class="spinner"></div> Loading custody timeline…</div>';

    try {
      const evidenceResult = await window.Api.evidence.list(incidentId, { limit: 50 });
      const evidence = evidenceResult.data || [];

      if (evidence.length === 0) {
        container.innerHTML = '';
        container.appendChild(el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-link empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No evidence found']),
          el('div', { class: 'empty-state__message' }, ['Upload evidence to track chain of custody.'])
        ]));
        return;
      }

      container.innerHTML = '';
      let hasEvents = false;

      for (const ev of evidence) {
        try {
          const custodyResult = await window.Api.custody.history(ev._id);
          const events = custodyResult.data?.custodyEvents || [];

          if (events.length > 0) {
            hasEvents = true;
            const section = el('div', { class: 'card mb-4' }, [
              el('h4', { class: 'font-medium text-sm mb-2' }, [ev.name || 'Evidence']),
              el('div', { class: 'flex flex-col gap-2' }, events.map((event) =>
                el('div', { class: 'flex justify-between items-center py-1 border-bottom text-sm', style: 'border-bottom:1px solid var(--color-border);' }, [
                  el('div', { class: 'flex items-center gap-2' }, [
                    el('span', { class: 'badge badge--neutral' }, [event.action || 'Unknown']),
                    el('span', { class: 'text-secondary' }, [event.reason || 'No reason provided'])
                  ]),
                  el('span', { class: 'text-xs text-tertiary' }, [formatDate(event.timestamp)])
                ])
              ))
            ]);
            container.appendChild(section);
          }
        } catch (err) {
          // Skip if no custody events
        }
      }

      if (!hasEvents) {
        container.innerHTML = '';
        container.appendChild(el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-link empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No custody events']),
          el('div', { class: 'empty-state__message' }, ['No chain of custody events recorded yet.'])
        ]));
      }
    } catch (err) {
      console.error('Error loading custody:', err);
      container.innerHTML = '';
      container.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['Could not load custody timeline']),
        el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
      ]));
    }
  }

  // ============================================
  // Legal Analysis Tab - IMPROVED UI
  // ============================================

  async function loadLegalAnalysis() {
    const container = qs('#legal-analysis-content');
    container.innerHTML = '<div class="page-loader"><div class="spinner"></div> Loading legal analysis…</div>';

    try {
      const result = await window.Api.analysis.get(incidentId);
      const analysis = result.data;

      if (!analysis) {
        container.innerHTML = '';
        container.appendChild(el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-scale-balanced empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No legal analysis yet']),
          el('div', { class: 'empty-state__message' }, ['Run a legal analysis to identify applicable laws and obligations.'])
        ]));
        return;
      }

      container.innerHTML = '';
      renderLegalAnalysis(container, analysis);
    } catch (err) {
      console.error('Error loading legal analysis:', err);
      container.innerHTML = '';
      
      if (err.statusCode === 404) {
        container.appendChild(el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-scale-balanced empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No legal analysis yet']),
          el('div', { class: 'empty-state__message' }, ['Run a legal analysis to identify applicable laws and obligations.'])
        ]));
      } else {
        container.appendChild(el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['Could not load legal analysis']),
          el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
        ]));
      }
    }
  }

  function renderLegalAnalysis(container, analysis) {
    if (!analysis) {
      container.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-scale-balanced empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['No legal analysis data']),
        el('div', { class: 'empty-state__message' }, ['Run a legal analysis to get started.'])
      ]));
      return;
    }

    // Confidence badge colors
    const confidenceColors = {
      HIGH: 'success',
      MEDIUM: 'warning',
      LOW: 'danger'
    };
    const confidenceColor = confidenceColors[analysis.confidence] || 'neutral';

    // Build the analysis card with improved UI
    const card = el('div', { class: 'card' }, [
      // Header with confidence and date
      el('div', { class: 'flex justify-between items-start mb-4 pb-3', style: 'border-bottom:1px solid var(--color-border);' }, [
        el('div', { class: 'flex items-center gap-3' }, [
          el('span', { class: `badge badge--${confidenceColor}` }, [
            el('i', { class: `fa-solid ${analysis.confidence === 'HIGH' ? 'fa-circle-check' : analysis.confidence === 'MEDIUM' ? 'fa-circle-exclamation' : 'fa-triangle-exclamation'}` }),
            ' ' + (analysis.confidence || 'MEDIUM') + ' Confidence'
          ]),
          analysis.sourceCount ? el('span', { class: 'badge badge--neutral' }, [
            el('i', { class: 'fa-regular fa-file-lines' }),
            ' ' + String(analysis.sourceCount) + ' sources'
          ]) : null
        ].filter(Boolean)),
        analysis.createdAt ? el('span', { class: 'text-xs text-tertiary' }, [
          el('i', { class: 'fa-regular fa-calendar' }),
          ' ' + formatDate(analysis.createdAt)
        ]) : null
      ]),

      // Summary section
      analysis.summary ? el('div', { class: 'mb-4' }, [
        el('h4', { class: 'text-sm font-medium mb-2', style: 'color:var(--color-text-primary);' }, [' Summary']),
        el('p', { class: 'text-sm', style: 'color:var(--color-text-secondary); line-height:1.7;' }, [analysis.summary])
      ]) : null,

      // Applicable Laws section
      analysis.applicableLaws && analysis.applicableLaws.length > 0 ? el('div', { class: 'mb-4' }, [
        el('h4', { class: 'text-sm font-medium mb-2', style: 'color:var(--color-text-primary);' }, [' Applicable Laws']),
        el('div', { class: 'flex flex-wrap gap-2' }, analysis.applicableLaws.map((law) => {
          let label = law.actName || 'Unknown Act';
          if (law.section) label += ' · Sec. ' + law.section;
          if (law.rule) label += ' · Rule ' + law.rule;
          return el('span', { class: 'badge badge--accent', style: 'padding:6px 12px; font-size:13px;' }, [
            el('i', { class: 'fa-solid fa-gavel', style: 'margin-right:6px;' }),
            label
          ]);
        }))
      ]) : null,

      // Legal Obligations section
      analysis.legalObligations && analysis.legalObligations.length > 0 ? el('div', { class: 'mb-4' }, [
        el('h4', { class: 'text-sm font-medium mb-2', style: 'color:var(--color-text-primary);' }, [' Legal Obligations']),
        el('ul', { class: 'legal-obligations-list', style: 'list-style:none; padding:0; margin:0;' }, 
          analysis.legalObligations.map((obligation) => {
            const text = typeof obligation === 'string' ? obligation : obligation.description || JSON.stringify(obligation);
            return el('li', { 
              class: 'legal-obligation-item',
              style: 'padding:8px 12px; margin-bottom:6px; background:var(--color-bg); border-radius:6px; border-left:3px solid var(--color-accent); display:flex; align-items:flex-start; gap:8px;'
            }, [
              el('span', { style: 'color:var(--color-accent); font-size:14px;' }, ['•']),
              el('span', { class: 'text-sm', style: 'color:var(--color-text-secondary); line-height:1.6;' }, [text])
            ]);
          })
        )
      ]) : null,

      // Potential Liability section
      analysis.potentialLiability ? el('div', { class: 'mb-4' }, [
        el('h4', { class: 'text-sm font-medium mb-2', style: 'color:var(--color-text-primary);' }, [' Potential Liability']),
        el('p', { class: 'text-sm', style: 'color:var(--color-text-secondary); line-height:1.7; padding:12px 16px; background:var(--color-danger-soft); border-radius:6px; border-left:3px solid var(--color-danger);' }, [analysis.potentialLiability])
      ]) : null,

      // Recommended Actions section
      analysis.recommendedActions && analysis.recommendedActions.length > 0 ? el('div', { class: 'mb-4' }, [
        el('h4', { class: 'text-sm font-medium mb-2', style: 'color:var(--color-text-primary);' }, [' Recommended Actions']),
        el('ul', { class: 'recommended-actions-list', style: 'list-style:none; padding:0; margin:0;' },
          analysis.recommendedActions.map((action) => {
            const text = typeof action === 'string' ? action : action.action || JSON.stringify(action);
            const priority = typeof action === 'object' ? action.priority : null;
            const priorityColor = priority === 'critical' ? 'danger' : priority === 'high' ? 'warning' : 'neutral';
            const priorityLabel = priority ? el('span', { class: `badge badge--${priorityColor}`, style: 'font-size:10px; margin-left:8px;' }, [priority]) : null;
            
            return el('li', { 
              class: 'recommended-action-item',
              style: 'padding:8px 12px; margin-bottom:6px; background:var(--color-bg); border-radius:6px; display:flex; align-items:center; gap:8px;'
            }, [
              el('span', { style: 'color:var(--color-accent); font-size:14px;' }, ['→']),
              el('span', { class: 'text-sm', style: 'color:var(--color-text-secondary); line-height:1.6; flex:1;' }, [text]),
              priorityLabel
            ].filter(Boolean));
          })
        )
      ]) : null,

      // Citations section
      analysis.citations && analysis.citations.length > 0 ? el('div', { class: 'mb-2' }, [
        el('h4', { class: 'text-sm font-medium mb-2', style: 'color:var(--color-text-primary);' }, [' Citations']),
        el('div', { class: 'flex flex-col gap-2' }, analysis.citations.map((citation) =>
          el('div', { 
            class: 'citation-item',
            style: 'display:flex; align-items:center; gap:8px; padding:6px 12px; background:var(--color-bg); border-radius:4px;'
          }, [
            el('span', { class: 'text-tertiary font-mono', style: 'font-size:12px;' }, [citation.reference || '']),
            el('span', { class: 'citation__act', style: 'font-size:13px;' }, [citation.actName || citation.title || 'Source']),
            citation.section ? el('span', { class: 'citation__section', style: 'font-size:12px; color:var(--color-accent);' }, ['Sec. ' + citation.section]) : null
          ].filter(Boolean))
        ))
      ]) : null
    ]);

    container.appendChild(card);
  }

  // ============================================
  // Risk Assessment Tab
  // ============================================

  async function loadRiskAssessment() {
    const container = qs('#risk-assessment-content');
    container.innerHTML = '<div class="page-loader"><div class="spinner"></div> Loading risk assessment…</div>';

    try {
      const result = await window.Api.risk.getByIncident(incidentId);
      const risk = result.data?.assessment;

      if (!risk) {
        container.innerHTML = '';
        container.appendChild(el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No risk assessment yet']),
          el('div', { class: 'empty-state__message' }, ['Run a risk assessment to evaluate impact and likelihood.'])
        ]));
        return;
      }

      container.innerHTML = '';
      renderRiskAssessment(container, risk);
    } catch (err) {
      console.error('Error loading risk assessment:', err);
      container.innerHTML = '';
      
      if (err.statusCode === 404) {
        container.appendChild(el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['No risk assessment yet']),
          el('div', { class: 'empty-state__message' }, ['Run a risk assessment to evaluate impact and likelihood.'])
        ]));
      } else {
        container.appendChild(el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['Could not load risk assessment']),
          el('div', { class: 'empty-state__message' }, [err.message || 'Please try again.'])
        ]));
      }
    }
  }

  function renderRiskAssessment(container, risk) {
    if (!risk) {
      container.appendChild(el('div', { class: 'empty-state' }, [
        el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
        el('div', { class: 'empty-state__title' }, ['No risk assessment data']),
        el('div', { class: 'empty-state__message' }, ['Run a risk assessment to get started.'])
      ]));
      return;
    }

    const levelColors = {
      critical: 'danger',
      high: 'warning',
      medium: 'neutral',
      low: 'neutral'
    };
    const levelColor = levelColors[risk.riskLevel] || 'neutral';

    const children = [];

    children.push(el('div', { class: 'flex justify-between items-start mb-4 pb-3', style: 'border-bottom:1px solid var(--color-border);' }, [
      el('div', { class: 'flex items-center gap-3' }, [
        el('span', { class: `badge badge--${levelColor}` }, [
          el('i', { class: 'fa-solid fa-triangle-exclamation' }),
          ' Risk: ' + (risk.riskLevel || 'Unknown').toUpperCase()
        ]),
        el('span', { class: 'badge badge--neutral' }, [
          'Score: ' + (risk.riskScore || 0)
        ])
      ]),
      risk.assessedAt ? el('span', { class: 'text-xs text-tertiary' }, [
        el('i', { class: 'fa-regular fa-calendar' }),
        ' ' + formatDate(risk.assessedAt)
      ]) : null
    ].filter(Boolean)));

    children.push(el('div', { class: 'grid grid-cols-2 gap-4 mb-4' }, [
      el('div', { class: 'text-center p-4 bg-bg rounded-lg' }, [
        el('div', { class: 'text-3xl font-bold', style: 'color:var(--color-accent);' }, [String(risk.likelihood || 0)]),
        el('div', { class: 'text-xs text-secondary' }, ['Likelihood'])
      ]),
      el('div', { class: 'text-center p-4 bg-bg rounded-lg' }, [
        el('div', { class: 'text-3xl font-bold', style: 'color:var(--color-accent);' }, [String(risk.impact || 0)]),
        el('div', { class: 'text-xs text-secondary' }, ['Impact'])
      ])
    ]));

    if (risk.riskFactors && risk.riskFactors.length > 0) {
      const factorChildren = [];
      risk.riskFactors.forEach((factor) => {
        factorChildren.push(el('div', { class: 'flex justify-between items-center py-2 border-bottom', style: 'border-bottom:1px solid var(--color-border);' }, [
          el('span', { class: 'text-sm text-secondary' }, [factor.name || 'Unknown factor']),
          el('span', { class: 'font-mono text-sm', style: 'color:var(--color-text-primary);' }, [String(factor.score || factor.likelihood * factor.impact || 0)])
        ]));
      });
      children.push(el('div', { class: 'mb-4' }, [
        el('h4', { class: 'text-sm font-medium mb-2' }, ['Risk Factors']),
        el('div', { class: 'flex flex-col gap-1 text-sm' }, factorChildren)
      ]));
    }

    if (risk.recommendations && risk.recommendations.length > 0) {
      const recChildren = [];
      risk.recommendations.forEach((rec) => {
        const text = typeof rec === 'string' ? rec : rec.title || JSON.stringify(rec);
        const priority = typeof rec === 'object' ? rec.priority : null;
        const priorityColor = priority === 'critical' ? 'danger' : priority === 'high' ? 'warning' : 'neutral';
        recChildren.push(el('li', { 
          class: 'rec-item',
          style: 'padding:8px 12px; margin-bottom:6px; background:var(--color-bg); border-radius:6px; display:flex; align-items:center; gap:8px;'
        }, [
          el('span', { style: 'color:var(--color-accent);' }, ['•']),
          el('span', { class: 'text-sm', style: 'color:var(--color-text-secondary); flex:1;' }, [text]),
          priority ? el('span', { class: `badge badge--${priorityColor}` }, [priority]) : null
        ].filter(Boolean)));
      });
      children.push(el('div', { class: 'mb-4' }, [
        el('h4', { class: 'text-sm font-medium mb-2' }, ['Recommendations']),
        el('ul', { class: 'list-none p-0 m-0' }, recChildren)
      ]));
    }

    const card = el('div', { class: 'card' }, children);
    container.appendChild(card);
  }

  // ============================================
  // Compliance Tab
  // ============================================

  async function loadCompliance() {
    const container = qs('#compliance-content');
    container.innerHTML = '<div class="page-loader"><div class="spinner"></div> Loading compliance…</div>';

    container.innerHTML = '';
    container.appendChild(el('div', { class: 'empty-state' }, [
      el('i', { class: 'fa-regular fa-list-check empty-state__icon' }),
      el('div', { class: 'empty-state__title' }, ['Compliance Integration']),
      el('div', { class: 'empty-state__message' }, ['Link a compliance checklist to this incident. This feature is coming soon.'])
    ]));
  }

  // ============================================
  // Report Tab
  // ============================================

  async function loadReport() {
    const container = qs('#report-content');
    container.innerHTML = '<div class="page-loader"><div class="spinner"></div> Preparing report…</div>';

    container.innerHTML = '';
    container.appendChild(el('div', { class: 'empty-state' }, [
      el('i', { class: 'fa-regular fa-file-lines empty-state__icon' }),
      el('div', { class: 'empty-state__title' }, ['Incident Report']),
      el('div', { class: 'empty-state__message' }, ['Generate a comprehensive report for this incident. Coming soon.'])
    ]));
  }

  // ============================================
  // Event Binding
  // ============================================

  function bindEvents() {
    qs('#back-to-incidents-btn').addEventListener('click', () => {
      window.location.href = 'incidents.html';
    });

    document.querySelectorAll('.incident-tab').forEach((tab) => {
      tab.addEventListener('click', function() {
        document.querySelectorAll('.incident-tab').forEach((t) => t.classList.remove('is-active'));
        this.classList.add('is-active');

        const tabName = this.dataset.tab;
        document.querySelectorAll('.incident-tab-content').forEach((content) => {
          content.classList.add('hidden');
        });
        const target = qs(`#tab-${tabName}`);
        if (target) target.classList.remove('hidden');

        currentTab = tabName;

        switch (tabName) {
          case 'evidence': loadEvidence(); break;
          case 'custody': loadCustody(); break;
          case 'legal': loadLegalAnalysis(); break;
          case 'risk': loadRiskAssessment(); break;
          case 'compliance': loadCompliance(); break;
          case 'report': loadReport(); break;
        }
      });
    });

    qs('#incident-edit-btn').addEventListener('click', () => {
      window.Toast.info('Edit', 'Incident editing coming soon.');
    });

    qs('#incident-export-btn').addEventListener('click', () => {
      window.Toast.info('Export', 'Report export coming soon.');
    });

    qs('#incident-delete-btn').addEventListener('click', async () => {
      const confirmed = await window.confirmAction({
        title: 'Delete this incident?',
        text: 'This will permanently delete the incident and all associated data.',
        confirmText: 'Delete',
        danger: true
      });
      if (!confirmed) return;

      try {
        await window.Api.incidents.delete(incidentId);
        window.Toast.success('Incident deleted');
        window.location.href = 'incidents.html';
      } catch (err) {
        window.Toast.error('Could not delete', err.message);
      }
    });

    qs('#upload-evidence-btn').addEventListener('click', () => {
      qs('#evidence-name').value = '';
      qs('#evidence-description').value = '';
      qs('#evidence-type').value = '';
      qs('#evidence-file').value = '';
      qs('#evidence-source').value = 'user';
      qs('#upload-evidence-modal-backdrop').classList.add('is-open');
    });

    qs('#upload-evidence-modal-close').addEventListener('click', () => {
      qs('#upload-evidence-modal-backdrop').classList.remove('is-open');
    });

    qs('#upload-evidence-modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'upload-evidence-modal-backdrop') {
        qs('#upload-evidence-modal-backdrop').classList.remove('is-open');
      }
    });

    qs('#upload-evidence-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await uploadEvidence();
    });

    qs('#run-legal-analysis-btn').addEventListener('click', async () => {
      const btn = qs('#run-legal-analysis-btn');
      btn.classList.add('is-loading');
      btn.disabled = true;
      
      const container = qs('#legal-analysis-content');
      container.innerHTML = '<div class="page-loader"><div class="spinner"></div> Running legal analysis… This may take a moment.</div>';

      try {
        const result = await window.Api.analysis.run(incidentId, {});
        
        if (result && result.data) {
          window.Toast.success('Legal analysis completed');
          await loadLegalAnalysis();
        } else {
          throw new Error('No analysis data returned');
        }
      } catch (err) {
        console.error('Run analysis error:', err);
        container.innerHTML = '';
        container.appendChild(el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['Analysis failed']),
          el('div', { class: 'empty-state__message' }, [err.message || 'Please check the server logs and try again.'])
        ]));
        window.Toast.error('Could not run analysis', err.message || 'Internal server error');
      } finally {
        btn.classList.remove('is-loading');
        btn.disabled = false;
      }
    });

    qs('#run-risk-assessment-btn').addEventListener('click', async () => {
      const btn = qs('#run-risk-assessment-btn');
      btn.classList.add('is-loading');
      btn.disabled = true;
      
      const container = qs('#risk-assessment-content');
      container.innerHTML = '<div class="page-loader"><div class="spinner"></div> Running risk assessment…</div>';

      try {
        const calcResult = await window.Api.risk.calculate(incidentId);
        const riskData = calcResult.data;

        if (!riskData) {
          throw new Error('Could not calculate risk');
        }

        const createResult = await window.Api.risk.create(incidentId, {
          title: `Risk Assessment - ${incidentData?.caseId || 'Incident'}`,
          likelihood: riskData.likelihood || 3,
          impact: riskData.impact || 3,
          description: 'Automated risk assessment based on incident severity and type.'
        });

        if (createResult && createResult.data) {
          window.Toast.success('Risk assessment completed');
          await loadRiskAssessment();
        } else {
          throw new Error('No assessment data returned');
        }
      } catch (err) {
        console.error('Run risk assessment error:', err);
        container.innerHTML = '';
        container.appendChild(el('div', { class: 'empty-state' }, [
          el('i', { class: 'fa-regular fa-triangle-exclamation empty-state__icon' }),
          el('div', { class: 'empty-state__title' }, ['Risk assessment failed']),
          el('div', { class: 'empty-state__message' }, [err.message || 'Please check the server logs and try again.'])
        ]));
        window.Toast.error('Could not run assessment', err.message || 'Internal server error');
      } finally {
        btn.classList.remove('is-loading');
        btn.disabled = false;
      }
    });
  }

  // ============================================
  // Upload Evidence
  // ============================================

  async function uploadEvidence() {
    const name = qs('#evidence-name').value.trim();
    const description = qs('#evidence-description').value.trim();
    const evidenceType = qs('#evidence-type').value;
    const file = qs('#evidence-file').files[0];
    const source = qs('#evidence-source').value;

    let hasError = false;
    if (!name) { window.Toast.warning('Evidence name is required'); hasError = true; }
    if (!description) { window.Toast.warning('Description is required'); hasError = true; }
    if (!evidenceType) { window.Toast.warning('Evidence type is required'); hasError = true; }
    if (!file) { window.Toast.warning('Please select a file'); hasError = true; }

    if (hasError) return;

    const btn = qs('#evidence-upload-btn');
    btn.classList.add('is-loading');
    btn.disabled = true;

    try {
      const formData = new FormData();
      formData.append('incidentId', incidentId);
      formData.append('name', name);
      formData.append('description', description);
      formData.append('evidenceType', evidenceType);
      formData.append('source', source || 'user');
      formData.append('file', file);

      await window.Api.evidence.upload(formData);
      qs('#upload-evidence-modal-backdrop').classList.remove('is-open');
      window.Toast.success('Evidence uploaded', 'SHA-256 hash calculated and stored.');
      await loadEvidence();
    } catch (err) {
      console.error('Upload error:', err);
      if (err.statusCode === 422 && err.errors) {
        err.errors.forEach((error) => {
          window.Toast.error(error.field, error.message);
        });
      } else if (err.message && err.message.includes('duplicate')) {
        window.Toast.error('Duplicate evidence', 'A file with the same hash already exists.');
      } else {
        window.Toast.error('Could not upload evidence', err.message || 'Please try again.');
      }
    } finally {
      btn.classList.remove('is-loading');
      btn.disabled = false;
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();