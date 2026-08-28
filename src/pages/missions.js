/**
 * NUEMCS — Missions Page
 */
import store from '../store.js';
import { MISSION_STATUS } from '../utils/constants.js';
import { formatDate, formatTime, formatDuration, formatArea } from '../utils/helpers.js';

let _unsubscribes = [];

export default {
  mount(container) {
    container.className = 'main-content';
    const mission = store.get('activeMission');
    const historical = store.get('historicalMissions') || [];

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left"><h1 class="page-title">Missions</h1><p class="page-subtitle">Create, manage, and review mission operations</p></div>
        <div class="page-header-actions"><button class="btn btn-primary" id="new-mission-btn">+ New Mission</button></div>
      </div>

      <div class="card mb-4">
        <div class="card-header"><h4>Active Mission</h4><span class="status-badge badge-active"><span class="status-dot"></span>${mission?.status}</span></div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:var(--sp-4);">
            <div><div class="info-label" style="margin-bottom:4px;">Mission ID</div><div class="info-value">${mission?.missionId}</div></div>
            <div><div class="info-label" style="margin-bottom:4px;">Name</div><div class="info-value">${mission?.name}</div></div>
            <div><div class="info-label" style="margin-bottom:4px;">Location</div><div class="info-value">${mission?.location?.name}</div></div>
            <div><div class="info-label" style="margin-bottom:4px;">Started</div><div class="info-value">${formatTime(mission?.startTime)}</div></div>
            <div><div class="info-label" style="margin-bottom:4px;">Survey Area</div><div class="info-value">${formatArea(mission?.surveyArea?.totalArea)}</div></div>
            <div><div class="info-label" style="margin-bottom:4px;">Coverage</div><div class="info-value" id="mission-coverage">${mission?.coverage}%</div></div>
            <div><div class="info-label" style="margin-bottom:4px;">Detections</div><div class="info-value" id="mission-detections">${(store.get('targets') || []).length}</div></div>
            <div><div class="info-label" style="margin-bottom:4px;">Cleanup</div><div class="info-value" id="mission-cleanup">${store.getMissionStats().cleanupPercentage.toFixed(0)}%</div></div>
          </div>
          <div class="divider"></div>
          <div style="display:flex;gap:var(--sp-2);">
            <button class="btn btn-secondary btn-sm" onclick="store" id="mission-pause">Pause Mission</button>
            <button class="btn btn-secondary btn-sm" id="mission-end">End Mission</button>
            <button class="btn btn-secondary btn-sm" onclick="window.location.hash='#/reports'">Generate Report</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h4>Mission History</h4></div>
        <div class="data-table-wrapper">
          <table class="data-table">
            <thead><tr><th>Mission ID</th><th>Name</th><th>Location</th><th>Date</th><th>Duration</th><th>Detected</th><th>Collected</th><th>Clearance</th><th>Coverage</th></tr></thead>
            <tbody>
              ${historical.map(m => `
                <tr>
                  <td class="td-id">${m.missionId}</td>
                  <td>${m.name}</td>
                  <td>${m.location}</td>
                  <td>${formatDate(m.startDate)}</td>
                  <td>${m.duration}</td>
                  <td>${m.detected}</td>
                  <td>${m.collected}</td>
                  <td>${m.clearance}%</td>
                  <td>${m.coverage}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('mission-pause')?.addEventListener('click', () => {
      const s = store.get('activeMission')?.status;
      store.updateMissionStatus(s === MISSION_STATUS.ACTIVE ? MISSION_STATUS.PAUSED : MISSION_STATUS.ACTIVE);
    });

    const u1 = store.on('targets', () => {
      const el = document.getElementById('mission-detections');
      const cl = document.getElementById('mission-cleanup');
      if (el) el.textContent = (store.get('targets') || []).length;
      if (cl) cl.textContent = store.getMissionStats().cleanupPercentage.toFixed(0) + '%';
    });
    _unsubscribes.push(u1);
  },
  unmount() { _unsubscribes.forEach(u => u()); _unsubscribes = []; }
};
