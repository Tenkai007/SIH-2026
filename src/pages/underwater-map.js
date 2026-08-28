/**
 * NUEMCS — Underwater Map / Isometric Digital Twin
 * High-fidelity, clean isometric digital twin survey map matching operational maritime specifications.
 * Supports three-way synchronization and temporal target tracking.
 */
import store from '../store.js';
import router from '../router.js';
import { TARGET_STATUS } from '../utils/constants.js';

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
    const appScanState = store.get('scanState') || 'idle';
    _scanState = appScanState === 'SCANNING' ? 'scanning' : (appScanState === 'DETECTED' || appScanState === 'COMPLETE' ? 'complete' : 'idle');
    _scanProgress = _scanState === 'complete' ? 1 : 0;
    _anomalyDetected = appScanState === 'DETECTED' || appScanState === 'COMPLETE' || store.getSelectedTarget()?.targetId === 'D-027';
    _anomalyPulsePhase = 0;
    _time = 0;

    const mission = store.get('activeMission');
    const missionLoc = mission?.location?.name || 'Mumbai Harbour, Maharashtra';
    const currentTarget = store.getSelectedTarget();

    container.className = 'main-content no-padding';
    container.innerHTML = `
      <div class="twin-container" id="twin-root">
        <canvas id="twin-canvas"></canvas>

        <!-- Upper-Left: ISOMETRIC DIGITAL TWIN label -->
        <div class="twin-label">
          <div class="twin-label-icon">◈</div>
          <div>
            <div class="twin-label-title">ISOMETRIC DIGITAL TWIN</div>
            <div class="twin-label-subtitle">${missionLoc} · ZONE A</div>
          </div>
        </div>

        <!-- Upper-Right: Scan Control & Status -->
        <div class="twin-controls">
          <button class="twin-scan-btn" id="twin-scan-btn">
            <span class="twin-scan-btn-icon" id="twin-scan-icon">⦿</span>
            <span id="twin-scan-label">${_scanState === 'scanning' ? 'Scanning…' : 'Initiate Scan'}</span>
          </button>
          <div class="twin-status" id="twin-status">${_anomalyDetected ? 'TARGET ACTIVE: ' + (currentTarget?.targetId || 'D-027') : 'STANDBY'}</div>
        </div>

        <!-- Environmental & Drift Legend Overlay (Upper-Right below controls) -->
        <div class="twin-env-legend" style="position:absolute;top:68px;right:24px;background:rgba(7,18,36,0.85);border:1px solid rgba(99,179,237,0.25);border-radius:6px;padding:8px 12px;font-size:0.68rem;color:#A0AEC0;backdrop-filter:blur(4px);z-index:20;">
          <div style="font-weight:700;color:#63B3ED;margin-bottom:4px;letter-spacing:0.04em;">ENVIRONMENTAL TELEMETRY</div>
          <div>Current: <strong style="color:#FFF;">NE (048°) · 0.4 m/s</strong></div>
          <div>Tide: <strong style="color:#68D391;">Incoming (Flood)</strong> · Waves: <strong style="color:#FFF;">0.8m</strong></div>
          <div>Drift Vector: <strong style="color:#ECC94B;">2.4 m/min heading NE</strong></div>
        </div>

        <!-- Bottom-Right: Technical Coordinate Readout -->
        <div class="twin-coords-bottom-right" id="twin-coords">
          <span class="twin-coords-label">LAT:</span> ${currentTarget?.location?.lat?.toFixed(4) || '18.9400'}° N &nbsp;|&nbsp; 
          <span class="twin-coords-label">LNG:</span> ${currentTarget?.location?.lng?.toFixed(4) || '72.8000'}° E &nbsp;|&nbsp;
          <span class="twin-coords-label">TARGET:</span> <strong style="color:#ECC94B;">${currentTarget?.targetId || 'D-027'}</strong>
        </div>
      </div>
    `;

    setTimeout(() => _initCanvas(), 60);

    document.getElementById('twin-scan-btn')?.addEventListener('click', _startScan);
    window.addEventListener('resize', _onResize);

    const u1 = store.on('selectedTargetId', (id) => {
      _anomalyDetected = true;
      const coords = document.getElementById('twin-coords');
      const target = store.getSelectedTarget();
      if (coords && target) {
        coords.innerHTML = `
          <span class="twin-coords-label">LAT:</span> ${target.location.lat.toFixed(4)}° N &nbsp;|&nbsp; 
          <span class="twin-coords-label">LNG:</span> ${target.location.lng.toFixed(4)}° E &nbsp;|&nbsp;
          <span class="twin-coords-label">TARGET:</span> <strong style="color:#ECC94B;">${target.targetId}</strong>
        `;
      }
      _setStatus(`TARGET FOCUS: ${id}`);
    });

    const u2 = store.on('scanState', (state) => {
      if (state === 'SCANNING' && _scanState !== 'scanning') {
        _startScan();
      } else if (state === 'DETECTED' || state === 'COMPLETE') {
        _anomalyDetected = true;
      }
    });

    _unsubscribes.push(u1, u2);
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
      store.setScanState('DETECTED');
      store.selectTarget('D-027');
      _setStatus('ANOMALY DETECTED: D-027');
      window._nuemcsToast?.('DIGITAL TWIN ANOMALY', 'Target D-027 localized on bathymetric grid.', 'CRITICAL');
    }

    if (_scanProgress >= 1) {
      _scanState = 'complete';
      store.setScanState('COMPLETE');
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

  store.setScanState('SCANNING');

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

function _getIsoParams(w, h) {
  const cx = w * 0.49;
  const cy = h * 0.51;
  const scaleX = Math.min(w * 0.44, h * 0.72);
  const scaleY = scaleX * 0.54;
  return { cx, cy, scaleX, scaleY };
}

function _toIso(u, v, params) {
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
  _drawTargetTrackingPath(iso);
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
    const a1 = _toIso(0, t, iso);
    const b1 = _toIso(1, t, iso);
    ctx.beginPath();
    ctx.moveTo(a1.x, a1.y);
    ctx.lineTo(b1.x, b1.y);
    ctx.stroke();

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
  const u1 = 0.20, v1 = 0.22;
  const u2 = 0.82, v2 = 0.22;
  const u3 = 0.82, v3 = 0.80;
  const u4 = 0.20, v4 = 0.80;

  const p0 = _toIso(u1, v1, iso);
  const p1 = _toIso(u2, v2, iso);
  const p2 = _toIso(u3, v3, iso);
  const p3 = _toIso(u4, v4, iso);

  ctx.save();
  ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = 'rgba(52, 211, 153, 0.70)';
  ctx.font = '600 8.5px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY AREA — ZONE A (MUMBAI HARBOUR)', p0.x + 8, p0.y + 14);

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

  const leadTop = _toIso(currentU, 0.22, iso);
  const leadBottom = _toIso(currentU, 0.80, iso);

  ctx.strokeStyle = 'rgba(52, 211, 153, 0.20)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(leadTop.x, leadTop.y);
  ctx.lineTo(leadBottom.x, leadBottom.y);
  ctx.stroke();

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
  const u = 0.28, v = 0.25;
  const seabedPt = _toIso(u, v, iso);
  const elevation = 42;
  const vesselPt = { x: seabedPt.x, y: seabedPt.y - elevation };

  ctx.save();

  ctx.strokeStyle = 'rgba(96, 165, 250, 0.45)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(seabedPt.x, seabedPt.y);
  ctx.lineTo(vesselPt.x, vesselPt.y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(seabedPt.x, seabedPt.y, 3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(96, 165, 250, 0.40)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(vesselPt.x, vesselPt.y, 6.5, 0, Math.PI * 2);
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(vesselPt.x, vesselPt.y, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.fillStyle = '#DBEAFE';
  ctx.font = '700 9.5px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VESSEL-01 (TRANSDUCER)', vesselPt.x + 12, vesselPt.y + 3.5);

  ctx.restore();
}

/* ── 7. Target Temporal Tracking Path & Drift Projection ─────── */
function _drawTargetTrackingPath(iso) {
  const target = store.getSelectedTarget();
  if (!target || !_anomalyDetected) return;

  const ctx = _ctx;
  ctx.save();

  // Current normalized coords
  const currU = 0.60, currV = 0.52;
  const pCurr = _toIso(currU, currV, iso);

  // Previous observation points (P1 -> P2 -> Current)
  const pPrev1 = _toIso(0.53, 0.45, iso);
  const pPrev2 = _toIso(0.57, 0.49, iso);

  // Draw past tracking trail (Subtle dotted cyan line)
  ctx.strokeStyle = 'rgba(99, 179, 237, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 3]);

  ctx.beginPath();
  ctx.moveTo(pPrev1.x, pPrev1.y);
  ctx.lineTo(pPrev2.x, pPrev2.y);
  ctx.lineTo(pCurr.x, pCurr.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Past observation marker dots
  [pPrev1, pPrev2].forEach((p, idx) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(99, 179, 237, 0.6)';
    ctx.fill();

    ctx.fillStyle = 'rgba(160, 174, 192, 0.7)';
    ctx.font = '7.5px Inter, sans-serif';
    ctx.fillText(`T-${(2 - idx) * 5}m`, p.x + 4, p.y - 4);
  });

  // Predicted drift vector (Current -> Projected +15m search area)
  const pProj = _toIso(0.66, 0.58, iso);

  ctx.strokeStyle = 'rgba(236, 201, 75, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);

  ctx.beginPath();
  ctx.moveTo(pCurr.x, pCurr.y);
  ctx.lineTo(pProj.x, pProj.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Arrow head on projected drift
  const angle = Math.atan2(pProj.y - pCurr.y, pProj.x - pCurr.x);
  ctx.fillStyle = '#ECC94B';
  ctx.beginPath();
  ctx.moveTo(pProj.x, pProj.y);
  ctx.lineTo(pProj.x - 7 * Math.cos(angle - Math.PI / 6), pProj.y - 7 * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(pProj.x - 7 * Math.cos(angle + Math.PI / 6), pProj.y - 7 * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();

  // Projected search boundary ellipse
  ctx.beginPath();
  ctx.ellipse(pProj.x, pProj.y, 14, 8, Math.PI / 4, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(236, 201, 75, 0.4)';
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 2]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#ECC94B';
  ctx.font = '7.5px Inter, sans-serif';
  ctx.fillText('Projected Drift (+15m)', pProj.x + 10, pProj.y + 4);

  ctx.restore();
}

/* ── 8. Primary Anomaly: D-027 ────────────────────────────────── */
function _drawAnomalyTarget(iso) {
  const ctx = _ctx;
  const target = store.getSelectedTarget();
  const isClean = target?.status === TARGET_STATUS.VERIFIED_CLEAN;

  const u = 0.60, v = 0.52;
  const pt = _toIso(u, v, iso);

  ctx.save();

  if (_anomalyDetected || _scanState === 'complete') {
    if (isClean) {
      // Clean confirmed - Green beacon
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#48BB78';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 8.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#48BB78';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#48BB78';
      ctx.font = '700 9.5px Inter, sans-serif';
      ctx.fillText('D-027 · VERIFIED CLEAR', pt.x + 12, pt.y - 3);

      ctx.fillStyle = 'rgba(72, 187, 120, 0.8)';
      ctx.font = '500 8px Inter, sans-serif';
      ctx.fillText('Echo: 0dB (No Debris)', pt.x + 12, pt.y + 8);
    } else {
      // Active Anomaly - Amber/Red Pulse
      const pulseScale = (Math.sin(_anomalyPulsePhase) + 1) * 0.5;
      const r1 = 8 + pulseScale * 14;
      const alpha1 = 0.45 * (1 - pulseScale);

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r1, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(236, 201, 75, ${alpha1})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ECC94B';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 7.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#ECC94B';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(236, 201, 75, 0.45)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(pt.x - 12, pt.y); ctx.lineTo(pt.x - 7, pt.y);
      ctx.moveTo(pt.x + 7, pt.y); ctx.lineTo(pt.x + 12, pt.y);
      ctx.moveTo(pt.x, pt.y - 12); ctx.lineTo(pt.x, pt.y - 7);
      ctx.moveTo(pt.x, pt.y + 7); ctx.lineTo(pt.x, pt.y + 12);
      ctx.stroke();

      ctx.fillStyle = '#ECC94B';
      ctx.font = '700 9.5px Inter, sans-serif';
      ctx.fillText('D-027', pt.x + 12, pt.y - 3);

      ctx.fillStyle = 'rgba(236, 201, 75, 0.85)';
      ctx.font = '500 8px Inter, sans-serif';
      ctx.fillText('18.4 m · GHOST NET (DRIFTING)', pt.x + 12, pt.y + 8);
    }
  } else {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.20)';
    ctx.fill();
  }

  ctx.restore();
}

/* ── 9. Depth Scale (Right Edge) ────────────────────────────── */
function _drawDepthScale(w, h) {
  const ctx = _ctx;
  const x = w - 42;
  const yTop = h * 0.25;
  const yBottom = h * 0.75;
  const height = yBottom - yTop;

  ctx.save();

  const g = ctx.createLinearGradient(0, yTop, 0, yBottom);
  g.addColorStop(0, 'rgba(96, 165, 250, 0.45)');
  g.addColorStop(0.5, 'rgba(59, 130, 246, 0.25)');
  g.addColorStop(1, 'rgba(30, 58, 138, 0.15)');
  ctx.fillStyle = g;
  ctx.fillRect(x, yTop, 3, height);

  ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.font = '700 7.5px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('DEPTH', x - 6, yTop - 8);

  ctx.font = '500 7.5px Inter, sans-serif';
  ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';

  ctx.fillText('0 m', x - 6, yTop + 3);
  ctx.fillRect(x, yTop, 6, 1);

  ctx.fillText('12 m', x - 6, yTop + height * 0.48);
  ctx.fillRect(x, yTop + height * 0.48 - 0.5, 6, 1);

  ctx.fillText('25 m', x - 6, yBottom);
  ctx.fillRect(x, yBottom - 0.5, 6, 1);

  ctx.restore();
}
