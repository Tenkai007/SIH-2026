/**
 * NUEMCS — Dashboard Page
 * Map-centric main operational dashboard
 */

import store from '../store.js';
import { TARGET_STATUS, MAP_CONFIG } from '../utils/constants.js';
import { formatTime, formatDistance, formatDepth, timeAgo } from '../utils/helpers.js';

let _map = null;
let _markers = {};
let _unsubscribes = [];
let _animFrame = null;

function getStatusBadgeClass(status) {
  const map = {
    [TARGET_STATUS.DETECTED]: 'badge-detected',
    [TARGET_STATUS.PENDING_REVIEW]: 'badge-pending',
    [TARGET_STATUS.VERIFIED]: 'badge-verified',
    [TARGET_STATUS.ASSIGNED]: 'badge-assigned',
    [TARGET_STATUS.IN_PROGRESS]: 'badge-in-progress',
    [TARGET_STATUS.COLLECTED]: 'badge-collected',
    [TARGET_STATUS.RESCAN_REQUIRED]: 'badge-rescan',
    [TARGET_STATUS.VERIFIED_CLEAN]: 'badge-clean',
    [TARGET_STATUS.REQUIRES_FURTHER_ACTION]: 'badge-action-required',
    [TARGET_STATUS.REJECTED]: 'badge-rejected'
  };
  return map[status] || '';
}

function getMarkerColor(status) {
  const map = {
    [TARGET_STATUS.DETECTED]: '#2B6CB0',
    [TARGET_STATUS.PENDING_REVIEW]: '#D69E2E',
    [TARGET_STATUS.VERIFIED]: '#2B6CB0',
    [TARGET_STATUS.ASSIGNED]: '#3182CE',
    [TARGET_STATUS.IN_PROGRESS]: '#D69E2E',
    [TARGET_STATUS.COLLECTED]: '#2F855A',
    [TARGET_STATUS.RESCAN_REQUIRED]: '#D69E2E',
    [TARGET_STATUS.VERIFIED_CLEAN]: '#38A169',
    [TARGET_STATUS.REQUIRES_FURTHER_ACTION]: '#C53030',
    [TARGET_STATUS.REJECTED]: '#A0AEC0'
  };
  return map[status] || '#A0AEC0';
}

export default {
  mount(container) {
    const stats = store.getMissionStats();
    const mission = store.get('activeMission');

    container.className = 'main-content no-padding';
    container.innerHTML = `
      <div style="padding:var(--sp-4) var(--sp-6) 0;">
        <div class="dashboard-kpis" id="dash-kpis">
          ${renderKPIs(stats)}
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 360px;gap:0;flex:1;height:calc(100vh - var(--header-height) - 120px);padding:var(--sp-4) var(--sp-6) var(--sp-4);">
        <div class="card" style="position:relative;overflow:hidden;">
          <div id="dashboard-map" style="width:100%;height:100%;"></div>
          <div class="map-info-box" id="map-info">
            <div><span class="map-info-label">Survey: </span><span class="map-info-value">${mission?.location?.name || '—'}</span></div>
            <div style="margin-top:4px;"><span class="map-info-label">Coverage: </span><span class="map-info-value" id="map-coverage">${mission?.coverage || 0}%</span></div>
          </div>
          <div class="map-legend">
            <div class="map-legend-title">Legend</div>
            <div class="map-legend-item"><div class="map-legend-dot" style="background:#D69E2E;"></div>Pending/In Progress</div>
            <div class="map-legend-item"><div class="map-legend-dot" style="background:#2B6CB0;"></div>Detected/Verified</div>
            <div class="map-legend-item"><div class="map-legend-dot" style="background:#38A169;"></div>Collected/Clean</div>
            <div class="map-legend-item"><div class="map-legend-dot" style="background:#C53030;"></div>Action Required</div>
            <div class="map-legend-item"><div class="map-legend-dot" style="background:#1B2A4A;width:10px;height:10px;"></div>Vessel</div>
            <div class="map-legend-item"><div class="map-legend-dot" style="background:#6B46C1;width:10px;height:10px;"></div>Dive Team</div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:var(--sp-3);overflow-y:auto;padding-left:var(--sp-4);">
          ${renderSidePanel()}
        </div>
      </div>
    `;

    // Initialize map
    setTimeout(() => initMap(), 100);

    // Subscribe to state changes
    const u1 = store.on('targets', () => {
      updateKPIs();
      updateMapMarkers();
      updateActiveTargets();
    });
    const u2 = store.on('teams', () => updateMapMarkers());
    const u3 = store.on('vessels', () => updateMapMarkers());
    const u4 = store.on('alerts', () => updateRecentAlerts());
    _unsubscribes.push(u1, u2, u3, u4);
  },

  unmount() {
    _unsubscribes.forEach(u => u());
    _unsubscribes = [];
    if (_map) { _map.remove(); _map = null; }
    _markers = {};
    if (_animFrame) cancelAnimationFrame(_animFrame);
  }
};

function renderKPIs(stats) {
  return `
    <div class="kpi-card kpi-blue">
      <div class="kpi-header"><span class="kpi-label">Detected</span></div>
      <div class="kpi-value" id="kpi-detected">${stats.total}</div>
      <div class="kpi-meta"><span class="text-muted">Total objects found</span></div>
    </div>
    <div class="kpi-card kpi-amber">
      <div class="kpi-header"><span class="kpi-label">Pending Review</span></div>
      <div class="kpi-value" id="kpi-pending">${stats.pending + stats.detected}</div>
      <div class="kpi-meta"><span class="text-muted">Awaiting human verification</span></div>
    </div>
    <div class="kpi-card kpi-teal">
      <div class="kpi-header"><span class="kpi-label">In Progress</span></div>
      <div class="kpi-value" id="kpi-progress">${stats.inProgress + stats.assigned}</div>
      <div class="kpi-meta"><span class="text-muted">Active cleanup operations</span></div>
    </div>
    <div class="kpi-card kpi-green">
      <div class="kpi-header"><span class="kpi-label">Collected</span></div>
      <div class="kpi-value" id="kpi-collected">${stats.collected}</div>
      <div class="kpi-meta"><span class="text-muted">${stats.cleanupPercentage.toFixed(0)}% of total</span></div>
    </div>
    <div class="kpi-card kpi-green">
      <div class="kpi-header"><span class="kpi-label">Verified Clean</span></div>
      <div class="kpi-value" id="kpi-verified">${stats.verifiedClean}</div>
      <div class="kpi-meta"><span class="text-muted">${stats.verificationPercentage.toFixed(0)}% verified</span></div>
    </div>
    <div class="kpi-card kpi-red">
      <div class="kpi-header"><span class="kpi-label">Remaining</span></div>
      <div class="kpi-value" id="kpi-remaining">${stats.remaining}</div>
      <div class="kpi-meta"><span class="text-muted">Require attention</span></div>
    </div>
  `;
}

function renderSidePanel() {
  const targets = store.get('targets') || [];
  const activeTargets = targets.filter(t => ![TARGET_STATUS.VERIFIED_CLEAN, TARGET_STATUS.REJECTED].includes(t.status));
  const teams = store.get('teams') || [];
  const alerts = (store.get('alerts') || []).slice(0, 5);

  return `
    <div class="card" style="flex-shrink:0;">
      <div class="card-header"><h4>Active Targets (${activeTargets.length})</h4></div>
      <div class="card-body" style="padding:0;max-height:220px;overflow-y:auto;" id="dash-active-targets">
        ${activeTargets.slice(0, 10).map(t => `
          <div class="info-row" style="padding:var(--sp-2) var(--sp-4);cursor:pointer;" onclick="window.location.hash='#/target-intel?id=${t.targetId}'">
            <div>
              <div style="font-weight:700;font-size:0.8rem;color:var(--navy);">${t.targetId}</div>
              <div style="font-size:0.68rem;color:var(--grey-400);">${t.category} · ${formatDepth(t.depth)}</div>
            </div>
            <span class="status-badge ${getStatusBadgeClass(t.status)}"><span class="status-dot"></span>${t.status.replace(/_/g, ' ')}</span>
          </div>
        `).join('')}
        ${activeTargets.length === 0 ? '<div class="empty-state" style="padding:var(--sp-6);"><div class="empty-state-title">All targets cleared</div></div>' : ''}
      </div>
    </div>
    <div class="card" style="flex-shrink:0;">
      <div class="card-header"><h4>Teams</h4></div>
      <div class="card-body" style="padding:0;">
        ${teams.map(t => `
          <div class="info-row" style="padding:var(--sp-2) var(--sp-4);">
            <div>
              <div style="font-weight:600;font-size:0.8rem;">${t.name}</div>
              <div style="font-size:0.68rem;color:var(--grey-400);">${t.currentOperation ? 'Working on ' + t.currentOperation : t.completedTargets?.length + ' completed'}</div>
            </div>
            <span class="status-badge ${t.status === 'AVAILABLE' ? 'badge-active' : t.status === 'OFFLINE' ? 'badge-offline' : 'badge-in-progress'}"><span class="status-dot"></span>${t.status}</span>
          </div>
        `).join('')}
      </div>
    </div>
    <div class="card" style="flex-shrink:0;">
      <div class="card-header"><h4>Recent Alerts</h4><a href="#/alerts" style="font-size:0.72rem;">View all →</a></div>
      <div class="card-body" style="padding:0;max-height:180px;overflow-y:auto;" id="dash-recent-alerts">
        ${alerts.map(a => `
          <div class="info-row" style="padding:var(--sp-2) var(--sp-4);opacity:${a.read ? 0.6 : 1};">
            <div style="flex:1;min-width:0;">
              <div style="font-size:0.72rem;color:var(--grey-700);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${a.message}</div>
              <div style="font-size:0.62rem;color:var(--grey-300);">${timeAgo(a.timestamp)}</div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function initMap() {
  const mapEl = document.getElementById('dashboard-map');
  if (!mapEl) return;

  if (_map) {
    try { _map.remove(); } catch (e) {}
    _map = null;
  }
  if (mapEl._leaflet_id) {
    mapEl._leaflet_id = null;
  }

  _map = L.map(mapEl, {
    center: MAP_CONFIG.center,
    zoom: MAP_CONFIG.zoom,
    zoomControl: true,
    attributionControl: false
  });

  L.tileLayer(MAP_CONFIG.tileUrl, {
    attribution: MAP_CONFIG.tileAttribution,
    subdomains: MAP_CONFIG.subdomains || 'abc',
    maxZoom: MAP_CONFIG.maxZoom
  }).addTo(_map);

  updateMapMarkers();

  // Survey area boundary
  const mission = store.get('activeMission');
  if (mission?.surveyArea?.bounds) {
    const b = mission.surveyArea.bounds;
    L.rectangle([[b.south, b.west], [b.north, b.east]], {
      color: '#2C5282', weight: 2, fillOpacity: 0.04, dashArray: '8,4'
    }).addTo(_map);
  }

  setTimeout(() => _map?.invalidateSize(), 150);
  setTimeout(() => _map?.invalidateSize(), 400);
}

function updateMapMarkers() {
  if (!_map) return;

  // Clear old markers
  Object.values(_markers).forEach(m => _map.removeLayer(m));
  _markers = {};

  const targets = store.get('targets') || [];
  const layers = store.get('mapLayers') || {};

  // Target markers
  if (layers.detectedDebris !== false) {
    targets.forEach(t => {
      if (t.status === TARGET_STATUS.REJECTED) return;
      if (t.status === TARGET_STATUS.VERIFIED_CLEAN && !layers.completedZones) return;

      const color = getMarkerColor(t.status);
      const icon = L.divIcon({
        className: 'map-marker-wrapper',
        html: `<div class="map-marker" style="background:${color};">${t.targetId.split('-')[1]}</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      const marker = L.marker([t.location.lat, t.location.lng], { icon })
        .bindPopup(`
          <div class="map-popup">
            <div class="map-popup-title">${t.targetId} — ${t.category}</div>
            <div class="map-popup-row"><span class="map-popup-label">Status</span><span class="map-popup-value">${t.status.replace(/_/g, ' ')}</span></div>
            <div class="map-popup-row"><span class="map-popup-label">Depth</span><span class="map-popup-value">${formatDepth(t.depth)}</span></div>
            <div class="map-popup-row"><span class="map-popup-label">Confidence</span><span class="map-popup-value">${t.confidence}%</span></div>
            <div class="map-popup-row"><span class="map-popup-label">Priority</span><span class="map-popup-value">${t.priority}</span></div>
            <div class="map-popup-row"><span class="map-popup-label">Risk</span><span class="map-popup-value">${t.environmentalRisk}</span></div>
            ${t.assignedTeam ? `<div class="map-popup-row"><span class="map-popup-label">Team</span><span class="map-popup-value">${t.assignedTeam}</span></div>` : ''}
          </div>
        `)
        .addTo(_map);
      _markers[t.targetId] = marker;
    });
  }

  // Vessel markers
  if (layers.surveyVessel !== false) {
    (store.get('vessels') || []).forEach(v => {
      const icon = L.divIcon({
        className: 'map-marker-wrapper',
        html: `<div class="map-marker vessel">🚢</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      });
      const marker = L.marker([v.position.lat, v.position.lng], { icon })
        .bindPopup(`<div class="map-popup"><div class="map-popup-title">${v.name}</div><div class="map-popup-row"><span class="map-popup-label">Speed</span><span class="map-popup-value">${v.speed} kn</span></div><div class="map-popup-row"><span class="map-popup-label">Heading</span><span class="map-popup-value">${v.heading}°</span></div><div class="map-popup-row"><span class="map-popup-label">Status</span><span class="map-popup-value">${v.status}</span></div></div>`)
        .addTo(_map);
      _markers[v.vesselId] = marker;
    });
  }

  // Team markers
  if (layers.humanTeams !== false) {
    (store.get('teams') || []).forEach(t => {
      const icon = L.divIcon({
        className: 'map-marker-wrapper',
        html: `<div class="map-marker team">👷</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      const marker = L.marker([t.position.lat, t.position.lng], { icon })
        .bindPopup(`<div class="map-popup"><div class="map-popup-title">${t.name}</div><div class="map-popup-row"><span class="map-popup-label">Status</span><span class="map-popup-value">${t.status}</span></div><div class="map-popup-row"><span class="map-popup-label">Current</span><span class="map-popup-value">${t.currentOperation || 'None'}</span></div><div class="map-popup-row"><span class="map-popup-label">Completed</span><span class="map-popup-value">${t.completedTargets?.length || 0}</span></div></div>`)
        .addTo(_map);
      _markers[t.teamId] = marker;
    });
  }
}

function updateKPIs() {
  const stats = store.getMissionStats();
  const el = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
  el('kpi-detected', stats.total);
  el('kpi-pending', stats.pending + stats.detected);
  el('kpi-progress', stats.inProgress + stats.assigned);
  el('kpi-collected', stats.collected);
  el('kpi-verified', stats.verifiedClean);
  el('kpi-remaining', stats.remaining);
}

function updateActiveTargets() {
  const el = document.getElementById('dash-active-targets');
  if (!el) return;
  const targets = store.get('targets') || [];
  const active = targets.filter(t => ![TARGET_STATUS.VERIFIED_CLEAN, TARGET_STATUS.REJECTED].includes(t.status));
  const parentHeader = el.closest('.card')?.querySelector('.card-header h4');
  if (parentHeader) parentHeader.textContent = `Active Targets (${active.length})`;

  el.innerHTML = active.slice(0, 10).map(t => `
    <div class="info-row" style="padding:var(--sp-2) var(--sp-4);cursor:pointer;" onclick="window.location.hash='#/target-intel?id=${t.targetId}'">
      <div>
        <div style="font-weight:700;font-size:0.8rem;color:var(--navy);">${t.targetId}</div>
        <div style="font-size:0.68rem;color:var(--grey-400);">${t.category} · ${formatDepth(t.depth)}</div>
      </div>
      <span class="status-badge ${getStatusBadgeClass(t.status)}"><span class="status-dot"></span>${t.status.replace(/_/g, ' ')}</span>
    </div>
  `).join('') || '<div class="empty-state" style="padding:var(--sp-6);"><div class="empty-state-title">All targets cleared</div></div>';
}

function updateRecentAlerts() {
  const el = document.getElementById('dash-recent-alerts');
  if (!el) return;
  const alerts = (store.get('alerts') || []).slice(0, 5);
  el.innerHTML = alerts.map(a => `
    <div class="info-row" style="padding:var(--sp-2) var(--sp-4);opacity:${a.read ? 0.6 : 1};">
      <div style="flex:1;min-width:0;">
        <div style="font-size:0.72rem;color:var(--grey-700);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${a.message}</div>
        <div style="font-size:0.62rem;color:var(--grey-300);">${timeAgo(a.timestamp)}</div>
      </div>
    </div>
  `).join('');
}
