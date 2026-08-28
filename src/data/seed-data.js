/**
 * NUEMCS — Seed Data
 * Complete initial application state for Mission UWC-024
 */

import { demoTargets } from './demo-targets.js';
import { historicalZones, historicalMissions, pollutionInsights } from './historical-data.js';
import { MISSION_STATUS, TEAM_STATUS, NODE_STATUS, VESSEL_STATUS, SENSOR_TYPES, ALERT_SEVERITY } from '../utils/constants.js';

const now = Date.now();
const missionStart = now - (4 * 60 * 60 * 1000); // Started 4 hours ago

export const seedData = {
  // ── Auth ─────────────────────────────────────────────────
  currentUser: {
    id: 'OPR-004',
    name: 'Cdr. R. Sharma',
    role: 'Mission Operator',
    department: 'Marine Operations'
  },
  isAuthenticated: false,

  // ── Active Mission ───────────────────────────────────────
  activeMission: {
    missionId: 'UWC-024',
    name: 'Mumbai Harbour Survey — Zone A & B',
    location: {
      lat: 18.922,
      lng: 72.833,
      name: 'Mumbai Harbour, Maharashtra'
    },
    surveyArea: {
      bounds: { north: 18.930, south: 18.914, east: 72.843, west: 72.823 },
      totalArea: 28500 // m²
    },
    startTime: missionStart,
    endTime: null,
    status: MISSION_STATUS.ACTIVE,
    coverage: 91,
    cleanupPercentage: 0 // recalculated from targets
  },

  // ── Sensors ──────────────────────────────────────────────
  sensors: [
    {
      sensorId: 'SNR-001',
      type: SENSOR_TYPES.SIDE_SCAN_SONAR,
      source: 'Vessel Mount — SV-001',
      position: { lat: 18.923, lng: 72.831 },
      orientation: 185,
      range: 500,
      status: 'ACTIVE',
      lastUpdate: now - 5000
    },
    {
      sensorId: 'SNR-002',
      type: SENSOR_TYPES.FORWARD_LOOKING_SONAR,
      source: 'Vessel Mount — SV-001',
      position: { lat: 18.923, lng: 72.831 },
      orientation: 185,
      range: 250,
      status: 'ACTIVE',
      lastUpdate: now - 3000
    },
    {
      sensorId: 'SNR-SIM',
      type: SENSOR_TYPES.SIMULATED,
      source: 'Demo Simulation Engine',
      position: { lat: 18.922, lng: 72.833 },
      orientation: 0,
      range: 500,
      status: 'ACTIVE',
      lastUpdate: now
    }
  ],

  // ── Targets ──────────────────────────────────────────────
  targets: demoTargets,

  // ── Teams ────────────────────────────────────────────────
  teams: [
    {
      teamId: 'TEAM-A',
      name: 'Alpha Dive Team',
      position: { lat: 18.923, lng: 72.837 },
      status: TEAM_STATUS.CLEANING,
      assignedTargets: ['D-032'],
      completedTargets: ['D-008', 'D-009', 'D-011', 'D-021', 'D-022', 'D-037', 'D-039', 'D-042', 'D-045'],
      currentOperation: 'D-032',
      operationStartTime: now - (25 * 60 * 1000),
      members: 4
    },
    {
      teamId: 'TEAM-B',
      name: 'Bravo Dive Team',
      position: { lat: 18.920, lng: 72.830 },
      status: TEAM_STATUS.AVAILABLE,
      assignedTargets: [],
      completedTargets: ['D-001', 'D-003', 'D-005', 'D-006', 'D-015', 'D-017', 'D-020', 'D-038', 'D-043', 'D-046'],
      currentOperation: null,
      operationStartTime: null,
      members: 3
    },
    {
      teamId: 'TEAM-C',
      name: 'Charlie Dive Team',
      position: { lat: 18.926, lng: 72.832 },
      status: TEAM_STATUS.ASSIGNED,
      assignedTargets: ['D-031'],
      completedTargets: ['D-002', 'D-004', 'D-007', 'D-012', 'D-013', 'D-016', 'D-034', 'D-040', 'D-044', 'D-047'],
      currentOperation: null,
      operationStartTime: null,
      members: 3
    }
  ],

  // ── Vessels ──────────────────────────────────────────────
  vessels: [
    {
      vesselId: 'SV-001',
      name: 'Survey Vessel Samudra',
      position: { lat: 18.923, lng: 72.831 },
      speed: 4.2,
      heading: 185,
      status: VESSEL_STATUS.ACTIVE,
      lastUpdate: now - 2000
    },
    {
      vesselId: 'SV-002',
      name: 'Support Vessel Neel',
      position: { lat: 18.919, lng: 72.836 },
      speed: 0,
      heading: 90,
      status: VESSEL_STATUS.IDLE,
      lastUpdate: now - 15000
    }
  ],

  // ── Network Nodes ────────────────────────────────────────
  networkNodes: [
    {
      nodeId: 'CMD-01',
      name: 'Shore Command Station',
      type: 'COMMAND_STATION',
      status: NODE_STATUS.CONNECTED,
      lastSync: now - 2000,
      pendingUpdates: 0
    },
    {
      nodeId: 'BOAT-A',
      name: 'SV Samudra',
      type: 'BOAT',
      status: NODE_STATUS.CONNECTED,
      lastSync: now - 3000,
      pendingUpdates: 0
    },
    {
      nodeId: 'BOAT-B',
      name: 'SV Neel',
      type: 'BOAT',
      status: NODE_STATUS.CONNECTED,
      lastSync: now - 8000,
      pendingUpdates: 0
    },
    {
      nodeId: 'TEAM-A-NODE',
      name: 'Alpha Dive Team',
      type: 'HUMAN_TEAM',
      status: NODE_STATUS.CONNECTED,
      lastSync: now - 5000,
      pendingUpdates: 0
    },
    {
      nodeId: 'TEAM-B-NODE',
      name: 'Bravo Dive Team',
      type: 'HUMAN_TEAM',
      status: NODE_STATUS.CONNECTED,
      lastSync: now - 12000,
      pendingUpdates: 0
    },
    {
      nodeId: 'TEAM-C-NODE',
      name: 'Charlie Dive Team',
      type: 'HUMAN_TEAM',
      status: NODE_STATUS.DELAYED,
      lastSync: now - (18 * 60 * 1000), // 18 minutes ago
      pendingUpdates: 3
    }
  ],

  // ── Scans ────────────────────────────────────────────────
  scans: [
    { scanId: 'SCN-001', missionId: 'UWC-024', timestamp: missionStart, coverage: 15, detections: 5, type: 'initial' },
    { scanId: 'SCN-002', missionId: 'UWC-024', timestamp: missionStart + 3600000, coverage: 45, detections: 18, type: 'progress' },
    { scanId: 'SCN-003', missionId: 'UWC-024', timestamp: missionStart + 7200000, coverage: 72, detections: 35, type: 'progress' },
    { scanId: 'SCN-004', missionId: 'UWC-024', timestamp: missionStart + 10800000, coverage: 91, detections: 47, type: 'progress' }
  ],

  // ── Cleanup Records ──────────────────────────────────────
  cleanupRecords: demoTargets
    .filter(t => ['COLLECTED', 'RESCAN_REQUIRED', 'VERIFIED_CLEAN'].includes(t.status))
    .map(t => ({
      targetId: t.targetId,
      teamId: t.assignedTeam || 'TEAM-A',
      startedAt: t.firstDetected + 600000,
      collectedAt: t.firstDetected + 1800000,
      rescanAt: t.status === 'VERIFIED_CLEAN' ? t.firstDetected + 2400000 : null,
      verifiedAt: t.status === 'VERIFIED_CLEAN' ? t.firstDetected + 2500000 : null,
      result: t.status === 'VERIFIED_CLEAN' ? 'CLEAN' : null
    })),

  // ── Historical Zones ─────────────────────────────────────
  historicalZones: historicalZones,
  historicalMissions: historicalMissions,
  pollutionInsights: pollutionInsights,

  // ── Alerts ───────────────────────────────────────────────
  alerts: [
    { id: 'ALT-001', type: 'NETWORK_DELAYED', severity: ALERT_SEVERITY.WARNING, message: 'TEAM-C-NODE connection delayed — 3 updates pending', targetId: null, timestamp: now - (5 * 60 * 1000), read: false },
    { id: 'ALT-002', type: 'HIGH_PRIORITY', severity: ALERT_SEVERITY.WARNING, message: 'High-priority target D-024: Ghost Net near sensitive area', targetId: 'D-024', timestamp: now - (15 * 60 * 1000), read: false },
    { id: 'ALT-003', type: 'CLEANUP_STARTED', severity: ALERT_SEVERITY.INFO, message: 'TEAM-A assigned to target D-032', targetId: 'D-032', timestamp: now - (25 * 60 * 1000), read: true },
    { id: 'ALT-004', type: 'VERIFICATION_REQUIRED', severity: ALERT_SEVERITY.INFO, message: 'Human verification required: D-025', targetId: 'D-025', timestamp: now - (30 * 60 * 1000), read: false },
    { id: 'ALT-005', type: 'RESCAN_REQUIRED', severity: ALERT_SEVERITY.WARNING, message: 'Target D-035 collected — rescan required for verification', targetId: 'D-035', timestamp: now - (45 * 60 * 1000), read: true },
    { id: 'ALT-006', type: 'POLLUTION_RECURRENCE', severity: ALERT_SEVERITY.WARNING, message: 'Repeated debris accumulation detected in Zone A', targetId: null, timestamp: now - (60 * 60 * 1000), read: true },
    { id: 'ALT-007', type: 'CLEANUP_COMPLETED', severity: ALERT_SEVERITY.SUCCESS, message: 'Target D-034 verified clean', targetId: 'D-034', timestamp: now - (90 * 60 * 1000), read: true },
    { id: 'ALT-008', type: 'NEW_TARGET', severity: ALERT_SEVERITY.INFO, message: 'New target detected: D-030', targetId: 'D-030', timestamp: now - (120 * 60 * 1000), read: true },
  ],

  // ── Audit Log ────────────────────────────────────────────
  auditLog: [
    { id: 'AUD-001', user: 'Cdr. R. Sharma', action: 'Mission UWC-024 started', targetId: null, timestamp: missionStart, previousState: null, newState: 'ACTIVE' },
    { id: 'AUD-002', user: 'System', action: 'Sonar scan initiated', targetId: null, timestamp: missionStart + 60000, previousState: null, newState: null },
    { id: 'AUD-003', user: 'System', action: 'Target D-001 detected', targetId: 'D-001', timestamp: missionStart + 180000, previousState: null, newState: 'DETECTED' },
    { id: 'AUD-004', user: 'Cdr. R. Sharma', action: 'Target D-024 status changed', targetId: 'D-024', timestamp: now - (15 * 60 * 1000), previousState: 'DETECTED', newState: 'PENDING_REVIEW' },
    { id: 'AUD-005', user: 'Lt. P. Kumar', action: 'Assigned TEAM-A to target D-032', targetId: 'D-032', timestamp: now - (30 * 60 * 1000), previousState: null, newState: 'TEAM-A' },
  ],

  // ── System Health ────────────────────────────────────────
  systemHealth: {
    sonar: 'CONNECTED',
    dataFeed: 'ACTIVE',
    vessel: 'CONNECTED',
    teams: 'ONLINE',
    network: 'OPERATIONAL',
    database: 'ONLINE'
  },

  // ── UI State ─────────────────────────────────────────────
  simulationMode: true,
  sonarActive: true,
  sonarRange: 500,
  selectedTargetId: null,
  selectedMissionId: 'UWC-024',
  mapLayers: {
    currentSonar: true,
    historicalSonar: false,
    surveyCoverage: true,
    detectedDebris: true,
    remainingTargets: true,
    completedZones: true,
    surveyVessel: true,
    humanTeams: true,
    pollutionHotspots: false,
    sensitiveAreas: true,
    restrictedZones: false,
    navigationHazards: false,
    shippingCorridors: false,
    depthZones: false
  }
};
