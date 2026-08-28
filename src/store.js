/**
 * NUEMCS — Central State Store
 * 
 * Single source of truth for the entire application.
 * Uses pub/sub pattern so all modules react to state changes.
 */

import { TARGET_STATUS, MISSION_STATUS, TEAM_STATUS, NODE_STATUS, ALERT_SEVERITY } from './utils/constants.js';
import { generateAlertId } from './utils/helpers.js';

class Store {
  constructor() {
    this._state = {};
    this._listeners = new Map();
    this._globalListeners = [];
  }

  // ── Initialize with seed data ──────────────────────────────
  init(seedData) {
    this._state = JSON.parse(JSON.stringify(seedData));
    if (!this._state.selectedTargetId) this._state.selectedTargetId = 'D-027';
    if (!this._state.scanState) this._state.scanState = 'IDLE';
    this._notifyAll();
  }

  // ── Get State ──────────────────────────────────────────────
  get(key) {
    if (key) {
      return this._state[key];
    }
    return this._state;
  }

  getState() {
    return this._state;
  }

  // ── Set State ──────────────────────────────────────────────
  set(key, value) {
    this._state[key] = value;
    this._notify(key);
    this._notifyGlobal(key);
  }

  // ── Update (merge) ────────────────────────────────────────
  update(key, updater) {
    if (typeof updater === 'function') {
      this._state[key] = updater(this._state[key]);
    } else {
      this._state[key] = { ...this._state[key], ...updater };
    }
    this._notify(key);
    this._notifyGlobal(key);
  }

  // ── Subscribe to specific key ──────────────────────────────
  on(key, callback) {
    if (!this._listeners.has(key)) {
      this._listeners.set(key, []);
    }
    this._listeners.get(key).push(callback);
    return () => {
      const listeners = this._listeners.get(key);
      const idx = listeners.indexOf(callback);
      if (idx > -1) listeners.splice(idx, 1);
    };
  }

  // ── Subscribe to all changes ───────────────────────────────
  onAny(callback) {
    this._globalListeners.push(callback);
    return () => {
      const idx = this._globalListeners.indexOf(callback);
      if (idx > -1) this._globalListeners.splice(idx, 1);
    };
  }

  // ── Notify listeners ──────────────────────────────────────
  _notify(key) {
    const listeners = this._listeners.get(key) || [];
    listeners.forEach(cb => {
      try { cb(this._state[key], key); } catch (e) { console.error('Store listener error:', e); }
    });
  }

  _notifyGlobal(key) {
    this._globalListeners.forEach(cb => {
      try { cb(this._state, key); } catch (e) { console.error('Store global listener error:', e); }
    });
  }

  _notifyAll() {
    Object.keys(this._state).forEach(key => this._notify(key));
    this._globalListeners.forEach(cb => {
      try { cb(this._state, '*'); } catch (e) { console.error('Store listener error:', e); }
    });
  }

  // ══════════════════════════════════════════════════════════
  // DOMAIN ACTIONS — These are the core business operations
  // Every action updates state AND triggers related side-effects
  // ══════════════════════════════════════════════════════════

  // ── Target Actions ─────────────────────────────────────────

  updateTargetStatus(targetId, newStatus, userId = 'System') {
    const targets = [...this._state.targets];
    const idx = targets.findIndex(t => t.targetId === targetId);
    if (idx === -1) return;

    const target = { ...targets[idx] };
    const prevStatus = target.status;
    target.status = newStatus;
    target.lastDetected = Date.now();

    // Add to target history
    if (!target.history) target.history = [];
    target.history.push({
      action: `Status changed: ${prevStatus} → ${newStatus}`,
      timestamp: Date.now(),
      user: userId
    });

    targets[idx] = target;
    this.set('targets', targets);

    // Audit log
    this.addAuditEntry(userId, `Target ${targetId} status changed`, targetId, prevStatus, newStatus);

    // Generate contextual alerts
    this._generateTargetAlerts(target, prevStatus, newStatus);

    // Update mission KPIs
    this._recalculateMissionKPIs();
  }

  confirmTarget(targetId, userId = 'Operator') {
    this.updateTargetStatus(targetId, TARGET_STATUS.VERIFIED, userId);
  }

  rejectTarget(targetId, userId = 'Operator') {
    this.updateTargetStatus(targetId, TARGET_STATUS.REJECTED, userId);
  }

  assignTeamToTarget(targetId, teamId, userId = 'Operator') {
    // Update target
    const targets = [...this._state.targets];
    const tIdx = targets.findIndex(t => t.targetId === targetId);
    if (tIdx === -1) return;

    const target = { ...targets[tIdx] };
    target.status = TARGET_STATUS.ASSIGNED;
    target.assignedTeam = teamId;
    if (!target.history) target.history = [];
    target.history.push({
      action: `Assigned to ${teamId}`,
      timestamp: Date.now(),
      user: userId
    });
    targets[tIdx] = target;
    this.set('targets', targets);

    // Update team
    const teams = [...this._state.teams];
    const teamIdx = teams.findIndex(t => t.teamId === teamId);
    if (teamIdx > -1) {
      const team = { ...teams[teamIdx] };
      team.status = TEAM_STATUS.ASSIGNED;
      team.assignedTargets = [...(team.assignedTargets || []), targetId];
      teams[teamIdx] = team;
      this.set('teams', teams);
    }

    // Network sync
    this._simulateNetworkSync(`Target ${targetId} assigned to ${teamId}`);

    // Audit
    this.addAuditEntry(userId, `Assigned ${teamId} to target ${targetId}`, targetId, null, teamId);

    // Alert
    this.addAlert('CLEANUP_STARTED', ALERT_SEVERITY.INFO, `${teamId} assigned to target ${targetId}`, targetId);

    this._recalculateMissionKPIs();
  }

  startInspection(targetId, teamId, userId = 'Operator') {
    this.updateTargetStatus(targetId, TARGET_STATUS.IN_PROGRESS, userId);

    // Update team status
    const teams = [...this._state.teams];
    const teamIdx = teams.findIndex(t => t.teamId === teamId);
    if (teamIdx > -1) {
      const team = { ...teams[teamIdx] };
      team.status = TEAM_STATUS.INSPECTING;
      team.currentOperation = targetId;
      team.operationStartTime = Date.now();
      teams[teamIdx] = team;
      this.set('teams', teams);
    }

    // Create cleanup record
    const records = [...(this._state.cleanupRecords || [])];
    records.push({
      targetId,
      teamId,
      startedAt: Date.now(),
      collectedAt: null,
      rescanAt: null,
      verifiedAt: null,
      result: null
    });
    this.set('cleanupRecords', records);

    this._simulateNetworkSync(`Inspection started: ${targetId}`);
  }

  startCleanup(targetId, teamId, userId = 'Operator') {
    // Update team to cleaning
    const teams = [...this._state.teams];
    const teamIdx = teams.findIndex(t => t.teamId === teamId);
    if (teamIdx > -1) {
      const team = { ...teams[teamIdx] };
      team.status = TEAM_STATUS.CLEANING;
      teams[teamIdx] = team;
      this.set('teams', teams);
    }

    // Add to target history
    const targets = [...this._state.targets];
    const tIdx = targets.findIndex(t => t.targetId === targetId);
    if (tIdx > -1) {
      const target = { ...targets[tIdx] };
      if (!target.history) target.history = [];
      target.history.push({
        action: 'Cleanup started by ' + teamId,
        timestamp: Date.now(),
        user: userId
      });
      targets[tIdx] = target;
      this.set('targets', targets);
    }

    this._simulateNetworkSync(`Cleanup in progress: ${targetId}`);
  }

  markCollected(targetId, teamId, userId = 'Operator') {
    this.updateTargetStatus(targetId, TARGET_STATUS.COLLECTED, userId);

    // After collected, transition to rescan required
    setTimeout(() => {
      this.updateTargetStatus(targetId, TARGET_STATUS.RESCAN_REQUIRED, 'System');
      this.addAlert('RESCAN_REQUIRED', ALERT_SEVERITY.WARNING, `Target ${targetId} collected — rescan required for verification`, targetId);
    }, 500);

    // Update team
    const teams = [...this._state.teams];
    const teamIdx = teams.findIndex(t => t.teamId === teamId);
    if (teamIdx > -1) {
      const team = { ...teams[teamIdx] };
      team.status = TEAM_STATUS.AVAILABLE;
      team.completedTargets = [...(team.completedTargets || []), targetId];
      team.currentOperation = null;
      team.operationStartTime = null;
      teams[teamIdx] = team;
      this.set('teams', teams);
    }

    // Update cleanup record
    const records = [...(this._state.cleanupRecords || [])];
    const rIdx = records.findIndex(r => r.targetId === targetId && !r.collectedAt);
    if (rIdx > -1) {
      records[rIdx] = { ...records[rIdx], collectedAt: Date.now() };
      this.set('cleanupRecords', records);
    }

    this.addAlert('CLEANUP_COMPLETED', ALERT_SEVERITY.SUCCESS, `Target ${targetId} collected by ${teamId}`, targetId);
    this._simulateNetworkSync(`Collection confirmed: ${targetId}`);
    this._recalculateMissionKPIs();
  }

  triggerRescan(targetId, userId = 'Operator') {
    this.updateTargetStatus(targetId, TARGET_STATUS.RESCAN_REQUIRED, userId);

    // Update cleanup record
    const records = [...(this._state.cleanupRecords || [])];
    const rIdx = records.findIndex(r => r.targetId === targetId);
    if (rIdx > -1) {
      records[rIdx] = { ...records[rIdx], rescanAt: Date.now() };
      this.set('cleanupRecords', records);
    }

    this.addAuditEntry(userId, `Rescan initiated for ${targetId}`, targetId, null, null);
  }

  verifyClean(targetId, userId = 'System') {
    this.updateTargetStatus(targetId, TARGET_STATUS.VERIFIED_CLEAN, userId);

    // Update cleanup record
    const records = [...(this._state.cleanupRecords || [])];
    const rIdx = records.findIndex(r => r.targetId === targetId);
    if (rIdx > -1) {
      records[rIdx] = { ...records[rIdx], verifiedAt: Date.now(), result: 'CLEAN' };
      this.set('cleanupRecords', records);
    }

    this.addAlert('CLEANUP_COMPLETED', ALERT_SEVERITY.SUCCESS, `Target ${targetId} verified clean`, targetId);
    this._simulateNetworkSync(`Verification complete: ${targetId} CLEAN`);
    this._recalculateMissionKPIs();
  }

  verifyFailed(targetId, userId = 'System') {
    this.updateTargetStatus(targetId, TARGET_STATUS.REQUIRES_FURTHER_ACTION, userId);

    // Update cleanup record
    const records = [...(this._state.cleanupRecords || [])];
    const rIdx = records.findIndex(r => r.targetId === targetId);
    if (rIdx > -1) {
      records[rIdx] = { ...records[rIdx], verifiedAt: Date.now(), result: 'FURTHER_ACTION' };
      this.set('cleanupRecords', records);
    }

    this.addAlert('VERIFICATION_FAILED', ALERT_SEVERITY.WARNING, `Target ${targetId} requires further action`, targetId);
    this._recalculateMissionKPIs();
  }

  addTarget(target) {
    const targets = [...this._state.targets, target];
    this.set('targets', targets);
    this.addAlert('NEW_TARGET', ALERT_SEVERITY.INFO, `New target detected: ${target.targetId}`, target.targetId);
    this._recalculateMissionKPIs();
  }

  updateTarget(targetId, updates) {
    const targets = [...this._state.targets];
    const idx = targets.findIndex(t => t.targetId === targetId);
    if (idx > -1) {
      targets[idx] = { ...targets[idx], ...updates };
      this.set('targets', targets);
    }
  }

  // ── Mission Actions ────────────────────────────────────────

  updateMissionStatus(status) {
    this.update('activeMission', { status });
    this.addAuditEntry('Operator', `Mission status changed to ${status}`, null, null, status);
  }

  // ── Network Actions ────────────────────────────────────────

  simulateNetworkDelay(nodeId) {
    const nodes = [...this._state.networkNodes];
    const idx = nodes.findIndex(n => n.nodeId === nodeId);
    if (idx > -1) {
      const node = { ...nodes[idx] };
      node.status = NODE_STATUS.DELAYED;
      node.pendingUpdates = 3;
      nodes[idx] = node;
      this.set('networkNodes', nodes);
      this.addAlert('NETWORK_DELAYED', ALERT_SEVERITY.WARNING, `${node.nodeId} connection delayed — ${node.pendingUpdates} updates pending`, null);
    }
  }

  restoreNetwork(nodeId) {
    const nodes = [...this._state.networkNodes];
    const idx = nodes.findIndex(n => n.nodeId === nodeId);
    if (idx > -1) {
      const node = { ...nodes[idx] };
      const pending = node.pendingUpdates || 0;
      node.status = NODE_STATUS.CONNECTED;
      node.lastSync = Date.now();
      node.pendingUpdates = 0;
      nodes[idx] = node;
      this.set('networkNodes', nodes);
      if (pending > 0) {
        this.addAlert('SYNC_COMPLETE', ALERT_SEVERITY.SUCCESS, `${node.nodeId} reconnected — ${pending} updates synchronized`, null);
      }
    }
  }

  // ── Sonar & Operational Workflow Actions ───────────────────

  setSonarActive(active) {
    this.set('sonarActive', active);
    if (!active && this._state.scanState === 'SCANNING') {
      this.set('scanState', 'IDLE');
    }
  }

  setSonarRange(range) {
    this.set('sonarRange', range);
  }

  setScanState(scanState) {
    this.set('scanState', scanState);
  }

  selectTarget(targetId) {
    this.set('selectedTargetId', targetId);
    const target = this.getTargetById(targetId);
    if (target) {
      this.addAuditEntry('Operator', `Selected target ${targetId} (${target.category}) for active workflow`, targetId, null, target.status);
    }
  }

  getSelectedTarget() {
    const id = this._state.selectedTargetId || 'D-027';
    return this.getTargetById(id) || (this._state.targets && this._state.targets[0]);
  }

  addWorkflowEvent(targetId, action, user = 'Operator') {
    const targets = [...(this._state.targets || [])];
    const idx = targets.findIndex(t => t.targetId === targetId);
    const timestamp = Date.now();

    if (idx > -1) {
      const target = { ...targets[idx] };
      if (!target.history) target.history = [];
      target.history.push({ action, timestamp, user });
      target.lastDetected = timestamp;
      targets[idx] = target;
      this.set('targets', targets);
    }

    this.addAuditEntry(user, `Workflow: ${action}`, targetId, null, null);
  }

  simulateTargetDrift(targetId = 'D-027') {
    const targets = [...(this._state.targets || [])];
    const idx = targets.findIndex(t => t.targetId === targetId);
    if (idx === -1) return null;

    const target = { ...targets[idx] };
    const prevLoc = { ...target.location, timestamp: Date.now() - 300000, depth: target.depth };
    
    // Shift position slightly along current NE vector (0.0003 lat, 0.0003 lng)
    const newLat = +(target.location.lat + 0.0003).toFixed(5);
    const newLng = +(target.location.lng + 0.00035).toFixed(5);
    const newDepth = +(target.depth + 0.7).toFixed(1);

    target.previousLocations = [...(target.previousLocations || []), prevLoc];
    target.location = { lat: newLat, lng: newLng };
    target.depth = newDepth;
    target.lastDetected = Date.now();
    target.movement = {
      direction: 'NE (048°)',
      speed: '2.4 m/min',
      trackingConfidence: 92,
      behavior: 'DRIFTING TARGET'
    };
    target.predictedDrift = {
      direction: 'NE',
      projectedLoc: { lat: +(newLat + 0.0004).toFixed(5), lng: +(newLng + 0.00045).toFixed(5) },
      projectedDepth: +(newDepth + 0.8).toFixed(1),
      estimatedTimeWindow: '+15 min'
    };

    if (!target.history) target.history = [];
    target.history.push({
      action: `Temporal drift recorded: Position updated to ${newLat}°, ${newLng}° (Depth: ${newDepth}m)`,
      timestamp: Date.now(),
      user: 'Sonar Rescan'
    });

    targets[idx] = target;
    this.set('targets', targets);
    this.addAlert('POLLUTION_RECURRENCE', ALERT_SEVERITY.INFO, `Target ${targetId} drift updated: 2.4 m/min heading NE`, targetId);
    return target;
  }

  postCleanupRescan(targetId = 'D-027') {
    this.updateTargetStatus(targetId, TARGET_STATUS.VERIFIED_CLEAN, 'Sonar Rescan Verification');
    this.addWorkflowEvent(targetId, 'Post-cleanup 360° sonar rescan executed. Echo signature: 0dB (No target detected)', 'Sonar System');
    this.addAlert('CLEANUP_COMPLETED', ALERT_SEVERITY.SUCCESS, `Post-cleanup rescan: ${targetId} echo absent — Area verified clear`, targetId);
    this.setScanState('COMPLETE');
  }


  // ── Alert Actions ──────────────────────────────────────────

  addAlert(type, severity, message, targetId = null) {
    const alerts = [...(this._state.alerts || [])];
    const alert = {
      id: generateAlertId(),
      type,
      severity,
      message,
      targetId,
      timestamp: Date.now(),
      read: false
    };
    alerts.unshift(alert);
    // Keep last 100 alerts
    if (alerts.length > 100) alerts.length = 100;
    this.set('alerts', alerts);
    return alert;
  }

  markAlertRead(alertId) {
    const alerts = [...(this._state.alerts || [])];
    const idx = alerts.findIndex(a => a.id === alertId);
    if (idx > -1) {
      alerts[idx] = { ...alerts[idx], read: true };
      this.set('alerts', alerts);
    }
  }

  markAllAlertsRead() {
    const alerts = (this._state.alerts || []).map(a => ({ ...a, read: true }));
    this.set('alerts', alerts);
  }

  // ── Audit Log ──────────────────────────────────────────────

  addAuditEntry(user, action, targetId, previousState, newState) {
    const log = [...(this._state.auditLog || [])];
    log.unshift({
      id: `AUD-${Date.now()}`,
      user,
      action,
      targetId,
      timestamp: Date.now(),
      previousState,
      newState
    });
    if (log.length > 500) log.length = 500;
    this.set('auditLog', log);
  }

  // ── Computed Getters ───────────────────────────────────────

  getTargetsByStatus(status) {
    return (this._state.targets || []).filter(t => t.status === status);
  }

  getTargetById(targetId) {
    return (this._state.targets || []).find(t => t.targetId === targetId);
  }

  getTeamById(teamId) {
    return (this._state.teams || []).find(t => t.teamId === teamId);
  }

  getUnreadAlertCount() {
    return (this._state.alerts || []).filter(a => !a.read).length;
  }

  getMissionStats() {
    const targets = this._state.targets || [];
    const total = targets.length;
    const detected = targets.filter(t => t.status === TARGET_STATUS.DETECTED).length;
    const pending = targets.filter(t => t.status === TARGET_STATUS.PENDING_REVIEW).length;
    const verified = targets.filter(t => [TARGET_STATUS.VERIFIED, TARGET_STATUS.ASSIGNED, TARGET_STATUS.IN_PROGRESS].includes(t.status)).length;
    const collected = targets.filter(t => [TARGET_STATUS.COLLECTED, TARGET_STATUS.RESCAN_REQUIRED, TARGET_STATUS.VERIFIED_CLEAN].includes(t.status)).length;
    const verifiedClean = targets.filter(t => t.status === TARGET_STATUS.VERIFIED_CLEAN).length;
    const remaining = targets.filter(t => ![TARGET_STATUS.VERIFIED_CLEAN, TARGET_STATUS.REJECTED].includes(t.status)).length;
    const rejected = targets.filter(t => t.status === TARGET_STATUS.REJECTED).length;
    const inProgress = targets.filter(t => t.status === TARGET_STATUS.IN_PROGRESS).length;
    const assigned = targets.filter(t => t.status === TARGET_STATUS.ASSIGNED).length;

    return {
      total, detected, pending, verified, collected, verifiedClean,
      remaining, rejected, inProgress, assigned,
      cleanupPercentage: total > 0 ? ((collected / (total - rejected)) * 100) : 0,
      verificationPercentage: total > 0 ? ((verifiedClean / (total - rejected)) * 100) : 0
    };
  }

  // ── Private Helpers ────────────────────────────────────────

  _generateTargetAlerts(target, prevStatus, newStatus) {
    if (newStatus === TARGET_STATUS.DETECTED) {
      if (target.priority === 'CRITICAL' || target.priority === 'HIGH') {
        this.addAlert('HIGH_PRIORITY', ALERT_SEVERITY.WARNING, `High-priority target ${target.targetId}: ${target.category}`, target.targetId);
      }
    }
    if (newStatus === TARGET_STATUS.PENDING_REVIEW) {
      this.addAlert('VERIFICATION_REQUIRED', ALERT_SEVERITY.INFO, `Human verification required: ${target.targetId}`, target.targetId);
    }
  }

  _recalculateMissionKPIs() {
    const stats = this.getMissionStats();
    const mission = { ...this._state.activeMission };
    mission.cleanupPercentage = stats.cleanupPercentage;
    this._state.activeMission = mission;
    this._notify('activeMission');
  }

  _simulateNetworkSync(message) {
    // Update all connected nodes' lastSync
    const nodes = [...this._state.networkNodes];
    nodes.forEach((node, i) => {
      if (node.status === NODE_STATUS.CONNECTED) {
        nodes[i] = { ...node, lastSync: Date.now() };
      } else if (node.status === NODE_STATUS.DELAYED) {
        nodes[i] = { ...node, pendingUpdates: (node.pendingUpdates || 0) + 1 };
      }
    });
    this.set('networkNodes', nodes);
  }
}

// Singleton
const store = new Store();
export default store;
