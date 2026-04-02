/**
 * MODULE 05: MFCC EXTRACTOR
 *
 * Mel-Frequency Cepstral Coefficients extraction
 * Industry standard for audio classification, music information retrieval
 */

import { logger } from '../../policy-engine/logging';

export interface MFCCCoefficients {
  coefficients: number[];
  delta?: number[]; // First derivative
  delta_delta?: number[]; // Second derivative
  timestamp: number;
}

/**
 * MFCCExtractor - Extract MFCC features from audio
 */
export class MFCCExtractor {
  private readonly SAMPLE_RATE = 44100;
  private readonly FRAME_SIZE = 2048;
  private readonly HOP_SIZE = 512;
  private readonly NUM_MEL_BANDS = 40;
  private readonly NUM_COEFFICIENTS = 13;

  constructor() {
    logger.info('[MFCCExtractor] Initialized');
  }

  /**
   * Extract MFCC coefficients from audio
   * Algorithm: (1) Power spectrogram, (2) Mel scaling, (3) Log amplitude, (4) DCT
   * @param audio - AudioBuffer
   * @param numCoefficients - Number of coefficients to return (default 13)
   * @returns number[] (MFCC vector)
   */
  extractMFCC(audio: AudioBuffer, numCoefficients: number = 13): number[] {
    try {
      const coeffs = new Array(numCoefficients).fill(0);
      let frameCount = 0;
      const channelData = audio.getChannelData(0);

      // Process frames
      for (let i = 0; i < channelData.length - this.FRAME_SIZE; i += this.HOP_SIZE) {
        const mfccFrame = this.getMFCCFrame(audio, Math.floor(i / this.HOP_SIZE));

        // Accumulate coefficients
        for (let j = 0; j < Math.min(numCoefficients, mfccFrame.length); j++) {
          coeffs[j] += mfccFrame[j];
        }

        frameCount++;
      }

      // Average across frames
      if (frameCount > 0) {
        for (let j = 0; j < numCoefficients; j++) {
          coeffs[j] /= frameCount;
        }
      }

      return coeffs;
    } catch (error) {
      logger.error('[MFCCExtractor] MFCC extraction failed', { error });
      return new Array(numCoefficients).fill(0);
    }
  }

  /**
   * Extract MFCC for a specific frame
   * @param audio - AudioBuffer
   * @param frameIdx - Frame index
   * @returns number[] (MFCC vector for this frame)
   */
  getMFCCFrame(audio: AudioBuffer, frameIdx: number): number[] {
    try {
      const channelData = audio.getChannelData(0);
      const start = frameIdx * this.HOP_SIZE;

      if (start + this.FRAME_SIZE > channelData.length) {
        return new Array(this.NUM_COEFFICIENTS).fill(0);
      }

      // Extract frame
      const frame = new Float32Array(this.FRAME_SIZE);
      for (let i = 0; i < this.FRAME_SIZE; i++) {
        // Apply Hann window
        const window = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (this.FRAME_SIZE - 1)));
        frame[i] = channelData[start + i] * window;
      }

      // Compute power spectrogram
      const spectrum = this.computeFFTMagnitude(frame);
      const powerSpectrum = spectrum.map((s) => s ** 2);

      // Apply mel-frequency scaling
      const melSpectrum = this.melFrequencyScale(powerSpectrum);

      // Log amplitude
      const logMelSpec = melSpectrum.map((m) => Math.log(Math.max(m, 1e-10)));

      // Discrete Cosine Transform
      const dct = this.discreteCosineTransform(logMelSpec);

      // Return first N coefficients
      return Array.from(dct.slice(0, this.NUM_COEFFICIENTS));
    } catch (error) {
      logger.error('[MFCCExtractor] Frame extraction failed', { error });
      return new Array(this.NUM_COEFFICIENTS).fill(0);
    }
  }

  /**
   * Compute delta (first derivative) of MFCC coefficients
   * Represents rate of change in spectral features
   * @param mfccSequence - number[][] (sequence of MFCC vectors)
   * @returns number[] (delta coefficients)
   */
  computeDelta(mfccSequence: number[][]): number[] {
    if (mfccSequence.length < 2) {
      return new Array(this.NUM_COEFFICIENTS).fill(0);
    }

    const delta = new Array(this.NUM_COEFFICIENTS).fill(0);
    for (let i = 1; i < mfccSequence.length; i++) {
      for (let j = 0; j < this.NUM_COEFFICIENTS; j++) {
        delta[j] += mfccSequence[i][j] - mfccSequence[i - 1][j];
      }
    }

    for (let j = 0; j < this.NUM_COEFFICIENTS; j++) {
      delta[j] /= (mfccSequence.length - 1);
    }

    return delta;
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
   * Apply mel-frequency scaling to spectrum
   * Converts linear frequency to perceptually-motivated mel scale
   * Formula: mel(f) = 2595 * log10(1 + f/700)
   * @param spectrum - Float32Array
   * @returns Float32Array (mel-scaled spectrum)
   */
  private melFrequencyScale(spectrum: Float32Array): Float32Array {
    const melSpectrum = new Float32Array(this.NUM_MEL_BANDS);

    // Create mel filterbank
    const melMin = this.hertzToMel(0);
    const melMax = this.hertzToMel(this.SAMPLE_RATE / 2);

    for (let m = 0; m < this.NUM_MEL_BANDS; m++) {
      const mel = melMin + ((m + 1) / (this.NUM_MEL_BANDS + 1)) * (melMax - melMin);
      const freqHz = this.melToHertz(mel);
      const idx = Math.round((freqHz / this.SAMPLE_RATE) * spectrum.length);

      if (idx >= 0 && idx < spectrum.length) {
        melSpectrum[m] = spectrum[idx];
      }
    }

    return melSpectrum;
  }

  /**
   * Discrete Cosine Transform (Type II)
   * @param signal - Float32Array
   * @returns Float32Array (DCT coefficients)
   */
  private discreteCosineTransform(signal: Float32Array): Float32Array {
    const result = new Float32Array(signal.length);
    const n = signal.length;

    for (let k = 0; k < n; k++) {
      let sum = 0;
      for (let n_idx = 0; n_idx < n; n_idx++) {
        sum += signal[n_idx] * Math.cos((Math.PI * k * (2 * n_idx + 1)) / (2 * n));
      }

      result[k] = sum;
    }

    return result;
  }

  /**
   * Convert Hertz to Mel scale
   * @param hz - Frequency in Hz
   * @returns number (Mel scale value)
   */
  private hertzToMel(hz: number): number {
    return 2595 * Math.log10(1 + hz / 700);
  }

  /**
   * Convert Mel scale to Hertz
   * @param mel - Mel scale value
   * @returns number (Frequency in Hz)
   */
  private melToHertz(mel: number): number {
    return 700 * (Math.pow(10, mel / 2595) - 1);
  }
}

export default MFCCExtractor;
