/**
 * NUEMCS — Header Component
 */

import store from '../store.js';
import { formatTime } from '../utils/helpers.js';

let _clockInterval = null;
let _unsubscribes = [];

export function renderHeader() {
  const header = document.createElement('header');
  header.className = 'app-header';
  header.id = 'app-header';

  const mission = store.get('activeMission');
  const statusClass = mission?.status === 'ACTIVE' ? 'active' : mission?.status === 'PAUSED' ? 'paused' : 'planning';

  header.innerHTML = `
    <div class="header-mission">
      <span class="header-mission-id">MISSION #${mission?.missionId || '—'}</span>
      <span class="header-mission-status ${statusClass}" id="header-mission-status">
        <span class="status-dot"></span>
        ${mission?.status || 'N/A'}
      </span>
    </div>

    <div class="header-spacer"></div>

    <div class="header-meta">
      <div class="header-meta-item">
        <span class="meta-label">Operator</span>
        <span class="meta-value">${store.get('currentUser')?.name || '—'}</span>
      </div>
      <div class="header-meta-item">
        <span class="meta-label">Coverage</span>
        <span class="meta-value" id="header-coverage">${mission?.coverage || 0}%</span>
      </div>
      <div class="header-meta-item">
        <span class="meta-label">Cleanup</span>
        <span class="meta-value" id="header-cleanup">—</span>
      </div>
    </div>

    <div class="header-actions">
      <div class="header-system-status operational" id="header-sys-status">
        <span class="status-dot"></span>
        <span>Operational</span>
      </div>

      <button class="header-btn" id="header-notifications" data-tooltip="Notifications">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
        <span class="badge-dot" id="header-notif-dot" style="display:none"></span>
      </button>

      <span class="header-clock" id="header-clock">${formatTime(Date.now())}</span>
    </div>
  `;

  // Start clock
  _clockInterval = setInterval(() => {
    const clockEl = document.getElementById('header-clock');
    if (clockEl) clockEl.textContent = formatTime(Date.now());
  }, 1000);

  // Listen for mission changes
  const unsub1 = store.on('activeMission', (mission) => {
    const statusEl = document.getElementById('header-mission-status');
    const coverageEl = document.getElementById('header-coverage');
    const cleanupEl = document.getElementById('header-cleanup');
    if (statusEl) {
      const cls = mission?.status === 'ACTIVE' ? 'active' : mission?.status === 'PAUSED' ? 'paused' : 'planning';
      statusEl.className = `header-mission-status ${cls}`;
      statusEl.innerHTML = `<span class="status-dot"></span>${mission?.status || 'N/A'}`;
    }
    if (coverageEl) coverageEl.textContent = `${mission?.coverage || 0}%`;
    if (cleanupEl) {
      const stats = store.getMissionStats();
      cleanupEl.textContent = `${stats.cleanupPercentage.toFixed(0)}%`;
    }
  });
  _unsubscribes.push(unsub1);

  // Listen for alerts
  const unsub2 = store.on('alerts', (alerts) => {
    const dot = document.getElementById('header-notif-dot');
    const unread = (alerts || []).filter(a => !a.read).length;
    if (dot) dot.style.display = unread > 0 ? '' : 'none';
  });
  _unsubscribes.push(unsub2);

  // Listen for targets (for cleanup %)
  const unsub3 = store.on('targets', () => {
    const cleanupEl = document.getElementById('header-cleanup');
    if (cleanupEl) {
      const stats = store.getMissionStats();
      cleanupEl.textContent = `${stats.cleanupPercentage.toFixed(0)}%`;
    }
  });
  _unsubscribes.push(unsub3);

  // Update cleanup on mount
  setTimeout(() => {
    const cleanupEl = document.getElementById('header-cleanup');
    if (cleanupEl) {
      const stats = store.getMissionStats();
      cleanupEl.textContent = `${stats.cleanupPercentage.toFixed(0)}%`;
    }
  }, 100);

  // Notification click
  header.querySelector('#header-notifications')?.addEventListener('click', () => {
    window.location.hash = '#/alerts';
  });

  return header;
}

export function unmountHeader() {
  if (_clockInterval) {
    clearInterval(_clockInterval);
    _clockInterval = null;
  }
  _unsubscribes.forEach(u => u());
  _unsubscribes = [];
}
