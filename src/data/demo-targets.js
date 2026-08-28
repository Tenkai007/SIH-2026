/**
 * NUEMCS — Demo Targets
 * 47 simulated targets for Mission UWC-024
 * Constrained strictly within Mumbai Harbour Marine Survey Zone (Water Area)
 */

import { TARGET_STATUS, RISK_LEVELS, PRIORITY_LEVELS } from '../utils/constants.js';
import { calculatePriorityScore, determinePriority, assessEnvironmentalRisk } from '../utils/priority-engine.js';

// Mumbai Harbour Deep Water Channel (Zone A & B)
const BASE_LAT = 18.926;
const BASE_LNG = 72.852;

// Marine-bounded coordinate offset
function pos(dLat, dLng) {
  // Constrain coordinates safely within Mumbai Harbour marine waters:
  // Lat: 18.914 to 18.938 N | Lng: 72.842 to 72.864 E (100% water channel)
  const lat = Math.min(18.938, Math.max(18.914, +(BASE_LAT + dLat).toFixed(5)));
  const lng = Math.min(72.864, Math.max(72.842, +(BASE_LNG + dLng).toFixed(5)));
  return { lat, lng };
}

const rawTargets = [
  // High-priority cluster — Zone A (northwest)
  { id: 'D-001', loc: pos(0.004, -0.005), depth: 8.2, size: { length: 3.8, width: 2.1 }, cat: 'Ghost Net', conf: 91, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-002', loc: pos(0.005, -0.004), depth: 12.5, size: { length: 1.2, width: 0.8 }, cat: 'Suspected Plastic', conf: 76, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-003', loc: pos(0.003, -0.006), depth: 6.4, size: { length: 4.2, width: 3.5 }, cat: 'Ghost Net', conf: 94, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-004', loc: pos(0.006, -0.003), depth: 15.1, size: { length: 0.6, width: 0.4 }, cat: 'Glass Debris', conf: 65, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-005', loc: pos(0.004, -0.007), depth: 9.8, size: { length: 2.1, width: 1.4 }, cat: 'Metal Debris', conf: 83, status: TARGET_STATUS.VERIFIED_CLEAN },
  
  // Medium cluster — Zone B (northeast)
  { id: 'D-006', loc: pos(0.005, 0.004), depth: 18.3, size: { length: 1.8, width: 0.9 }, cat: 'Possible Fishing Net', conf: 79, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-007', loc: pos(0.006, 0.003), depth: 14.2, size: { length: 0.8, width: 0.5 }, cat: 'Suspected Plastic', conf: 71, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-008', loc: pos(0.004, 0.005), depth: 11.7, size: { length: 2.4, width: 1.8 }, cat: 'Mixed Debris', conf: 85, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-009', loc: pos(0.007, 0.002), depth: 20.1, size: { length: 1.1, width: 0.7 }, cat: 'Tyre / Rubber', conf: 88, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-010', loc: pos(0.003, 0.006), depth: 7.5, size: { length: 0.5, width: 0.3 }, cat: 'Glass Debris', conf: 62, status: TARGET_STATUS.VERIFIED_CLEAN },

  // Cleared cluster — Zone C (south)
  { id: 'D-011', loc: pos(-0.004, 0.001), depth: 16.8, size: { length: 3.2, width: 2.8 }, cat: 'Construction Debris', conf: 90, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-012', loc: pos(-0.005, -0.001), depth: 13.4, size: { length: 1.5, width: 1.1 }, cat: 'Metal Debris', conf: 82, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-013', loc: pos(-0.003, 0.002), depth: 9.2, size: { length: 0.7, width: 0.4 }, cat: 'Suspected Plastic', conf: 68, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-014', loc: pos(-0.006, 0.000), depth: 22.3, size: { length: 1.9, width: 1.2 }, cat: 'Fabric / Textile', conf: 73, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-015', loc: pos(-0.004, -0.002), depth: 11.1, size: { length: 2.8, width: 2.0 }, cat: 'Ghost Net', conf: 89, status: TARGET_STATUS.VERIFIED_CLEAN },

  // Mixed status cluster — Zone D (center-west)
  { id: 'D-016', loc: pos(0.001, -0.008), depth: 14.6, size: { length: 1.3, width: 0.9 }, cat: 'Suspected Plastic', conf: 77, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-017', loc: pos(0.002, -0.009), depth: 8.9, size: { length: 2.6, width: 1.7 }, cat: 'Possible Fishing Net', conf: 84, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-018', loc: pos(0.000, -0.007), depth: 19.4, size: { length: 0.9, width: 0.6 }, cat: 'Metal Debris', conf: 72, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-019', loc: pos(-0.001, -0.008), depth: 5.3, size: { length: 1.6, width: 1.0 }, cat: 'Mixed Debris', conf: 81, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-020', loc: pos(0.001, -0.010), depth: 12.7, size: { length: 3.4, width: 2.2 }, cat: 'Ghost Net', conf: 92, status: TARGET_STATUS.VERIFIED_CLEAN },

  // Active operational targets — these are the key demo targets
  { id: 'D-021', loc: pos(0.002, 0.001), depth: 17.8, size: { length: 4.1, width: 3.3 }, cat: 'Ghost Net', conf: 93, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-022', loc: pos(0.001, 0.002), depth: 10.2, size: { length: 1.4, width: 0.8 }, cat: 'Suspected Plastic', conf: 74, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-023', loc: pos(0.003, 0.000), depth: 15.6, size: { length: 2.0, width: 1.5 }, cat: 'Metal Debris', conf: 86, status: TARGET_STATUS.VERIFIED_CLEAN },
  
  // ★ KEY DEMO TARGET — D-024 (Ghost Net, HIGH priority)
  { id: 'D-024', loc: pos(0.002, -0.002), depth: 18.2, size: { length: 2.6, width: 1.3 }, cat: 'Ghost Net', conf: 82, status: TARGET_STATUS.PENDING_REVIEW, nearSensitiveArea: true },

  // ★ KEY DEMO TARGET — D-025
  { id: 'D-025', loc: pos(0.001, -0.003), depth: 7.4, size: { length: 1.8, width: 1.2 }, cat: 'Possible Fishing Net', conf: 78, status: TARGET_STATUS.PENDING_REVIEW },

  // ★ KEY DEMO TARGET — D-026
  { id: 'D-026', loc: pos(-0.001, -0.001), depth: 21.5, size: { length: 3.1, width: 2.4 }, cat: 'Construction Debris', conf: 87, status: TARGET_STATUS.VERIFIED },

  // ★ KEY DEMO TARGET — D-027 (Most interactive target in demo)
  { id: 'D-027', loc: pos(0.000, -0.004), depth: 18.4, size: { length: 2.4, width: 1.1 }, cat: 'Possible Fishing Net', conf: 87, status: TARGET_STATUS.VERIFIED, nearSensitiveArea: true },

  // Remaining active targets
  { id: 'D-028', loc: pos(-0.002, 0.003), depth: 13.9, size: { length: 0.7, width: 0.5 }, cat: 'Glass Debris', conf: 63, status: TARGET_STATUS.DETECTED },
  { id: 'D-029', loc: pos(0.004, 0.001), depth: 16.2, size: { length: 1.5, width: 1.0 }, cat: 'Suspected Plastic', conf: 75, status: TARGET_STATUS.DETECTED },
  { id: 'D-030', loc: pos(-0.003, -0.004), depth: 8.7, size: { length: 2.2, width: 1.6 }, cat: 'Mixed Debris', conf: 80, status: TARGET_STATUS.DETECTED },
  { id: 'D-031', loc: pos(0.005, -0.001), depth: 19.8, size: { length: 1.0, width: 0.7 }, cat: 'Tyre / Rubber', conf: 69, status: TARGET_STATUS.ASSIGNED, assignedTeam: 'TEAM-C' },
  { id: 'D-032', loc: pos(0.001, 0.004), depth: 11.3, size: { length: 2.8, width: 2.0 }, cat: 'Metal Debris', conf: 84, status: TARGET_STATUS.IN_PROGRESS, assignedTeam: 'TEAM-A' },
  { id: 'D-033', loc: pos(-0.002, -0.005), depth: 14.7, size: { length: 0.6, width: 0.4 }, cat: 'Suspected Plastic', conf: 66, status: TARGET_STATUS.COLLECTED },
  { id: 'D-034', loc: pos(0.003, 0.003), depth: 9.5, size: { length: 1.9, width: 1.3 }, cat: 'Fabric / Textile', conf: 71, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-035', loc: pos(-0.004, 0.004), depth: 20.6, size: { length: 3.6, width: 2.5 }, cat: 'Ghost Net', conf: 91, status: TARGET_STATUS.RESCAN_REQUIRED },
  { id: 'D-036', loc: pos(0.006, 0.000), depth: 7.1, size: { length: 0.8, width: 0.6 }, cat: 'Glass Debris', conf: 59, status: TARGET_STATUS.REJECTED },

  // More completed targets for statistics
  { id: 'D-037', loc: pos(0.002, 0.005), depth: 12.0, size: { length: 1.2, width: 0.9 }, cat: 'Suspected Plastic', conf: 73, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-038', loc: pos(-0.001, 0.006), depth: 15.3, size: { length: 2.7, width: 1.8 }, cat: 'Possible Fishing Net', conf: 86, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-039', loc: pos(0.004, -0.002), depth: 10.8, size: { length: 1.6, width: 1.1 }, cat: 'Metal Debris', conf: 80, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-040', loc: pos(-0.005, 0.003), depth: 18.9, size: { length: 0.5, width: 0.3 }, cat: 'Glass Debris', conf: 61, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-041', loc: pos(0.003, -0.003), depth: 6.7, size: { length: 3.0, width: 2.2 }, cat: 'Mixed Debris', conf: 82, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-042', loc: pos(-0.002, 0.001), depth: 14.1, size: { length: 1.7, width: 1.0 }, cat: 'Tyre / Rubber', conf: 77, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-043', loc: pos(0.005, 0.002), depth: 11.5, size: { length: 2.3, width: 1.5 }, cat: 'Possible Fishing Net', conf: 83, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-044', loc: pos(-0.003, -0.003), depth: 17.2, size: { length: 0.9, width: 0.6 }, cat: 'Suspected Plastic', conf: 70, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-045', loc: pos(0.001, -0.005), depth: 8.4, size: { length: 1.4, width: 0.9 }, cat: 'Metal Debris', conf: 79, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-046', loc: pos(-0.004, 0.002), depth: 13.6, size: { length: 2.5, width: 1.7 }, cat: 'Construction Debris', conf: 85, status: TARGET_STATUS.VERIFIED_CLEAN },
  { id: 'D-047', loc: pos(0.002, 0.003), depth: 10.0, size: { length: 0.7, width: 0.5 }, cat: 'Fabric / Textile', conf: 67, status: TARGET_STATUS.VERIFIED_CLEAN },
];

// Build full target objects with computed fields
const now = Date.now();
const missionStart = now - (4 * 60 * 60 * 1000); // 4 hours ago

export const demoTargets = rawTargets.map((raw, index) => {
  const detectedAt = missionStart + (index * 3 * 60 * 1000); // 3 min intervals
  const target = {
    targetId: raw.id,
    missionId: 'UWC-024',
    location: raw.loc,
    depth: raw.depth,
    distance: Math.floor(Math.random() * 400 + 20),
    bearing: Math.floor(Math.random() * 360),
    estimatedSize: raw.size,
    shape: raw.size.length > 2.5 ? 'large-irregular' : raw.size.length > 1 ? 'medium-irregular' : 'small-compact',
    category: raw.cat,
    confidence: raw.conf,
    environmentalRisk: null,
    priority: null,
    priorityScore: null,
    status: raw.status,
    assignedTeam: raw.assignedTeam || null,
    firstDetected: detectedAt,
    lastDetected: detectedAt + (Math.random() * 30 * 60 * 1000),
    lastVerified: raw.status === TARGET_STATUS.VERIFIED_CLEAN ? now - (Math.random() * 60 * 60 * 1000) : null,
    nearSensitiveArea: raw.nearSensitiveArea || false,
    signalStrength: raw.conf || 85,
    initialLocation: { ...raw.loc },
    previousLocations: raw.id === 'D-027' ? [
      { lat: raw.loc.lat - 0.0004, lng: raw.loc.lng - 0.0005, depth: 18.0, timestamp: detectedAt - 600000 },
      { lat: raw.loc.lat - 0.0002, lng: raw.loc.lng - 0.0002, depth: 18.2, timestamp: detectedAt - 300000 }
    ] : [],
    movement: raw.id === 'D-027' ? {
      direction: 'NE (045°)',
      speed: '2.1 m/min',
      trackingConfidence: 89,
      behavior: 'DRIFTING TARGET'
    } : { direction: 'STATIONARY', speed: '0.0 m/min', trackingConfidence: 95, behavior: 'STATIONARY' },
    environmentalContext: {
      currentDirection: 'NE (048°)',
      currentVelocity: '0.4 m/s',
      tideState: 'INCOMING (FLOOD)',
      waveHeight: '0.8 m',
      waterTemp: '24.5 °C',
      correlation: 'CONSISTENT (Environmental Drift)'
    },
    predictedDrift: raw.id === 'D-027' ? {
      direction: 'NE',
      projectedLoc: { lat: raw.loc.lat + 0.0005, lng: raw.loc.lng + 0.0006 },
      projectedDepth: 19.1,
      estimatedTimeWindow: '+15 min'
    } : null,
    history: [],
    notes: []
  };

  // Calculate risk and priority
  target.environmentalRisk = assessEnvironmentalRisk(target);
  target.priorityScore = calculatePriorityScore(target);
  target.priority = determinePriority(target.priorityScore);

  // Add history entries based on status
  target.history.push({ action: 'Detected by sonar', timestamp: detectedAt, user: 'System' });

  if ([TARGET_STATUS.PENDING_REVIEW, TARGET_STATUS.VERIFIED, TARGET_STATUS.ASSIGNED, TARGET_STATUS.IN_PROGRESS, 
       TARGET_STATUS.COLLECTED, TARGET_STATUS.RESCAN_REQUIRED, TARGET_STATUS.VERIFIED_CLEAN, TARGET_STATUS.REJECTED].includes(raw.status)) {
    target.history.push({ action: 'AI classification complete', timestamp: detectedAt + 5000, user: 'System' });
    target.history.push({ action: 'Pending human review', timestamp: detectedAt + 6000, user: 'System' });
  }

  if ([TARGET_STATUS.VERIFIED, TARGET_STATUS.ASSIGNED, TARGET_STATUS.IN_PROGRESS,
       TARGET_STATUS.COLLECTED, TARGET_STATUS.RESCAN_REQUIRED, TARGET_STATUS.VERIFIED_CLEAN].includes(raw.status)) {
    target.history.push({ action: 'Verified by operator', timestamp: detectedAt + 300000, user: 'Operator-001' });
  }

  if ([TARGET_STATUS.ASSIGNED, TARGET_STATUS.IN_PROGRESS,
       TARGET_STATUS.COLLECTED, TARGET_STATUS.RESCAN_REQUIRED, TARGET_STATUS.VERIFIED_CLEAN].includes(raw.status)) {
    target.history.push({ action: `Assigned to ${raw.assignedTeam || 'TEAM-A'}`, timestamp: detectedAt + 600000, user: 'Operator-001' });
  }

  if ([TARGET_STATUS.COLLECTED, TARGET_STATUS.RESCAN_REQUIRED, TARGET_STATUS.VERIFIED_CLEAN].includes(raw.status)) {
    target.history.push({ action: 'Collection confirmed', timestamp: detectedAt + 1800000, user: raw.assignedTeam || 'TEAM-A' });
  }

  if ([TARGET_STATUS.VERIFIED_CLEAN].includes(raw.status)) {
    target.history.push({ action: 'Rescan completed', timestamp: detectedAt + 2400000, user: 'System' });
    target.history.push({ action: 'Verified clean', timestamp: detectedAt + 2500000, user: 'System' });
  }

  if (raw.status === TARGET_STATUS.REJECTED) {
    target.history.push({ action: 'Rejected — false positive', timestamp: detectedAt + 300000, user: 'Operator-001' });
  }

  return target;
});
