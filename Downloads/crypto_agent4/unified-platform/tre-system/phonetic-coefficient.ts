/**
 * MODULE 11: PHONETIC COEFFICIENT
 *
 * Analyze phonetic structure of transition names
 * Correlate sound properties with linguistic structure
 */

import { logger } from '../../policy-engine/logging';
import { IPAAnalyzer } from './ipa-analyzer';
import { FrequencyProfile } from './frequency-profile';

export interface PhoneticAnalysis {
  word_root: string;
  phonemes: string[];
  frequency_spectrum: {
    low: number[];
    mid: number[];
    high: number[];
  };
  harmonic_content: {
    fundamental: number;
    overtones: number[];
  };
  confidence: number;
  interpretation: string;
}

/**
 * PhoneticCoefficient - Linguistic analysis of transition names
 */
export class PhoneticCoefficient {
  private ipaAnalyzer: IPAAnalyzer;
  private frequencyProfile: FrequencyProfile;

  constructor() {
    this.ipaAnalyzer = new IPAAnalyzer();
    this.frequencyProfile = new FrequencyProfile();

    logger.info('[PhoneticCoefficient] Initialized');
  }

  /**
   * Analyze phonetic structure of a word
   * @param word - Word to analyze (e.g., "RÉSOLUTION")
   * @returns PhoneticAnalysis
   */
  async analyzeWordRoot(word: string): Promise<PhoneticAnalysis> {
    try {
      logger.info(`[PhoneticCoefficient] Analyzing word: "${word}"`);

      const normalizedWord = word.toUpperCase().trim();

      // Extract phonemes
      const phonemes = this.ipaAnalyzer.extractPhonemes(normalizedWord);

      // Get frequency spectrum for each phoneme
      const spectrum = this.getFrequencySpectrum(phonemes);

      // Compute harmonic content
      const harmonics = this.computeHarmonicContent(phonemes);

      // Get frequency profile
      const profile = this.frequencyProfile.aggregateFrequencySpectrum(
        phonemes.map((p) => ({ phoneme: p }))
      );

      // Generate interpretation
      const interpretation = this.frequencyProfile.getProfileDescription(profile);

      // Confidence based on phoneme diversity
      const confidence = this.calculateConfidence(phonemes);

      return {
        word_root: normalizedWord,
        phonemes,
        frequency_spectrum: spectrum,
        harmonic_content: harmonics,
        confidence,
        interpretation,
      };
    } catch (error) {
      logger.error('[PhoneticCoefficient] Analysis failed', { error, word });

      return {
        word_root: word,
        phonemes: [],
        frequency_spectrum: { low: [], mid: [], high: [] },
        harmonic_content: { fundamental: 0, overtones: [] },
        confidence: 0,
        interpretation: 'Analysis failed',
      };
    }
  }

  /**
   * Get frequency profile for a word
   * @param word - Word to analyze
   * @returns Record<string, number[]> (frequency bands)
   */
  async getFrequencyProfile(word: string): Promise<Record<string, number[]>> {
    try {
      const phonemes = this.ipaAnalyzer.extractPhonemes(word.toUpperCase());
      const spectrum = this.getFrequencySpectrum(phonemes);

      return {
        low: spectrum.low,
        mid: spectrum.mid,
        high: spectrum.high,
      };
    } catch (error) {
      logger.error('[PhoneticCoefficient] Frequency profile generation failed', { error, word });
      return { low: [], mid: [], high: [] };
    }
  }

  /**
   * Get phonetic reasoning for word analysis
   * @param word - Word to analyze
   * @returns string (reasoning text)
   */
  async getPhoneticReasoning(word: string): Promise<string> {
    try {
      const analysis = await this.analyzeWordRoot(word);

      let reasoning = `Word: ${analysis.word_root}\n`;
      reasoning += `Phonemes: ${analysis.phonemes.join(', ')}\n`;
      reasoning += `Frequency bands: Low=${analysis.frequency_spectrum.low.length}, Mid=${analysis.frequency_spectrum.mid.length}, High=${analysis.frequency_spectrum.high.length}\n`;
      reasoning += `Harmonic fundamental: ${analysis.harmonic_content.fundamental.toFixed(0)} Hz\n`;
      reasoning += `Confidence: ${analysis.confidence}%\n`;
      reasoning += `Interpretation: ${analysis.interpretation}`;

      return reasoning;
    } catch (error) {
      logger.error('[PhoneticCoefficient] Reasoning generation failed', { error, word });
      return 'Unable to generate reasoning';
    }
  }

  // ====== PRIVATE METHODS ======

  /**
   * Get frequency spectrum for phonemes
   * @param phonemes - IPA phoneme array
   * @returns { low: number[], mid: number[], high: number[] }
   */
  private getFrequencySpectrum(phonemes: string[]): {
    low: number[];
    mid: number[];
    high: number[];
  } {
    const spectrum = { low: [] as number[], mid: [] as number[], high: [] as number[] };

    for (const phoneme of phonemes) {
      const range = this.ipaAnalyzer.getPhonemeFrequencyRange(phoneme);
      const energy = this.ipaAnalyzer.getPhonemeEnergy(phoneme);

      // Classify into bands
      if (range.high < 250) {
        spectrum.low.push(range.high);
      } else if (range.high < 2000) {
        spectrum.mid.push(range.high);
      } else {
        spectrum.high.push(range.high);
      }
    }

    return spectrum;
  }

  /**
   * Compute harmonic content (fundamental + overtones)
   * @param phonemes - IPA phoneme array
   * @returns { fundamental: number, overtones: number[] }
   */
  private computeHarmonicContent(phonemes: string[]): {
    fundamental: number;
    overtones: number[];
  } {
    try {
      // Get fundamental frequency from first vowel
      let fundamental = 220; // Default (A3)

      for (const phoneme of phonemes) {
        // Vowels typically define fundamental
        if (['a', 'e', 'i', 'o', 'u', 'ə', 'ɔ', 'ɛ', 'œ', 'y', 'ə'].includes(phoneme.toLowerCase())) {
          const range = this.ipaAnalyzer.getPhonemeFrequencyRange(phoneme);
          fundamental = (range.low + range.high) / 2;
          break;
        }
      }

      // Compute overtones (harmonic series)
      const overtones = [fundamental * 2, fundamental * 3, fundamental * 4, fundamental * 5];

      return { fundamental, overtones };
    } catch (error) {
      logger.error('[PhoneticCoefficient] Harmonic computation failed', { error });
      return { fundamental: 220, overtones: [440, 660, 880, 1100] };
    }
  }

  /**
   * Calculate confidence based on phoneme diversity
   * @param phonemes - IPA phoneme array
   * @returns number (0-100)
   */
  private calculateConfidence(phonemes: string[]): number {
    if (phonemes.length === 0) return 0;

    // Diversity score: unique phonemes / total phonemes
    const unique = new Set(phonemes).size;
    const diversity = (unique / phonemes.length) * 100;

    // Length bonus: more phonemes = more data
    const lengthBonus = Math.min(50, phonemes.length * 10);

    return Math.round((diversity * 0.6 + lengthBonus * 0.4));
  }
}

export default PhoneticCoefficient;
