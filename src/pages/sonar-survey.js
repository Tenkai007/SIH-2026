/**
 * NUEMCS — Sonar Survey Page
 * 360° Radial Marine Sonar Scanner & Anomaly Detector
 */
import store from '../store.js';
import router from '../router.js';
import { SONAR_RANGES, TARGET_STATUS_LABELS } from '../utils/constants.js';
import { getOperatingDeskCardHTML, bindOperatingDeskEvents } from '../components/operating-desk.js';

let _canvasCtx = null;
let _sweepAngle = 0;
let _animFrame = null;
let _unsubscribes = [];
let _detections = [];
let _detectedTargetId = null;
let _pulseRadius = 0;
let _pulseAlpha = 1;
let _scanProgress = 0;

export default {
  mount(container) {
    container.className = 'main-content';
    const sonarActive = store.get('sonarActive') || false;
    const scanState = store.get('scanState') || 'IDLE';
    const sonarRange = store.get('sonarRange') || 500;
    const selectedTarget = store.getSelectedTarget();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <div style="display:flex;align-items:center;gap:var(--sp-2);">
            <h1 class="page-title">Sonar Survey</h1>
            <span class="sonar-sim-tag">SIMULATION MODE</span>
          </div>
          <p class="page-subtitle">360° Active Radial Sonar · Acoustic Return & Debris Detection</p>
        </div>
        <div class="page-header-actions">
          <span class="status-badge" id="sonar-status-badge">
            <span class="status-dot"></span><span id="sonar-status-text">${scanState}</span>
          </span>
        </div>
      </div>

      <div class="sonar-layout">
        <!-- Main Sonar Canvas Area -->
        <div class="sonar-display-area">
          <div class="card sonar-main-card">
            <div class="card-header" style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.08);background:#071224;">
              <div style="display:flex;align-items:center;gap:var(--sp-3);">
                <div class="sonar-radar-icon">◎</div>
                <div>
                  <div style="font-weight:700;font-size:0.85rem;color:#E2E8F0;letter-spacing:0.04em;">RADIAL ACOUSTIC TRANSDUCER (MB-360)</div>
                  <div style="font-size:0.68rem;color:#718096;">Frequency: 450 kHz · Beam: 1.2° · Heading: 000°T</div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:var(--sp-2);">
                <span class="sonar-live-tag">LIVE FEED</span>
              </div>
            </div>

            <div class="card-body sonar-canvas-wrapper" style="display:flex;flex-direction:column;align-items:center;padding:var(--sp-4);background:#040D1A;position:relative;">
              <div class="sonar-container" id="sonar-wrapper">
                <canvas class="sonar-canvas" id="sonar-canvas"></canvas>
              </div>

              <!-- Real-time Scan Progress Bar -->
              <div class="sonar-scan-progress-bar" id="sonar-progress-container" style="width:100%;max-width:520px;margin-top:var(--sp-3);">
                <div style="display:flex;justify-content:space-between;font-size:0.68rem;color:#718096;margin-bottom:4px;">
                  <span>SWEEP ANGLE: <strong id="sonar-bearing-display" style="color:#63B3ED;">000°</strong></span>
                  <span>SECTOR COVERAGE: <strong id="sonar-pct-display" style="color:#68D391;">${_scanProgress}%</strong></span>
                </div>
                <div style="height:4px;background:#1A202C;border-radius:2px;overflow:hidden;">
                  <div id="sonar-progress-fill" style="height:100%;width:${_scanProgress}%;background:linear-gradient(90deg, #3182CE, #38A169);transition:width 0.1s;"></div>
                </div>
              </div>

              <!-- Controls Toolbar -->
              <div class="sonar-toolbar" style="margin-top:var(--sp-4);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;width:100%;max-width:520px;gap:var(--sp-3);">
                <div class="sonar-range-controls">
                  <span style="font-size:0.68rem;color:#718096;margin-right:6px;font-weight:600;">RANGE:</span>
                  ${SONAR_RANGES.map(r => `<button class="sonar-range-btn ${r === sonarRange ? 'active' : ''}" data-range="${r}">${r}m</button>`).join('')}
                </div>
                <div style="display:flex;gap:var(--sp-2);">
                  <button class="btn btn-primary btn-sm" id="sonar-start" style="min-width:100px;font-weight:600;">
                    ${sonarActive ? '❚❚ Pause' : '▶ Start Scan'}
                  </button>
                  <button class="btn btn-secondary btn-sm" id="sonar-reset" style="background:#1A202C;color:#CBD5E0;border-color:#2D3748;">
                    ↺ Reset
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Target Detection Card (Dynamic popup when D-027 is detected) -->
          <div id="sonar-detection-banner" class="sonar-detection-card" style="display:${scanState === 'DETECTED' || scanState === 'ANALYZING' || scanState === 'COMPLETE' ? 'block' : 'none'};">
            <div class="sonar-detection-header">
              <div style="display:flex;align-items:center;gap:var(--sp-2);">
                <span class="sonar-alert-dot pulse"></span>
                <span style="font-weight:700;font-size:0.85rem;color:#FED7D7;letter-spacing:0.04em;">SONAR ANOMALY DETECTED — TARGET D-027</span>
              </div>
              <span class="status-badge badge-action-required">NEW DETECTION</span>
            </div>

            <div class="sonar-detection-grid">
              <div class="sonar-det-cell">
                <span class="det-lbl">TARGET ID</span>
                <span class="det-val highlight">D-027</span>
              </div>
              <div class="sonar-det-cell">
                <span class="det-lbl">BEARING</span>
                <span class="det-val">143° (SE)</span>
              </div>
              <div class="sonar-det-cell">
                <span class="det-lbl">RANGE</span>
                <span class="det-val">320 m</span>
              </div>
              <div class="sonar-det-cell">
                <span class="det-lbl">DEPTH</span>
                <span class="det-val">18.4 m</span>
              </div>
              <div class="sonar-det-cell">
                <span class="det-lbl">ACOUSTIC SIGNAL</span>
                <span class="det-val" style="color:#48BB78;">87% Intensity</span>
              </div>
              <div class="sonar-det-cell">
                <span class="det-lbl">AI CLASSIFICATION</span>
                <span class="det-val" style="color:#ECC94B;">Possible Fishing Net</span>
              </div>
              <div class="sonar-det-cell">
                <span class="det-lbl">AI CONFIDENCE</span>
                <span class="det-val" style="color:#63B3ED;">87% (High)</span>
              </div>
              <div class="sonar-det-cell">
                <span class="det-lbl">PRIORITY</span>
                <span class="det-val" style="color:#F56565;">HIGH PRIORITY</span>
              </div>
            </div>

            <div class="sonar-detection-footer">
              <div style="font-size:0.68rem;color:#A0AEC0;display:flex;align-items:center;gap:6px;">
                <span>ℹ</span>
                <span>Sensor-derived telemetry. Human verification required before team dispatch.</span>
              </div>
              <div style="display:flex;gap:var(--sp-2);">
                <button class="btn btn-primary btn-sm" id="btn-register-target" style="background:#3182CE;font-weight:700;">
                  ✓ Register & Open in Operating Desk
                </button>
                <button class="btn btn-secondary btn-sm" id="btn-view-marine-map" style="background:#2D3748;color:#FFF;border-color:#4A5568;">
                  🗺 Focus on Marine Map
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Sidebar / Statistics Area (Right Column) -->
        <div class="sonar-controls-area">
          <!-- Primary Top Section: Operating Desk / Workflow Controller -->
          <div id="sonar-operating-desk-slot">
            ${getOperatingDeskCardHTML(selectedTarget, scanState)}
          </div>

          <div class="card">
            <div class="card-header"><h4>Sensor Source</h4></div>
            <div class="card-body">
              ${(store.get('sensors') || []).map(s => `
                <div class="info-row">
                  <span class="info-label">${s.sensorId}</span>
                  <span class="status-badge ${s.status === 'ACTIVE' ? 'badge-active' : 'badge-offline'}"><span class="status-dot"></span>${s.status}</span>
                </div>
                <div style="font-size:0.68rem;color:var(--grey-400);margin-bottom:var(--sp-3);">${s.type} · Range: ${s.range}m</div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h4>Scan Telemetry</h4></div>
            <div class="card-body" id="sonar-stats">
              <div class="info-row"><span class="info-label">Coverage</span><span class="info-value" id="sonar-coverage">${store.get('activeMission')?.coverage || 0}%</span></div>
              <div class="info-row"><span class="info-label">Detections</span><span class="info-value" id="sonar-detections">${(store.get('targets') || []).length}</span></div>
              <div class="info-row"><span class="info-label">Range</span><span class="info-value">${sonarRange}m</span></div>
              <div class="info-row"><span class="info-label">Sweep Rate</span><span class="info-value">12 RPM (360° Radial)</span></div>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h4>Recent Detections</h4></div>
            <div class="card-body" style="padding:0;max-height:220px;overflow-y:auto;" id="sonar-recent">
              ${renderRecentDetections()}
            </div>
          </div>
        </div>
      </div>
    `;

    bindOperatingDeskEvents(container);
    updateStatusBadge(container, scanState, sonarActive);

    // Initialize Canvas
    setTimeout(() => initCanvas(), 100);

    // Range buttons
    container.querySelectorAll('.sonar-range-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.sonar-range-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        store.setSonarRange(parseInt(btn.dataset.range));
        if (_canvasCtx) drawSonar(_sweepAngle);
      });
    });

    // Start / Pause
    container.querySelector('#sonar-start').addEventListener('click', (e) => {
      const active = store.get('sonarActive');
      if (!active) {
        store.setSonarActive(true);
        store.setScanState('SCANNING');
        e.target.textContent = '❚❚ Pause';
        startSweep();
      } else {
        store.setSonarActive(false);
        e.target.textContent = '▶ Start Scan';
        stopSweep();
      }
      updateStatusBadge(container, store.get('scanState'), store.get('sonarActive'));
    });

    // Reset
    container.querySelector('#sonar-reset').addEventListener('click', () => {
      store.setSonarActive(false);
      store.setScanState('IDLE');
      _sweepAngle = 0;
      _scanProgress = 0;
      _detectedTargetId = null;
      stopSweep();

      const btn = container.querySelector('#sonar-start');
      if (btn) btn.textContent = '▶ Start Scan';

      const banner = document.getElementById('sonar-detection-banner');
      if (banner) banner.style.display = 'none';

      updateProgressUI(0, 0);
      updateStatusBadge(container, 'IDLE', false);
      if (_canvasCtx) drawSonar(0);
    });

    // Register target button
    container.querySelector('#btn-register-target')?.addEventListener('click', () => {
      store.selectTarget('D-027');
      store.setScanState('COMPLETE');
      store.addWorkflowEvent('D-027', 'Target registered from Sonar Survey into Central Operating Desk', 'Operator');
      window._nuemcsToast?.('TARGET REGISTERED', 'D-027 registered. Opening Operating Desk workflow.', 'SUCCESS');
      router.navigate('underwater-map');
    });

    // View on map
    container.querySelector('#btn-view-marine-map')?.addEventListener('click', () => {
      store.selectTarget('D-027');
      router.navigate('underwater-map');
    });

    // Subscriptions
    const refreshDesk = () => {
      const slot = document.getElementById('sonar-operating-desk-slot');
      if (slot) {
        slot.innerHTML = getOperatingDeskCardHTML(store.getSelectedTarget(), store.get('scanState'));
        bindOperatingDeskEvents(slot);
      }
    };

    const u1 = store.on('targets', () => {
      const el = document.getElementById('sonar-detections');
      if (el) el.textContent = (store.get('targets') || []).length;
      const rEl = document.getElementById('sonar-recent');
      if (rEl) rEl.innerHTML = renderRecentDetections();
      refreshDesk();
    });

    const u2 = store.on('scanState', (state) => {
      updateStatusBadge(container, state, store.get('sonarActive'));
      refreshDesk();
    });

    const u3 = store.on('selectedTargetId', (id) => {
      refreshDesk();
    });

    _unsubscribes.push(u1, u2, u3);

    if (sonarActive) startSweep();
  },

  unmount() {
    stopSweep();
    _unsubscribes.forEach(u => u());
    _unsubscribes = [];
    _canvasCtx = null;
  }
};

function updateStatusBadge(container, state, active) {
  const badge = container.querySelector('#sonar-status-badge');
  const text = container.querySelector('#sonar-status-text');
  if (!badge || !text) return;

  text.textContent = state || (active ? 'SCANNING' : 'IDLE');
  badge.className = 'status-badge';

  if (state === 'DETECTED') {
    badge.classList.add('badge-action-required');
  } else if (state === 'SCANNING' || active) {
    badge.classList.add('badge-active');
  } else if (state === 'COMPLETE') {
    badge.classList.add('badge-clean');
  } else {
    badge.classList.add('badge-offline');
  }
}

function renderRecentDetections() {
  const targets = (store.get('targets') || []).slice(-6).reverse();
  return targets.map(t => `
    <div class="info-row sonar-recent-row" style="padding:var(--sp-2) var(--sp-4);cursor:pointer;" onclick="(function(){
      window._nuemcsStore?.selectTarget('${t.targetId}');
    })()">
      <div>
        <span style="font-weight:700;font-size:0.78rem;color:${t.targetId === 'D-027' ? '#ECC94B' : 'var(--navy)'};">${t.targetId}</span>
        <span style="font-size:0.68rem;color:var(--grey-400);margin-left:var(--sp-2);">${t.category}</span>
      </div>
      <span style="font-size:0.68rem;color:${t.confidence > 80 ? '#38A169' : '#D69E2E'};font-weight:600;">${t.confidence}% conf</span>
    </div>
  `).join('') || '<div class="empty-state" style="padding:var(--sp-4);"><div class="empty-state-desc">No detections yet</div></div>';
}

function initCanvas() {
  const canvas = document.getElementById('sonar-canvas');
  if (!canvas) return;
  const wrapper = document.getElementById('sonar-wrapper');
  const size = Math.min(wrapper.clientWidth || 500, wrapper.clientHeight || 500, 520);
  canvas.width = size * 2;
  canvas.height = size * 2;
  canvas.style.width = size + 'px';
  canvas.style.height = size + 'px';
  _canvasCtx = canvas.getContext('2d');

  // Build detection points from targets
  const targets = store.get('targets') || [];
  const range = store.get('sonarRange') || 500;

  _detections = targets.map(t => ({
    angle: (t.bearing || 0) * Math.PI / 180,
    dist: Math.min(0.95, Math.max(0.1, (t.distance || 250) / range)),
    status: t.status,
    id: t.targetId,
    category: t.category,
    confidence: t.confidence
  }));

  drawSonar(_sweepAngle);
}

function startSweep() {
  if (_animFrame) return;
  const step = () => {
    if (!store.get('sonarActive')) {
      _animFrame = null;
      return;
    }
    _sweepAngle = (_sweepAngle + 0.02) % (Math.PI * 2);

    const deg = Math.round((_sweepAngle * 180 / Math.PI));
    _scanProgress = Math.min(100, Math.round((_sweepAngle / (Math.PI * 2)) * 100));

    updateProgressUI(deg, _scanProgress);

    // Target D-027 detection threshold trigger: bearing ~143° (2.49 rad)
    // Check if sweep has reached D-027's bearing window
    const targetBearingRad = 143 * Math.PI / 180; // ~2.495
    const angleDiff = Math.abs(_sweepAngle - targetBearingRad);

    if (angleDiff < 0.03 && !_detectedTargetId) {
      _detectedTargetId = 'D-027';
      store.setScanState('DETECTED');
      store.selectTarget('D-027');
      _pulseRadius = 1;
      _pulseAlpha = 1;

      const banner = document.getElementById('sonar-detection-banner');
      if (banner) banner.style.display = 'block';

      window._nuemcsToast?.('SONAR DETECTION', 'Target D-027 (Possible Fishing Net) detected at 143° / 320m', 'CRITICAL');
    }

    drawSonar(_sweepAngle);
    _animFrame = requestAnimationFrame(step);
  };
  _animFrame = requestAnimationFrame(step);
}

function stopSweep() {
  if (_animFrame) {
    cancelAnimationFrame(_animFrame);
    _animFrame = null;
  }
}

function updateProgressUI(bearingDeg, pct) {
  const bEl = document.getElementById('sonar-bearing-display');
  if (bEl) bEl.textContent = `${String(bearingDeg).padStart(3, '0')}°`;

  const pEl = document.getElementById('sonar-pct-display');
  if (pEl) pEl.textContent = `${pct}%`;

  const fEl = document.getElementById('sonar-progress-fill');
  if (fEl) fEl.style.width = `${pct}%`;
}

function drawSonar(sweep) {
  const ctx = _canvasCtx;
  if (!ctx) return;
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(cx, cy) - 36;
  const range = store.get('sonarRange') || 500;

  // Background - Deep Marine Navy
  ctx.fillStyle = '#05101E';
  ctx.fillRect(0, 0, w, h);

  // Outer bezel ring
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  ctx.strokeStyle = '#102A45';
  ctx.lineWidth = 12;
  ctx.stroke();

  // Degree ticks around perimeter (every 10 deg, major every 30)
  for (let d = 0; d < 360; d += 10) {
    const rad = (d - 90) * Math.PI / 180;
    const isMajor = d % 30 === 0;
    const tickLen = isMajor ? 10 : 5;
    const x1 = cx + Math.cos(rad) * (r + 8);
    const y1 = cy + Math.sin(rad) * (r + 8);
    const x2 = cx + Math.cos(rad) * (r + 8 - tickLen);
    const y2 = cy + Math.sin(rad) * (r + 8 - tickLen);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = isMajor ? 'rgba(99, 179, 237, 0.7)' : 'rgba(99, 179, 237, 0.25)';
    ctx.lineWidth = isMajor ? 2 : 1;
    ctx.stroke();

    if (isMajor && d % 90 !== 0) {
      const lx = cx + Math.cos(rad) * (r + 24);
      const ly = cy + Math.sin(rad) * (r + 24);
      ctx.fillStyle = 'rgba(160, 174, 192, 0.6)';
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${d}°`, lx, ly);
    }
  }

  // Range rings (4 subdivisions)
  for (let i = 1; i <= 4; i++) {
    const ringR = r * i / 4;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(49, 130, 206, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Range distance labels
    ctx.fillStyle = 'rgba(99, 179, 237, 0.5)';
    ctx.font = '13px Inter, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.round(range * i / 4)}m`, cx + 6, cy - ringR + 14);
  }

  // Cross hairs & 30° radial bearing lines
  for (let a = 0; a < 180; a += 30) {
    const rad = a * Math.PI / 180;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(rad) * r, cy - Math.sin(rad) * r);
    ctx.lineTo(cx + Math.cos(rad) * r, cy + Math.sin(rad) * r);
    ctx.strokeStyle = (a === 0 || a === 90) ? 'rgba(99, 179, 237, 0.35)' : 'rgba(99, 179, 237, 0.12)';
    ctx.lineWidth = (a === 0 || a === 90) ? 1.5 : 1;
    ctx.stroke();
  }

  // Compass Cardinal & Ordinal Points
  const compassPoints = [
    { label: 'N (000°)', angle: -Math.PI / 2, offset: 26, color: '#63B3ED', font: 'bold 16px Inter' },
    { label: 'NE', angle: -Math.PI / 4, offset: 20, color: 'rgba(255,255,255,0.4)', font: '13px Inter' },
    { label: 'E (090°)', angle: 0, offset: 26, color: '#63B3ED', font: 'bold 16px Inter' },
    { label: 'SE', angle: Math.PI / 4, offset: 20, color: 'rgba(255,255,255,0.4)', font: '13px Inter' },
    { label: 'S (180°)', angle: Math.PI / 2, offset: 26, color: '#63B3ED', font: 'bold 16px Inter' },
    { label: 'SW', angle: 3 * Math.PI / 4, offset: 20, color: 'rgba(255,255,255,0.4)', font: '13px Inter' },
    { label: 'W (270°)', angle: Math.PI, offset: 26, color: '#63B3ED', font: 'bold 16px Inter' },
    { label: 'NW', angle: -3 * Math.PI / 4, offset: 20, color: 'rgba(255,255,255,0.4)', font: '13px Inter' }
  ];

  compassPoints.forEach(cp => {
    ctx.fillStyle = cp.color;
    ctx.font = cp.font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tx = cx + Math.cos(cp.angle) * (r + cp.offset);
    const ty = cy + Math.sin(cp.angle) * (r + cp.offset);
    ctx.fillText(cp.label, tx, ty);
  });

  // Animated sweep beam & phosphor persistence trail
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sweep);

  // Sweep gradient cone (persistence trail)
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r, -0.65, 0);
  ctx.closePath();
  const trailGrad = ctx.createLinearGradient(0, -r, 0, 0);
  trailGrad.addColorStop(0, 'rgba(49, 130, 206, 0.0)');
  trailGrad.addColorStop(1, 'rgba(56, 161, 105, 0.18)');
  ctx.fillStyle = trailGrad;
  ctx.fill();

  // Active sweep line with glow
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(r, 0);
  ctx.strokeStyle = 'rgba(72, 187, 120, 0.95)';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = '#48BB78';
  ctx.shadowBlur = 10;
  ctx.stroke();
  ctx.restore();

  // Render Target Detections
  _detections.forEach(d => {
    if (d.dist > 1) return;
    const px = cx + Math.cos(d.angle) * d.dist * r;
    const py = cy + Math.sin(d.angle) * d.dist * r;

    // Check angular difference with sweep
    let angleDiff = ((sweep - d.angle) + Math.PI * 2) % (Math.PI * 2);
    let brightness = angleDiff < 0.85 ? (1 - angleDiff / 0.85) * 0.85 + 0.15 : 0.25;

    const isD027 = d.id === 'D-027';

    // Target color
    let baseColor = '#4299E1';
    if (isD027) baseColor = '#ECC94B';
    else if (d.status === 'VERIFIED_CLEAN') baseColor = '#48BB78';
    else if (d.status === 'REQUIRES_FURTHER_ACTION') baseColor = '#F56565';

    ctx.save();

    // Pulse effect if D-027 is detected
    if (isD027 && _detectedTargetId === 'D-027') {
      _pulseRadius = (_pulseRadius + 0.4) % 24;
      _pulseAlpha = Math.max(0, 1 - _pulseRadius / 24);

      ctx.beginPath();
      ctx.arc(px, py, 6 + _pulseRadius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(236, 201, 75, ${_pulseAlpha * 0.8})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Target blip marker
    ctx.beginPath();
    ctx.arc(px, py, isD027 ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = baseColor;
    ctx.globalAlpha = Math.min(1, brightness * (isD027 ? 1.4 : 1.0));
    ctx.shadowColor = baseColor;
    ctx.shadowBlur = isD027 ? 12 : 6;
    ctx.fill();

    // Label if close to sweep or highlighted
    if (brightness > 0.45 || isD027) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = isD027 ? 'bold 13px Inter' : '11px Inter';
      ctx.textAlign = 'left';
      ctx.fillText(d.id, px + 8, py - 4);

      if (isD027) {
        ctx.fillStyle = 'rgba(236, 201, 75, 0.9)';
        ctx.font = '10px Inter';
        ctx.fillText('320m · 143°', px + 8, py + 10);
      }
    }
    ctx.restore();
  });

  // Center transducer hub
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#48BB78';
  ctx.shadowColor = '#48BB78';
  ctx.shadowBlur = 8;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 2, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
}
