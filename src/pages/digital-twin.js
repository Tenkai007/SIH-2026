/**
 * NUEMCS — Digital Twin / History Page
 */
import store from '../store.js';
import { formatDate } from '../utils/helpers.js';

export default {
  mount(container) {
    container.className = 'main-content';
    const zones = store.get('historicalZones') || [];
    const missions = store.get('historicalMissions') || [];
    const selectedZone = zones[0];

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left"><h1 class="page-title">Digital Twin / History</h1><p class="page-subtitle">Persistent underwater environmental state across missions</p></div>
      </div>

      <div class="card mb-4">
        <div class="card-header"><h4>Historical Timeline</h4></div>
        <div class="card-body">
          <div class="twin-timeline">
            ${missions.map(m => `<div class="twin-date ${m.missionId === 'UWC-024' ? 'active' : ''}" data-mission="${m.missionId}">${formatDate(m.startDate)}<br/><span style="font-size:0.6rem;opacity:0.6;">${m.missionId}</span></div>`).join('')}
          </div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-4);margin-bottom:var(--sp-4);">
        ${zones.map(z => `
          <div class="card">
            <div class="card-header">
              <h4>${z.name}</h4>
              <span class="status-badge ${z.recurrence === 'HIGH' ? 'badge-action-required' : z.recurrence === 'MEDIUM' ? 'badge-pending' : 'badge-active'}"><span class="status-dot"></span>Recurrence: ${z.recurrence}</span>
            </div>
            <div class="card-body">
              <div class="info-row"><span class="info-label">Zone ID</span><span class="info-value">${z.zoneId}</span></div>
              <div class="info-row"><span class="info-label">Total Missions</span><span class="info-value">${z.missions.length}</span></div>
              <div class="info-row"><span class="info-label">Total Detections</span><span class="info-value">${z.totalDetections}</span></div>
              <div class="info-row"><span class="info-label">Total Collected</span><span class="info-value">${z.totalCollected}</span></div>
              <div class="info-row"><span class="info-label">Pollution Density</span><span class="info-value">${z.pollutionDensity} / 1000 m²</span></div>
              <div class="divider"></div>
              <div class="section-box-title">Zone History</div>
              <div class="timeline" style="font-size:0.72rem;">
                ${z.timeline.map(t => `
                  <div class="timeline-item info">
                    <div class="timeline-dot"></div>
                    <div class="timeline-time">${t.date}</div>
                    <div class="timeline-title">${t.missionId} — ${t.detected} detected, ${t.collected} collected</div>
                    <div class="timeline-desc">${t.notes}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="card">
        <div class="card-header"><h4>Mission Comparison</h4></div>
        <div class="data-table-wrapper">
          <table class="data-table">
            <thead><tr><th>Mission</th><th>Location</th><th>Date</th><th>Area</th><th>Coverage</th><th>Detected</th><th>Collected</th><th>Clearance</th><th>Duration</th></tr></thead>
            <tbody>
              ${missions.map(m => `
                <tr>
                  <td class="td-id">${m.missionId}</td>
                  <td>${m.location}</td>
                  <td>${formatDate(m.startDate)}</td>
                  <td>${(m.surveyArea / 1000).toFixed(1)} km²</td>
                  <td>${m.coverage}%</td>
                  <td>${m.detected}</td>
                  <td>${m.collected}</td>
                  <td>${m.clearance}%</td>
                  <td>${m.duration}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },
  unmount() {}
};
