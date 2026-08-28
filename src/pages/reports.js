/**
 * NUEMCS — Reports Page
 */
import store from '../store.js';
import { TARGET_STATUS } from '../utils/constants.js';
import { formatDate, formatTime, formatArea, formatDuration, countByCategory } from '../utils/helpers.js';
import { generateMissionReportAI } from '../utils/gemini.js';

export default {
  mount(container) {
    container.className = 'main-content';
    const mission = store.get('activeMission');
    const targets = store.get('targets') || [];
    const teams = store.get('teams') || [];
    const stats = store.getMissionStats();
    const catCounts = countByCategory(targets);
    const nodes = store.get('networkNodes') || [];
    const auditLog = (store.get('auditLog') || []).slice(0, 15);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left"><h1 class="page-title">Mission Report</h1><p class="page-subtitle">Professional mission report — ready for export</p></div>
        <div class="page-header-actions" style="display:flex;gap:var(--sp-2);">
          <button class="btn btn-secondary" id="btn-gemini-report" style="background:#1B2A4A;color:#fff;border-color:#3182CE;display:flex;align-items:center;gap:6px;">
            <span>✨</span> Generate AI Executive Debrief
          </button>
          <button class="btn btn-primary" onclick="window.print()">🖨 Print / Export PDF</button>
        </div>
      </div>

      <div class="report-preview">
        <div class="report-header">
          <div style="font-size:0.65rem;text-transform:uppercase;letter-spacing:0.1em;color:var(--grey-400);margin-bottom:var(--sp-2);">National Underwater Environmental Monitoring & Cleanup System</div>
          <h1 class="report-title">Mission Report</h1>
          <div class="report-meta">${mission?.missionId} · ${mission?.name} · ${formatDate(mission?.startTime)}</div>
        </div>

        <div class="report-section">
          <div class="report-section-title">Mission Summary</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:var(--sp-4);">
            <div><div class="info-label">Mission ID</div><div class="info-value">${mission?.missionId}</div></div>
            <div><div class="info-label">Name</div><div class="info-value">${mission?.name}</div></div>
            <div><div class="info-label">Location</div><div class="info-value">${mission?.location?.name}</div></div>
            <div><div class="info-label">Date</div><div class="info-value">${formatDate(mission?.startTime)}</div></div>
            <div><div class="info-label">Duration</div><div class="info-value">${formatDuration(Date.now() - (mission?.startTime || Date.now()))}</div></div>
            <div><div class="info-label">Vessel</div><div class="info-value">${(store.get('vessels') || [])[0]?.name || '—'}</div></div>
            <div><div class="info-label">Operator</div><div class="info-value">${store.get('currentUser')?.name}</div></div>
            <div><div class="info-label">Teams</div><div class="info-value">${teams.map(t => t.name).join(', ')}</div></div>
            <div><div class="info-label">Survey Area</div><div class="info-value">${formatArea(mission?.surveyArea?.totalArea)}</div></div>
          </div>
        </div>

        <div class="report-section">
          <div class="report-section-title">Survey Results</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:var(--sp-4);">
            <div><div class="info-label">Coverage</div><div class="info-value" style="font-size:1.2rem;font-weight:800;">${mission?.coverage}%</div></div>
            <div><div class="info-label">Objects Detected</div><div class="info-value" style="font-size:1.2rem;font-weight:800;">${stats.total}</div></div>
            <div><div class="info-label">Objects Collected</div><div class="info-value" style="font-size:1.2rem;font-weight:800;">${stats.collected}</div></div>
            <div><div class="info-label">Clearance</div><div class="info-value" style="font-size:1.2rem;font-weight:800;color:var(--status-green);">${stats.cleanupPercentage.toFixed(1)}%</div></div>
          </div>
        </div>

        <div class="report-section">
          <div class="report-section-title">Debris Classification</div>
          <table class="data-table">
            <thead><tr><th>Category</th><th>Count</th><th>Percentage</th></tr></thead>
            <tbody>${Object.entries(catCounts).sort((a,b) => b[1] - a[1]).map(([cat, count]) =>
              `<tr><td>${cat}</td><td>${count}</td><td>${(count / stats.total * 100).toFixed(1)}%</td></tr>`
            ).join('')}</tbody>
          </table>
        </div>

        <div class="report-section">
          <div class="report-section-title">Team Performance</div>
          <table class="data-table">
            <thead><tr><th>Team</th><th>Assigned</th><th>Completed</th><th>Status</th></tr></thead>
            <tbody>${teams.map(t =>
              `<tr><td>${t.name}</td><td>${t.assignedTargets?.length || 0}</td><td>${t.completedTargets?.length || 0}</td><td>${t.status}</td></tr>`
            ).join('')}</tbody>
          </table>
        </div>

        <div class="report-section">
          <div class="report-section-title">Network</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:var(--sp-3);">
            ${nodes.map(n => `<div class="info-row"><span class="info-label">${n.name}</span><span class="info-value">${n.status}</span></div>`).join('')}
          </div>
        </div>

        <div class="report-section">
          <div class="report-section-title">Mission Timeline</div>
          <div class="timeline" style="font-size:0.75rem;">
            ${auditLog.slice().reverse().map(e => `
              <div class="timeline-item info">
                <div class="timeline-dot"></div>
                <div class="timeline-time">${formatTime(e.timestamp)}</div>
                <div class="timeline-title">${e.action}</div>
                <div class="timeline-desc">${e.user}${e.targetId ? ' · ' + e.targetId : ''}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="report-section" id="gemini-report-section" style="display:none;background:var(--status-blue-bg);border:1px solid var(--status-blue-border);border-radius:var(--radius-md);">
          <div class="report-section-title" style="color:var(--gov-blue);display:flex;align-items:center;gap:6px;">
            <span>✨</span> Gemini 1.5 AI Operational Mission Debrief
          </div>
          <div id="gemini-report-content" style="font-size:0.78rem;line-height:1.6;color:var(--grey-900);"></div>
        </div>

        <div style="padding:var(--sp-6) var(--sp-8);text-align:center;border-top:2px solid var(--navy);">
          <div style="font-size:0.68rem;color:var(--grey-400);">NUEMCS — SIH 2026 Prototype · This is not an official government document.</div>
        </div>
      </div>
    `;

    const reportBtn = container.querySelector('#btn-gemini-report');
    const reportSec = container.querySelector('#gemini-report-section');
    const reportOut = container.querySelector('#gemini-report-content');

    if (reportBtn && reportSec && reportOut) {
      reportBtn.addEventListener('click', async () => {
        reportBtn.disabled = true;
        reportBtn.innerHTML = '<span>⏳</span> Synthesizing Report with Gemini...';
        reportSec.style.display = 'block';
        reportOut.innerHTML = '<em>Connecting to Google Gemini 1.5 Flash... Analyzing multi-zone sonar telemetry, diver clearances, and environmental metrics...</em>';

        try {
          const debrief = await generateMissionReportAI({
            missionId: mission?.missionId || 'UWC-024',
            name: mission?.name || 'Mumbai Harbour Survey',
            location: mission?.location?.name || 'Mumbai Harbour',
            totalDetections: stats.total,
            collected: stats.collected,
            clearancePercentage: stats.cleanupPercentage,
            remaining: stats.remaining,
            categories: catCounts
          });

          reportOut.innerHTML = debrief.replace(/\\n/g, '<br/>').replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>');
          reportBtn.innerHTML = '<span>✨</span> Refresh AI Debrief';
          reportSec.scrollIntoView({ behavior: 'smooth' });
        } catch (err) {
          reportOut.innerHTML = `<span style="color:var(--status-red);">Failed to generate AI report: ${err.message}</span>`;
          reportBtn.innerHTML = '<span>⚠️</span> Retry AI Debrief';
        } finally {
          reportBtn.disabled = false;
        }
      });
    }
  },
  unmount() {}
};
