/**
 * NUEMCS — Cleanup Operations Page
 */
import store from '../store.js';
import { TARGET_STATUS, TARGET_STATUS_LABELS, TEAM_STATUS } from '../utils/constants.js';
import { formatDepth, formatTime, formatDuration, timeAgo } from '../utils/helpers.js';

let _unsubscribes = [];

export default {
  mount(container) {
    container.className = 'main-content';
    render(container);
    const u1 = store.on('targets', () => render(container));
    const u2 = store.on('teams', () => render(container));
    _unsubscribes.push(u1, u2);
  },
  unmount() { _unsubscribes.forEach(u => u()); _unsubscribes = []; }
};

function render(container) {
  const stats = store.getMissionStats();
  const teams = store.get('teams') || [];
  const targets = store.get('targets') || [];
  const activeOps = targets.filter(t => [TARGET_STATUS.ASSIGNED, TARGET_STATUS.IN_PROGRESS].includes(t.status));
  const pendingAssignment = targets.filter(t => t.status === TARGET_STATUS.VERIFIED);
  const collected = targets.filter(t => [TARGET_STATUS.COLLECTED, TARGET_STATUS.RESCAN_REQUIRED, TARGET_STATUS.VERIFIED_CLEAN].includes(t.status));

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h1 class="page-title">Cleanup Operations</h1><p class="page-subtitle">Real-time cleanup coordination and team management</p></div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:var(--sp-4);margin-bottom:var(--sp-4);">
      <div class="kpi-card kpi-blue"><div class="kpi-label">Detected</div><div class="kpi-value">${stats.total}</div></div>
      <div class="kpi-card kpi-amber"><div class="kpi-label">Verified</div><div class="kpi-value">${stats.verified}</div></div>
      <div class="kpi-card kpi-teal"><div class="kpi-label">In Progress</div><div class="kpi-value">${stats.inProgress + stats.assigned}</div></div>
      <div class="kpi-card kpi-green"><div class="kpi-label">Collected</div><div class="kpi-value">${stats.collected}</div></div>
      <div class="kpi-card kpi-green"><div class="kpi-label">Verified Clean</div><div class="kpi-value">${stats.verifiedClean}</div></div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-4);margin-bottom:var(--sp-4);">
      <div class="card">
        <div class="card-header"><h4>Active Operations (${activeOps.length})</h4></div>
        <div class="card-body" style="padding:0;max-height:300px;overflow-y:auto;">
          ${activeOps.map(t => {
            const team = teams.find(tm => tm.teamId === t.assignedTeam);
            return `<div class="op-card" style="margin:var(--sp-2) var(--sp-3);border:1px solid var(--grey-100);">
              <div style="flex:1;">
                <div class="op-target">${t.targetId}</div>
                <div class="op-detail">${t.category} · ${formatDepth(t.depth)} · ${t.assignedTeam}</div>
              </div>
              <span class="status-badge ${t.status === TARGET_STATUS.IN_PROGRESS ? 'badge-in-progress' : 'badge-assigned'}"><span class="status-dot"></span>${TARGET_STATUS_LABELS[t.status]}</span>
              ${t.status === TARGET_STATUS.ASSIGNED ? `<button class="btn btn-primary btn-sm" onclick="(function(){
                const s = window._nuemcsStore; if(s) s.startInspection('${t.targetId}','${t.assignedTeam}');
              })()">Start</button>` : ''}
              ${t.status === TARGET_STATUS.IN_PROGRESS ? `<button class="btn btn-success btn-sm" onclick="(function(){
                const s = window._nuemcsStore; if(s) s.markCollected('${t.targetId}','${t.assignedTeam}');
              })()">Collected</button>` : ''}
            </div>`;
          }).join('') || '<div class="empty-state" style="padding:var(--sp-6);"><div class="empty-state-desc">No active operations</div></div>'}
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h4>Awaiting Assignment (${pendingAssignment.length})</h4></div>
        <div class="card-body" style="padding:0;max-height:300px;overflow-y:auto;">
          ${pendingAssignment.map(t => `
            <div class="info-row" style="padding:var(--sp-2) var(--sp-4);">
              <div>
                <div style="font-weight:700;color:var(--navy);">${t.targetId}</div>
                <div style="font-size:0.68rem;color:var(--grey-400);">${t.category} · ${formatDepth(t.depth)}</div>
              </div>
              <button class="btn btn-primary btn-sm" onclick="window.location.hash='#/target-intel?id=${t.targetId}'">Assign</button>
            </div>
          `).join('') || '<div class="empty-state" style="padding:var(--sp-6);"><div class="empty-state-desc">No targets awaiting assignment</div></div>'}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h4>Team Status</h4></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:var(--sp-4);padding:var(--sp-4);">
        ${teams.map(t => `
          <div class="team-card">
            <div class="team-card-header">
              <div>
                <div class="team-name">${t.name}</div>
                <div style="font-size:0.68rem;color:var(--grey-400);">${t.teamId} · ${t.members || 3} members</div>
              </div>
              <span class="status-badge ${t.status === TEAM_STATUS.AVAILABLE ? 'badge-active' : t.status === TEAM_STATUS.OFFLINE ? 'badge-offline' : 'badge-in-progress'}"><span class="status-dot"></span>${t.status}</span>
            </div>
            <div class="info-row"><span class="info-label">Current</span><span class="info-value">${t.currentOperation || '—'}</span></div>
            <div class="info-row"><span class="info-label">Assigned</span><span class="info-value">${t.assignedTargets?.length || 0}</span></div>
            <div class="info-row"><span class="info-label">Completed</span><span class="info-value">${t.completedTargets?.length || 0}</span></div>
            ${t.operationStartTime ? `<div class="info-row"><span class="info-label">Duration</span><span class="info-value">${formatDuration(Date.now() - t.operationStartTime)}</span></div>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
  `;

  // Expose store for inline handlers
  window._nuemcsStore = store;
}
