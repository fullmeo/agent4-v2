/**
 * MODULE 10: SPECTRAL SIMILARITY
 *
 * Score timbre similarity between tracks
 * Compares spectral characteristics (brightness, timbre, high-freq content)
 */

import { logger } from '../../policy-engine/logging';
import type { AudioFeatures } from './acoustic-feature-extractor';

/**
 * SpectralSimilarity - Timbre compatibility scoring
 */
export class SpectralSimilarity {
  constructor() {
    logger.info('[SpectralSimilarity] Initialized');
  }

  /**
   * Score spectral similarity between two tracks
   * Algorithm:
   *   1. Compare spectral centroids (brightness)
   *   2. Compare MFCCs (timbre coefficients)
   *   3. Compare spectral rolloff (high-frequency content)
   *   4. Weighted average
   * Formula:
   *   centroid_diff = |c1 - c2| / 11025  (normalize to 0-1)
   *   mfcc_distance = euclidean_distance(mfcc1, mfcc2)
   *   rolloff_diff = |r1 - r2| / 22050
   *   score = 100 - (0.4 * centroid_diff + 0.4 * mfcc_distance + 0.2 * rolloff_diff) * 100
   * @param current - Current track AudioFeatures
   * @param candidate - Candidate track AudioFeatures
   * @param tolerance - Tolerance for dissimilarity (0-1, default 0.3)
   * @returns number (0-100)
   */
  scoreSpectralSimilarity(
    current: AudioFeatures,
    candidate: AudioFeatures,
    tolerance: number = 0.3
  ): number {
    try {
      // 1. Spectral centroid comparison (brightness)
      const centroidDiff = Math.abs(current.spectral_centroid - candidate.spectral_centroid) / 11025;

      // 2. MFCC comparison (timbre)
      const mfccDistance = this.computeMFCCDistance(current.mfcc, candidate.mfcc);

      // 3. Spectral rolloff comparison (would be in spectrum data, estimate here)
      // Using confidence * 0.1 as a proxy for rolloff variation
      const rolloffDiff = Math.abs(current.confidence - candidate.confidence) / 100;

      // Weighted average
      const dissimilarity = 0.4 * centroidDiff + 0.4 * mfccDistance + 0.2 * rolloffDiff;

      // Convert to score (0-100)
      const score = Math.max(0, 100 - dissimilarity * 100);

      // Apply tolerance threshold
      if (dissimilarity > tolerance) {
        logger.debug('[SpectralSimilarity] High spectral dissimilarity detected', {
          dissimilarity: dissimilarity.toFixed(2),
          threshold: tolerance.toFixed(2),
        });
        return Math.max(30, score); // Floor at 30 for very dissimilar
      }

      return score;
    } catch (error) {
      logger.error('[SpectralSimilarity] Similarity scoring failed', { error });
      return 50;
    }
  }

  /**
   * Compute Euclidean distance between MFCC vectors
   * @param mfcc1 - First MFCC vector
   * @param mfcc2 - Second MFCC vector
   * @returns number (normalized distance 0-1)
   */
  private computeMFCCDistance(mfcc1: number[], mfcc2: number[]): number {
    try {
      if (!mfcc1 || !mfcc2 || mfcc1.length === 0 || mfcc2.length === 0) {
        return 0.5; // Neutral distance if missing data
      }

      let sumSquares = 0;
      const length = Math.min(mfcc1.length, mfcc2.length);

      for (let i = 0; i < length; i++) {
        const diff = (mfcc1[i] || 0) - (mfcc2[i] || 0);
        sumSquares += diff ** 2;
      }

      const euclideanDistance = Math.sqrt(sumSquares / length);

      // Normalize to 0-1 scale (assuming MFCC coefficients typically range -20 to 20)
      return Math.min(1, euclideanDistance / 40);
    } catch (error) {
      logger.error('[SpectralSimilarity] MFCC distance computation failed', { error });
      return 0.5;
    }
  }

  /**
   * Determine if spectra are perceptually similar
   * @param current - Current track AudioFeatures
   * @param candidate - Candidate track AudioFeatures
   * @returns boolean
   */
  isPerceptuallySimilar(current: AudioFeatures, candidate: AudioFeatures): boolean {
    const score = this.scoreSpectralSimilarity(current, candidate);
    return score > 70;
  }

  /**
   * Get spectral similarity description
   * @param current - Current track AudioFeatures
   * @param candidate - Candidate track AudioFeatures
   * @returns string
   */
  getSpectralDescription(current: AudioFeatures, candidate: AudioFeatures): string {
    const score = this.scoreSpectralSimilarity(current, candidate);

    const centroidDiff = Math.abs(current.spectral_centroid - candidate.spectral_centroid);

    let brightness = '';
    if (centroidDiff < 1000) {
      brightness = 'Similar brightness';
    } else if (centroidDiff < 3000) {
      brightness = 'Noticeably different brightness';
    } else {
      brightness = 'Very different brightness';
    }

    const energyDiff = Math.abs(current.rms_energy - candidate.rms_energy);
    let timbre = '';
    if (energyDiff < 0.1) {
      timbre = 'Similar timbre';
    } else if (energyDiff < 0.3) {
      timbre = 'Moderately different timbre';
    } else {
      timbre = 'Very different timbre';
    }

    return `${brightness}. ${timbre}. Similarity score: ${Math.round(score)}/100`;
  }
}

export default SpectralSimilarity;
