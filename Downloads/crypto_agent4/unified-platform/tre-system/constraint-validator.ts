/**
 * MODULE 16: CONSTRAINT VALIDATOR
 *
 * Validate candidates against Agent 4 policy constraints
 * Separates hard constraints (must be met) from soft constraints (affect scoring)
 */

import { logger } from '../../policy-engine/logging';
import type { Track } from '../shared-types';
import type { TransactionPolicy } from '../policy-engine/types';

export interface ConstraintValidationResult {
  valid: boolean;
  violations: string[];
  warnings: string[];
}

/**
 * ConstraintValidator - Policy constraint enforcement
 */
export class ConstraintValidator {
  constructor() {
    logger.info('[ConstraintValidator] Initialized');
  }

  /**
   * Validate track against policy constraints
   * @param track - Track to validate
   * @param policy - Transaction policy with constraints
   * @returns boolean (true if all hard constraints are met)
   */
  validatePolicyConstraints(track: Track, policy: TransactionPolicy): boolean {
    const result = this.validateTransitionConstraints(
      { id: 'current', genre: 'unknown' } as Track,
      track,
      policy
    );

    return result.valid;
  }

  /**
   * Validate transition between two tracks against policy
   * Returns violation details for debugging
   * @param current - Current track
   * @param candidate - Candidate track
   * @param policy - Transaction policy
   * @returns ConstraintValidationResult
   */
  validateTransitionConstraints(
    current: Track,
    candidate: Track,
    policy: TransactionPolicy
  ): ConstraintValidationResult {
    const violations: string[] = [];
    const warnings: string[] = [];

    try {
      // ====================================================================
      // HARD CONSTRAINTS (must be met, or transition is blocked)
      // ====================================================================

      // Genre whitelist/blacklist
      if (policy.genreWhitelist && policy.genreWhitelist.length > 0) {
        if (!policy.genreWhitelist.includes(candidate.genre || 'unknown')) {
          violations.push(
            `Genre "${candidate.genre}" not in whitelist: ${policy.genreWhitelist.join(', ')}`
          );
        }
      }

      if (policy.genreBlacklist && policy.genreBlacklist.includes(candidate.genre || 'unknown')) {
        violations.push(`Genre "${candidate.genre}" is blacklisted`);
      }

      // Artist restrictions
      if (policy.artistBlacklist && policy.artistBlacklist.includes(candidate.artist || 'unknown')) {
        violations.push(`Artist "${candidate.artist}" is blacklisted`);
      }

      // Energy range limits
      if (policy.maxEnergySlope) {
        const energyDiff = Math.abs((candidate.energy || 0.5) - (current.energy || 0.5));
        if (energyDiff > policy.maxEnergySlope) {
          violations.push(
            `Energy jump ${energyDiff.toFixed(2)} exceeds maximum ${policy.maxEnergySlope}`
          );
        }
      }

      // Key compatibility minimum
      if (policy.minKeyCompatibility) {
        const keyDistance = this.estimateKeyDistance(current.key || 'C', candidate.key || 'C');
        const keyScore = Math.max(0, 100 - keyDistance * 20);

        if (keyScore < policy.minKeyCompatibility) {
          violations.push(
            `Key compatibility ${keyScore}/100 below minimum ${policy.minKeyCompatibility}`
          );
        }
      }

      // BPM range (absolute limits)
      if (policy.bpmMin && candidate.bpm && candidate.bpm < policy.bpmMin) {
        violations.push(`BPM ${candidate.bpm} below minimum ${policy.bpmMin}`);
      }

      if (policy.bpmMax && candidate.bpm && candidate.bpm > policy.bpmMax) {
        violations.push(`BPM ${candidate.bpm} above maximum ${policy.bpmMax}`);
      }

      // ====================================================================
      // SOFT CONSTRAINTS (warnings, affect scoring but don't block)
      // ====================================================================

      // Preferred genres
      if (policy.preferredGenres && policy.preferredGenres.length > 0) {
        if (!policy.preferredGenres.includes(candidate.genre || 'unknown')) {
          warnings.push(`Genre not in preferred list`);
        }
      }

      // Artist affinity
      if (policy.preferredArtists && policy.preferredArtists.length > 0) {
        if (!policy.preferredArtists.includes(candidate.artist || 'unknown')) {
          warnings.push(`Artist not in preferred list`);
        }
      }

      // Energy progression preferences
      if (policy.preferEnergyProgression) {
        const energyDiff = (candidate.energy || 0.5) - (current.energy || 0.5);
        if (energyDiff < 0 && !policy.allowEnergyDescent) {
          warnings.push(`Energy descent not preferred`);
        }
      }

      return {
        valid: violations.length === 0,
        violations,
        warnings,
      };
    } catch (error) {
      logger.error('[ConstraintValidator] Validation failed', { error });

      return {
        valid: false,
        violations: ['Validation computation error'],
        warnings: [],
      };
    }
  }

  /**
   * List all constraints applied by a policy
   * @param policy - Transaction policy
   * @returns string[] (constraint descriptions)
   */
  listAppliedConstraints(policy: TransactionPolicy): string[] {
    const constraints: string[] = [];

    if (policy.genreWhitelist && policy.genreWhitelist.length > 0) {
      constraints.push(`Genre whitelist: ${policy.genreWhitelist.join(', ')}`);
    }

    if (policy.genreBlacklist && policy.genreBlacklist.length > 0) {
      constraints.push(`Genre blacklist: ${policy.genreBlacklist.join(', ')}`);
    }

    if (policy.bpmMin || policy.bpmMax) {
      constraints.push(`BPM range: ${policy.bpmMin || '60'}-${policy.bpmMax || '200'}`);
    }

    if (policy.maxEnergySlope) {
      constraints.push(`Max energy slope: ${policy.maxEnergySlope}`);
    }

    if (policy.minKeyCompatibility) {
      constraints.push(`Min key compatibility: ${policy.minKeyCompatibility}/100`);
    }

    return constraints;
  }

  // ====== PRIVATE METHODS ======

  /**
   * Estimate key distance (simplified)
   * @param key1 - First key
   * @param key2 - Second key
   * @returns number (0-6, where 0 = same, 6 = opposite)
   */
  private estimateKeyDistance(key1: string, key2: string): number {
    // Simple character-based distance
    if (key1 === key2) return 0;

    // Remove accidentals and mode
    const k1 = key1.replace(/[#bm]/g, '').toUpperCase();
    const k2 = key2.replace(/[#bm]/g, '').toUpperCase();

    if (k1 === k2) return 1;

    return 3; // Default medium distance
  }
}

export default ConstraintValidator;
