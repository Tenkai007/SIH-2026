/**
 * NUEMCS — Sonar Survey Page
 */
import store from '../store.js';
import { SONAR_RANGES } from '../utils/constants.js';

let _canvasCtx = null;
let _sweepAngle = 0;
let _animFrame = null;
let _unsubscribes = [];
let _detections = [];

export default {
  mount(container) {
    container.className = 'main-content';
    const sonarActive = store.get('sonarActive');
    const sonarRange = store.get('sonarRange') || 500;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h1 class="page-title">Sonar Survey</h1>
          <p class="page-subtitle">Real-time sonar monitoring and target detection</p>
        </div>
        <div class="page-header-actions">
          <span class="status-badge ${sonarActive ? 'badge-active' : 'badge-offline'}"><span class="status-dot"></span>${sonarActive ? 'SCANNING' : 'IDLE'}</span>
        </div>
      </div>
      <div class="sonar-layout">
        <div class="sonar-display-area">
          <div class="card" style="flex:1;">
            <div class="card-body" style="display:flex;flex-direction:column;align-items:center;padding:var(--sp-4);">
              <div class="sonar-container" id="sonar-wrapper">
                <canvas class="sonar-canvas" id="sonar-canvas"></canvas>
              </div>
              <div style="margin-top:var(--sp-4);display:flex;align-items:center;gap:var(--sp-4);">
                <div class="sonar-range-controls">
                  ${SONAR_RANGES.map(r => `<button class="sonar-range-btn ${r === sonarRange ? 'active' : ''}" data-range="${r}">${r}m</button>`).join('')}
                </div>
                <div style="display:flex;gap:var(--sp-2);">
                  <button class="btn btn-primary btn-sm" id="sonar-start">${sonarActive ? 'Pause' : 'Start Scan'}</button>
                  <button class="btn btn-secondary btn-sm" id="sonar-stop">Stop</button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="sonar-controls-area">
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
            <div class="card-header"><h4>Scan Statistics</h4></div>
            <div class="card-body" id="sonar-stats">
              <div class="info-row"><span class="info-label">Coverage</span><span class="info-value" id="sonar-coverage">${store.get('activeMission')?.coverage || 0}%</span></div>
              <div class="info-row"><span class="info-label">Detections</span><span class="info-value" id="sonar-detections">${(store.get('targets') || []).length}</span></div>
              <div class="info-row"><span class="info-label">Range</span><span class="info-value">${sonarRange}m</span></div>
              <div class="info-row"><span class="info-label">Sweep Rate</span><span class="info-value">12 RPM</span></div>
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h4>Recent Detections</h4></div>
            <div class="card-body" style="padding:0;max-height:200px;overflow-y:auto;" id="sonar-recent">
              ${renderRecentDetections()}
            </div>
          </div>
        </div>
      </div>
    `;

    // Init canvas
    setTimeout(() => initCanvas(), 100);

    // Range buttons
    container.querySelectorAll('.sonar-range-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.sonar-range-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        store.setSonarRange(parseInt(btn.dataset.range));
      });
    });

    // Start/Pause
    container.querySelector('#sonar-start').addEventListener('click', (e) => {
      const active = store.get('sonarActive');
      store.setSonarActive(!active);
      e.target.textContent = !active ? 'Pause' : 'Start Scan';
      const badge = container.querySelector('.page-header-actions .status-badge');
      if (badge) {
        badge.className = `status-badge ${!active ? 'badge-active' : 'badge-offline'}`;
        badge.innerHTML = `<span class="status-dot"></span>${!active ? 'SCANNING' : 'IDLE'}`;
      }
      if (!active) startSweep(); else stopSweep();
    });

    container.querySelector('#sonar-stop').addEventListener('click', () => {
      store.setSonarActive(false);
      stopSweep();
      const btn = container.querySelector('#sonar-start');
      if (btn) btn.textContent = 'Start Scan';
    });

    const u1 = store.on('targets', () => {
      const el = document.getElementById('sonar-detections');
      if (el) el.textContent = (store.get('targets') || []).length;
      const rEl = document.getElementById('sonar-recent');
      if (rEl) rEl.innerHTML = renderRecentDetections();
    });
    _unsubscribes.push(u1);

    if (sonarActive) startSweep();
  },

  unmount() {
    stopSweep();
    _unsubscribes.forEach(u => u());
    _unsubscribes = [];
    _canvasCtx = null;
  }
};

function renderRecentDetections() {
  const targets = (store.get('targets') || []).slice(-5).reverse();
  return targets.map(t => `
    <div class="info-row" style="padding:var(--sp-2) var(--sp-4);">
      <div>
        <span style="font-weight:700;font-size:0.78rem;color:var(--navy);">${t.targetId}</span>
        <span style="font-size:0.68rem;color:var(--grey-400);margin-left:var(--sp-2);">${t.category}</span>
      </div>
      <span style="font-size:0.68rem;color:var(--grey-400);">${t.confidence}%</span>
    </div>
  `).join('') || '<div class="empty-state" style="padding:var(--sp-4);"><div class="empty-state-desc">No detections yet</div></div>';
}

function initCanvas() {
  const canvas = document.getElementById('sonar-canvas');
  if (!canvas) return;
  const wrapper = document.getElementById('sonar-wrapper');
  const size = Math.min(wrapper.clientWidth, wrapper.clientHeight, 500);
  canvas.width = size * 2;
  canvas.height = size * 2;
  canvas.style.width = size + 'px';
  canvas.style.height = size + 'px';
  _canvasCtx = canvas.getContext('2d');

  // Build detection points
  const targets = store.get('targets') || [];
  _detections = targets.map(t => ({
    angle: (t.bearing || Math.random() * 360) * Math.PI / 180,
    dist: (t.distance || Math.random() * 400 + 50) / (store.get('sonarRange') || 500),
    status: t.status,
    id: t.targetId
  }));

  drawSonar(0);
}

function startSweep() {
  if (_animFrame) return;
  const step = () => {
    if (!store.get('sonarActive')) { _animFrame = null; return; }
    _sweepAngle = (_sweepAngle + 0.02) % (Math.PI * 2);
    drawSonar(_sweepAngle);
    _animFrame = requestAnimationFrame(step);
  };
  _animFrame = requestAnimationFrame(step);
}

function stopSweep() {
  if (_animFrame) { cancelAnimationFrame(_animFrame); _animFrame = null; }
}

function drawSonar(sweep) {
  const ctx = _canvasCtx;
  if (!ctx) return;
  const w = ctx.canvas.width, h = ctx.canvas.height;
  const cx = w / 2, cy = h / 2, r = Math.min(cx, cy) - 20;

  ctx.fillStyle = '#0A1628';
  ctx.fillRect(0, 0, w, h);

  // Range rings
  for (let i = 1; i <= 4; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * i / 4, 0, Math.PI * 2);
    ctx.strokeStyle = '#1A3050';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Cross hairs
  ctx.beginPath();
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
  ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
  ctx.strokeStyle = '#1A3050';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Bearing labels
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.font = '20px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - r - 8);
  ctx.fillText('S', cx, cy + r + 22);
  ctx.fillText('E', cx + r + 14, cy + 7);
  ctx.fillText('W', cx - r - 14, cy + 7);

  // Sweep line + glow
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sweep);
  const grad = ctx.createConicalGradient ? null : null;
  // Sweep trail
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r, -0.4, 0);
  ctx.closePath();
  const sweepGrad = ctx.createLinearGradient(0, -r, 0, 0);
  ctx.fillStyle = 'rgba(45, 140, 80, 0.08)';
  ctx.fill();

  // Sweep line
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(r, 0);
  ctx.strokeStyle = 'rgba(56, 161, 105, 0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Detection points
  _detections.forEach(d => {
    if (d.dist > 1) return;
    const px = cx + Math.cos(d.angle) * d.dist * r;
    const py = cy + Math.sin(d.angle) * d.dist * r;

    // Check if recently swept (for brightness effect)
    let angleDiff = ((sweep - d.angle) + Math.PI * 2) % (Math.PI * 2);
    let brightness = angleDiff < 0.8 ? (1 - angleDiff / 0.8) * 0.8 + 0.2 : 0.3;

    let color;
    if (d.status === 'VERIFIED_CLEAN') color = `rgba(56, 161, 105, ${brightness * 0.5})`;
    else if (d.status === 'REQUIRES_FURTHER_ACTION') color = `rgba(197, 48, 48, ${brightness})`;
    else if (d.status === 'PENDING_REVIEW' || d.status === 'IN_PROGRESS') color = `rgba(214, 158, 46, ${brightness})`;
    else color = `rgba(49, 130, 206, ${brightness})`;

    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });

  // Center dot
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#38A169';
  ctx.fill();
}
