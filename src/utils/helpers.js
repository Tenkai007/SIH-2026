// ── Formatting Helpers ───────────────────────────────────────

export function formatDate(date) {
  if (!date) return '—';
  const d = new Date(date);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatTime(date) {
  if (!date) return '—';
  const d = new Date(date);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatDateTime(date) {
  if (!date) return '—';
  return `${formatDate(date)} ${formatTime(date)}`;
}

export function formatTimestamp(date) {
  if (!date) return '—';
  const d = new Date(date);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}

export function timeAgo(date) {
  if (!date) return '—';
  const now = Date.now();
  const diff = now - new Date(date).getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return `${seconds}s ago`;
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

export function formatDuration(ms) {
  if (!ms || ms < 0) return '—';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export function formatCoord(lat, lng) {
  if (lat == null || lng == null) return '—';
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(5)}°${latDir}, ${Math.abs(lng).toFixed(5)}°${lngDir}`;
}

export function formatDepth(depth) {
  if (depth == null) return '—';
  return `${depth.toFixed(1)} m`;
}

export function formatDistance(dist) {
  if (dist == null) return '—';
  return `${dist.toFixed(0)} m`;
}

export function formatBearing(bearing) {
  if (bearing == null) return '—';
  return `${bearing.toFixed(0)}°`;
}

export function formatSize(size) {
  if (!size) return '—';
  return `${size.length.toFixed(1)} × ${size.width.toFixed(1)} m`;
}

export function formatPercentage(value) {
  if (value == null) return '—';
  return `${value.toFixed(1)}%`;
}

export function formatArea(sqm) {
  if (sqm == null) return '—';
  if (sqm >= 1000000) return `${(sqm / 1000000).toFixed(2)} km²`;
  return `${sqm.toLocaleString()} m²`;
}

// ── ID Generation ────────────────────────────────────────────

let _idCounter = 100;
export function generateId(prefix = 'ID') {
  return `${prefix}-${String(++_idCounter).padStart(3, '0')}`;
}

export function generateTargetId() {
  return generateId('D');
}

export function generateMissionId() {
  return generateId('UWC');
}

export function generateScanId() {
  return generateId('SCN');
}

export function generateAlertId() {
  return generateId('ALT');
}

// ── Calculation Helpers ──────────────────────────────────────

export function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

export function calculateBearing(lat1, lng1, lat2, lng2) {
  const dLng = toRad(lng2 - lng1);
  const y = Math.sin(dLng) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
  let bearing = Math.atan2(y, x) * (180 / Math.PI);
  return (bearing + 360) % 360;
}

// ── Random Helpers (for simulation) ──────────────────────────

export function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

export function randomInt(min, max) {
  return Math.floor(randomBetween(min, max + 1));
}

export function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomLatLng(centerLat, centerLng, radiusMeters) {
  const radiusDeg = radiusMeters / 111320;
  const lat = centerLat + (Math.random() - 0.5) * 2 * radiusDeg;
  const lng = centerLng + (Math.random() - 0.5) * 2 * radiusDeg / Math.cos(toRad(centerLat));
  return { lat: parseFloat(lat.toFixed(6)), lng: parseFloat(lng.toFixed(6)) };
}

// ── DOM Helpers ──────────────────────────────────────────────

export function el(tag, attrs = {}, children = []) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'className') {
      element.className = value;
    } else if (key === 'style' && typeof value === 'object') {
      Object.assign(element.style, value);
    } else if (key.startsWith('on') && typeof value === 'function') {
      element.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'innerHTML') {
      element.innerHTML = value;
    } else if (key === 'textContent') {
      element.textContent = value;
    } else if (key === 'dataset') {
      Object.assign(element.dataset, value);
    } else {
      element.setAttribute(key, value);
    }
  }
  if (typeof children === 'string') {
    element.textContent = children;
  } else if (Array.isArray(children)) {
    children.forEach(child => {
      if (typeof child === 'string') {
        element.appendChild(document.createTextNode(child));
      } else if (child instanceof Node) {
        element.appendChild(child);
      }
    });
  }
  return element;
}

export function clearElement(element) {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}

export function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ── Debounce ─────────────────────────────────────────────────

export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// ── Statistics ───────────────────────────────────────────────

export function countByStatus(targets) {
  const counts = {};
  targets.forEach(t => {
    counts[t.status] = (counts[t.status] || 0) + 1;
  });
  return counts;
}

export function countByCategory(targets) {
  const counts = {};
  targets.forEach(t => {
    const cat = t.category || 'Unknown';
    counts[cat] = (counts[cat] || 0) + 1;
  });
  return counts;
}

export function countByRisk(targets) {
  const counts = {};
  targets.forEach(t => {
    counts[t.environmentalRisk] = (counts[t.environmentalRisk] || 0) + 1;
  });
  return counts;
}

export function countByPriority(targets) {
  const counts = {};
  targets.forEach(t => {
    counts[t.priority] = (counts[t.priority] || 0) + 1;
  });
  return counts;
}
