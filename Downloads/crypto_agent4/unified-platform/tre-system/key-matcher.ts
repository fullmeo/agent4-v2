/**
 * MODULE 08: KEY MATCHER
 *
 * Score key compatibility using Circle of Fifths distance
 * C → G → D → A → E → B → F# → C# → G# → D# → A# → F → C
 */

import { logger } from '../../policy-engine/logging';

/**
 * KeyMatcher - Harmonic compatibility scoring
 */
export class KeyMatcher {
  private readonly PITCH_ORDER = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  private readonly MODE_MAP: Record<string, number> = {
    'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5,
    'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11,
  };

  constructor() {
    logger.info('[KeyMatcher] Initialized');
  }

  /**
   * Score key compatibility
   * Same key (distance=0, score=100)
   * Adjacent keys (distance=1, score=85)
   * 2 steps (distance=2, score=70)
   * Opposite keys (distance=6, score=0)
   * Formula: score = max(0, 100 - (distance / maxDistance) * 100)
   * @param currentKey - Current track key (e.g., "C", "F#m")
   * @param candidateKey - Candidate track key
   * @param maxDistance - Maximum meaningful distance (0-6, default 6)
   * @returns number (0-100)
   */
  scoreKeyMatch(currentKey: string, candidateKey: string, maxDistance: number = 6): number {
    try {
      const distance = this.circleOfFifthsDistance(currentKey, candidateKey);

      if (distance === 0) {
        return 100; // Same key
      }

      if (distance === 1) {
        return 85; // Adjacent keys (consonant)
      }

      if (distance === 2) {
        return 70; // Two steps
      }

      // Linear degradation
      return Math.max(0, 100 - (distance / maxDistance) * 100);
    } catch (error) {
      logger.error('[KeyMatcher] Key scoring failed', { error, currentKey, candidateKey });
      return 50;
    }
  }

  /**
   * Calculate Circle of Fifths distance between two keys
   * Distance metric: minimum steps around the circle (0-6)
   * @param key1 - First key (e.g., "C", "F#m")
   * @param key2 - Second key
   * @returns number (0-6)
   */
  circleOfFifthsDistance(key1: string, key2: string): number {
    try {
      const idx1 = this.getPitchIndex(key1);
      const idx2 = this.getPitchIndex(key2);

      if (idx1 === -1 || idx2 === -1) {
        return 3; // Unknown key, neutral distance
      }

      // Minimum distance around 12-note circle
      const diff = Math.abs(idx1 - idx2);
      return Math.min(diff, 12 - diff);
    } catch (error) {
      logger.error('[KeyMatcher] Distance calculation failed', { error, key1, key2 });
      return 3;
    }
  }

  /**
   * Get chromatic pitch index (0-11) from key notation
   * @param key - Key string (e.g., "C", "F#m", "Gmaj")
   * @returns number (0-11, or -1 if invalid)
   */
  private getPitchIndex(key: string): number {
    // Extract pitch (first character(s), handling accidentals)
    let pitch = key;

    // Remove mode suffixes (m, maj, min, etc.)
    if (key.includes('m')) {
      pitch = key.split('m')[0];
    } else if (key.includes('maj')) {
      pitch = key.split('maj')[0];
    }

    // Remove extra whitespace
    pitch = pitch.trim();

    return this.MODE_MAP[pitch] ?? -1;
  }

  /**
   * Determine if two keys are consonant (closely related)
   * @param key1 - First key
   * @param key2 - Second key
   * @returns boolean (true if consonant)
   */
  isConsonant(key1: string, key2: string): boolean {
    const distance = this.circleOfFifthsDistance(key1, key2);
    return distance <= 2; // Adjacent or same
  }

  /**
   * Determine if two keys are dissonant (distant)
   * @param key1 - First key
   * @param key2 - Second key
   * @returns boolean (true if dissonant)
   */
  isDissonant(key1: string, key2: string): boolean {
    const distance = this.circleOfFifthsDistance(key1, key2);
    return distance >= 4; // Far apart
  }
}

export default KeyMatcher;
