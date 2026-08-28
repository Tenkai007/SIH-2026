/**
 * NUEMCS — Verification Page (Before/After)
 */
import store from '../store.js';
import { TARGET_STATUS } from '../utils/constants.js';

let _unsubscribes = [];

export default {
  mount(container) {
    container.className = 'main-content';
    render(container);
    const u1 = store.on('targets', () => render(container));
    _unsubscribes.push(u1);
  },
  unmount() { _unsubscribes.forEach(u => u()); _unsubscribes = []; }
};

function render(container) {
  const targets = store.get('targets') || [];
  const validTargets = targets.filter(t => t.status !== TARGET_STATUS.REJECTED);
  const total = validTargets.length;
  const clean = validTargets.filter(t => t.status === TARGET_STATUS.VERIFIED_CLEAN).length;
  const collectedTargets = validTargets.filter(t => [TARGET_STATUS.COLLECTED, TARGET_STATUS.RESCAN_REQUIRED, TARGET_STATUS.VERIFIED_CLEAN].includes(t.status));
  const collected = collectedTargets.length;
  const remainingTargets = validTargets.filter(t => ![TARGET_STATUS.COLLECTED, TARGET_STATUS.RESCAN_REQUIRED, TARGET_STATUS.VERIFIED_CLEAN].includes(t.status));
  const remaining = remainingTargets.length;
  const clearance = total > 0 ? (collected / total * 100) : 0;
  const rescanPending = validTargets.filter(t => t.status === TARGET_STATUS.RESCAN_REQUIRED).length;
  const needsAction = validTargets.filter(t => t.status === TARGET_STATUS.REQUIRES_FURTHER_ACTION).length;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h1 class="page-title">Verification</h1><p class="page-subtitle">Closed-loop cleanup verification — Detect → Clean → Prove</p></div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:var(--sp-4);margin-bottom:var(--sp-4);">
      <div class="kpi-card kpi-blue"><div class="kpi-label">Before Scan</div><div class="kpi-value">${total}</div><div class="kpi-meta">Total detected objects</div></div>
      <div class="kpi-card kpi-green"><div class="kpi-label">After Cleanup</div><div class="kpi-value">${remaining}</div><div class="kpi-meta">Remaining objects</div></div>
      <div class="kpi-card kpi-green"><div class="kpi-label">Removed</div><div class="kpi-value">${collected}</div><div class="kpi-meta">${clearance.toFixed(1)}% clearance</div></div>
      <div class="kpi-card kpi-teal"><div class="kpi-label">Verified Clean</div><div class="kpi-value">${clean}</div><div class="kpi-meta">Confirmed by rescan</div></div>
    </div>

    <div class="card mb-4">
      <div class="card-header"><h4>Before / After Comparison</h4>
        <div class="tabs" style="border:none;gap:0;">
          <span class="tab active">Split View</span>
          <span class="tab">Overlay</span>
        </div>
      </div>
      <div class="card-body">
        <div class="verification-layout" style="height:250px;">
          <div class="verification-panel card">
            <div class="verification-panel-header">BEFORE — ${total} Objects Detected</div>
            <div class="verification-panel-body" style="padding:var(--sp-4);display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start;overflow-y:auto;max-height:190px;">
              ${validTargets.map(t => {
                const isClean = [TARGET_STATUS.COLLECTED, TARGET_STATUS.RESCAN_REQUIRED, TARGET_STATUS.VERIFIED_CLEAN].includes(t.status);
                return `<div style="width:14px;height:14px;border-radius:3px;background:${isClean ? '#38A169' : '#C53030'};opacity:${isClean ? 0.4 : 1};" title="${t.targetId}: ${t.category} (${t.status})"></div>`;
              }).join('')}
            </div>
          </div>
          <div class="verification-panel card">
            <div class="verification-panel-header">AFTER — ${remaining} Objects Remaining</div>
            <div class="verification-panel-body" style="padding:var(--sp-4);display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start;overflow-y:auto;max-height:190px;">
              ${remainingTargets.map(t => 
                `<div style="width:14px;height:14px;border-radius:3px;background:#C53030;" title="${t.targetId}: ${t.category}"></div>`
              ).join('')}
              ${remaining === 0 ? '<div style="color:var(--status-green);font-weight:600;font-size:0.85rem;">✓ Area Clear</div>' : ''}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-4);">
      <div class="card">
        <div class="card-header"><h4>Rescan Pending (${rescanPending})</h4></div>
        <div class="card-body" style="padding:0;max-height:250px;overflow-y:auto;">
          ${targets.filter(t => t.status === TARGET_STATUS.RESCAN_REQUIRED).map(t => `
            <div class="info-row" style="padding:var(--sp-3) var(--sp-4);">
              <div>
                <div style="font-weight:700;color:var(--navy);">${t.targetId}</div>
                <div style="font-size:0.68rem;color:var(--grey-400);">${t.category}</div>
              </div>
              <div style="display:flex;gap:var(--sp-2);">
                <button class="btn btn-success btn-sm" onclick="window._nuemcsStore?.verifyClean('${t.targetId}')">✓ Clean</button>
                <button class="btn btn-danger btn-sm" onclick="window._nuemcsStore?.verifyFailed('${t.targetId}')">✕ Failed</button>
              </div>
            </div>
          `).join('') || '<div class="empty-state" style="padding:var(--sp-6);"><div class="empty-state-desc">No rescans pending</div></div>'}
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h4>Verification Summary</h4></div>
        <div class="card-body">
          <div class="info-row"><span class="info-label">Objects Before</span><span class="info-value">${total}</span></div>
          <div class="info-row"><span class="info-label">Objects After</span><span class="info-value">${remaining}</span></div>
          <div class="info-row"><span class="info-label">Removed</span><span class="info-value">${collected}</span></div>
          <div class="info-row"><span class="info-label">Clearance</span><span class="info-value" style="font-weight:800;color:var(--status-green);">${clearance.toFixed(1)}%</span></div>
          <div class="info-row"><span class="info-label">Verified Clean</span><span class="info-value">${clean}</span></div>
          <div class="info-row"><span class="info-label">Rescan Pending</span><span class="info-value">${rescanPending}</span></div>
          <div class="info-row"><span class="info-label">Requires Action</span><span class="info-value" style="color:var(--status-red);">${needsAction}</span></div>
        </div>
      </div>
    </div>
  `;
  window._nuemcsStore = store;
}
