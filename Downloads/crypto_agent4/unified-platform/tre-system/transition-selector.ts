/**
 * MODULE 17: TRANSITION SELECTOR
 *
 * Select specific transition function based on acoustic analysis
 * 10 transitions: pulse-sync, harmony-merge, genre-warp, drop-echo, reverse-surge,
 *                 strobe-cut, energy-spiral, silence-ritual, bass-tunnel, melody-merge
 */

import { logger } from '../../policy-engine/logging';
import type { AudioFeatures } from './acoustic-feature-extractor';

/**
 * TransitionSelector - Determine transition function from scores
 */
export class TransitionSelector {
  private readonly TRANSITIONS = [
    'pulse-sync',
    'harmony-merge',
    'genre-warp',
    'drop-echo',
    'reverse-surge',
    'strobe-cut',
    'energy-spiral',
    'silence-ritual',
    'bass-tunnel',
    'melody-merge',
  ];

  constructor() {
    logger.info('[TransitionSelector] Initialized with 10 transition functions');
  }

  /**
   * Select transition function based on scores
   * Logic based on score breakdown (BPM, Key, Energy, Spectral, Genre)
   * @param current - Current track audio features
   * @param candidate - Candidate track audio features
   * @param scoreBreakdown - Score breakdown from CompatibilityScorer
   * @returns string (transition function name)
   */
  selectTransitionFunction(
    current: AudioFeatures,
    candidate: AudioFeatures,
    scoreBreakdown: Record<string, number>
  ): string {
    try {
      const { bpm: bpmScore, key: keyScore, energy: energyScore, spectral: spectralScore, genre: genreScore } = scoreBreakdown;

      logger.debug('[TransitionSelector] Analyzing scores for transition selection', {
        bpmScore,
        keyScore,
        energyScore,
        spectralScore,
        genreScore,
      });

      // ====================================================================
      // SELECTION RULES (priority order)
      // ====================================================================

      // 1. pulse-sync: BPM very close (>90)
      if (bpmScore > 90) {
        logger.debug('[TransitionSelector] Selected: pulse-sync (tight BPM match)');
        return 'pulse-sync';
      }

      // 2. harmony-merge: Key compatible, energy close
      if (keyScore > 85 && energyScore > 70) {
        logger.debug('[TransitionSelector] Selected: harmony-merge (harmonic alignment)');
        return 'harmony-merge';
      }

      // 3. genre-warp: Genre match excellent
      if (genreScore > 90) {
        logger.debug('[TransitionSelector] Selected: genre-warp (genre match)');
        return 'genre-warp';
      }

      // 4. drop-echo: Energy jump with good key match
      if (energyScore < 60 && keyScore > 75) {
        logger.debug('[TransitionSelector] Selected: drop-echo (energy drop with harmonic safety)');
        return 'drop-echo';
      }

      // 5. reverse-surge: Energy dive with tight sync
      if (energyScore < 50 && bpmScore > 75) {
        logger.debug('[TransitionSelector] Selected: reverse-surge (steep energy descent)');
        return 'reverse-surge';
      }

      // 6. strobe-cut: Abrupt spectral change is OK
      if (spectralScore < 70 && bpmScore > 85) {
        logger.debug('[TransitionSelector] Selected: strobe-cut (percussive cut)');
        return 'strobe-cut';
      }

      // 7. energy-spiral: Ascending energy curve
      if (energyScore > 75 && energyScore < 90 && bpmScore > 70) {
        const energyDiff = candidate.rms_energy - current.rms_energy;
        if (energyDiff > 0.1) {
          logger.debug('[TransitionSelector] Selected: energy-spiral (ascending energy)');
          return 'energy-spiral';
        }
      }

      // 8. silence-ritual: End of session (very low energy)
      if (candidate.rms_energy < 0.1 || energyScore < 30) {
        logger.debug('[TransitionSelector] Selected: silence-ritual (end of session)');
        return 'silence-ritual';
      }

      // 9. bass-tunnel: Heavy bass to heavy bass
      if (current.spectral_centroid < 4000 && candidate.spectral_centroid < 4000 && spectralScore > 70) {
        logger.debug('[TransitionSelector] Selected: bass-tunnel (low-frequency continuity)');
        return 'bass-tunnel';
      }

      // 10. melody-merge: Melodic instruments match
      // Check if MFCC profiles are similar (melodic similarity)
      if (this.isMelodicMatch(current, candidate) && keyScore > 75) {
        logger.debug('[TransitionSelector] Selected: melody-merge (melodic alignment)');
        return 'melody-merge';
      }

      // ====================================================================
      // FALLBACK (default)
      // ====================================================================
      logger.debug('[TransitionSelector] Selected: melody-merge (default fallback)');
      return 'melody-merge';
    } catch (error) {
      logger.error('[TransitionSelector] Selection failed', { error });
      return 'melody-merge';
    }
  }

  /**
   * Get description for a transition function
   * @param transitionName - Transition function name
   * @returns string (description)
   */
  getTransitionDescription(transitionName: string): string {
    const descriptions: Record<string, string> = {
      'pulse-sync': 'Rhythmic alignment with minimal tempo variance',
      'harmony-merge': 'Harmonic blending with matched key and energy',
      'genre-warp': 'Genre-based style transition',
      'drop-echo': 'Energy reduction with harmonic safety net',
      'reverse-surge': 'Steep energy descent with tempo sync',
      'strobe-cut': 'Abrupt spectral change, percussive cut',
      'energy-spiral': 'Ascending energy progression',
      'silence-ritual': 'Fade-to-silence end marker',
      'bass-tunnel': 'Low-frequency dominance continuation',
      'melody-merge': 'Melodic instrument alignment',
    };

    return descriptions[transitionName] || 'Unknown transition';
  }

  /**
   * Check if two tracks are melodically similar
   * @param current - Current track features
   * @param candidate - Candidate track features
   * @returns boolean
   */
  private isMelodicMatch(current: AudioFeatures, candidate: AudioFeatures): boolean {
    try {
      // Compare MFCC profiles for melodic similarity
      if (!current.mfcc || !candidate.mfcc || current.mfcc.length === 0) {
        return false;
      }

      let sumSquares = 0;
      const length = Math.min(current.mfcc.length, candidate.mfcc.length);

      for (let i = 0; i < length; i++) {
        const diff = (current.mfcc[i] || 0) - (candidate.mfcc[i] || 0);
        sumSquares += diff ** 2;
      }

      const distance = Math.sqrt(sumSquares / length);

      // Distance threshold for melodic similarity (lower = more similar)
      return distance < 20;
    } catch (error) {
      logger.warn('[TransitionSelector] Melodic match check failed', { error });
      return false;
    }
  }
}

export default TransitionSelector;
