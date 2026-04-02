/**
 * MODULE 02: BPM DETECTOR
 *
 * Specialized BPM detection using spectral flux + autocorrelation
 * Provides: BPM value, confidence score, onset times
 */

import { logger } from '../../policy-engine/logging';

export interface BPMDetectionResult {
  bpm: number;
  confidence: number;
  onsetTimes: number[];
  tempo_variation: number;
}

/**
 * BPMDetector - Tempo detection using onset detection + autocorrelation
 * Handles 60-200 BPM range with confidence scoring
 */
export class BPMDetector {
  private readonly SAMPLE_RATE = 44100;
  private readonly MIN_BPM = 60;
  private readonly MAX_BPM = 200;
  private readonly FRAME_SIZE = 2048;
  private readonly HOP_SIZE = 512;

  constructor() {
    logger.info('[BPMDetector] Initialized');
  }

  /**
   * Detect BPM from audio buffer
   * Algorithm: (1) Spectral flux, (2) Autocorrelation, (3) Peak picking, (4) Median filtering
   * @param audio - AudioBuffer
   * @returns number (60-200 BPM)
   */
  detectBPM(audio: AudioBuffer): number {
    try {
      const spectralFlux = this.computeSpectralFlux(audio);
      const acf = this.computeAutocorrelation(spectralFlux);
      const candidates = this.findPeakLags(acf);

      // Convert lag to BPM
      const bpms = candidates.map((lag) => (60 * this.SAMPLE_RATE) / (lag * this.HOP_SIZE));

      // Filter to valid range and apply median
      const validBpms = bpms.filter((b) => b >= this.MIN_BPM && b <= this.MAX_BPM);
      if (validBpms.length === 0) return 120;

      const sorted = validBpms.sort((a, b) => a - b);
      return Math.round(sorted[Math.floor(sorted.length / 2)]);
    } catch (error) {
      logger.error('[BPMDetector] BPM detection failed', { error });
      return 120;
    }
  }

  /**
   * Detect confidence score for BPM (0-100)
   * Confidence based on: peak prominence, autocorrelation strength, spectral flux regularity
   * @param audio - AudioBuffer
   * @returns number (0-100)
   */
  detectConfidence(audio: AudioBuffer): number {
    try {
      const spectralFlux = this.computeSpectralFlux(audio);
      const acf = this.computeAutocorrelation(spectralFlux);
      const candidates = this.findPeakLags(acf);

      if (candidates.length === 0) return 0;

      // Measure peak prominence
      let totalProminence = 0;
      for (const lag of candidates) {
        const prominence =
          acf[lag] -
          Math.min(
            lag > 0 ? acf[lag - 1] : 0,
            lag < acf.length - 1 ? acf[lag + 1] : 0
          );
        totalProminence += prominence;
      }

      const avgProminence = totalProminence / candidates.length;
      const maxACF = Math.max(...Array.from(acf));

      // Confidence: normalized prominence ratio
      const confidence = Math.min(100, (avgProminence / (maxACF + 1e-10)) * 100);

      // Measure spectral flux regularity (lower variance = higher confidence)
      const flux = Array.from(spectralFlux);
      const mean = flux.reduce((a, b) => a + b, 0) / flux.length;
      const variance = flux.reduce((a, b) => a + (b - mean) ** 2, 0) / flux.length;
      const regularity = Math.max(0, 100 - variance * 10);

      return Math.round((confidence * 0.6 + regularity * 0.4));
    } catch (error) {
      logger.error('[BPMDetector] Confidence detection failed', { error });
      return 0;
    }
  }

  /**
   * Get onset times (beat times in seconds)
   * @param audio - AudioBuffer
   * @returns number[] (time in seconds for each detected beat)
   */
  getOnsetTimes(audio: AudioBuffer): number[] {
    try {
      const spectralFlux = this.computeSpectralFlux(audio);
      const threshold = this.computeOnsetThreshold(spectralFlux);
      const onsets: number[] = [];

      for (let i = 1; i < spectralFlux.length; i++) {
        if (spectralFlux[i] > threshold && spectralFlux[i] > spectralFlux[i - 1]) {
          const timeSeconds = (i * this.HOP_SIZE) / this.SAMPLE_RATE;
          onsets.push(timeSeconds);
        }
      }

      // Post-process: remove duplicate onsets (closer than 50ms)
      const filtered: number[] = [];
      for (const onset of onsets) {
        if (filtered.length === 0 || onset - filtered[filtered.length - 1] > 0.05) {
          filtered.push(onset);
        }
      }

      return filtered;
    } catch (error) {
      logger.error('[BPMDetector] Onset detection failed', { error });
      return [];
    }
  }

  // ====== PRIVATE METHODS ======

  /**
   * Compute spectral flux (frame-by-frame energy change)
   * @param audio - AudioBuffer
   * @returns Float32Array
   */
  private computeSpectralFlux(audio: AudioBuffer): Float32Array {
    const channelData = audio.getChannelData(0);
    const frames: Float32Array[] = [];

    // Extract frames with Hann window
    for (let i = 0; i < channelData.length - this.FRAME_SIZE; i += this.HOP_SIZE) {
      const frame = new Float32Array(this.FRAME_SIZE);
      for (let j = 0; j < this.FRAME_SIZE; j++) {
        // Apply Hann window
        const window = 0.5 * (1 - Math.cos((2 * Math.PI * j) / (this.FRAME_SIZE - 1)));
        frame[j] = channelData[i + j] * window;
      }

      // Compute magnitude spectrum (simplified FFT)
      const spectrum = this.computeFFTMagnitude(frame);
      frames.push(spectrum);
    }

    // Compute flux as sum of positive spectral differences
    const flux = new Float32Array(frames.length - 1);
    for (let i = 1; i < frames.length; i++) {
      let diff = 0;
      for (let k = 0; k < frames[i].length; k++) {
        const delta = frames[i][k] - frames[i - 1][k];
        diff += Math.max(0, delta); // Only positive changes
      }
      flux[i - 1] = diff;
    }

    return flux;
  }

  /**
   * Compute autocorrelation of flux curve
   * @param signal - Float32Array
   * @returns Float32Array
   */
  private computeAutocorrelation(signal: Float32Array): Float32Array {
    const result = new Float32Array(Math.floor(signal.length / 2));
    const mean = Array.from(signal).reduce((a, b) => a + b, 0) / signal.length;

    for (let lag = 1; lag < result.length; lag++) {
      let sum = 0;
      for (let n = 0; n < signal.length - lag; n++) {
        sum += (signal[n] - mean) * (signal[n + lag] - mean);
      }
      result[lag] = sum / (signal.length - lag);
    }

    return result;
  }

  /**
   * Find peak lags in autocorrelation
   * Searches for peaks in the BPM-valid range
   * @param acf - Float32Array (autocorrelation)
   * @returns number[] (lag indices)
   */
  private findPeakLags(acf: Float32Array): number[] {
    const minLag = Math.floor(this.SAMPLE_RATE / (this.MAX_BPM / 60 * this.HOP_SIZE));
    const maxLag = Math.floor(this.SAMPLE_RATE / (this.MIN_BPM / 60 * this.HOP_SIZE));

    const peaks: Array<{ lag: number; value: number }> = [];

    for (let i = minLag; i < Math.min(maxLag, acf.length - 1); i++) {
      if (acf[i] > acf[i - 1] && acf[i] > acf[i + 1] && acf[i] > 0) {
        peaks.push({ lag: i, value: acf[i] });
      }
    }

    // Sort by prominence and return top 5
    peaks.sort((a, b) => b.value - a.value);
    return peaks.slice(0, 5).map((p) => p.lag);
  }

  /**
   * Compute FFT magnitude spectrum (simplified)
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
   * Compute onset detection threshold (adaptive)
   * @param spectralFlux - Float32Array
   * @returns number
   */
  private computeOnsetThreshold(spectralFlux: Float32Array): number {
    const flux = Array.from(spectralFlux);
    const mean = flux.reduce((a, b) => a + b, 0) / flux.length;
    const variance = flux.reduce((a, b) => a + (b - mean) ** 2, 0) / flux.length;
    const stddev = Math.sqrt(variance);

    // Threshold at mean + 1.5 standard deviations
    return mean + 1.5 * stddev;
  }
}

export default BPMDetector;
