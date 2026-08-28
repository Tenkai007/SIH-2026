/**
 * NUEMCS — Interactive Demo Scenario Controller
 * Floating helper panel allowing evaluators and presenters to trigger live demo flows
 */

import store from '../store.js';
import router from '../router.js';
import { TARGET_STATUS, ALERT_SEVERITY } from '../utils/constants.js';
import { seedData } from '../data/seed-data.js';

export function renderDemoController() {
  const existing = document.getElementById('demo-scenario-controller');
  if (existing) existing.remove();

  const container = document.createElement('div');
  container.id = 'demo-scenario-controller';
  container.style.cssText = `
    position: fixed;
    bottom: 16px;
    right: 16px;
    z-index: 9999;
    font-family: 'Inter', sans-serif;
  `;

  container.innerHTML = `
    <div id="demo-panel-card" style="
      display: none;
      width: 320px;
      background: var(--navy-900, #0B132B);
      color: #fff;
      border-radius: 8px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.5);
      border: 1px solid rgba(255,255,255,0.15);
      margin-bottom: 10px;
      overflow: hidden;
    ">
      <div style="
        padding: 10px 14px;
        background: rgba(255,255,255,0.05);
        border-bottom: 1px solid rgba(255,255,255,0.1);
        display: flex;
        justify-content: space-between;
        align-items: center;
      ">
        <span style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.05em; color: #63B3ED;">
          SIH 2026 DEMO SCENARIOS
        </span>
        <button id="close-demo-panel" style="background: none; border: none; color: #fff; cursor: pointer; font-size: 0.9rem;">✕</button>
      </div>

      <div style="padding: 12px; display: flex; flex-direction: column; gap: 8px; font-size: 0.75rem;">
        <div style="color: #A0AEC0; font-size: 0.68rem; margin-bottom: 2px;">
          Select a 1-click end-to-end mission demonstration:
        </div>

        <button class="demo-btn" id="demo-flow-lifecycle" style="
          background: #2B6CB0; color: white; border: none; padding: 8px 10px; border-radius: 4px; cursor: pointer; text-align: left; font-weight: 600;
        ">
          ▶ 1. Run Ghost Net Lifecycle (D-027)
          <div style="font-size: 0.62rem; opacity: 0.8; font-weight: normal;">Verify → Assign → Collect → Rescan → Clean</div>
        </button>

        <button class="demo-btn" id="demo-flow-new-target" style="
          background: #319795; color: white; border: none; padding: 8px 10px; border-radius: 4px; cursor: pointer; text-align: left; font-weight: 600;
        ">
          ▶ 2. Ingest New Critical Target (D-048)
          <div style="font-size: 0.62rem; opacity: 0.8; font-weight: normal;">Simulates real-time sonar detection & alert</div>
        </button>

        <button class="demo-btn" id="demo-flow-network" style="
          background: #D69E2E; color: white; border: none; padding: 8px 10px; border-radius: 4px; cursor: pointer; text-align: left; font-weight: 600;
        ">
          ▶ 3. Toggle Mesh Disruption (TEAM-C)
          <div style="font-size: 0.62rem; opacity: 0.8; font-weight: normal;">Simulate underwater acoustic packet delay/sync</div>
        </button>

        <button class="demo-btn" id="demo-flow-reset" style="
          background: #4A5568; color: white; border: none; padding: 8px 10px; border-radius: 4px; cursor: pointer; text-align: left; font-weight: 600;
        ">
          ↺ Reset Demo State
          <div style="font-size: 0.62rem; opacity: 0.8; font-weight: normal;">Restore initial mission state & seed telemetry</div>
        </button>
      </div>
    </div>

    <button id="toggle-demo-panel" style="
      background: #1B2A4A;
      color: #fff;
      border: 1px solid #3182CE;
      padding: 8px 14px;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      float: right;
    ">
      <span style="width: 8px; height: 8px; border-radius: 50%; background: #48BB78; display: inline-block;"></span>
      Demo Controller
    </button>
  `;

  document.body.appendChild(container);

  const panel = document.getElementById('demo-panel-card');
  const toggleBtn = document.getElementById('toggle-demo-panel');
  const closeBtn = document.getElementById('close-demo-panel');

  toggleBtn.addEventListener('click', () => {
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  });

  closeBtn.addEventListener('click', () => {
    panel.style.display = 'none';
  });

  // Action 1: Automated End-to-End Operational Workflow
  document.getElementById('demo-flow-lifecycle').addEventListener('click', () => {
    panel.style.display = 'none';
    
    // Step 1: Open Sonar Survey & start sweep
    router.navigate('sonar-survey');
    store.setSonarActive(true);
    store.setScanState('SCANNING');
    if (window._nuemcsToast) {
      window._nuemcsToast('STAGE 1: SONAR SURVEY', 'Active 360° radial sweep initiated. Tracking anomalies...', 'INFO');
    }

    // Step 2: Sonar Detection of D-027
    setTimeout(() => {
      store.setScanState('DETECTED');
      store.selectTarget('D-027');
      if (window._nuemcsToast) {
        window._nuemcsToast('STAGE 2: ANOMALY DETECTED', 'D-027 (Possible Fishing Net) at 143° / 320m depth 18.4m', 'CRITICAL');
      }
    }, 2000);

    // Step 3: Marine Map Localization & Drift Tracking
    setTimeout(() => {
      router.navigate('underwater-map');
      if (window._nuemcsToast) {
        window._nuemcsToast('STAGE 3: DIGITAL TWIN SYNC', 'Map focused on D-027. Temporal drift vector: NE @ 2.4 m/min', 'INFO');
      }
    }, 4500);

    // Step 4: Review Target Intelligence & Drift
    setTimeout(() => {
      router.navigate('target-intel?id=D-027');
      if (window._nuemcsToast) {
        window._nuemcsToast('STAGE 4: INTEL & CURRENT CORRELATION', 'Geometry 91% · Acoustic 84% · Tidal drift consistent', 'INFO');
      }
    }, 7000);

    // Step 5: Human Verification & Team Dispatch
    setTimeout(() => {
      store.confirmTarget('D-027', 'Cdr. R. Sharma');
      store.assignTeamToTarget('D-027', 'TEAM-A', 'Cdr. R. Sharma');
      router.navigate('cleanup-ops');
      if (window._nuemcsToast) {
        window._nuemcsToast('STAGE 5: VERIFIED & ASSIGNED', 'Ghost Net verified by Operator. Alpha Dive Team dispatched.', 'SUCCESS');
      }
    }, 9500);

    // Step 6: Physical Cleanup & Retrieval
    setTimeout(() => {
      store.startInspection('D-027', 'TEAM-A');
      store.startCleanup('D-027', 'TEAM-A');
      store.markCollected('D-027', 'TEAM-A');
      router.navigate('verification');
      if (window._nuemcsToast) {
        window._nuemcsToast('STAGE 6: DEBRIS RETRIEVED', 'Ghost net retrieved. Post-cleanup rescan required for verification.', 'WARNING');
      }
    }, 12500);

    // Step 7: Post-Cleanup Rescan & Area Clearance
    setTimeout(() => {
      store.postCleanupRescan('D-027');
      router.navigate('digital-twin');
      if (window._nuemcsToast) {
        window._nuemcsToast('STAGE 7: AREA VERIFIED CLEAR', 'Rescan echo: 0dB (Clear). Complete lifecycle logged in Digital Twin.', 'SUCCESS');
      }
    }, 15500);
  });

  // Action 2: Ingest New Target
  document.getElementById('demo-flow-new-target').addEventListener('click', () => {
    panel.style.display = 'none';
    const newTarget = {
      targetId: 'D-048',
      missionId: 'UWC-024',
      location: { lat: 18.9235, lng: 72.8342 },
      depth: 14.8,
      distance: 180,
      bearing: 42,
      estimatedSize: { length: 4.5, width: 2.2 },
      shape: 'large-irregular',
      category: 'Ghost Net',
      confidence: 96,
      environmentalRisk: 'CRITICAL',
      priority: 'CRITICAL',
      priorityScore: 94,
      status: TARGET_STATUS.PENDING_REVIEW,
      assignedTeam: null,
      firstDetected: Date.now(),
      lastDetected: Date.now(),
      lastVerified: null,
      nearSensitiveArea: true,
      history: [
        { action: 'Detected by Side Scan Sonar', timestamp: Date.now(), user: 'Sonar SV-001' },
        { action: 'AI classification: Ghost Net (96% conf.)', timestamp: Date.now(), user: 'System' }
      ],
      notes: []
    };

    store.addTarget(newTarget);
    router.navigate('target-intel?id=D-048');
    if (window._nuemcsToast) {
      window._nuemcsToast('NEW CRITICAL DETECTION', 'Ghost net D-048 detected near sensitive marine zone', 'CRITICAL');
    }
  });

  // Action 3: Disruption / Sync
  document.getElementById('demo-flow-network').addEventListener('click', () => {
    panel.style.display = 'none';
    const nodes = store.get('networkNodes') || [];
    const teamC = nodes.find(n => n.nodeId === 'TEAM-C-NODE');
    if (teamC && teamC.status === 'CONNECTED') {
      store.simulateNetworkDelay('TEAM-C-NODE');
      if (window._nuemcsToast) window._nuemcsToast('NETWORK DEGRADED', 'TEAM-C acoustic link experiencing high latency', 'WARNING');
    } else {
      store.restoreNetwork('TEAM-C-NODE');
      if (window._nuemcsToast) window._nuemcsToast('NETWORK RESTORED', 'TEAM-C synchronized 3 pending operational updates', 'SUCCESS');
    }
    router.navigate('network-mesh');
  });

  // Action 4: Reset
  document.getElementById('demo-flow-reset').addEventListener('click', () => {
    panel.style.display = 'none';
    store.init(seedData);
    router.navigate('dashboard');
    if (window._nuemcsToast) {
      window._nuemcsToast('RESET COMPLETE', 'Application restored to initial demonstration state', 'INFO');
    }
  });
}
