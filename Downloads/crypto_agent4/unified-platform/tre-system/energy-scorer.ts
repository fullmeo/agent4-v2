/**
 * MODULE 09: ENERGY SCORER
 *
 * Score energy transitions (loudness changes)
 * Smooth changes preferred, steep changes need escalation
 */

import { logger } from '../../policy-engine/logging';

/**
 * EnergyScorer - Evaluate loudness compatibility
 */
export class EnergyScorer {
  constructor() {
    logger.info('[EnergyScorer] Initialized');
  }

  /**
   * Score energy transition between two tracks
   * Logic:
   *   slope ≤ maxSlope * 0.3: 100 (smooth)
   *   slope ≤ maxSlope * 0.7: 80 (moderate)
   *   slope ≤ maxSlope: 60 (steep, needs escalation)
   *   slope > maxSlope: 0 (hard constraint violation)
   * @param currentEnergy - Current track RMS energy (0-1)
   * @param candidateEnergy - Candidate track RMS energy (0-1)
   * @param maxSlope - Maximum allowed energy jump (0-1, default 0.5)
   * @returns number (0-100)
   */
  scoreEnergyTransition(
    currentEnergy: number,
    candidateEnergy: number,
    maxSlope: number = 0.5
  ): number {
    try {
      const slope = Math.abs(candidateEnergy - currentEnergy);

      // Hard constraint: exceed max slope
      if (slope > maxSlope) {
        logger.warn('[EnergyScorer] Energy jump exceeds limit', {
          slope: slope.toFixed(2),
          maxSlope: maxSlope.toFixed(2),
        });
        return 0;
      }

      // Smooth transition (slope ≤ 30% of limit)
      if (slope <= maxSlope * 0.3) {
        return 100;
      }

      // Moderate transition (slope ≤ 70% of limit)
      if (slope <= maxSlope * 0.7) {
        return 80;
      }

      // Steep transition (slope ≤ 100% of limit)
      // Linear interpolation: 80 → 60 as slope goes from 70% to 100%
      const steepness = (slope - maxSlope * 0.7) / (maxSlope * 0.3);
      return Math.max(60, 80 - steepness * 20);
    } catch (error) {
      logger.error('[EnergyScorer] Energy scoring failed', { error, currentEnergy, candidateEnergy });
      return 50;
    }
  }

  /**
   * Determine if energy transition requires escalation
   * Requires escalation if slope is steep but not violating hard limit
   * @param currentEnergy - Current track RMS energy
   * @param candidateEnergy - Candidate track RMS energy
   * @param maxSlope - Maximum allowed energy jump
   * @returns boolean
   */
  requiresEscalation(
    currentEnergy: number,
    candidateEnergy: number,
    maxSlope: number = 0.5
  ): boolean {
    const slope = Math.abs(candidateEnergy - currentEnergy);

    // Requires escalation if steep but not violating
    return slope > maxSlope * 0.7 && slope <= maxSlope;
  }

  /**
   * Get energy transition description
   * @param currentEnergy - Current track RMS energy
   * @param candidateEnergy - Candidate track RMS energy
   * @returns string (description of transition)
   */
  getEnergyTransitionDescription(currentEnergy: number, candidateEnergy: number): string {
    const slope = Math.abs(candidateEnergy - currentEnergy);
    const direction = candidateEnergy > currentEnergy ? 'increase' : 'decrease';

    if (slope < 0.1) {
      return `Very smooth ${direction} (slope: ${slope.toFixed(2)})`;
    } else if (slope < 0.25) {
      return `Smooth ${direction} (slope: ${slope.toFixed(2)})`;
    } else if (slope < 0.4) {
      return `Moderate ${direction} (slope: ${slope.toFixed(2)})`;
    } else {
      return `Steep ${direction} (slope: ${slope.toFixed(2)})`;
    }
  }
}

export default EnergyScorer;
