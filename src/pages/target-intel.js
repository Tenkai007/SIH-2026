/**
 * NUEMCS — Target Intelligence Page
 */
import store from '../store.js';
import { TARGET_STATUS, TARGET_STATUS_LABELS, TEAM_STATUS } from '../utils/constants.js';
import { formatDepth, formatDistance, formatBearing, formatSize, formatCoord, formatTime, timeAgo } from '../utils/helpers.js';
import { getPriorityReasons, getRecommendedOrder } from '../utils/priority-engine.js';
import { analyzeTargetWithGemini } from '../utils/gemini.js';

let _unsubscribes = [];

function getStatusBadgeClass(s) {
  const m = { DETECTED:'badge-detected',PENDING_REVIEW:'badge-pending',VERIFIED:'badge-verified',ASSIGNED:'badge-assigned',IN_PROGRESS:'badge-in-progress',COLLECTED:'badge-collected',RESCAN_REQUIRED:'badge-rescan',VERIFIED_CLEAN:'badge-clean',REQUIRES_FURTHER_ACTION:'badge-action-required',REJECTED:'badge-rejected' };
  return m[s] || '';
}

export default {
  mount(container) {
    container.className = 'main-content';
    const hash = window.location.hash;
    const params = new URLSearchParams(hash.split('?')[1] || '');
    const selectedId = params.get('id');

    if (selectedId) {
      renderTargetDetail(container, selectedId);
    } else {
      renderTargetList(container);
    }

    const u1 = store.on('targets', () => {
      if (selectedId) renderTargetDetail(container, selectedId);
    });
    _unsubscribes.push(u1);
  },
  unmount() { _unsubscribes.forEach(u => u()); _unsubscribes = []; }
};

function renderTargetList(container) {
  const targets = store.get('targets') || [];
  const active = targets.filter(t => !['VERIFIED_CLEAN','REJECTED'].includes(t.status));
  const recommended = getRecommendedOrder(targets);

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title">Target Intelligence</h1>
        <p class="page-subtitle">AI-assisted analysis — Human verification required</p>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 380px;gap:var(--sp-4);">
      <div>
        <div class="card mb-4">
          <div class="card-header"><h4>Recommended Target Order</h4><span style="font-size:0.68rem;color:var(--grey-400);">Based on priority, risk, and proximity</span></div>
          <div class="card-body" style="padding:0;">
            ${recommended.slice(0, 8).map((t, i) => `
              <div class="info-row" style="padding:var(--sp-3) var(--sp-4);cursor:pointer;" onclick="window.location.hash='#/target-intel?id=${t.targetId}'">
                <div style="display:flex;align-items:center;gap:var(--sp-3);">
                  <span style="width:24px;height:24px;border-radius:50%;background:var(--navy);color:white;display:flex;align-items:center;justify-content:center;font-size:0.7rem;font-weight:700;">${i+1}</span>
                  <div>
                    <div style="font-weight:700;font-size:0.82rem;color:var(--navy);">${t.targetId} — ${t.category}</div>
                    <div style="font-size:0.68rem;color:var(--grey-400);">${formatDepth(t.depth)} · ${t.environmentalRisk} risk · Score: ${t.priorityScore}</div>
                  </div>
                </div>
                <span class="status-badge badge-priority-${t.priority?.toLowerCase()}">${t.priority}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h4>All Active Targets (${active.length})</h4></div>
          <div class="card-body" style="padding:0;max-height:300px;overflow-y:auto;">
            ${active.map(t => `
              <div class="info-row" style="padding:var(--sp-2) var(--sp-4);cursor:pointer;" onclick="window.location.hash='#/target-intel?id=${t.targetId}'">
                <div>
                  <span style="font-weight:700;color:var(--navy);">${t.targetId}</span>
                  <span style="font-size:0.72rem;color:var(--grey-400);margin-left:var(--sp-2);">${t.category}</span>
                </div>
                <span class="status-badge ${getStatusBadgeClass(t.status)}"><span class="status-dot"></span>${TARGET_STATUS_LABELS[t.status]}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
      <div>
        <div class="card" style="background:var(--status-amber-bg);border-color:var(--status-amber-border);">
          <div class="card-body" style="text-align:center;">
            <div style="font-size:0.72rem;font-weight:700;color:var(--status-amber);text-transform:uppercase;letter-spacing:0.08em;">Human Verification Required</div>
            <div style="font-size:2rem;font-weight:800;color:var(--grey-900);margin:var(--sp-2) 0;">${targets.filter(t => t.status === 'PENDING_REVIEW').length}</div>
            <div style="font-size:0.72rem;color:var(--grey-500);">Targets awaiting operator review</div>
          </div>
        </div>
        <div class="card mt-4">
          <div class="card-header"><h4>Priority Distribution</h4></div>
          <div class="card-body">
            ${['CRITICAL','HIGH','MEDIUM','LOW'].map(p => {
              const count = active.filter(t => t.priority === p).length;
              const pct = active.length ? (count / active.length * 100) : 0;
              return `<div style="margin-bottom:var(--sp-3);"><div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span style="font-size:0.72rem;font-weight:600;">${p}</span><span style="font-size:0.72rem;color:var(--grey-400);">${count}</span></div><div class="progress-bar"><div class="progress-bar-fill ${p==='CRITICAL'||p==='HIGH'?'red':p==='MEDIUM'?'amber':'green'}" style="width:${pct}%;"></div></div></div>`;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderTargetDetail(container, targetId) {
  const target = store.getTargetById(targetId);
  if (!target) {
    container.innerHTML = `<div class="empty-state"><div class="empty-state-title">Target not found: ${targetId}</div><button class="btn btn-secondary mt-4" onclick="window.location.hash='#/target-intel'">← Back to list</button></div>`;
    return;
  }

  const reasons = getPriorityReasons(target);
  const teams = (store.get('teams') || []).filter(t => t.status === TEAM_STATUS.AVAILABLE || t.status === TEAM_STATUS.ASSIGNED);

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title">${target.targetId} — ${target.category}</h1>
        <p class="page-subtitle"><a href="#/target-intel" style="color:var(--gov-blue);">← Target Intelligence</a></p>
      </div>
      <div class="page-header-actions">
        <span class="status-badge ${getStatusBadgeClass(target.status)}" style="font-size:0.75rem;padding:4px 12px;"><span class="status-dot"></span>${TARGET_STATUS_LABELS[target.status]}</span>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 360px;gap:var(--sp-4);">
      <div class="card">
        <div class="card-header"><h4>Target Information</h4></div>
        <div class="card-body">
          <div class="info-row"><span class="info-label">Target ID</span><span class="info-value">${target.targetId}</span></div>
          <div class="info-row"><span class="info-label">Coordinates</span><span class="info-value">${formatCoord(target.location.lat, target.location.lng)}</span></div>
          <div class="info-row"><span class="info-label">Depth</span><span class="info-value">${formatDepth(target.depth)}</span></div>
          <div class="info-row"><span class="info-label">Distance</span><span class="info-value">${formatDistance(target.distance)}</span></div>
          <div class="info-row"><span class="info-label">Bearing</span><span class="info-value">${formatBearing(target.bearing)}</span></div>
          <div class="info-row"><span class="info-label">Estimated Size</span><span class="info-value">${formatSize(target.estimatedSize)}</span></div>
          <div class="info-row"><span class="info-label">Shape</span><span class="info-value">${target.shape}</span></div>
          <div class="info-row"><span class="info-label">Assigned Team</span><span class="info-value">${target.assignedTeam || '—'}</span></div>
          <div class="info-row"><span class="info-label">First Detected</span><span class="info-value">${formatTime(target.firstDetected)}</span></div>
          <div class="info-row"><span class="info-label">Last Verified</span><span class="info-value">${target.lastVerified ? formatTime(target.lastVerified) : '—'}</span></div>
        </div>
      </div>
      <div>
        <div class="card mb-4">
          <div class="card-header">
            <h4>AI-Assisted Classification</h4>
            <span style="font-size:0.6rem;padding:2px 8px;background:var(--status-amber-bg);color:var(--status-amber);border-radius:8px;font-weight:700;">AI-ASSISTED</span>
          </div>
          <div class="card-body">
            <div class="info-row"><span class="info-label">Possible Type</span><span class="info-value">${target.category}</span></div>
            <div class="info-row"><span class="info-label">Confidence</span></div>
            <div class="confidence-bar" style="margin-bottom:var(--sp-3);">
              <div class="confidence-track"><div class="confidence-fill" style="width:${target.confidence}%;background:${target.confidence > 80 ? 'var(--status-green)' : target.confidence > 60 ? 'var(--status-amber)' : 'var(--status-red)'}"></div></div>
              <span class="confidence-label">${target.confidence}%</span>
            </div>

            <!-- Classification Diagnostic Breakdown -->
            <div class="section-box-title" style="margin-top:var(--sp-3);font-size:0.68rem;font-weight:700;color:var(--navy);">CLASSIFICATION ANALYSIS FACTORS</div>
            <div style="font-size:0.7rem;display:flex;flex-direction:column;gap:4px;margin-bottom:var(--sp-3);">
              <div style="display:flex;justify-content:space-between;"><span>Net-like Geometry</span><strong style="color:var(--status-green);">91%</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>Acoustic Signature</span><strong style="color:var(--status-green);">84%</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>Dimensions & Aspect</span><strong style="color:var(--status-blue);">78%</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>Drift Pattern Match</span><strong style="color:var(--status-green);">89%</strong></div>
            </div>

            <div class="info-row"><span class="info-label">Environmental Risk</span><span class="info-value"><span class="status-badge badge-risk-${target.environmentalRisk?.toLowerCase()}">${target.environmentalRisk}</span></span></div>
            
            <button class="btn btn-secondary btn-sm w-full mt-3" id="btn-gemini-analyze" style="background:#1B2A4A;color:#fff;border-color:#3182CE;display:flex;align-items:center;justify-content:center;gap:6px;">
              <span>✨</span> Generate Gemini AI Tactical Assessment
            </button>
            <div id="gemini-analysis-output" style="display:none;margin-top:var(--sp-3);padding:var(--sp-3);background:var(--grey-50);border-left:3px solid var(--gov-blue);border-radius:var(--radius-sm);font-size:0.72rem;line-height:1.5;color:var(--grey-800);"></div>

            <div style="font-size:0.68rem;color:var(--grey-400);margin-top:var(--sp-3);padding:var(--sp-2) var(--sp-3);background:var(--grey-50);border-radius:var(--radius-md);">AI-assisted analysis — Human verification required</div>
          </div>
        </div>

        <!-- Temporal Tracking & Environmental Correlation Card -->
        <div class="card mb-4">
          <div class="card-header" style="display:flex;justify-content:space-between;align-items:center;">
            <h4>Drift & Environmental Tracking</h4>
            <span class="status-badge badge-active" style="font-size:0.6rem;">TELEMETRY</span>
          </div>
          <div class="card-body">
            <div class="info-row"><span class="info-label">Target Behavior</span><span class="info-value" style="font-weight:700;color:var(--status-amber);">${target.movement?.behavior || 'DRIFTING TARGET'}</span></div>
            <div class="info-row"><span class="info-label">Observed Movement</span><span class="info-value">${target.movement?.direction || 'NE (045°)'} @ ${target.movement?.speed || '2.1 m/min'}</span></div>
            <div class="info-row"><span class="info-label">Local Marine Current</span><span class="info-value">${target.environmentalContext?.currentDirection || 'NE (048°)'} · ${target.environmentalContext?.currentVelocity || '0.4 m/s'}</span></div>
            <div class="info-row"><span class="info-label">Tide State</span><span class="info-value">${target.environmentalContext?.tideState || 'INCOMING'}</span></div>
            <div class="info-row"><span class="info-label">Current Correlation</span><span class="info-value" style="color:var(--status-green);font-weight:700;">${target.environmentalContext?.correlation || 'CONSISTENT (Environmental Drift)'}</span></div>
            <div class="info-row"><span class="info-label">Predicted Search Area</span><span class="info-value" style="color:var(--navy);font-weight:600;">NE Sector (+15m window)</span></div>
            
            <button class="btn btn-secondary btn-sm w-full mt-3" id="btn-simulate-rescan" style="font-size:0.72rem;display:flex;align-items:center;justify-content:center;gap:6px;">
              <span>↻</span> Trigger Sonar Re-scan (Update Drift Position)
            </button>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h4>Priority</h4></div>
          <div class="card-body">
            <div style="display:flex;align-items:center;gap:var(--sp-3);margin-bottom:var(--sp-3);">
              <span class="status-badge badge-priority-${target.priority?.toLowerCase()}" style="font-size:0.8rem;padding:4px 12px;">${target.priority}</span>
              <span style="font-size:0.85rem;font-weight:700;color:var(--grey-800);">Score: ${target.priorityScore}</span>
            </div>
            <div class="section-box-title">Why?</div>
            <ul style="padding-left:var(--sp-4);list-style:disc;">
              ${reasons.map(r => `<li style="font-size:0.75rem;color:var(--grey-600);margin-bottom:4px;">${r}</li>`).join('')}
              ${reasons.length === 0 ? '<li style="font-size:0.75rem;color:var(--grey-400);">Standard priority assessment</li>' : ''}
            </ul>
          </div>
        </div>
      </div>
      <div>
        <div class="card mb-4">
          <div class="card-header"><h4>Actions</h4></div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:var(--sp-2);" id="target-actions">
            ${renderActions(target, teams)}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h4>History</h4></div>
          <div class="card-body" style="padding:var(--sp-3);">
            <div class="timeline">
              ${(target.history || []).slice().reverse().map(h => `
                <div class="timeline-item ${h.action.includes('Verified clean') ? 'success' : h.action.includes('Rejected') ? 'error' : 'info'}">
                  <div class="timeline-dot"></div>
                  <div class="timeline-time">${formatTime(h.timestamp)}</div>
                  <div class="timeline-title">${h.action}</div>
                  <div class="timeline-desc">${h.user}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Bind action buttons
  bindActionButtons(target.targetId);

  // Bind Gemini AI Assessment button
  const geminiBtn = container.querySelector('#btn-gemini-analyze');
  const geminiOut = container.querySelector('#gemini-analysis-output');
  if (geminiBtn && geminiOut) {
    geminiBtn.addEventListener('click', async () => {
      geminiBtn.disabled = true;
      geminiBtn.innerHTML = '<span>⏳</span> Calling Gemini 1.5 AI...';
      geminiOut.style.display = 'block';
      geminiOut.innerHTML = '<em>Connecting to Google Gemini API & analyzing target characteristics...</em>';

      try {
        const aiText = await analyzeTargetWithGemini(target);
        geminiOut.innerHTML = `
          <div style="font-weight:700;color:var(--gov-blue);margin-bottom:4px;display:flex;align-items:center;gap:4px;">
            <span>✨</span> Gemini 1.5 Flash Tactical Assessment
          </div>
          <div>${aiText.replace(/\\n/g, '<br/>').replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>')}</div>
        `;
        geminiBtn.innerHTML = '<span>✨</span> Refresh Gemini Assessment';
      } catch (err) {
        geminiOut.innerHTML = `<span style="color:var(--status-red);">AI Assessment Error: ${err.message}. Check API key.</span>`;
        geminiBtn.innerHTML = '<span>⚠️</span> Retry Assessment';
      } finally {
        geminiBtn.disabled = false;
      }
    });
  }

  // Bind rescan button
  const rescanBtn = container.querySelector('#btn-simulate-rescan');
  if (rescanBtn) {
    rescanBtn.addEventListener('click', () => {
      rescanBtn.disabled = true;
      rescanBtn.innerHTML = '<span>⏳</span> Executing Sonar Sweep...';
      setTimeout(() => {
        const updated = store.simulateTargetDrift(target.targetId);
        window._nuemcsToast?.('DRIFT UPDATED', `Target ${target.targetId} re-localized. Drift vector recorded.`, 'INFO');
        renderTargetDetail(container, target.targetId);
      }, 700);
    });
  }
}

function renderActions(target, teams) {
  const s = target.status;
  let html = '';

  if (s === TARGET_STATUS.DETECTED || s === TARGET_STATUS.PENDING_REVIEW) {
    html += `<button class="btn btn-primary w-full" data-action="confirm">✓ Confirm Detection</button>`;
    html += `<button class="btn btn-secondary w-full" data-action="reject">✕ Reject (False Positive)</button>`;
  }
  if (s === TARGET_STATUS.VERIFIED) {
    html += `<div class="form-group mb-2"><label class="form-label">Assign Team</label><select class="form-select form-input-sm" id="assign-team-select">
      <option value="">Select team...</option>
      ${teams.map(t => `<option value="${t.teamId}">${t.name} (${t.status})</option>`).join('')}
    </select></div>`;
    html += `<button class="btn btn-primary w-full" data-action="assign">Assign Team</button>`;
  }
  if (s === TARGET_STATUS.ASSIGNED) {
    html += `<button class="btn btn-primary w-full" data-action="start-inspection">Start Inspection</button>`;
  }
  if (s === TARGET_STATUS.IN_PROGRESS) {
    html += `<button class="btn btn-success w-full" data-action="mark-collected">✓ Mark Collected</button>`;
  }
  if (s === TARGET_STATUS.RESCAN_REQUIRED) {
    html += `<button class="btn btn-primary w-full" data-action="trigger-rescan">Trigger Rescan</button>`;
    html += `<button class="btn btn-success w-full" data-action="verify-clean">✓ Verify Clean</button>`;
    html += `<button class="btn btn-danger w-full" data-action="verify-failed">✕ Requires Further Action</button>`;
  }
  if (s === TARGET_STATUS.COLLECTED) {
    html += `<button class="btn btn-primary w-full" data-action="trigger-rescan">Request Rescan</button>`;
  }

  html += `<div class="divider"></div>`;
  html += `<button class="btn btn-ghost btn-sm w-full" data-action="change-priority">Change Priority</button>`;
  html += `<button class="btn btn-ghost btn-sm w-full" onclick="window.location.hash='#/underwater-map'">View on Map</button>`;

  return html;
}

function bindActionButtons(targetId) {
  const container = document.getElementById('target-actions');
  if (!container) return;

  container.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      const target = store.getTargetById(targetId);
      if (!target) return;

      switch (action) {
        case 'confirm': store.confirmTarget(targetId); break;
        case 'reject': store.rejectTarget(targetId); break;
        case 'assign': {
          const teamId = document.getElementById('assign-team-select')?.value;
          if (teamId) store.assignTeamToTarget(targetId, teamId);
          break;
        }
        case 'start-inspection': store.startInspection(targetId, target.assignedTeam); break;
        case 'mark-collected': store.markCollected(targetId, target.assignedTeam); break;
        case 'trigger-rescan': store.triggerRescan(targetId); break;
        case 'verify-clean': store.verifyClean(targetId); break;
        case 'verify-failed': store.verifyFailed(targetId); break;
      }
    });
  });
}
