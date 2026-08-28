/**
 * NUEMCS — Sidebar Component
 */

import store from '../store.js';
import router from '../router.js';
import { NAV_ITEMS } from '../utils/constants.js';

let _unsubscribes = [];

export function renderSidebar() {
  const sidebar = document.createElement('nav');
  sidebar.className = 'sidebar';
  sidebar.id = 'main-sidebar';

  sidebar.innerHTML = `
    <div class="sidebar-header">
      <div class="sidebar-logo">
        <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="10" cy="10" r="7" stroke="white" stroke-width="1.2" opacity="0.5"/>
          <circle cx="10" cy="10" r="4" stroke="white" stroke-width="1.2" opacity="0.7"/>
          <circle cx="10" cy="10" r="1.5" fill="white"/>
          <line x1="10" y1="3" x2="10" y2="1" stroke="white" stroke-width="1.2" stroke-linecap="round"/>
        </svg>
      </div>
      <div>
        <div class="sidebar-title">NUEMCS</div>
        <div class="sidebar-subtitle">Underwater Monitoring</div>
      </div>
    </div>

    <div class="sidebar-nav" id="sidebar-nav">
      <div class="sidebar-section-label">Operations</div>
      ${NAV_ITEMS.slice(0, 7).map(item => navItemHTML(item)).join('')}
      <div class="sidebar-section-label">Intelligence</div>
      ${NAV_ITEMS.slice(7, 12).map(item => navItemHTML(item)).join('')}
      <div class="sidebar-section-label">System</div>
      ${NAV_ITEMS.slice(12).map(item => navItemHTML(item)).join('')}
    </div>

    <div class="sidebar-footer">
      <div class="sidebar-user" id="sidebar-user">
        <div class="sidebar-user-avatar">RS</div>
        <div class="sidebar-user-info">
          <div class="sidebar-user-name">Cdr. R. Sharma</div>
          <div class="sidebar-user-role">Mission Operator</div>
        </div>
      </div>
      <div class="sidebar-demo-badge">
        <span style="width:6px;height:6px;border-radius:50%;background:#ECC94B;"></span>
        Demo / Simulation Mode
      </div>
    </div>
  `;

  // Navigation click handlers
  sidebar.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const route = item.dataset.route;
      router.navigate(route);
    });
  });

  // Listen for route changes to update active state
  const unsub = router.onNavigate((route) => {
    updateActiveNav(sidebar, route);
  });
  _unsubscribes.push(unsub);

  // Listen for alert count changes
  const unsub2 = store.on('alerts', (alerts) => {
    const unread = (alerts || []).filter(a => !a.read).length;
    const badge = sidebar.querySelector('.nav-item[data-route="alerts"] .nav-badge');
    if (badge) {
      badge.textContent = unread;
      badge.style.display = unread > 0 ? '' : 'none';
    }
  });
  _unsubscribes.push(unsub2);

  return sidebar;
}

function navItemHTML(item) {
  const unreadCount = item.id === 'alerts' ? (store.get('alerts') || []).filter(a => !a.read).length : 0;
  return `
    <div class="nav-item" data-route="${item.id}" id="nav-${item.id}">
      <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        ${getIconPath(item.icon)}
      </svg>
      <span>${item.label}</span>
      ${item.id === 'alerts' ? `<span class="nav-badge" style="display:${unreadCount > 0 ? '' : 'none'}">${unreadCount}</span>` : ''}
    </div>
  `;
}

function updateActiveNav(sidebar, route) {
  sidebar.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.route === route);
  });
}

function getIconPath(icon) {
  const icons = {
    'layout-dashboard': '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="4"/><rect x="14" y="10" width="7" height="11"/><rect x="3" y="13" width="7" height="8"/>',
    'clipboard-list': '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
    'radar': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><line x1="12" y1="2" x2="12" y2="6"/>',
    'map': '<polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/>',
    'scan-search': '<circle cx="10" cy="10" r="7"/><path d="M21 21l-6-6"/><path d="M10 7v6M7 10h6"/>',
    'crosshair': '<circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/>',
    'hard-hat': '<path d="M2 18a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v2z"/><path d="M10 15V6a2 2 0 0 1 4 0v9"/><path d="M4 15v-3a8 8 0 0 1 16 0v3"/>',
    'network': '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><line x1="12" y1="8" x2="5" y2="16"/><line x1="12" y1="8" x2="19" y2="16"/>',
    'check-circle': '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    'history': '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    'bar-chart-3': '<path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/>',
    'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>',
    'bell': '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    'users': '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'settings': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>'
  };
  return icons[icon] || '<circle cx="12" cy="12" r="10"/>';
}

export function unmountSidebar() {
  _unsubscribes.forEach(u => u());
  _unsubscribes = [];
}
