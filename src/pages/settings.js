/**
 * NUEMCS — Settings Page
 */
import store from '../store.js';
import { DEFAULT_WEIGHTS } from '../utils/priority-engine.js';

export default {
  mount(container) {
    container.className = 'main-content';
    const health = store.get('systemHealth') || {};
    const sensors = store.get('sensors') || [];
    const auditLog = (store.get('auditLog') || []).slice(0, 20);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left"><h1 class="page-title">Settings</h1><p class="page-subtitle">System configuration, health, and audit trail</p></div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-4);margin-bottom:var(--sp-4);">
        <div class="card">
          <div class="card-header"><h4>System Health</h4></div>
          <div class="card-body">
            ${Object.entries(health).map(([k, v]) => `
              <div class="info-row">
                <span class="info-label" style="text-transform:capitalize;">${k.replace(/([A-Z])/g, ' $1')}</span>
                <span class="status-badge badge-connected"><span class="status-dot"></span>${v}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h4>Sensor Sources</h4></div>
          <div class="card-body">
            ${sensors.map(s => `
              <div style="margin-bottom:var(--sp-3);padding-bottom:var(--sp-3);border-bottom:1px solid var(--grey-50);">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                  <span style="font-weight:700;font-size:0.82rem;">${s.sensorId}</span>
                  <span class="status-badge ${s.status === 'ACTIVE' ? 'badge-active' : 'badge-offline'}"><span class="status-dot"></span>${s.status}</span>
                </div>
                <div style="font-size:0.72rem;color:var(--grey-400);">${s.type} · ${s.source} · Range: ${s.range}m</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-4);margin-bottom:var(--sp-4);">
        <div class="card">
          <div class="card-header"><h4>Priority Engine Weights</h4></div>
          <div class="card-body">
            <div style="font-size:0.72rem;color:var(--grey-400);margin-bottom:var(--sp-3);">Configurable weights for priority score calculation</div>
            ${Object.entries(DEFAULT_WEIGHTS).map(([k, v]) => `
              <div class="info-row">
                <span class="info-label" style="text-transform:capitalize;">${k.replace(/([A-Z])/g, ' $1')}</span>
                <span class="info-value">${(v * 100).toFixed(0)}%</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h4>Demo Mode</h4></div>
          <div class="card-body">
            <div style="padding:var(--sp-3) var(--sp-4);background:var(--status-amber-bg);border:1px solid var(--status-amber-border);border-radius:var(--radius-md);font-size:0.75rem;color:var(--status-amber);font-weight:600;margin-bottom:var(--sp-4);">
              ⚠ DEMO / SIMULATION MODE — All data is simulated for SIH 2026 demonstration
            </div>
            <div class="info-row"><span class="info-label">Simulation</span><span class="info-value">${store.get('simulationMode') ? 'Active' : 'Off'}</span></div>
            <div class="info-row"><span class="info-label">Sonar</span><span class="info-value">${store.get('sonarActive') ? 'Scanning' : 'Idle'}</span></div>
            <div class="info-row"><span class="info-label">Data Source</span><span class="info-value">Simulated</span></div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h4>Audit Trail</h4></div>
        <div class="data-table-wrapper" style="max-height:400px;overflow-y:auto;">
          <table class="data-table">
            <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Target</th><th>Previous</th><th>New</th></tr></thead>
            <tbody>
              ${auditLog.map(e => `
                <tr>
                  <td class="td-mono">${new Date(e.timestamp).toLocaleTimeString('en-IN', {hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})}</td>
                  <td>${e.user}</td>
                  <td>${e.action}</td>
                  <td class="td-id">${e.targetId || '—'}</td>
                  <td>${e.previousState || '—'}</td>
                  <td>${e.newState || '—'}</td>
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
