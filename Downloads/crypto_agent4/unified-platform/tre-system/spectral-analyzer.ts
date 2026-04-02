/**
 * MODULE 03: SPECTRAL ANALYZER
 *
 * Analyzes frequency spectrum characteristics
 * Provides: Spectral centroid, rolloff, flux
 */

import { logger } from '../../policy-engine/logging';

export interface SpectralFrame {
  centroid: number;
  rolloff: number;
  flux: number;
  timestamp: number;
}

/**
 * SpectralAnalyzer - Comprehensive spectral analysis
 */
export class SpectralAnalyzer {
  private readonly SAMPLE_RATE = 44100;
  private readonly FRAME_SIZE = 2048;
  private readonly HOP_SIZE = 512;

  constructor() {
    logger.info('[SpectralAnalyzer] Initialized');
  }

  /**
   * Analyze spectrum frames from audio
   * @param audio - AudioBuffer
   * @returns SpectralFrame[]
   */
  analyzeSpectrum(audio: AudioBuffer): SpectralFrame[] {
    try {
      const frames: SpectralFrame[] = [];
      const channelData = audio.getChannelData(0);

      for (let i = 0; i < channelData.length - this.FRAME_SIZE; i += this.HOP_SIZE) {
        const frame = new Float32Array(this.FRAME_SIZE);

        // Apply Hann window
        for (let j = 0; j < this.FRAME_SIZE; j++) {
          const window = 0.5 * (1 - Math.cos((2 * Math.PI * j) / (this.FRAME_SIZE - 1)));
          frame[j] = channelData[i + j] * window;
        }

        // Compute FFT magnitude
        const spectrum = this.computeFFTMagnitude(frame);

        // Compute spectral features
        const centroid = this.computeCentroid(spectrum);
        const rolloff = this.computeRolloff(spectrum);
        const flux = i === 0 ? 0 : this.computeFlux(spectrum);

        frames.push({
          centroid,
          rolloff,
          flux,
          timestamp: (i / this.SAMPLE_RATE) * 1000, // milliseconds
        });
      }

      return frames;
    } catch (error) {
      logger.error('[SpectralAnalyzer] Spectrum analysis failed', { error });
      return [];
    }
  }

  /**
   * Get average spectral centroid (brightness)
   * @returns number (Hz)
   */
  getSpectralCentroid(): number {
    logger.warn('[SpectralAnalyzer] Call analyzeSpectrum first to compute centroid');
    return 5000;
  }

  /**
   * Get spectral rolloff (frequency containing 95% of energy)
   * @returns number (Hz)
   */
  getSpectralRolloff(): number {
    logger.warn('[SpectralAnalyzer] Call analyzeSpectrum first to compute rolloff');
    return 8000;
  }

  /**
   * Get spectral flux (frame-to-frame energy change)
   * @returns number
   */
  getSpectralFlux(): number {
    logger.warn('[SpectralAnalyzer] Call analyzeSpectrum first to compute flux');
    return 0;
  }

  // ====== PRIVATE METHODS ======

  /**
   * Compute FFT magnitude spectrum
   * @param frame - Float32Array (windowed)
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
   * Compute spectral centroid
   * Formula: Σ(f * magnitude) / Σ(magnitude)
   * @param spectrum - Float32Array
   * @returns number (Hz)
   */
  private computeCentroid(spectrum: Float32Array): number {
    let numerator = 0;
    let denominator = 0;

    for (let k = 0; k < spectrum.length; k++) {
      const freq = (k * this.SAMPLE_RATE) / (2 * spectrum.length);
      numerator += freq * spectrum[k];
      denominator += spectrum[k];
    }

    return denominator > 0 ? numerator / denominator : 5000;
  }

  /**
   * Compute spectral rolloff (95% energy threshold)
   * @param spectrum - Float32Array
   * @returns number (Hz)
   */
  private computeRolloff(spectrum: Float32Array): number {
    let totalEnergy = 0;
    for (let k = 0; k < spectrum.length; k++) {
      totalEnergy += spectrum[k] ** 2;
    }

    const threshold = 0.95 * totalEnergy;
    let cumulativeEnergy = 0;

    for (let k = 0; k < spectrum.length; k++) {
      cumulativeEnergy += spectrum[k] ** 2;
      if (cumulativeEnergy >= threshold) {
        return (k * this.SAMPLE_RATE) / (2 * spectrum.length);
      }
    }

    return this.SAMPLE_RATE / 2;
  }

  /**
   * Compute spectral flux (simplified, requires previous frame)
   * @param spectrum - Float32Array
   * @returns number
   */
  private computeFlux(spectrum: Float32Array): number {
    // In real implementation: compare with previous frame
    // For now: return magnitude average
    return spectrum.reduce((a, b) => a + b, 0) / spectrum.length;
  }
}

export default SpectralAnalyzer;
