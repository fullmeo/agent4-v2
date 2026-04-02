/**
 * MODULE 04: KEY DETECTOR
 *
 * Detect musical key using chromagram + major/minor profile matching
 * Circle of Fifths: C → G → D → A → E → B → F# → C# → G# → D# → A# → F → C
 */

import { logger } from '../../policy-engine/logging';

export interface KeyDetectionResult {
  key: string;
  confidence: number;
  chromagram: number[];
  mode: 'major' | 'minor';
}

/**
 * KeyDetector - Harmonic analysis and key detection
 */
export class KeyDetector {
  private readonly SAMPLE_RATE = 44100;
  private readonly FRAME_SIZE = 2048;
  private readonly HOP_SIZE = 512;

  // Circle of Fifths (12 chromatic pitches)
  private readonly PITCHES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  // Krumhansl-Kessler major/minor profiles
  private readonly MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  private readonly MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

  constructor() {
    logger.info('[KeyDetector] Initialized');
  }

  /**
   * Detect key from audio buffer
   * Algorithm: (1) Chromagram, (2) Profile matching, (3) Best key selection
   * @param audio - AudioBuffer
   * @returns string (e.g., "C", "F#m", "Gmaj")
   */
  detectKey(audio: AudioBuffer): string {
    try {
      const chromagram = this.getChromagram(audio);
      const { key, mode } = this.findBestKeyMatch(chromagram);

      logger.info(`[KeyDetector] Key detected: ${key}${mode === 'minor' ? 'm' : ''}`);

      return mode === 'major' ? key : `${key}m`;
    } catch (error) {
      logger.error('[KeyDetector] Key detection failed', { error });
      return 'Cm';
    }
  }

  /**
   * Get key confidence score (0-100)
   * @param audio - AudioBuffer
   * @returns number
   */
  getKeyConfidence(audio: AudioBuffer): number {
    try {
      const chromagram = this.getChromagram(audio);
      const result = this.findBestKeyMatch(chromagram);

      // Confidence based on profile correlation
      let majorScore = 0, minorScore = 0;

      for (let i = 0; i < 12; i++) {
        const idx = (result.keyIndex + i) % 12;
        majorScore += chromagram[idx] * this.MAJOR_PROFILE[i];
        minorScore += chromagram[idx] * this.MINOR_PROFILE[i];
      }

      const bestScore = Math.max(majorScore, minorScore);
      const totalScore = majorScore + minorScore;

      return Math.round((bestScore / (totalScore + 1e-10)) * 100);
    } catch (error) {
      logger.error('[KeyDetector] Confidence calculation failed', { error });
      return 0;
    }
  }

  /**
   * Get chromagram (12-bin pitch energy distribution)
   * @param audio - AudioBuffer
   * @returns number[] (length 12, one for each semitone)
   */
  getChromagram(audio: AudioBuffer): number[] {
    try {
      const channelData = audio.getChannelData(0);
      const chroma = new Array(12).fill(0);
      let frameCount = 0;

      // Process frames
      for (let i = 0; i < channelData.length - this.FRAME_SIZE; i += this.HOP_SIZE) {
        const frame = new Float32Array(this.FRAME_SIZE);

        // Apply Hann window
        for (let j = 0; j < this.FRAME_SIZE; j++) {
          const window = 0.5 * (1 - Math.cos((2 * Math.PI * j) / (this.FRAME_SIZE - 1)));
          frame[j] = channelData[i + j] * window;
        }

        // Compute FFT magnitude
        const spectrum = this.computeFFTMagnitude(frame);

        // Map spectrum to chromagram
        for (let k = 0; k < spectrum.length; k++) {
          const freq = (k * this.SAMPLE_RATE) / (2 * spectrum.length);

          // Convert frequency to MIDI note number
          const noteNum = 12 * Math.log2(freq / 440) + 69;

          // Map to chroma bin (0-11)
          const chromaBin = Math.round(noteNum) % 12;
          if (chromaBin >= 0 && chromaBin < 12) {
            chroma[chromaBin] += spectrum[k];
          }
        }

        frameCount++;
      }

      // Normalize
      const sum = chroma.reduce((a, b) => a + b, 0);
      if (sum === 0) {
        return new Array(12).fill(1 / 12);
      }

      return chroma.map((c) => c / sum);
    } catch (error) {
      logger.error('[KeyDetector] Chromagram computation failed', { error });
      return new Array(12).fill(1 / 12);
    }
  }

  // ====== PRIVATE METHODS ======

  /**
   * Find best key match using profile correlation
   * @param chromagram - number[] (length 12)
   * @returns { key: string, keyIndex: number, mode: 'major' | 'minor' }
   */
  private findBestKeyMatch(chromagram: number[]): {
    key: string;
    keyIndex: number;
    mode: 'major' | 'minor';
  } {
    let bestScore = -Infinity;
    let bestKey = 0;
    let bestMode: 'major' | 'minor' = 'major';

    // Try each key and mode
    for (let keyIdx = 0; keyIdx < 12; keyIdx++) {
      // Major mode
      let majorScore = 0;
      for (let i = 0; i < 12; i++) {
        const chromaIdx = (keyIdx + i) % 12;
        majorScore += chromagram[chromaIdx] * this.MAJOR_PROFILE[i];
      }

      if (majorScore > bestScore) {
        bestScore = majorScore;
        bestKey = keyIdx;
        bestMode = 'major';
      }

      // Minor mode
      let minorScore = 0;
      for (let i = 0; i < 12; i++) {
        const chromaIdx = (keyIdx + i) % 12;
        minorScore += chromagram[chromaIdx] * this.MINOR_PROFILE[i];
      }

      if (minorScore > bestScore) {
        bestScore = minorScore;
        bestKey = keyIdx;
        bestMode = 'minor';
      }
    }

    return {
      key: this.PITCHES[bestKey],
      keyIndex: bestKey,
      mode: bestMode,
    };
  }

  /**
   * Compute FFT magnitude
   * @param frame - Float32Array
   * @returns Float32Array
   */
  private computeFFTMagnitude(frame: Float32Array): Float32Array {
    const n = frame.length;
    const result = new Float32Array(n / 2);

    for (let k = 0; k < n / 2; k++) {
      let real = 0, imag = 0;

      for (let n_idx = 0; n_idx < n; n_idx++) {
        const angle = (-2 * Math.PI * k * n_idx) / n;
        real += frame[n_idx] * Math.cos(angle);
        imag += frame[n_idx] * Math.sin(angle);
      }

      result[k] = Math.sqrt(real ** 2 + imag ** 2) / n;
    }

    return result;
  }

  /**
   * Calculate circle of fifths distance between two keys
   * @param key1 - MIDI note index (0-11)
   * @param key2 - MIDI note index (0-11)
   * @returns number (0-6, where 0 = same, 6 = opposite)
   */
  circleOfFifthsDistance(key1: number, key2: number): number {
    const diff = Math.abs(key1 - key2);
    return Math.min(diff, 12 - diff);
  }
}

export default KeyDetector;
