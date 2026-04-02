/**
 * MODULE 13: FREQUENCY PROFILE
 *
 * Aggregate phoneme frequencies into band profiles
 * Classifies words by dominant frequency band
 */

import { logger } from '../../policy-engine/logging';

export interface FrequencyProfile {
  low: number[];
  mid: number[];
  high: number[];
  overall_energy: number;
  dominant_band: 'low' | 'mid' | 'high';
}

export interface PhonemeFrequencyData {
  phoneme: string;
  frequency?: number;
  band?: 'low' | 'mid' | 'high';
}

/**
 * FrequencyProfile - Aggregate frequency characteristics
 */
export class FrequencyProfile {
  private readonly LOW_THRESHOLD = 250; // Hz
  private readonly MID_THRESHOLD = 2000; // Hz

  constructor() {
    logger.info('[FrequencyProfile] Initialized');
  }

  /**
   * Aggregate frequency spectrum from phonemes
   * @param phonemes - Phoneme analysis data
   * @returns FrequencyProfile
   */
  aggregateFrequencySpectrum(phonemes: PhonemeFrequencyData[]): FrequencyProfile {
    try {
      const low: number[] = [];
      const mid: number[] = [];
      const high: number[] = [];

      for (const p of phonemes) {
        // If no frequency given, estimate from phoneme type
        const freq = p.frequency || this.estimateFrequency(p.phoneme);

        if (freq < this.LOW_THRESHOLD) {
          low.push(freq);
        } else if (freq < this.MID_THRESHOLD) {
          mid.push(freq);
        } else {
          high.push(freq);
        }
      }

      // Calculate overall energy
      const allFreqs = [...low, ...mid, ...high];
      const overall_energy = allFreqs.length > 0 ? allFreqs.reduce((a, b) => a + b, 0) / allFreqs.length : 0;

      // Determine dominant band
      const bands = { low: low.length, mid: mid.length, high: high.length };
      const dominant_band = (
        Object.keys(bands).reduce((a, b) => (bands[b as keyof typeof bands] > bands[a as keyof typeof bands] ? b : a)) as 'low' | 'mid' | 'high'
      );

      return {
        low,
        mid,
        high,
        overall_energy,
        dominant_band,
      };
    } catch (error) {
      logger.error('[FrequencyProfile] Aggregation failed', { error });

      return {
        low: [],
        mid: [],
        high: [],
        overall_energy: 0,
        dominant_band: 'mid',
      };
    }
  }

  /**
   * Get descriptive interpretation of frequency profile
   * @param profile - FrequencyProfile
   * @returns string (description)
   */
  getProfileDescription(profile: FrequencyProfile): string {
    try {
      const totalPhonemes = profile.low.length + profile.mid.length + profile.high.length;

      if (totalPhonemes === 0) {
        return 'Empty profile';
      }

      // Calculate percentages
      const lowPct = (profile.low.length / totalPhonemes) * 100;
      const midPct = (profile.mid.length / totalPhonemes) * 100;
      const highPct = (profile.high.length / totalPhonemes) * 100;

      let description = '';

      // Low frequency characteristics
      if (lowPct > 30) {
        description += 'Resonant, warm, deep. ';
      }

      // Mid frequency characteristics
      if (midPct > 40) {
        description += 'Balanced, intelligible, presence. ';
      }

      // High frequency characteristics
      if (highPct > 40) {
        description += 'Bright, clear, articulate, sibilant. ';
      }

      // Dominant band personality
      switch (profile.dominant_band) {
        case 'low':
          description += `Good for bass-heavy transitions. `;
          break;
        case 'mid':
          description += `Good for balanced, smooth transitions. `;
          break;
        case 'high':
          description += `Good for high-clarity, crisp transitions. `;
          break;
      }

      // Add frequency range hint
      const minFreq = Math.min(...[...profile.low, ...profile.mid, ...profile.high]);
      const maxFreq = Math.max(...[...profile.low, ...profile.mid, ...profile.high]);

      if (minFreq > 0 && maxFreq > 0) {
        description += `Frequency range: ${Math.round(minFreq)}-${Math.round(maxFreq)} Hz.`;
      }

      return description.trim();
    } catch (error) {
      logger.error('[FrequencyProfile] Description generation failed', { error });
      return 'Unable to generate description';
    }
  }

  /**
   * Determine if profile matches a characteristic
   * @param profile - FrequencyProfile
   * @param characteristic - 'bright', 'warm', 'balanced', 'crisp', 'percussive'
   * @returns boolean
   */
  matchesCharacteristic(
    profile: FrequencyProfile,
    characteristic: 'bright' | 'warm' | 'balanced' | 'crisp' | 'percussive'
  ): boolean {
    const totalPhonemes = profile.low.length + profile.mid.length + profile.high.length;

    if (totalPhonemes === 0) return false;

    const lowPct = profile.low.length / totalPhonemes;
    const midPct = profile.mid.length / totalPhonemes;
    const highPct = profile.high.length / totalPhonemes;

    switch (characteristic) {
      case 'bright':
        return highPct > 0.4;
      case 'warm':
        return lowPct > 0.3;
      case 'balanced':
        return Math.abs(lowPct - midPct) < 0.2 && Math.abs(midPct - highPct) < 0.2;
      case 'crisp':
        return highPct > 0.5;
      case 'percussive':
        return highPct > 0.45 && lowPct < 0.2;
      default:
        return false;
    }
  }

  // ====== PRIVATE METHODS ======

  /**
   * Estimate frequency from phoneme name
   * @param phoneme - Phoneme string
   * @returns number (Hz)
   */
  private estimateFrequency(phoneme: string): number {
    // Map phoneme names to typical frequencies
    const frequencyMap: Record<string, number> = {
      // Vowels (mid-range)
      a: 700,
      e: 500,
      i: 300,
      o: 500,
      u: 350,
      ə: 500, // schwa

      // Nasal vowels (low-mid)
      'ɔ̃': 350,
      'ɑ̃': 350,
      'ɛ̃': 350,
      'œ̃': 350,

      // Plosives (mid)
      p: 1500,
      b: 1500,
      t: 3000,
      d: 3000,
      k: 3000,
      g: 3000,

      // Fricatives (high)
      f: 6000,
      v: 6000,
      s: 6000,
      z: 6000,
      'ʃ': 4500,
      'ʒ': 4500,
      'ʁ': 2000,

      // Nasals (low-mid)
      m: 300,
      n: 300,
      'ŋ': 300,

      // Glides (mid)
      j: 400,
      w: 400,
    };

    return frequencyMap[phoneme] || 1000; // Default 1 kHz
  }
}

export default FrequencyProfile;
