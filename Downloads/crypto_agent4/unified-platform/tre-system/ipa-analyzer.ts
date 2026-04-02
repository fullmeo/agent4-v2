/**
 * MODULE 12: IPA ANALYZER
 *
 * Extract IPA (International Phonetic Alphabet) from French words
 * Provides frequency ranges and energy levels for phonemes
 */

import { logger } from '../../policy-engine/logging';

export interface PhonemeData {
  phoneme: string;
  frequency_low: number;
  frequency_high: number;
  energy: number;
  type: 'vowel' | 'consonant' | 'nasal' | 'fricative' | 'plosive' | 'glide';
}

/**
 * IPAAnalyzer - French phoneme analysis
 */
export class IPAAnalyzer {
  private phonemeMap: Map<string, PhonemeData> = new Map();

  constructor() {
    this.initializePhonemeMap();
    logger.info('[IPAAnalyzer] Initialized with French IPA mapping');
  }

  /**
   * Extract IPA phonemes from a French word
   * @param word - French word
   * @returns string[] (IPA phoneme notation)
   */
  extractPhonemes(word: string): string[] {
    try {
      const normalized = word.toLowerCase().trim();

      // Simple phoneme extraction (in production: use proper IPA dictionary)
      const phonemes: string[] = [];

      for (const char of normalized) {
        const phoneme = this.charToPhoneme(char);
        if (phoneme) {
          phonemes.push(phoneme);
        }
      }

      return phonemes.length > 0 ? phonemes : ['ə']; // Default to schwa
    } catch (error) {
      logger.error('[IPAAnalyzer] Phoneme extraction failed', { error, word });
      return ['ə'];
    }
  }

  /**
   * Get frequency range for a phoneme
   * @param phoneme - IPA phoneme string
   * @returns { low: number, high: number } (Hz)
   */
  getPhonemeFrequencyRange(phoneme: string): { low: number; high: number } {
    try {
      const data = this.phonemeMap.get(phoneme);

      if (data) {
        return { low: data.frequency_low, high: data.frequency_high };
      }

      // Default range for unknown phoneme
      return { low: 200, high: 3000 };
    } catch (error) {
      logger.error('[IPAAnalyzer] Frequency lookup failed', { error, phoneme });
      return { low: 200, high: 3000 };
    }
  }

  /**
   * Get relative energy (loudness) of a phoneme
   * @param phoneme - IPA phoneme string
   * @returns number (0-100 relative scale)
   */
  getPhonemeEnergy(phoneme: string): number {
    try {
      const data = this.phonemeMap.get(phoneme);
      return data ? data.energy : 50;
    } catch (error) {
      logger.error('[IPAAnalyzer] Energy lookup failed', { error, phoneme });
      return 50;
    }
  }

  // ====== PRIVATE METHODS ======

  /**
   * Initialize phoneme frequency map (French)
   */
  private initializePhonemeMap(): void {
    // VOWELS
    this.phonemeMap.set('a', {
      phoneme: 'a',
      frequency_low: 600,
      frequency_high: 800,
      energy: 70,
      type: 'vowel',
    });
    this.phonemeMap.set('e', {
      phoneme: 'e',
      frequency_low: 400,
      frequency_high: 600,
      energy: 70,
      type: 'vowel',
    });
    this.phonemeMap.set('i', {
      phoneme: 'i',
      frequency_low: 200,
      frequency_high: 400,
      energy: 70,
      type: 'vowel',
    });
    this.phonemeMap.set('o', {
      phoneme: 'o',
      frequency_low: 400,
      frequency_high: 600,
      energy: 70,
      type: 'vowel',
    });
    this.phonemeMap.set('u', {
      phoneme: 'u',
      frequency_low: 300,
      frequency_high: 400,
      energy: 70,
      type: 'vowel',
    });
    this.phonemeMap.set('ə', {
      phoneme: 'ə',
      frequency_low: 400,
      frequency_high: 600,
      energy: 60,
      type: 'vowel',
    });

    // NASAL VOWELS
    this.phonemeMap.set('ɔ̃', {
      phoneme: 'ɔ̃',
      frequency_low: 200,
      frequency_high: 400,
      energy: 65,
      type: 'nasal',
    });
    this.phonemeMap.set('ɑ̃', {
      phoneme: 'ɑ̃',
      frequency_low: 200,
      frequency_high: 400,
      energy: 65,
      type: 'nasal',
    });
    this.phonemeMap.set('ɛ̃', {
      phoneme: 'ɛ̃',
      frequency_low: 200,
      frequency_high: 400,
      energy: 65,
      type: 'nasal',
    });
    this.phonemeMap.set('œ̃', {
      phoneme: 'œ̃',
      frequency_low: 200,
      frequency_high: 400,
      energy: 65,
      type: 'nasal',
    });

    // PLOSIVES (stops)
    this.phonemeMap.set('p', {
      phoneme: 'p',
      frequency_low: 1000,
      frequency_high: 2000,
      energy: 50,
      type: 'plosive',
    });
    this.phonemeMap.set('b', {
      phoneme: 'b',
      frequency_low: 1000,
      frequency_high: 2000,
      energy: 55,
      type: 'plosive',
    });
    this.phonemeMap.set('t', {
      phoneme: 't',
      frequency_low: 2000,
      frequency_high: 4000,
      energy: 50,
      type: 'plosive',
    });
    this.phonemeMap.set('d', {
      phoneme: 'd',
      frequency_low: 2000,
      frequency_high: 4000,
      energy: 55,
      type: 'plosive',
    });
    this.phonemeMap.set('k', {
      phoneme: 'k',
      frequency_low: 2000,
      frequency_high: 4000,
      energy: 50,
      type: 'plosive',
    });
    this.phonemeMap.set('g', {
      phoneme: 'g',
      frequency_low: 2000,
      frequency_high: 4000,
      energy: 55,
      type: 'plosive',
    });

    // FRICATIVES (continuous)
    this.phonemeMap.set('f', {
      phoneme: 'f',
      frequency_low: 4000,
      frequency_high: 8000,
      energy: 60,
      type: 'fricative',
    });
    this.phonemeMap.set('v', {
      phoneme: 'v',
      frequency_low: 4000,
      frequency_high: 8000,
      energy: 65,
      type: 'fricative',
    });
    this.phonemeMap.set('s', {
      phoneme: 's',
      frequency_low: 4000,
      frequency_high: 8000,
      energy: 60,
      type: 'fricative',
    });
    this.phonemeMap.set('z', {
      phoneme: 'z',
      frequency_low: 4000,
      frequency_high: 8000,
      energy: 65,
      type: 'fricative',
    });
    this.phonemeMap.set('ʃ', {
      phoneme: 'ʃ',
      frequency_low: 3000,
      frequency_high: 6000,
      energy: 60,
      type: 'fricative',
    });
    this.phonemeMap.set('ʒ', {
      phoneme: 'ʒ',
      frequency_low: 3000,
      frequency_high: 6000,
      energy: 65,
      type: 'fricative',
    });

    // NASALS
    this.phonemeMap.set('m', {
      phoneme: 'm',
      frequency_low: 200,
      frequency_high: 400,
      energy: 70,
      type: 'nasal',
    });
    this.phonemeMap.set('n', {
      phoneme: 'n',
      frequency_low: 200,
      frequency_high: 400,
      energy: 70,
      type: 'nasal',
    });
    this.phonemeMap.set('ŋ', {
      phoneme: 'ŋ',
      frequency_low: 200,
      frequency_high: 400,
      energy: 70,
      type: 'nasal',
    });

    // APPROXIMANTS (glides)
    this.phonemeMap.set('j', {
      phoneme: 'j',
      frequency_low: 300,
      frequency_high: 500,
      energy: 60,
      type: 'glide',
    });
    this.phonemeMap.set('w', {
      phoneme: 'w',
      frequency_low: 300,
      frequency_high: 500,
      energy: 60,
      type: 'glide',
    });
    this.phonemeMap.set('ʁ', {
      phoneme: 'ʁ',
      frequency_low: 1000,
      frequency_high: 3000,
      energy: 65,
      type: 'fricative',
    });
  }

  /**
   * Map character to closest IPA phoneme
   * @param char - Character
   * @returns string | null (IPA phoneme or null)
   */
  private charToPhoneme(char: string): string | null {
    const mapping: Record<string, string> = {
      a: 'a',
      b: 'b',
      c: 'k',
      d: 'd',
      e: 'e',
      f: 'f',
      g: 'g',
      h: 'ə',
      i: 'i',
      j: 'ʒ',
      k: 'k',
      l: 'l',
      m: 'm',
      n: 'n',
      o: 'o',
      p: 'p',
      q: 'k',
      r: 'ʁ',
      s: 's',
      t: 't',
      u: 'u',
      v: 'v',
      w: 'w',
      x: 'ks',
      y: 'i',
      z: 'z',
    };

    return mapping[char] || null;
  }
}

export default IPAAnalyzer;
