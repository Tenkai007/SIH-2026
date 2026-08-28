/**
 * NUEMCS — Alerts Page
 */
import store from '../store.js';
import { ALERT_SEVERITY } from '../utils/constants.js';
import { formatTime, timeAgo } from '../utils/helpers.js';

let _unsubscribes = [];

export default {
  mount(container) {
    container.className = 'main-content';
    render(container);
    const u1 = store.on('alerts', () => render(container));
    _unsubscribes.push(u1);
  },
  unmount() { _unsubscribes.forEach(u => u()); _unsubscribes = []; }
};

function render(container) {
  const alerts = store.get('alerts') || [];
  const unread = alerts.filter(a => !a.read).length;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h1 class="page-title">Alerts</h1><p class="page-subtitle">${unread} unread notifications</p></div>
      <div class="page-header-actions">
        <button class="btn btn-secondary btn-sm" id="mark-all-read">Mark All Read</button>
      </div>
    </div>
    <div class="card">
      <div class="card-body" style="padding:0;max-height:calc(100vh - 200px);overflow-y:auto;">
        ${alerts.map(a => {
          const icon = a.severity === ALERT_SEVERITY.CRITICAL ? '🔴' : a.severity === ALERT_SEVERITY.WARNING ? '🟡' : a.severity === ALERT_SEVERITY.SUCCESS ? '🟢' : '🔵';
          return `
            <div style="padding:var(--sp-3) var(--sp-5);border-bottom:1px solid var(--grey-50);display:flex;align-items:flex-start;gap:var(--sp-3);opacity:${a.read ? 0.5 : 1};cursor:pointer;" data-alert="${a.id}">
              <span style="font-size:0.85rem;flex-shrink:0;margin-top:2px;">${icon}</span>
              <div style="flex:1;min-width:0;">
                <div style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--grey-400);margin-bottom:2px;">${a.type.replace(/_/g, ' ')}</div>
                <div style="font-size:0.8rem;color:var(--grey-800);">${a.message}</div>
                <div style="font-size:0.65rem;color:var(--grey-300);margin-top:4px;">${formatTime(a.timestamp)} · ${timeAgo(a.timestamp)}</div>
              </div>
              ${a.targetId ? `<button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();window.location.hash='#/target-intel?id=${a.targetId}'">View →</button>` : ''}
              ${!a.read ? '<div style="width:8px;height:8px;border-radius:50%;background:var(--ocean-blue);flex-shrink:0;margin-top:8px;"></div>' : ''}
            </div>
          `;
        }).join('') || '<div class="empty-state"><div class="empty-state-desc">No alerts</div></div>'}
      </div>
    </div>
  `;

  // Mark all read
  container.querySelector('#mark-all-read')?.addEventListener('click', () => store.markAllAlertsRead());

  // Mark individual read on click
  container.querySelectorAll('[data-alert]').forEach(el => {
    el.addEventListener('click', () => store.markAlertRead(el.dataset.alert));
  });
}
