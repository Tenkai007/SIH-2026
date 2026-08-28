/**
 * NUEMCS — Pollution Intelligence Page
 */
import store from '../store.js';
import { countByCategory, countByRisk, countByStatus } from '../utils/helpers.js';

let _charts = [];

export default {
  mount(container) {
    container.className = 'main-content';
    const targets = store.get('targets') || [];
    const missions = store.get('historicalMissions') || [];
    const insights = store.get('pollutionInsights') || [];
    const zones = store.get('historicalZones') || [];
    const stats = store.getMissionStats();

    const catCounts = countByCategory(targets);
    const riskCounts = countByRisk(targets);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left"><h1 class="page-title">Pollution Intelligence</h1><p class="page-subtitle">Long-term analytics from mission history — System-generated insights from mission data</p></div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:var(--sp-4);margin-bottom:var(--sp-4);">
        <div class="kpi-card kpi-navy"><div class="kpi-label">Total Missions</div><div class="kpi-value">${missions.length + 1}</div></div>
        <div class="kpi-card kpi-blue"><div class="kpi-label">Total Detected</div><div class="kpi-value">${missions.reduce((s,m) => s + m.detected, 0) + stats.total}</div></div>
        <div class="kpi-card kpi-green"><div class="kpi-label">Total Collected</div><div class="kpi-value">${missions.reduce((s,m) => s + m.collected, 0) + stats.collected}</div></div>
        <div class="kpi-card kpi-amber"><div class="kpi-label">Recurring Hotspots</div><div class="kpi-value">${zones.filter(z => z.recurrence === 'HIGH').length}</div></div>
        <div class="kpi-card kpi-teal"><div class="kpi-label">Avg Clearance</div><div class="kpi-value">${(missions.reduce((s,m) => s + m.clearance, 0) / missions.length).toFixed(0)}%</div></div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-4);margin-bottom:var(--sp-4);">
        <div class="card">
          <div class="card-header"><h4>Debris Category Distribution</h4></div>
          <div class="card-body"><div class="chart-container"><canvas id="chart-categories"></canvas></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h4>Detection vs Collection by Mission</h4></div>
          <div class="card-body"><div class="chart-container"><canvas id="chart-missions"></canvas></div></div>
        </div>
      </div>

      <div class="card mb-4">
        <div class="card-header"><h4>System-Generated Insights</h4><span style="font-size:0.62rem;padding:2px 8px;background:var(--grey-50);border-radius:8px;color:var(--grey-400);font-weight:600;">FROM MISSION HISTORY</span></div>
        <div class="card-body" style="padding:0;">
          ${insights.map(ins => `
            <div style="padding:var(--sp-4) var(--sp-5);border-bottom:1px solid var(--grey-50);">
              <div style="display:flex;align-items:flex-start;gap:var(--sp-3);">
                <span style="font-size:1rem;">${ins.type === 'RECURRENCE' ? '🔄' : ins.type === 'HOTSPOT' ? '🔥' : ins.type === 'EFFECTIVENESS' ? '📈' : ins.type === 'SEASONAL' ? '🌊' : '📊'}</span>
                <div style="flex:1;">
                  <div style="font-weight:700;font-size:0.82rem;color:var(--grey-800);margin-bottom:4px;">${ins.title}</div>
                  <div style="font-size:0.72rem;color:var(--grey-500);line-height:1.5;margin-bottom:4px;">${ins.description}</div>
                  <div style="font-size:0.68rem;color:var(--gov-blue);font-weight:600;">${ins.metric}</div>
                </div>
                <span class="status-badge ${ins.severity === 'HIGH' ? 'badge-action-required' : ins.severity === 'MEDIUM' ? 'badge-pending' : 'badge-detected'}"><span class="status-dot"></span>${ins.severity}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-4);">
        <div class="card">
          <div class="card-header"><h4>Risk Distribution</h4></div>
          <div class="card-body"><div class="chart-container"><canvas id="chart-risk"></canvas></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h4>Pollution Hotspot Zones</h4></div>
          <div class="card-body" style="padding:0;">
            ${zones.map(z => `
              <div class="info-row" style="padding:var(--sp-3) var(--sp-4);">
                <div>
                  <div style="font-weight:700;font-size:0.82rem;">${z.name}</div>
                  <div style="font-size:0.68rem;color:var(--grey-400);">${z.totalDetections} detections · ${z.missions.length} missions</div>
                </div>
                <span class="status-badge ${z.recurrence === 'HIGH' ? 'badge-action-required' : z.recurrence === 'MEDIUM' ? 'badge-pending' : 'badge-active'}"><span class="status-dot"></span>${z.recurrence}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    // Render charts
    setTimeout(() => renderCharts(catCounts, riskCounts, missions), 100);
  },
  unmount() {
    _charts.forEach(c => c.destroy());
    _charts = [];
  }
};

function renderCharts(catCounts, riskCounts, missions) {
  // Category chart
  const catCanvas = document.getElementById('chart-categories');
  if (catCanvas && typeof Chart !== 'undefined') {
    _charts.push(new Chart(catCanvas, {
      type: 'doughnut',
      data: {
        labels: Object.keys(catCounts),
        datasets: [{ data: Object.values(catCounts), backgroundColor: ['#2C5282','#2C7A7B','#D69E2E','#C53030','#6B46C1','#2F855A','#3182CE','#E53E3E','#38A169','#A0AEC0'] }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { font: { size: 11, family: 'Inter' }, padding: 8 } } } }
    }));
  }

  // Missions chart
  const missCanvas = document.getElementById('chart-missions');
  if (missCanvas && typeof Chart !== 'undefined') {
    _charts.push(new Chart(missCanvas, {
      type: 'bar',
      data: {
        labels: missions.map(m => m.missionId),
        datasets: [
          { label: 'Detected', data: missions.map(m => m.detected), backgroundColor: '#3182CE' },
          { label: 'Collected', data: missions.map(m => m.collected), backgroundColor: '#2F855A' }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { font: { size: 11, family: 'Inter' } } } }, scales: { x: { ticks: { font: { size: 10 } } }, y: { beginAtZero: true, ticks: { font: { size: 10 } } } } }
    }));
  }

  // Risk chart
  const riskCanvas = document.getElementById('chart-risk');
  if (riskCanvas && typeof Chart !== 'undefined') {
    _charts.push(new Chart(riskCanvas, {
      type: 'bar',
      data: {
        labels: Object.keys(riskCounts),
        datasets: [{ label: 'Targets', data: Object.values(riskCounts), backgroundColor: ['#C53030','#E53E3E','#D69E2E','#2F855A','#A0AEC0'] }]
      },
      options: { responsive: true, maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } }
    }));
  }
}
