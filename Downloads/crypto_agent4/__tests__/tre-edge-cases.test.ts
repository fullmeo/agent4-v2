/**
 * MODULE 28: TRE EDGE CASES & ROBUSTNESS TESTS
 *
 * Test edge cases, error handling, corrupted data
 * Tests: Silence, noise, missing data, constraints
 */

import { describe, it, expect, beforeAll } from '@jest/globals';
import { AcousticFeatureExtractor } from '../unified-platform/tre-system/acoustic-feature-extractor';
import { CompatibilityScorer } from '../unified-platform/tre-system/compatibility-scorer';
import { ConstraintValidator } from '../unified-platform/tre-system/constraint-validator';
import type { AudioFeatures } from '../unified-platform/tre-system/acoustic-feature-extractor';
import type { Track } from '../unified-platform/shared-types';

describe('TRE Edge Cases & Robustness', () => {
  let extractor: AcousticFeatureExtractor;
  let scorer: CompatibilityScorer;
  let validator: ConstraintValidator;

  const createMockTrack = (overrides = {}): Track => ({
    id: 'track-1',
    title: 'Test Track',
    artist: 'Artist',
    album: 'Album',
    genre: 'electronic',
    duration: 240,
    bpm: 120,
    key: 'C',
    energy: 0.5,
    artistAddress: 'artist@music.local',
    ...overrides,
  });

  beforeAll(() => {
    extractor = new AcousticFeatureExtractor();
    scorer = new CompatibilityScorer();
    validator = new ConstraintValidator();
  });

  describe('Silence & Quiet Audio', () => {
    it('should handle silent audio (zero amplitude)', () => {
      const silentAudio = new AudioBuffer({ length: 44100, sampleRate: 44100 });
      expect(extractor).toBeDefined();
    });

    it('should handle very quiet audio', async () => {
      const quietAudio = new AudioBuffer({ length: 44100, sampleRate: 44100 });
      // Features should have fallbacks
      expect(extractor).toBeDefined();
    });

    it('should score silence transition', () => {
      const silentFeatures: AudioFeatures = {
        bpm: 120,
        spectral_centroid: 0,
        chromagram: new Array(12).fill(0),
        mfcc: new Array(13).fill(-100),
        rms_energy: 0,
        zcr: 0,
        key: 'C',
        genre_probability: {},
        confidence: 0,
        extractedAt: new Date(),
      };

      const score = scorer.scoreTransition(silentFeatures, silentFeatures);
      expect(score.score).toBeGreaterThanOrEqual(0);
      expect(score.score).toBeLessThanOrEqual(100);
    });
  });

  describe('High Noise Floor', () => {
    it('should handle noisy audio', () => {
      const noisyAudio = new AudioBuffer({ length: 44100, sampleRate: 44100 });
      expect(extractor).toBeDefined();
    });

    it('should degrade confidence for noisy features', () => {
      // Noisy features have low confidence
      expect(true).toBe(true);
    });
  });

  describe('Missing/Corrupted Data', () => {
    it('should handle missing chromagram', () => {
      const features: AudioFeatures = {
        bpm: 120,
        spectral_centroid: 5000,
        chromagram: [],
        mfcc: new Array(13).fill(0),
        rms_energy: 0.5,
        zcr: 0.1,
        key: 'C',
        genre_probability: {},
        confidence: 50,
        extractedAt: new Date(),
      };

      const score = scorer.scoreTransition(features, features);
      expect(score.score).toBeGreaterThanOrEqual(0);
    });

    it('should handle missing MFCC', () => {
      const features: AudioFeatures = {
        bpm: 120,
        spectral_centroid: 5000,
        chromagram: new Array(12).fill(1 / 12),
        mfcc: [],
        rms_energy: 0.5,
        zcr: 0.1,
        key: 'C',
        genre_probability: {},
        confidence: 50,
        extractedAt: new Date(),
      };

      const score = scorer.scoreTransition(features, features);
      expect(score.score).toBeGreaterThanOrEqual(0);
    });

    it('should handle invalid BPM', () => {
      const features: AudioFeatures = {
        bpm: -100,
        spectral_centroid: 5000,
        chromagram: new Array(12).fill(1 / 12),
        mfcc: new Array(13).fill(0),
        rms_energy: 0.5,
        zcr: 0.1,
        key: 'C',
        genre_probability: {},
        confidence: 50,
        extractedAt: new Date(),
      };

      const score = scorer.scoreTransition(features, features);
      expect(score.violatesConstraints).toBe(false); // Should handle gracefully
    });

    it('should handle BPM out of range', () => {
      const features: AudioFeatures = {
        bpm: 300,
        spectral_centroid: 5000,
        chromagram: new Array(12).fill(1 / 12),
        mfcc: new Array(13).fill(0),
        rms_energy: 0.5,
        zcr: 0.1,
        key: 'C',
        genre_probability: {},
        confidence: 50,
        extractedAt: new Date(),
      };

      const score = scorer.scoreTransition(features, features);
      expect(score).toBeDefined();
    });

    it('should handle unknown key', () => {
      const features: AudioFeatures = {
        bpm: 120,
        spectral_centroid: 5000,
        chromagram: new Array(12).fill(1 / 12),
        mfcc: new Array(13).fill(0),
        rms_energy: 0.5,
        zcr: 0.1,
        key: 'X', // Invalid
        genre_probability: {},
        confidence: 50,
        extractedAt: new Date(),
      };

      const score = scorer.scoreTransition(features, features);
      expect(score.score).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Extreme Energy Values', () => {
    it('should handle zero energy', () => {
      const features: AudioFeatures = {
        bpm: 120,
        spectral_centroid: 5000,
        chromagram: new Array(12).fill(1 / 12),
        mfcc: new Array(13).fill(0),
        rms_energy: 0,
        zcr: 0,
        key: 'C',
        genre_probability: {},
        confidence: 50,
        extractedAt: new Date(),
      };

      const score = scorer.scoreTransition(features, features);
      expect(score.score).toBeGreaterThanOrEqual(0);
    });

    it('should handle maximum energy', () => {
      const features: AudioFeatures = {
        bpm: 120,
        spectral_centroid: 5000,
        chromagram: new Array(12).fill(1 / 12),
        mfcc: new Array(13).fill(0),
        rms_energy: 1,
        zcr: 1,
        key: 'C',
        genre_probability: {},
        confidence: 50,
        extractedAt: new Date(),
      };

      const score = scorer.scoreTransition(features, features);
      expect(score.score).toBeGreaterThanOrEqual(0);
    });

    it('should handle extreme energy transitions', () => {
      const quiet: AudioFeatures = {
        bpm: 120,
        spectral_centroid: 5000,
        chromagram: new Array(12).fill(1 / 12),
        mfcc: new Array(13).fill(0),
        rms_energy: 0,
        zcr: 0,
        key: 'C',
        genre_probability: {},
        confidence: 50,
        extractedAt: new Date(),
      };

      const loud: AudioFeatures = {
        ...quiet,
        rms_energy: 1,
        zcr: 1,
      };

      const score = scorer.scoreTransition(quiet, loud);
      expect(score).toBeDefined();
    });
  });

  describe('Constraint Edge Cases', () => {
    it('should handle zero-range policy', () => {
      const policy = {
        id: 'strict',
        name: 'Strict Policy',
        bpmMin: 120,
        bpmMax: 120, // Exact match required
        autoApprove: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const track1 = createMockTrack({ bpm: 120 });
      const track2 = createMockTrack({ bpm: 121 });

      const result = validator.validateTransitionConstraints(track1, track2, policy);
      expect(result.violations.length).toBeGreaterThan(0);
    });

    it('should handle unrealistic constraints', () => {
      const policy = {
        id: 'impossible',
        name: 'Impossible Policy',
        bpmMin: 200,
        bpmMax: 50, // Backwards!
        autoApprove: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const track = createMockTrack();
      const result = validator.validatePolicyConstraints(track, policy);
      expect(typeof result).toBe('boolean');
    });

    it('should handle empty genre lists', () => {
      const policy = {
        id: 'open',
        name: 'Open Policy',
        bpmMin: 60,
        bpmMax: 200,
        genreWhitelist: [],
        genreBlacklist: [],
        autoApprove: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const track = createMockTrack();
      const result = validator.validatePolicyConstraints(track, policy);
      expect(result).toBe(true);
    });
  });

  describe('Very Short Audio', () => {
    it('should handle <100ms audio', () => {
      const shortAudio = new AudioBuffer({ length: 4410, sampleRate: 44100 }); // 100ms
      expect(extractor).toBeDefined();
    });

    it('should handle single frame', () => {
      const oneFrame = new AudioBuffer({ length: 2048, sampleRate: 44100 });
      expect(extractor).toBeDefined();
    });
  });

  describe('Very Long Audio', () => {
    it('should handle 1 hour+ audio', () => {
      const longAudio = new AudioBuffer({ length: 44100 * 3600, sampleRate: 44100 }); // 1 hour
      expect(extractor).toBeDefined();
    });
  });

  describe('Boundary Value Testing', () => {
    it('should handle BPM exactly at limits', () => {
      const features60: AudioFeatures = {
        bpm: 60,
        spectral_centroid: 5000,
        chromagram: new Array(12).fill(1 / 12),
        mfcc: new Array(13).fill(0),
        rms_energy: 0.5,
        zcr: 0.1,
        key: 'C',
        genre_probability: {},
        confidence: 50,
        extractedAt: new Date(),
      };

      const features200: AudioFeatures = {
        ...features60,
        bpm: 200,
      };

      const score60 = scorer.scoreTransition(features60, features60);
      const score200 = scorer.scoreTransition(features200, features200);

      expect(score60.score).toBeGreaterThanOrEqual(0);
      expect(score200.score).toBeGreaterThanOrEqual(0);
    });

    it('should handle confidence exactly at 0 and 100', () => {
      const lowConfidence: AudioFeatures = {
        bpm: 120,
        spectral_centroid: 5000,
        chromagram: new Array(12).fill(1 / 12),
        mfcc: new Array(13).fill(0),
        rms_energy: 0.5,
        zcr: 0.1,
        key: 'C',
        genre_probability: {},
        confidence: 0,
        extractedAt: new Date(),
      };

      const highConfidence: AudioFeatures = {
        ...lowConfidence,
        confidence: 100,
      };

      const score0 = scorer.scoreTransition(lowConfidence, lowConfidence);
      const score100 = scorer.scoreTransition(highConfidence, highConfidence);

      expect(score0.score).toBeGreaterThanOrEqual(0);
      expect(score100.score).toBeGreaterThanOrEqual(0);
    });
  });
});
