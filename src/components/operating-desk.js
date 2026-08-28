/**
 * NUEMCS — Operating Desk Component
 * Central Operational Workflow Controller & Mission Stage Dispatcher
 */

import store from '../store.js';
import router from '../router.js';
import { TARGET_STATUS, TARGET_STATUS_LABELS } from '../utils/constants.js';

let _container = null;
let _unsubscribes = [];
let _isExpanded = false;

export function renderOperatingDesk() {
  const existing = document.getElementById('operating-desk-widget');
  if (existing) existing.remove();

  _container = document.createElement('div');
  _container.id = 'operating-desk-widget';
  _container.className = 'operating-desk-root';

  document.body.appendChild(_container);
  updateDeskView();

  const u1 = store.on('selectedTargetId', () => updateDeskView());
  const u2 = store.on('targets', () => updateDeskView());
  const u3 = store.on('scanState', () => updateDeskView());
  const u4 = store.on('teams', () => updateDeskView());
  const u5 = router.onNavigate(() => updateDeskView());

  _unsubscribes.push(u1, u2, u3, u4, u5);
  return _container;
}

export function unmountOperatingDesk() {
  _unsubscribes.forEach(u => u());
  _unsubscribes = [];
  if (_container) {
    _container.remove();
    _container = null;
  }
}

export function getOperatingDeskCardHTML(target, scanState) {
  if (!target) {
    return `
      <div class="card ops-desk-inline-card">
        <div class="card-header" style="display:flex;justify-content:space-between;align-items:center;">
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="ops-desk-radar-pulse"></span>
            <span style="font-weight:700;font-size:0.80rem;color:#63B3ED;">OPERATING DESK</span>
          </div>
          <span class="ops-desk-stage-tag">${scanState || 'IDLE'}</span>
        </div>
        <div class="card-body">
          <div class="ops-desk-idle">
            <div style="font-size:0.75rem;font-weight:600;color:#CBD5E0;">● SCANNING IN PROGRESS</div>
            <div style="font-size:0.68rem;color:#718096;margin-top:4px;">Waiting for sonar detection or target selection...</div>
          </div>
        </div>
      </div>
    `;
  }

  const workflowSteps = getWorkflowSteps(target, scanState);
  const nextAction = determineNextAction(target, scanState);

  return `
    <div class="card ops-desk-inline-card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center;">
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="ops-desk-radar-pulse"></span>
          <div>
            <div style="font-weight:800;font-size:0.82rem;color:#63B3ED;letter-spacing:0.04em;">OPERATING DESK</div>
            <div style="font-size:0.60rem;color:#718096;font-weight:600;">MISSION UWC-024 · WORKFLOW CONTROLLER</div>
          </div>
        </div>
        <span class="ops-desk-stage-tag">${target.targetId}</span>
      </div>

      <div class="card-body" style="padding:10px 12px;display:flex;flex-direction:column;gap:8px;">
        <!-- Active Target Quick Info -->
        <div class="ops-desk-target-bar">
          <div class="ops-target-id">
            <span>ACTIVE TARGET</span>
            <strong>${target.targetId}</strong>
          </div>
          <div class="ops-target-meta">
            <span>${target.category}</span>
            <small>${target.depth}m depth · ${target.distance || 320}m · ${target.bearing || 143}°</small>
          </div>
          <div class="ops-target-badge">
            <span class="status-badge ${getStatusBadge(target.status)}">${TARGET_STATUS_LABELS[target.status] || target.status}</span>
          </div>
        </div>

        <!-- Stepper -->
        <div class="ops-desk-stepper">
          <div class="ops-step-label">CURRENT WORKFLOW STAGE</div>
          <div class="ops-stepper-track">
            ${workflowSteps.map(step => `
              <div class="ops-step-node ${step.state}">
                <div class="step-icon">${step.icon}</div>
                <div class="step-info">
                  <span class="step-title">${step.label}</span>
                  <span class="step-sub">${step.sub}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Next Action Console -->
        <div class="ops-desk-action-box">
          <div class="ops-action-header">
            <span class="action-prompt">NEXT VALID OPERATOR ACTION</span>
            <span class="action-auth">HUMAN VERIFIED</span>
          </div>
          <div class="ops-action-desc">${nextAction.description}</div>
          <button class="btn ${nextAction.btnClass} btn-sm ops-action-btn" id="ops-inline-action-btn">
            ${nextAction.buttonText}
          </button>
        </div>
      </div>
    </div>
  `;
}

export function bindOperatingDeskEvents(container) {
  const btn = container.querySelector('#ops-inline-action-btn');
  if (btn) {
    btn.addEventListener('click', () => {
      const target = store.getSelectedTarget();
      const nextAction = determineNextAction(target, store.get('scanState'));
      nextAction.action(target);
    });
  }
}

function updateDeskView() {
  if (!_container) return;

  const currentRoute = router.getCurrentRoute();

  // Hide completely on sonar-survey, login, landing since sonar-survey has Operating Desk embedded directly in its right-side column
  if (currentRoute === 'sonar-survey' || currentRoute === 'login' || currentRoute === 'landing') {
    _container.style.display = 'none';
    return;
  }

  const target = store.getSelectedTarget();
  const scanState = store.get('scanState') || 'IDLE';

  _container.style.display = 'block';

  if (!_isExpanded) {
    // Discreet top-right docked pill (NEVER overlays central maps or charts)
    _container.innerHTML = `
      <div class="ops-desk-docked-pill" id="ops-desk-pill-btn" title="Open Operating Desk Workflow Console">
        <span class="ops-desk-radar-pulse"></span>
        <span style="font-weight:700;">OPERATING DESK</span>
        <span class="badge-mini">${target ? target.targetId : 'IDLE'}</span>
        <span style="font-size:0.65rem;opacity:0.8;">▲</span>
      </div>
    `;
    _container.querySelector('#ops-desk-pill-btn')?.addEventListener('click', () => {
      _isExpanded = true;
      updateDeskView();
    });
    return;
  }

  // Expanded side drawer
  _container.innerHTML = `
    <div class="ops-desk-side-drawer">
      <div class="ops-desk-header">
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="ops-desk-radar-pulse"></span>
          <span class="ops-desk-title">OPERATING DESK</span>
        </div>
        <button class="ops-desk-btn-collapse" id="ops-desk-btn-close" title="Minimize">✕</button>
      </div>
      <div class="ops-desk-drawer-content">
        ${getOperatingDeskCardHTML(target, scanState)}
      </div>
    </div>
  `;

  _container.querySelector('#ops-desk-btn-close')?.addEventListener('click', () => {
    _isExpanded = false;
    updateDeskView();
  });

  bindOperatingDeskEvents(_container);
}

function getStatusBadge(status) {
  const map = {
    DETECTED: 'badge-detected',
    PENDING_REVIEW: 'badge-pending',
    VERIFIED: 'badge-verified',
    ASSIGNED: 'badge-assigned',
    IN_PROGRESS: 'badge-in-progress',
    COLLECTED: 'badge-collected',
    RESCAN_REQUIRED: 'badge-rescan',
    VERIFIED_CLEAN: 'badge-clean',
    REQUIRES_FURTHER_ACTION: 'badge-action-required',
    REJECTED: 'badge-rejected'
  };
  return map[status] || 'badge-pending';
}

function getWorkflowSteps(target, scanState) {
  if (!target) return [];

  const s = target.status;
  const isDetected = true;
  const isReviewed = ['PENDING_REVIEW', 'VERIFIED', 'ASSIGNED', 'IN_PROGRESS', 'COLLECTED', 'RESCAN_REQUIRED', 'VERIFIED_CLEAN'].includes(s);
  const isVerified = ['VERIFIED', 'ASSIGNED', 'IN_PROGRESS', 'COLLECTED', 'RESCAN_REQUIRED', 'VERIFIED_CLEAN'].includes(s);
  const isAssigned = ['ASSIGNED', 'IN_PROGRESS', 'COLLECTED', 'RESCAN_REQUIRED', 'VERIFIED_CLEAN'].includes(s);
  const isCleanup = ['COLLECTED', 'RESCAN_REQUIRED', 'VERIFIED_CLEAN'].includes(s);
  const isRescanned = ['VERIFIED_CLEAN'].includes(s);

  return [
    { label: 'Sonar Detection', sub: '360° Radial echo (87%)', state: isDetected ? 'completed' : 'active', icon: '✓' },
    { label: 'AI Classification', sub: 'Possible Fishing Net (87%)', state: isReviewed ? (isVerified ? 'completed' : 'active') : 'pending', icon: isVerified ? '✓' : '●' },
    { label: 'Human Verification', sub: 'Operator confirmation', state: isVerified ? (isAssigned ? 'completed' : 'active') : 'pending', icon: isAssigned ? '✓' : '●' },
    { label: 'Team Assignment', sub: target.assignedTeam || 'Awaiting assignment', state: isAssigned ? (isCleanup ? 'completed' : 'active') : 'pending', icon: isCleanup ? '✓' : '○' },
    { label: 'Cleanup & Extraction', sub: isCleanup ? 'Ghost net retrieved' : 'Physical removal', state: isCleanup ? (isRescanned ? 'completed' : 'active') : 'pending', icon: isRescanned ? '✓' : '○' },
    { label: 'Post-Cleanup Rescan', sub: isRescanned ? 'Echo: 0dB (Clear)' : 'Rescan coordinates', state: isRescanned ? 'completed' : (s === 'RESCAN_REQUIRED' ? 'active' : 'pending'), icon: isRescanned ? '✓' : '○' }
  ];
}

function determineNextAction(target, scanState) {
  if (!target) {
    return {
      description: 'Initiate 360° sonar survey to detect underwater anomalies.',
      buttonText: '▶ Open Sonar Survey',
      btnClass: 'btn-primary',
      action: () => router.navigate('sonar-survey')
    };
  }

  const s = target.status;

  if (s === TARGET_STATUS.DETECTED || s === TARGET_STATUS.PENDING_REVIEW) {
    return {
      description: 'Review AI classification rationale, acoustic return, and drift correlation before verifying.',
      buttonText: '🎯 Review Target Intelligence',
      btnClass: 'btn-primary',
      action: (t) => router.navigate(`target-intel?id=${t.targetId}`)
    };
  }

  if (s === TARGET_STATUS.VERIFIED) {
    return {
      description: 'Target confirmed as ghost net. Assign available dive or surface team for retrieval.',
      buttonText: '👷 Assign Cleanup Team',
      btnClass: 'btn-primary',
      action: (t) => {
        store.assignTeamToTarget(t.targetId, 'TEAM-A', 'Cdr. R. Sharma');
        window._nuemcsToast?.('TEAM ASSIGNED', `Alpha Dive Team assigned to ${t.targetId}`, 'SUCCESS');
        router.navigate('cleanup-ops');
      }
    };
  }

  if (s === TARGET_STATUS.ASSIGNED) {
    return {
      description: 'Team ready at location. Authorize extraction and underwater retrieval operation.',
      buttonText: '▶ Start Physical Retrieval',
      btnClass: 'btn-primary',
      action: (t) => {
        store.startInspection(t.targetId, t.assignedTeam || 'TEAM-A', 'Cdr. R. Sharma');
        store.startCleanup(t.targetId, t.assignedTeam || 'TEAM-A', 'Cdr. R. Sharma');
        window._nuemcsToast?.('CLEANUP IN PROGRESS', `Extraction started on ${t.targetId}`, 'INFO');
        router.navigate('cleanup-ops');
      }
    };
  }

  if (s === TARGET_STATUS.IN_PROGRESS) {
    return {
      description: 'Divers retrieving ghost net. Record material collection and schedule verification rescan.',
      buttonText: '✓ Confirm Debris Collected',
      btnClass: 'btn-success',
      action: (t) => {
        store.markCollected(t.targetId, t.assignedTeam || 'TEAM-A', 'Alpha Dive Team');
        window._nuemcsToast?.('COLLECTION CONFIRMED', `Ghost net collected from ${t.targetId}. Rescan required.`, 'SUCCESS');
        router.navigate('verification');
      }
    };
  }

  if (s === TARGET_STATUS.COLLECTED || s === TARGET_STATUS.RESCAN_REQUIRED) {
    return {
      description: 'Physical extraction completed. Execute post-cleanup 360° sonar rescan to confirm zero acoustic signature.',
      buttonText: '◎ Execute Post-Cleanup Rescan',
      btnClass: 'btn-primary',
      action: (t) => {
        store.postCleanupRescan(t.targetId);
        window._nuemcsToast?.('AREA VERIFIED CLEAR', `Rescan confirms no target detected at ${t.targetId} coordinate.`, 'SUCCESS');
        router.navigate('digital-twin');
      }
    };
  }

  if (s === TARGET_STATUS.VERIFIED_CLEAN) {
    return {
      description: 'End-to-end lifecycle verified. Mission records archived in persistent Digital Twin history.',
      buttonText: '📜 View Lifecycle in Digital Twin',
      btnClass: 'btn-secondary',
      action: () => router.navigate('digital-twin')
    };
  }

  return {
    description: 'Target workflow active.',
    buttonText: 'View on Marine Map',
    btnClass: 'btn-secondary',
    action: () => router.navigate('underwater-map')
  };
}
