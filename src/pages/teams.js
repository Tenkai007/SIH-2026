/**
 * NUEMCS — Teams Page
 */
import store from '../store.js';
import { TEAM_STATUS } from '../utils/constants.js';
import { formatDuration, timeAgo } from '../utils/helpers.js';

let _unsubscribes = [];

export default {
  mount(container) {
    container.className = 'main-content';
    render(container);
    const u1 = store.on('teams', () => render(container));
    _unsubscribes.push(u1);
  },
  unmount() { _unsubscribes.forEach(u => u()); _unsubscribes = []; }
};

function render(container) {
  const teams = store.get('teams') || [];
  const vessels = store.get('vessels') || [];

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h1 class="page-title">Teams & Vessels</h1><p class="page-subtitle">Human cleanup team and vessel management</p></div>
    </div>

    <h5 style="margin-bottom:var(--sp-4);">HUMAN CLEANUP TEAMS</h5>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:var(--sp-4);margin-bottom:var(--sp-8);">
      ${teams.map(t => `
        <div class="team-card">
          <div class="team-card-header">
            <div style="display:flex;align-items:center;gap:var(--sp-3);">
              <div class="team-avatar">👷</div>
              <div>
                <div class="team-name">${t.name}</div>
                <div style="font-size:0.68rem;color:var(--grey-400);">${t.teamId} · ${t.members || 3} members</div>
              </div>
            </div>
            <span class="status-badge ${t.status === TEAM_STATUS.AVAILABLE ? 'badge-active' : t.status === TEAM_STATUS.OFFLINE ? 'badge-offline' : 'badge-in-progress'}"><span class="status-dot"></span>${t.status}</span>
          </div>
          <div class="divider"></div>
          <div class="info-row"><span class="info-label">Position</span><span class="info-value">${t.position.lat.toFixed(4)}°, ${t.position.lng.toFixed(4)}°</span></div>
          <div class="info-row"><span class="info-label">Current Operation</span><span class="info-value">${t.currentOperation || '—'}</span></div>
          <div class="info-row"><span class="info-label">Assigned Targets</span><span class="info-value">${t.assignedTargets?.length || 0}</span></div>
          <div class="info-row"><span class="info-label">Completed Targets</span><span class="info-value">${t.completedTargets?.length || 0}</span></div>
          ${t.operationStartTime ? `<div class="info-row"><span class="info-label">Op. Duration</span><span class="info-value">${formatDuration(Date.now() - t.operationStartTime)}</span></div>` : ''}
        </div>
      `).join('')}
    </div>

    <h5 style="margin-bottom:var(--sp-4);">VESSELS</h5>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:var(--sp-4);margin-bottom:var(--sp-8);">
      ${vessels.map(v => `
        <div class="card">
          <div class="card-header">
            <div style="display:flex;align-items:center;gap:var(--sp-3);">
              <span style="font-size:1.5rem;">🚢</span>
              <div>
                <h4>${v.name}</h4>
                <div style="font-size:0.68rem;color:var(--grey-400);">${v.vesselId}</div>
              </div>
            </div>
            <span class="status-badge ${v.status === 'ACTIVE' ? 'badge-active' : 'badge-offline'}"><span class="status-dot"></span>${v.status}</span>
          </div>
          <div class="card-body">
            <div class="info-row"><span class="info-label">Position</span><span class="info-value">${v.position.lat.toFixed(5)}°, ${v.position.lng.toFixed(5)}°</span></div>
            <div class="info-row"><span class="info-label">Speed</span><span class="info-value">${v.speed} kn</span></div>
            <div class="info-row"><span class="info-label">Heading</span><span class="info-value">${v.heading}°</span></div>
            <div class="info-row"><span class="info-label">Last Update</span><span class="info-value">${timeAgo(v.lastUpdate)}</span></div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}
