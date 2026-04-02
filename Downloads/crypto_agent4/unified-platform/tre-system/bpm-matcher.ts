/**
 * MODULE 07: BPM MATCHER
 *
 * Score BPM compatibility with harmonic relationships
 * 1:1 match (100 pts), 2:1 harmonic (95 pts), 3:2 harmonic (90 pts)
 */

import { logger } from '../../policy-engine/logging';

/**
 * BPMMatcher - Tempo matching with harmonic relationships
 */
export class BPMMatcher {
  constructor() {
    logger.info('[BPMMatcher] Initialized');
  }

  /**
   * Score BPM match between two tempos
   * Considers harmonic relationships (2:1, 3:2 ratios) as valid matches
   * Formula:
   *   ratio = max(bpm1, bpm2) / min(bpm1, bpm2)
   *   if ratio ≈ 1.0: 100
   *   if ratio ≈ 2.0: 95
   *   if ratio ≈ 1.5: 90
   *   else: max(0, 100 - (pct_diff / tolerance) * 100)
   * @param currentBPM - Current track BPM
   * @param candidateBPM - Candidate track BPM
   * @param tolerance - Percentage tolerance (default 20%)
   * @returns number (0-100)
   */
  scoreBPMMatch(currentBPM: number, candidateBPM: number, tolerance: number = 20): number {
    try {
      const ratio = Math.max(currentBPM, candidateBPM) / Math.min(currentBPM, candidateBPM);

      // Check for exact match (1:1)
      if (this.isCloseToRatio(ratio, 1.0, 0.05)) {
        return 100;
      }

      // Check for 2:1 harmonic
      if (this.isCloseToRatio(ratio, 2.0, 0.05)) {
        return 95;
      }

      // Check for 3:2 harmonic
      if (this.isCloseToRatio(ratio, 1.5, 0.05)) {
        return 90;
      }

      // Check for 2:3 harmonic (half tempo)
      if (this.isCloseToRatio(ratio, 0.667, 0.05)) {
        return 90;
      }

      // Linear degradation within tolerance
      const pctDiff = Math.abs(currentBPM - candidateBPM) / Math.min(currentBPM, candidateBPM) * 100;

      if (pctDiff <= tolerance) {
        return Math.max(0, 100 - (pctDiff / tolerance) * 40);
      }

      // Outside tolerance: gradual decay to 0
      return Math.max(0, 60 - (pctDiff - tolerance) * 0.5);
    } catch (error) {
      logger.error('[BPMMatcher] BPM scoring failed', { error, currentBPM, candidateBPM });
      return 0;
    }
  }

  /**
   * Check if ratio is close to target with tolerance
   * @param ratio - Computed ratio
   * @param target - Target ratio (e.g., 2.0, 1.5)
   * @param tolerance - Allowed deviation
   * @returns boolean
   */
  private isCloseToRatio(ratio: number, target: number, tolerance: number): boolean {
    return Math.abs(ratio - target) <= tolerance;
  }
}

export default BPMMatcher;
