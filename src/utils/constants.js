// ── Status Enums ─────────────────────────────────────────────

export const TARGET_STATUS = {
  DETECTED: 'DETECTED',
  PENDING_REVIEW: 'PENDING_REVIEW',
  VERIFIED: 'VERIFIED',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  COLLECTED: 'COLLECTED',
  RESCAN_REQUIRED: 'RESCAN_REQUIRED',
  VERIFIED_CLEAN: 'VERIFIED_CLEAN',
  REQUIRES_FURTHER_ACTION: 'REQUIRES_FURTHER_ACTION',
  REJECTED: 'REJECTED'
};

export const TARGET_STATUS_LABELS = {
  [TARGET_STATUS.DETECTED]: 'Detected',
  [TARGET_STATUS.PENDING_REVIEW]: 'Pending Review',
  [TARGET_STATUS.VERIFIED]: 'Verified',
  [TARGET_STATUS.ASSIGNED]: 'Assigned',
  [TARGET_STATUS.IN_PROGRESS]: 'In Progress',
  [TARGET_STATUS.COLLECTED]: 'Collected',
  [TARGET_STATUS.RESCAN_REQUIRED]: 'Rescan Required',
  [TARGET_STATUS.VERIFIED_CLEAN]: 'Verified Clean',
  [TARGET_STATUS.REQUIRES_FURTHER_ACTION]: 'Further Action Required',
  [TARGET_STATUS.REJECTED]: 'Rejected'
};

export const TARGET_STATUS_COLORS = {
  [TARGET_STATUS.DETECTED]: 'var(--status-blue)',
  [TARGET_STATUS.PENDING_REVIEW]: 'var(--status-amber)',
  [TARGET_STATUS.VERIFIED]: 'var(--status-blue)',
  [TARGET_STATUS.ASSIGNED]: 'var(--status-blue)',
  [TARGET_STATUS.IN_PROGRESS]: 'var(--status-amber)',
  [TARGET_STATUS.COLLECTED]: 'var(--status-green)',
  [TARGET_STATUS.RESCAN_REQUIRED]: 'var(--status-amber)',
  [TARGET_STATUS.VERIFIED_CLEAN]: 'var(--status-green)',
  [TARGET_STATUS.REQUIRES_FURTHER_ACTION]: 'var(--status-red)',
  [TARGET_STATUS.REJECTED]: 'var(--grey-400)'
};

export const MISSION_STATUS = {
  PLANNING: 'PLANNING',
  ACTIVE: 'ACTIVE',
  PAUSED: 'PAUSED',
  COMPLETED: 'COMPLETED',
  ARCHIVED: 'ARCHIVED'
};

export const TEAM_STATUS = {
  AVAILABLE: 'AVAILABLE',
  ASSIGNED: 'ASSIGNED',
  TRAVELLING: 'TRAVELLING',
  INSPECTING: 'INSPECTING',
  CLEANING: 'CLEANING',
  RETURNING: 'RETURNING',
  OFFLINE: 'OFFLINE'
};

export const TEAM_STATUS_COLORS = {
  [TEAM_STATUS.AVAILABLE]: 'var(--status-green)',
  [TEAM_STATUS.ASSIGNED]: 'var(--status-blue)',
  [TEAM_STATUS.TRAVELLING]: 'var(--status-blue)',
  [TEAM_STATUS.INSPECTING]: 'var(--status-amber)',
  [TEAM_STATUS.CLEANING]: 'var(--status-amber)',
  [TEAM_STATUS.RETURNING]: 'var(--status-blue)',
  [TEAM_STATUS.OFFLINE]: 'var(--grey-400)'
};

export const NODE_STATUS = {
  CONNECTED: 'CONNECTED',
  DELAYED: 'DELAYED',
  DISCONNECTED: 'DISCONNECTED'
};

export const NODE_TYPES = {
  COMMAND_STATION: 'COMMAND_STATION',
  BOAT: 'BOAT',
  SURFACE_SENSOR: 'SURFACE_SENSOR',
  HUMAN_TEAM: 'HUMAN_TEAM',
  UNDERWATER_PLATFORM: 'UNDERWATER_PLATFORM'
};

export const VESSEL_STATUS = {
  ACTIVE: 'ACTIVE',
  IDLE: 'IDLE',
  DOCKED: 'DOCKED',
  OFFLINE: 'OFFLINE'
};

export const SENSOR_TYPES = {
  SIDE_SCAN_SONAR: 'Side-Scan Sonar',
  MULTIBEAM_SONAR: 'Multibeam Sonar',
  FORWARD_LOOKING_SONAR: 'Forward-Looking Sonar',
  EXTERNAL_FEED: 'External Feed',
  SIMULATED: 'Simulated Sonar'
};

// ── Object Categories ────────────────────────────────────────

export const OBJECT_CATEGORIES = [
  'Suspected Plastic',
  'Possible Fishing Net',
  'Metal Debris',
  'Glass Debris',
  'Mixed Debris',
  'Unknown Submerged Object',
  'Ghost Net',
  'Tyre / Rubber',
  'Fabric / Textile',
  'Construction Debris'
];

// ── Risk Levels ──────────────────────────────────────────────

export const RISK_LEVELS = {
  CRITICAL: 'CRITICAL',
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW',
  MINIMAL: 'MINIMAL'
};

export const RISK_COLORS = {
  [RISK_LEVELS.CRITICAL]: 'var(--status-red)',
  [RISK_LEVELS.HIGH]: '#E53E3E',
  [RISK_LEVELS.MEDIUM]: 'var(--status-amber)',
  [RISK_LEVELS.LOW]: 'var(--status-green)',
  [RISK_LEVELS.MINIMAL]: 'var(--grey-400)'
};

export const PRIORITY_LEVELS = {
  CRITICAL: 'CRITICAL',
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW'
};

export const PRIORITY_COLORS = {
  [PRIORITY_LEVELS.CRITICAL]: 'var(--status-red)',
  [PRIORITY_LEVELS.HIGH]: '#E53E3E',
  [PRIORITY_LEVELS.MEDIUM]: 'var(--status-amber)',
  [PRIORITY_LEVELS.LOW]: 'var(--status-green)'
};

// ── Alert Types ──────────────────────────────────────────────

export const ALERT_TYPES = {
  NEW_TARGET: 'NEW_TARGET',
  HIGH_PRIORITY: 'HIGH_PRIORITY',
  VERIFICATION_REQUIRED: 'VERIFICATION_REQUIRED',
  CLEANUP_STARTED: 'CLEANUP_STARTED',
  CLEANUP_COMPLETED: 'CLEANUP_COMPLETED',
  RESCAN_REQUIRED: 'RESCAN_REQUIRED',
  VERIFICATION_FAILED: 'VERIFICATION_FAILED',
  TARGET_UNRESOLVED: 'TARGET_UNRESOLVED',
  VESSEL_DISCONNECTED: 'VESSEL_DISCONNECTED',
  TEAM_DISCONNECTED: 'TEAM_DISCONNECTED',
  NETWORK_DELAYED: 'NETWORK_DELAYED',
  SENSITIVE_AREA: 'SENSITIVE_AREA',
  COVERAGE_INCOMPLETE: 'COVERAGE_INCOMPLETE',
  POLLUTION_RECURRENCE: 'POLLUTION_RECURRENCE',
  NETWORK_RESTORED: 'NETWORK_RESTORED',
  SYNC_COMPLETE: 'SYNC_COMPLETE'
};

export const ALERT_SEVERITY = {
  CRITICAL: 'CRITICAL',
  WARNING: 'WARNING',
  INFO: 'INFO',
  SUCCESS: 'SUCCESS'
};

// ── Survey Coverage ──────────────────────────────────────────

export const COVERAGE_STATUS = {
  SURVEYED: 'SURVEYED',
  UNSURVEYED: 'UNSURVEYED',
  REQUIRES_RESCAN: 'REQUIRES_RESCAN',
  POSSIBLE_DEBRIS: 'POSSIBLE_DEBRIS'
};

export const COVERAGE_COLORS = {
  [COVERAGE_STATUS.SURVEYED]: '#2F855A',
  [COVERAGE_STATUS.UNSURVEYED]: '#A0AEC0',
  [COVERAGE_STATUS.REQUIRES_RESCAN]: '#D69E2E',
  [COVERAGE_STATUS.POSSIBLE_DEBRIS]: '#C53030'
};

// ── Sonar Ranges ─────────────────────────────────────────────

export const SONAR_RANGES = [100, 250, 500, 1000];

// ── Map Config ───────────────────────────────────────────────

export const MAP_CONFIG = {
  center: [18.926, 72.852], // Mumbai Harbor Deep Water Survey Channel
  zoom: 14,
  minZoom: 10,
  maxZoom: 19,
  tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  subdomains: ['a', 'b', 'c'],
  tileAttribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
};

// ── Navigation Items ─────────────────────────────────────────

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard' },
  { id: 'missions', label: 'Missions', icon: 'clipboard-list' },
  { id: 'sonar-survey', label: 'Sonar Survey', icon: 'radar' },
  { id: 'underwater-map', label: 'Underwater Map', icon: 'map' },
  { id: 'detected-objects', label: 'Detected Objects', icon: 'scan-search' },
  { id: 'target-intel', label: 'Target Intelligence', icon: 'crosshair' },
  { id: 'cleanup-ops', label: 'Cleanup Operations', icon: 'hard-hat' },
  { id: 'network-mesh', label: 'Network / Mesh', icon: 'network' },
  { id: 'verification', label: 'Verification', icon: 'check-circle' },
  { id: 'digital-twin', label: 'Digital Twin / History', icon: 'history' },
  { id: 'pollution-intel', label: 'Pollution Intelligence', icon: 'bar-chart-3' },
  { id: 'reports', label: 'Reports', icon: 'file-text' },
  { id: 'alerts', label: 'Alerts', icon: 'bell' },
  { id: 'teams', label: 'Teams', icon: 'users' },
  { id: 'settings', label: 'Settings', icon: 'settings' }
];

// ── System Health Keys ───────────────────────────────────────

export const SYSTEM_HEALTH_KEYS = {
  SONAR: 'sonar',
  DATA_FEED: 'dataFeed',
  VESSEL: 'vessel',
  TEAMS: 'teams',
  NETWORK: 'network',
  DATABASE: 'database'
};

// ── Operational Workflow Stages ──────────────────────────────

export const WORKFLOW_STAGES = {
  IDLE: 'IDLE',
  SCANNING: 'SCANNING',
  DETECTED: 'DETECTED',
  REVIEW: 'REVIEW',
  VERIFY: 'VERIFY',
  ASSIGN_TEAM: 'ASSIGN_TEAM',
  CLEANUP: 'CLEANUP',
  POST_SCAN_RESCAN: 'POST_SCAN_RESCAN',
  VERIFIED_CLEAR: 'VERIFIED_CLEAR',
  COMPLETED: 'COMPLETED'
};

export const WORKFLOW_STAGE_LABELS = {
  [WORKFLOW_STAGES.IDLE]: 'Sensor Idle',
  [WORKFLOW_STAGES.SCANNING]: 'Radial Sonar Sweep',
  [WORKFLOW_STAGES.DETECTED]: 'Anomaly Detected',
  [WORKFLOW_STAGES.REVIEW]: 'AI Intel Review',
  [WORKFLOW_STAGES.VERIFY]: 'Human Verification',
  [WORKFLOW_STAGES.ASSIGN_TEAM]: 'Team Assignment',
  [WORKFLOW_STAGES.CLEANUP]: 'Physical Cleanup',
  [WORKFLOW_STAGES.POST_SCAN_RESCAN]: 'Post-Cleanup Rescan',
  [WORKFLOW_STAGES.VERIFIED_CLEAR]: 'Area Verified Clear',
  [WORKFLOW_STAGES.COMPLETED]: 'Lifecycle Recorded'
};

