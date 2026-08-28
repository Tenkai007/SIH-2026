import { RISK_LEVELS, PRIORITY_LEVELS } from './constants.js';

/**
 * Priority/Risk Engine
 * 
 * Calculates a transparent priority score for each target.
 * 
 * PRIORITY SCORE = Environmental Risk × Size Factor × Proximity Factor × Hazard Factor
 * 
 * All weights are configurable.
 */

const DEFAULT_WEIGHTS = {
  environmentalRisk: 0.35,
  sizeFactor: 0.20,
  proximityFactor: 0.15,
  hazardFactor: 0.15,
  depthFactor: 0.10,
  sensitiveAreaFactor: 0.05
};

// ── Risk Scoring ─────────────────────────────────────────────

const RISK_SCORES = {
  [RISK_LEVELS.CRITICAL]: 100,
  [RISK_LEVELS.HIGH]: 80,
  [RISK_LEVELS.MEDIUM]: 50,
  [RISK_LEVELS.LOW]: 25,
  [RISK_LEVELS.MINIMAL]: 10
};

// Category-based hazard scores
const HAZARD_SCORES = {
  'Ghost Net': 95,
  'Possible Fishing Net': 90,
  'Metal Debris': 70,
  'Construction Debris': 65,
  'Tyre / Rubber': 55,
  'Mixed Debris': 50,
  'Suspected Plastic': 45,
  'Glass Debris': 40,
  'Fabric / Textile': 30,
  'Unknown Submerged Object': 50
};

// ── Calculate Priority Score ─────────────────────────────────

export function calculatePriorityScore(target, options = {}) {
  const weights = { ...DEFAULT_WEIGHTS, ...options.weights };

  // Environmental Risk Score (0-100)
  const riskScore = RISK_SCORES[target.environmentalRisk] || 50;

  // Size Factor (0-100) — larger objects score higher
  const area = (target.estimatedSize?.length || 1) * (target.estimatedSize?.width || 1);
  const sizeFactor = Math.min(100, area * 15);

  // Proximity Factor (0-100) — closer to team = higher urgency  
  const proximity = target.distance || 500;
  const proximityFactor = Math.max(0, 100 - (proximity / 10));

  // Hazard Factor (0-100) — based on object category
  const hazardFactor = HAZARD_SCORES[target.category] || 50;

  // Depth Factor (0-100) — shallower is easier/more urgent for human teams
  const depth = target.depth || 20;
  const depthFactor = Math.max(0, 100 - (depth * 2));

  // Sensitive Area Factor (0-100)
  const sensitiveAreaFactor = target.nearSensitiveArea ? 100 : 0;

  // Weighted score
  const score = (
    riskScore * weights.environmentalRisk +
    sizeFactor * weights.sizeFactor +
    proximityFactor * weights.proximityFactor +
    hazardFactor * weights.hazardFactor +
    depthFactor * weights.depthFactor +
    sensitiveAreaFactor * weights.sensitiveAreaFactor
  );

  return Math.round(Math.min(100, Math.max(0, score)));
}

// ── Determine Priority Level ─────────────────────────────────

export function determinePriority(score) {
  if (score >= 80) return PRIORITY_LEVELS.CRITICAL;
  if (score >= 60) return PRIORITY_LEVELS.HIGH;
  if (score >= 35) return PRIORITY_LEVELS.MEDIUM;
  return PRIORITY_LEVELS.LOW;
}

// ── Get Priority Reasons ─────────────────────────────────────

export function getPriorityReasons(target) {
  const reasons = [];

  if (target.environmentalRisk === RISK_LEVELS.CRITICAL || target.environmentalRisk === RISK_LEVELS.HIGH) {
    reasons.push('High environmental risk');
  }

  const area = (target.estimatedSize?.length || 0) * (target.estimatedSize?.width || 0);
  if (area > 3) {
    reasons.push('Large estimated size');
  }

  if (target.nearSensitiveArea) {
    reasons.push('Near sensitive marine zone');
  }

  if (target.category === 'Ghost Net' || target.category === 'Possible Fishing Net') {
    reasons.push('Potential entanglement hazard');
  }

  if (target.distance && target.distance < 100) {
    reasons.push('Close to active cleanup team');
  }

  if (target.depth && target.depth < 15) {
    reasons.push('Shallow depth — accessible');
  }

  if (target.confidence && target.confidence > 85) {
    reasons.push('High detection confidence');
  }

  return reasons;
}

// ── Smart Target Ordering ────────────────────────────────────

export function getRecommendedOrder(targets, teamPosition = null) {
  return [...targets]
    .filter(t => t.status !== 'VERIFIED_CLEAN' && t.status !== 'REJECTED' && t.status !== 'COLLECTED')
    .map(t => {
      let score = t.priorityScore || calculatePriorityScore(t);
      // Bonus for proximity to team
      if (teamPosition && t.location) {
        const dist = Math.sqrt(
          Math.pow((t.location.lat - teamPosition.lat) * 111320, 2) +
          Math.pow((t.location.lng - teamPosition.lng) * 111320 * Math.cos(t.location.lat * Math.PI / 180), 2)
        );
        score += Math.max(0, 20 - dist / 50);
      }
      return { ...t, adjustedScore: score };
    })
    .sort((a, b) => b.adjustedScore - a.adjustedScore);
}

// ── Environmental Risk Assessment ────────────────────────────

export function assessEnvironmentalRisk(target) {
  let riskScore = 0;

  // Category-based risk
  const highRiskCategories = ['Ghost Net', 'Possible Fishing Net', 'Metal Debris'];
  if (highRiskCategories.includes(target.category)) {
    riskScore += 40;
  }

  // Size-based risk
  const area = (target.estimatedSize?.length || 0) * (target.estimatedSize?.width || 0);
  riskScore += Math.min(30, area * 5);

  // Depth — shallower = higher risk to marine life
  if (target.depth && target.depth < 10) riskScore += 15;
  else if (target.depth && target.depth < 20) riskScore += 10;

  // Near sensitive area
  if (target.nearSensitiveArea) riskScore += 20;

  if (riskScore >= 70) return RISK_LEVELS.CRITICAL;
  if (riskScore >= 55) return RISK_LEVELS.HIGH;
  if (riskScore >= 35) return RISK_LEVELS.MEDIUM;
  if (riskScore >= 15) return RISK_LEVELS.LOW;
  return RISK_LEVELS.MINIMAL;
}

export { DEFAULT_WEIGHTS, HAZARD_SCORES };
