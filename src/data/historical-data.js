/**
 * NUEMCS — Historical Data
 * Historical zones and past mission data for digital twin & pollution intelligence
 */

const now = Date.now();
const DAY = 86400000;

export const historicalZones = [
  {
    zoneId: 'ZONE-A',
    name: 'Northwest Harbour Basin',
    bounds: { north: 18.928, south: 18.924, east: 72.830, west: 72.826 },
    missions: ['UWC-018', 'UWC-021', 'UWC-024'],
    totalDetections: 78,
    totalCollected: 64,
    recurrence: 'HIGH',
    pollutionDensity: 8.2, // objects per 1000 m²
    timeline: [
      {
        date: '2026-06-15',
        missionId: 'UWC-018',
        detected: 28,
        collected: 24,
        remaining: 4,
        coverage: 88,
        notes: 'Initial survey — significant ghost net accumulation detected'
      },
      {
        date: '2026-07-20',
        missionId: 'UWC-021',
        detected: 21,
        collected: 18,
        remaining: 3,
        coverage: 94,
        notes: 'Follow-up survey — new debris accumulation in same area'
      },
      {
        date: '2026-08-27',
        missionId: 'UWC-024',
        detected: 29,
        collected: 22,
        remaining: 7,
        coverage: 91,
        notes: 'Current mission — recurring pollution hotspot confirmed'
      }
    ]
  },
  {
    zoneId: 'ZONE-B',
    name: 'Eastern Shipping Channel',
    bounds: { north: 18.928, south: 18.924, east: 72.838, west: 72.834 },
    missions: ['UWC-019', 'UWC-024'],
    totalDetections: 35,
    totalCollected: 31,
    recurrence: 'MEDIUM',
    pollutionDensity: 4.1,
    timeline: [
      {
        date: '2026-07-02',
        missionId: 'UWC-019',
        detected: 19,
        collected: 17,
        remaining: 2,
        coverage: 92,
        notes: 'Shipping channel survey — moderate debris density'
      },
      {
        date: '2026-08-27',
        missionId: 'UWC-024',
        detected: 16,
        collected: 14,
        remaining: 2,
        coverage: 89,
        notes: 'Follow-up — slight recurrence near channel marker'
      }
    ]
  },
  {
    zoneId: 'ZONE-C',
    name: 'Southern Reef Area',
    bounds: { north: 18.920, south: 18.916, east: 72.834, west: 72.830 },
    missions: ['UWC-020', 'UWC-022'],
    totalDetections: 42,
    totalCollected: 39,
    recurrence: 'LOW',
    pollutionDensity: 3.5,
    timeline: [
      {
        date: '2026-07-10',
        missionId: 'UWC-020',
        detected: 25,
        collected: 23,
        remaining: 2,
        coverage: 96,
        notes: 'Reef area survey — sensitive marine habitat'
      },
      {
        date: '2026-08-05',
        missionId: 'UWC-022',
        detected: 17,
        collected: 16,
        remaining: 1,
        coverage: 95,
        notes: 'Follow-up — minimal recurrence, effective cleanup'
      }
    ]
  },
  {
    zoneId: 'ZONE-D',
    name: 'Western Tidal Basin',
    bounds: { north: 18.924, south: 18.920, east: 72.828, west: 72.824 },
    missions: ['UWC-023'],
    totalDetections: 15,
    totalCollected: 13,
    recurrence: 'LOW',
    pollutionDensity: 2.1,
    timeline: [
      {
        date: '2026-08-15',
        missionId: 'UWC-023',
        detected: 15,
        collected: 13,
        remaining: 2,
        coverage: 90,
        notes: 'First survey of tidal basin'
      }
    ]
  }
];

export const historicalMissions = [
  {
    missionId: 'UWC-018',
    name: 'Harbour Basin Initial Survey',
    location: 'Northwest Harbour Basin',
    startDate: '2026-06-15T06:30:00',
    endDate: '2026-06-15T14:45:00',
    duration: '8h 15m',
    vessel: 'SV-001',
    teams: ['TEAM-A', 'TEAM-B'],
    surveyArea: 12400,
    coverage: 88,
    detected: 28,
    collected: 24,
    remaining: 4,
    rejected: 2,
    clearance: 85.7,
    categories: {
      'Ghost Net': 8,
      'Possible Fishing Net': 6,
      'Metal Debris': 5,
      'Suspected Plastic': 4,
      'Mixed Debris': 3,
      'Glass Debris': 2
    }
  },
  {
    missionId: 'UWC-019',
    name: 'Shipping Channel Survey',
    location: 'Eastern Shipping Channel',
    startDate: '2026-07-02T07:00:00',
    endDate: '2026-07-02T13:30:00',
    duration: '6h 30m',
    vessel: 'SV-001',
    teams: ['TEAM-A', 'TEAM-C'],
    surveyArea: 8500,
    coverage: 92,
    detected: 19,
    collected: 17,
    remaining: 2,
    rejected: 0,
    clearance: 89.5,
    categories: {
      'Metal Debris': 7,
      'Suspected Plastic': 5,
      'Tyre / Rubber': 3,
      'Mixed Debris': 2,
      'Glass Debris': 2
    }
  },
  {
    missionId: 'UWC-020',
    name: 'Reef Area Survey',
    location: 'Southern Reef Area',
    startDate: '2026-07-10T06:00:00',
    endDate: '2026-07-10T15:00:00',
    duration: '9h 00m',
    vessel: 'SV-001',
    teams: ['TEAM-A', 'TEAM-B', 'TEAM-C'],
    surveyArea: 15200,
    coverage: 96,
    detected: 25,
    collected: 23,
    remaining: 2,
    rejected: 1,
    clearance: 92.0,
    categories: {
      'Possible Fishing Net': 8,
      'Ghost Net': 5,
      'Suspected Plastic': 5,
      'Construction Debris': 3,
      'Metal Debris': 2,
      'Fabric / Textile': 2
    }
  },
  {
    missionId: 'UWC-021',
    name: 'Harbour Basin Follow-up',
    location: 'Northwest Harbour Basin',
    startDate: '2026-07-20T07:00:00',
    endDate: '2026-07-20T14:00:00',
    duration: '7h 00m',
    vessel: 'SV-001',
    teams: ['TEAM-B', 'TEAM-C'],
    surveyArea: 12400,
    coverage: 94,
    detected: 21,
    collected: 18,
    remaining: 3,
    rejected: 1,
    clearance: 85.7,
    categories: {
      'Ghost Net': 7,
      'Possible Fishing Net': 5,
      'Suspected Plastic': 4,
      'Metal Debris': 3,
      'Mixed Debris': 2
    }
  },
  {
    missionId: 'UWC-022',
    name: 'Reef Area Follow-up',
    location: 'Southern Reef Area',
    startDate: '2026-08-05T06:30:00',
    endDate: '2026-08-05T12:30:00',
    duration: '6h 00m',
    vessel: 'SV-002',
    teams: ['TEAM-A'],
    surveyArea: 15200,
    coverage: 95,
    detected: 17,
    collected: 16,
    remaining: 1,
    rejected: 0,
    clearance: 94.1,
    categories: {
      'Suspected Plastic': 6,
      'Possible Fishing Net': 4,
      'Metal Debris': 3,
      'Glass Debris': 2,
      'Fabric / Textile': 2
    }
  },
  {
    missionId: 'UWC-023',
    name: 'Tidal Basin Initial Survey',
    location: 'Western Tidal Basin',
    startDate: '2026-08-15T07:00:00',
    endDate: '2026-08-15T13:00:00',
    duration: '6h 00m',
    vessel: 'SV-002',
    teams: ['TEAM-B', 'TEAM-C'],
    surveyArea: 7200,
    coverage: 90,
    detected: 15,
    collected: 13,
    remaining: 2,
    rejected: 1,
    clearance: 86.7,
    categories: {
      'Mixed Debris': 5,
      'Suspected Plastic': 4,
      'Tyre / Rubber': 3,
      'Metal Debris': 2,
      'Glass Debris': 1
    }
  }
];

// Pollution insights derived from historical data
export const pollutionInsights = [
  {
    id: 'INS-001',
    type: 'RECURRENCE',
    severity: 'HIGH',
    zone: 'ZONE-A',
    title: 'Repeated debris accumulation detected in Northwest Harbour Basin',
    description: 'Zone A has shown consistent debris recurrence across 3 missions. Ghost net accumulation is the primary contributor, suggesting a persistent source of fishing waste.',
    detectedAt: now - 2 * DAY,
    metric: '29 new objects detected after 2 previous cleanups'
  },
  {
    id: 'INS-002',
    type: 'HOTSPOT',
    severity: 'HIGH',
    zone: 'ZONE-A',
    title: 'Ghost-net hotspot identified in Zone A',
    description: 'Fishing nets represent 55% of detected debris in this zone. Persistent accumulation pattern suggests proximity to active fishing routes or abandoned equipment.',
    detectedAt: now - 1 * DAY,
    metric: '20 ghost nets across 3 missions'
  },
  {
    id: 'INS-003',
    type: 'EFFECTIVENESS',
    severity: 'INFO',
    zone: 'ZONE-C',
    title: 'Cleanup effectiveness improving in Southern Reef Area',
    description: 'Detection count decreased from 25 (Mission UWC-020) to 17 (Mission UWC-022), indicating effective cleanup and reduced new pollution input.',
    detectedAt: now - 5 * DAY,
    metric: 'Clearance improved from 92.0% to 94.1%'
  },
  {
    id: 'INS-004',
    type: 'SEASONAL',
    severity: 'MEDIUM',
    zone: null,
    title: 'Increased debris density during monsoon pre-season',
    description: 'System-generated insight: Average debris density across all zones increased by 18% between June and August, correlating with pre-monsoon runoff patterns.',
    detectedAt: now - 3 * DAY,
    metric: 'Average density: 3.2 → 4.5 objects per 1000 m²'
  },
  {
    id: 'INS-005',
    type: 'CATEGORY_TREND',
    severity: 'MEDIUM',
    zone: 'ZONE-B',
    title: 'Metal debris dominant in Eastern Shipping Channel',
    description: 'Metal objects constitute 37% of all detections in Zone B. This is consistent with the zone\'s proximity to shipping and industrial port activity.',
    detectedAt: now - 4 * DAY,
    metric: '10 metal objects across 2 missions'
  }
];
