/**
 * NUEMCS — Underwater Map / Isometric Digital Twin
 * High-fidelity, clean isometric digital twin survey map matching operational maritime specifications.
 */
import store from '../store.js';

/* ── State ──────────────────────────────────────────────────── */
let _canvas = null;
let _ctx = null;
let _animFrame = null;
let _unsubscribes = [];
let _scanState = 'idle';        // idle | scanning | detected | complete
let _scanProgress = 0;          // 0 → 1
let _scanStartTime = 0;
let _anomalyDetected = false;
let _anomalyPulsePhase = 0;
let _time = 0;

const SCAN_DURATION = 6500;
const ANOMALY_TRIGGER = 0.58;   // scan progress when sweep crosses D-027 position

/* ── Page Lifecycle ─────────────────────────────────────────── */
export default {
  mount(container) {
    _scanState = 'idle';
    _scanProgress = 0;
    _anomalyDetected = false;
    _anomalyPulsePhase = 0;
    _time = 0;

    const mission = store.get('activeMission');
    const missionLoc = mission?.location?.name || 'Mumbai Harbour, Maharashtra';

    container.className = 'main-content no-padding';
    container.innerHTML = `
      <div class="twin-container" id="twin-root">
        <canvas id="twin-canvas"></canvas>

        <!-- Upper-Left: ISOMETRIC DIGITAL TWIN label -->
        <div class="twin-label">
          <div class="twin-label-icon">◈</div>
          <div>
            <div class="twin-label-title">ISOMETRIC DIGITAL TWIN</div>
            <div class="twin-label-subtitle">${missionLoc}</div>
          </div>
        </div>

        <!-- Upper-Right: Scan Control & Status -->
        <div class="twin-controls">
          <button class="twin-scan-btn" id="twin-scan-btn">
            <span class="twin-scan-btn-icon" id="twin-scan-icon">⦿</span>
            <span id="twin-scan-label">Initiate Scan</span>
          </button>
          <div class="twin-status" id="twin-status">STANDBY</div>
        </div>

        <!-- Bottom-Right: Technical Coordinate Readout -->
        <div class="twin-coords-bottom-right" id="twin-coords">
          <span class="twin-coords-label">LAT:</span> 18.94° N &nbsp;|&nbsp; <span class="twin-coords-label">LNG:</span> 72.80° E
        </div>
      </div>
    `;

    setTimeout(() => _initCanvas(), 60);

    document.getElementById('twin-scan-btn')?.addEventListener('click', _startScan);
    window.addEventListener('resize', _onResize);
  },

  unmount() {
    _unsubscribes.forEach(u => u());
    _unsubscribes = [];
    if (_animFrame) cancelAnimationFrame(_animFrame);
    _animFrame = null;
    _canvas = null;
    _ctx = null;
    window.removeEventListener('resize', _onResize);
  }
};

/* ── Canvas Setup & Responsive Sizing ───────────────────────── */
function _onResize() {
  if (_canvas) _sizeCanvas();
}

function _initCanvas() {
  _canvas = document.getElementById('twin-canvas');
  if (!_canvas) return;
  _ctx = _canvas.getContext('2d');
  _sizeCanvas();
  _loop();
}

function _sizeCanvas() {
  const root = document.getElementById('twin-root');
  if (!root || !_canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const w = root.clientWidth;
  const h = root.clientHeight;
  _canvas.width = w * dpr;
  _canvas.height = h * dpr;
  _canvas.style.width = w + 'px';
  _canvas.style.height = h + 'px';
  _ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/* ── Render Loop ────────────────────────────────────────────── */
function _loop() {
  _time += 0.016;

  /* advance scan */
  if (_scanState === 'scanning') {
    const elapsed = Date.now() - _scanStartTime;
    _scanProgress = Math.min(elapsed / SCAN_DURATION, 1);

    if (_scanProgress >= ANOMALY_TRIGGER && !_anomalyDetected) {
      _anomalyDetected = true;
      _setStatus('ANOMALY DETECTED: D-027');
    }

    if (_scanProgress >= 1) {
      _scanState = 'complete';
      _setStatus('SCAN COMPLETE');
      const btn = document.getElementById('twin-scan-btn');
      const lbl = document.getElementById('twin-scan-label');
      const ico = document.getElementById('twin-scan-icon');
      if (btn) btn.disabled = false;
      if (lbl) lbl.textContent = 'Initiate Scan';
      if (ico) ico.classList.remove('scanning');
    }
  }

  if (_anomalyDetected) {
    _anomalyPulsePhase += 0.04;
  }

  _draw();
  _animFrame = requestAnimationFrame(_loop);
}

/* ── Scan Interaction ───────────────────────────────────────── */
function _startScan() {
  if (_scanState === 'scanning') return;
  _scanState = 'scanning';
  _scanProgress = 0;
  _scanStartTime = Date.now();
  _anomalyDetected = false;
  _anomalyPulsePhase = 0;

  const btn = document.getElementById('twin-scan-btn');
  const lbl = document.getElementById('twin-scan-label');
  const ico = document.getElementById('twin-scan-icon');
  if (btn) btn.disabled = true;
  if (lbl) lbl.textContent = 'Scanning…';
  if (ico) ico.classList.add('scanning');

  _setStatus('SONAR SWEEP IN PROGRESS');
}

function _setStatus(text) {
  const el = document.getElementById('twin-status');
  if (el) el.textContent = text;
}

/* ═══════════════════════════════════════════════════════════════
   DRAWING ENGINE
   ═══════════════════════════════════════════════════════════════ */

function _cw() { return _canvas.width / (window.devicePixelRatio || 1); }
function _ch() { return _canvas.height / (window.devicePixelRatio || 1); }

/* Isometric Projection Math: Fills the container boldly and cleanly */
function _getIsoParams(w, h) {
  const cx = w * 0.49;
  const cy = h * 0.51;
  // Large scale to fill the entire card area
  const scaleX = Math.min(w * 0.44, h * 0.72);
  const scaleY = scaleX * 0.54;
  return { cx, cy, scaleX, scaleY };
}

function _toIso(u, v, params) {
  // u, v in [0, 1]
  const nu = u - 0.5;
  const nv = v - 0.5;
  return {
    x: params.cx + (nu - nv) * params.scaleX,
    y: params.cy + (nu + nv) * params.scaleY
  };
}

/* Master draw */
function _draw() {
  if (!_ctx) return;
  const w = _cw(), h = _ch();
  const iso = _getIsoParams(w, h);

  _drawBackground(w, h);
  _drawUnderwaterGrid(iso);
  _drawSurveyBoundary(iso);
  _drawSurveyAreaPolygon(iso);
  if (_scanState === 'scanning' || _scanState === 'complete') {
    _drawSonarSweep(iso);
  }
  _drawVessel(iso);
  _drawAnomalyTarget(iso);
  _drawDepthScale(w, h);
}

/* ── 1. Deep Navy Background ────────────────────────────────── */
function _drawBackground(w, h) {
  const ctx = _ctx;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#091524');
  g.addColorStop(0.5, '#0B1B2D');
  g.addColorStop(1, '#060E18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle depth radial glow
  ctx.save();
  const rg = ctx.createRadialGradient(w * 0.5, h * 0.5, 50, w * 0.5, h * 0.5, Math.max(w, h) * 0.6);
  rg.addColorStop(0, 'rgba(24, 55, 90, 0.25)');
  rg.addColorStop(1, 'rgba(5, 12, 22, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/* ── 2. Large Isometric Underwater Grid ─────────────────────── */
function _drawUnderwaterGrid(iso) {
  const ctx = _ctx;
  const divisions = 14;
  ctx.save();
  ctx.strokeStyle = 'rgba(40, 85, 140, 0.26)';
  ctx.lineWidth = 0.75;

  for (let i = 0; i <= divisions; i++) {
    const t = i / divisions;
    // Iso-U lines
    const a1 = _toIso(0, t, iso);
    const b1 = _toIso(1, t, iso);
    ctx.beginPath();
    ctx.moveTo(a1.x, a1.y);
    ctx.lineTo(b1.x, b1.y);
    ctx.stroke();

    // Iso-V lines
    const a2 = _toIso(t, 0, iso);
    const b2 = _toIso(t, 1, iso);
    ctx.beginPath();
    ctx.moveTo(a2.x, a2.y);
    ctx.lineTo(b2.x, b2.y);
    ctx.stroke();
  }
  ctx.restore();
}

/* ── 3. Survey Boundary (Dashed Blue Plane Outline) ─────────── */
function _drawSurveyBoundary(iso) {
  const ctx = _ctx;
  const p0 = _toIso(0, 0, iso);
  const p1 = _toIso(1, 0, iso);
  const p2 = _toIso(1, 1, iso);
  const p3 = _toIso(0, 1, iso);

  ctx.save();
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.50)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([7, 5]);

  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/* ── 4. Survey Area (Translucent Green Polygon) ─────────────── */
function _drawSurveyAreaPolygon(iso) {
  const ctx = _ctx;
  // Prominent surveyed quadrilateral inside the grid
  const u1 = 0.20, v1 = 0.22;
  const u2 = 0.82, v2 = 0.22;
  const u3 = 0.82, v3 = 0.80;
  const u4 = 0.20, v4 = 0.80;

  const p0 = _toIso(u1, v1, iso);
  const p1 = _toIso(u2, v2, iso);
  const p2 = _toIso(u3, v3, iso);
  const p3 = _toIso(u4, v4, iso);

  ctx.save();
  // Translucent green fill
  ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.closePath();
  ctx.fill();

  // Crisp green outline
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Technical label for survey area
  ctx.fillStyle = 'rgba(52, 211, 153, 0.70)';
  ctx.font = '600 8.5px Inter, sans-serif';
  ctx.letterSpacing = '0.08em';
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY AREA — ZONE A', p0.x + 8, p0.y + 14);

  ctx.restore();
}

/* ── 5. Sonar Scan Sweep Interaction ────────────────────────── */
function _drawSonarSweep(iso) {
  const ctx = _ctx;
  const prog = _scanProgress;
  if (prog <= 0) return;

  const uMin = 0.20;
  const uMax = 0.82;
  const currentU = uMin + prog * (uMax - uMin);

  ctx.save();

  // Swept overlay swath
  const s0 = _toIso(uMin, 0.22, iso);
  const s1 = _toIso(currentU, 0.22, iso);
  const s2 = _toIso(currentU, 0.80, iso);
  const s3 = _toIso(uMin, 0.80, iso);

  ctx.fillStyle = 'rgba(52, 211, 153, 0.09)';
  ctx.beginPath();
  ctx.moveTo(s0.x, s0.y);
  ctx.lineTo(s1.x, s1.y);
  ctx.lineTo(s2.x, s2.y);
  ctx.lineTo(s3.x, s3.y);
  ctx.closePath();
  ctx.fill();

  // Leading sonar sweep line
  const leadTop = _toIso(currentU, 0.22, iso);
  const leadBottom = _toIso(currentU, 0.80, iso);

  // Soft glow
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.20)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(leadTop.x, leadTop.y);
  ctx.lineTo(leadBottom.x, leadBottom.y);
  ctx.stroke();

  // Sharp beam line
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(leadTop.x, leadTop.y);
  ctx.lineTo(leadBottom.x, leadBottom.y);
  ctx.stroke();

  ctx.restore();
}

/* ── 6. VESSEL-01 Position Marker ───────────────────────────── */
function _drawVessel(iso) {
  const ctx = _ctx;
  // Positioned in upper-left region of the survey grid
  const u = 0.28, v = 0.25;
  const seabedPt = _toIso(u, v, iso);
  const elevation = 42; // Altitude above seabed plane
  const vesselPt = { x: seabedPt.x, y: seabedPt.y - elevation };

  ctx.save();

  // Vertical position drop line (surface to seabed)
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.45)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(seabedPt.x, seabedPt.y);
  ctx.lineTo(vesselPt.x, vesselPt.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Base projection point on grid
  ctx.beginPath();
  ctx.arc(seabedPt.x, seabedPt.y, 3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(96, 165, 250, 0.40)';
  ctx.fill();

  // Vessel Marker (Circular blue/white beacon)
  // Outer ring
  ctx.beginPath();
  ctx.arc(vesselPt.x, vesselPt.y, 6.5, 0, Math.PI * 2);
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Solid inner core
  ctx.beginPath();
  ctx.arc(vesselPt.x, vesselPt.y, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // Technical label
  ctx.fillStyle = '#DBEAFE';
  ctx.font = '700 9.5px Inter, sans-serif';
  ctx.letterSpacing = '0.06em';
  ctx.textAlign = 'left';
  ctx.fillText('VESSEL-01', vesselPt.x + 12, vesselPt.y + 3.5);

  ctx.restore();
}

/* ── 7. Primary Anomaly: D-027 ────────────────────────────────── */
function _drawAnomalyTarget(iso) {
  const ctx = _ctx;
  // Anomaly location inside the survey area
  const u = 0.60, v = 0.52;
  const pt = _toIso(u, v, iso);

  ctx.save();

  if (_anomalyDetected || _scanState === 'complete') {
    // Restrained pulse ring
    const pulseScale = (Math.sin(_anomalyPulsePhase) + 1) * 0.5;
    const r1 = 8 + pulseScale * 12;
    const alpha1 = 0.40 * (1 - pulseScale);

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r1, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(239, 68, 68, ${alpha1})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Solid Target Marker
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#EF4444';
    ctx.fill();

    // Outer Target Ring
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 7.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Subtle crosshairs
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(pt.x - 12, pt.y); ctx.lineTo(pt.x - 7, pt.y);
    ctx.moveTo(pt.x + 7, pt.y); ctx.lineTo(pt.x + 12, pt.y);
    ctx.moveTo(pt.x, pt.y - 12); ctx.lineTo(pt.x, pt.y - 7);
    ctx.moveTo(pt.x, pt.y + 7); ctx.lineTo(pt.x, pt.y + 12);
    ctx.stroke();

    // Target Technical Label
    ctx.fillStyle = '#F87171';
    ctx.font = '700 9.5px Inter, sans-serif';
    ctx.letterSpacing = '0.04em';
    ctx.textAlign = 'left';
    ctx.fillText('D-027', pt.x + 12, pt.y - 3);

    ctx.fillStyle = 'rgba(248, 113, 113, 0.70)';
    ctx.font = '500 8px Inter, sans-serif';
    ctx.fillText('18.4 m · ANOMALY', pt.x + 12, pt.y + 8);
  } else {
    // Before detection: subtle standby indicator or hidden
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.20)';
    ctx.fill();
  }

  ctx.restore();
}

/* ── 8. Depth Scale (Right Edge) ────────────────────────────── */
function _drawDepthScale(w, h) {
  const ctx = _ctx;
  const x = w - 42;
  const yTop = h * 0.25;
  const yBottom = h * 0.75;
  const height = yBottom - yTop;

  ctx.save();

  // Vertical gradient rule
  const g = ctx.createLinearGradient(0, yTop, 0, yBottom);
  g.addColorStop(0, 'rgba(96, 165, 250, 0.45)');
  g.addColorStop(0.5, 'rgba(59, 130, 246, 0.25)');
  g.addColorStop(1, 'rgba(30, 58, 138, 0.15)');
  ctx.fillStyle = g;
  ctx.fillRect(x, yTop, 3, height);

  // DEPTH Header
  ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.font = '700 7.5px Inter, sans-serif';
  ctx.letterSpacing = '0.12em';
  ctx.textAlign = 'right';
  ctx.fillText('DEPTH', x - 6, yTop - 8);

  // Depth markers
  ctx.font = '500 7.5px Inter, sans-serif';
  ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';

  // 0 m
  ctx.fillText('0 m', x - 6, yTop + 3);
  ctx.fillRect(x, yTop, 6, 1);

  // 12 m
  ctx.fillText('12 m', x - 6, yTop + height * 0.48);
  ctx.fillRect(x, yTop + height * 0.48 - 0.5, 6, 1);

  // 25 m
  ctx.fillText('25 m', x - 6, yBottom);
  ctx.fillRect(x, yBottom - 0.5, 6, 1);

  ctx.restore();
}
