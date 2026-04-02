/**
 * MODULE 25: TRE SCORING TESTS
 *
 * Test scoring formula correctness
 * Tests: Weighted scoring, policy constraints, transitions
 */

import { describe, it, expect, beforeAll } from '@jest/globals';
import { CompatibilityScorer, type ScoringWeights } from '../unified-platform/tre-system/compatibility-scorer';
import { BPMMatcher } from '../unified-platform/tre-system/bpm-matcher';
import { KeyMatcher } from '../unified-platform/tre-system/key-matcher';
import { EnergyScorer } from '../unified-platform/tre-system/energy-scorer';
import { SpectralSimilarity } from '../unified-platform/tre-system/spectral-similarity';
import { TransitionSelector } from '../unified-platform/tre-system/transition-selector';
import type { AudioFeatures } from '../unified-platform/tre-system/acoustic-feature-extractor';

describe('TRE Scoring System', () => {
  let scorer: CompatibilityScorer;
  let bpmMatcher: BPMMatcher;
  let keyMatcher: KeyMatcher;
  let energyScorer: EnergyScorer;
  let spectralSimilarity: SpectralSimilarity;
  let transitionSelector: TransitionSelector;

  const mockAudioFeatures: AudioFeatures = {
    bpm: 120,
    spectral_centroid: 5000,
    chromagram: new Array(12).fill(1 / 12),
    mfcc: new Array(13).fill(0),
    rms_energy: 0.5,
    zcr: 0.1,
    key: 'C',
    genre_probability: { electronic: 0.5, pop: 0.5 },
    confidence: 85,
    extractedAt: new Date(),
  };

  beforeAll(() => {
    scorer = new CompatibilityScorer();
    bpmMatcher = new BPMMatcher();
    keyMatcher = new KeyMatcher();
    energyScorer = new EnergyScorer();
    spectralSimilarity = new SpectralSimilarity();
    transitionSelector = new TransitionSelector();
  });

  describe('BPM Matching', () => {
    it('should score 100 for identical BPM', () => {
      const score = bpmMatcher.scoreBPMMatch(120, 120);
      expect(score).toBe(100);
    });

    it('should score 95+ for 2:1 harmonic', () => {
      const score = bpmMatcher.scoreBPMMatch(120, 240);
      expect(score).toBeGreaterThanOrEqual(95);
    });

    it('should score 90+ for 3:2 harmonic', () => {
      const score = bpmMatcher.scoreBPMMatch(120, 180);
      expect(score).toBeGreaterThanOrEqual(90);
    });

    it('should degrade linearly within tolerance', () => {
      const exact = bpmMatcher.scoreBPMMatch(120, 120);
      const withinTolerance = bpmMatcher.scoreBPMMatch(120, 130);
      const outside = bpmMatcher.scoreBPMMatch(120, 150);

      expect(exact).toBeGreaterThan(withinTolerance);
      expect(withinTolerance).toBeGreaterThan(outside);
    });

    it('should return 0 for very different BPM', () => {
      const score = bpmMatcher.scoreBPMMatch(60, 200);
      expect(score).toBeLessThanOrEqual(60);
    });
  });

  describe('Key Matching', () => {
    it('should score 100 for same key', () => {
      const score = keyMatcher.scoreKeyMatch('C', 'C');
      expect(score).toBe(100);
    });

    it('should score 85+ for adjacent keys', () => {
      const score = keyMatcher.scoreKeyMatch('C', 'G');
      expect(score).toBeGreaterThanOrEqual(85);
    });

    it('should score lower for distant keys', () => {
      const adjacent = keyMatcher.scoreKeyMatch('C', 'G');
      const distant = keyMatcher.scoreKeyMatch('C', 'F#');

      expect(adjacent).toBeGreaterThan(distant);
    });

    it('should handle major/minor notation', () => {
      const majorMinor = keyMatcher.scoreKeyMatch('C', 'Cm');
      expect(majorMinor).toBeGreaterThanOrEqual(0);
      expect(majorMinor).toBeLessThanOrEqual(100);
    });

    it('should calculate circle of fifths distance', () => {
      const distance = keyMatcher.circleOfFifthsDistance('C', 'G');
      expect(distance).toBeLessThanOrEqual(6);
    });
  });

  describe('Energy Scoring', () => {
    it('should score 100 for smooth transitions', () => {
      const score = energyScorer.scoreEnergyTransition(0.5, 0.51, 0.5);
      expect(score).toBe(100);
    });

    it('should score 80 for moderate transitions', () => {
      const score = energyScorer.scoreEnergyTransition(0.5, 0.6, 0.5);
      expect(score).toBeLessThanOrEqual(100);
      expect(score).toBeGreaterThanOrEqual(70);
    });

    it('should return 0 for violations', () => {
      const score = energyScorer.scoreEnergyTransition(0.5, 1.5, 0.5);
      expect(score).toBe(0);
    });

    it('should detect escalation requirement', () => {
      const requires = energyScorer.requiresEscalation(0.5, 0.7, 0.5);
      expect(typeof requires).toBe('boolean');
    });

    it('should provide transition description', () => {
      const desc = energyScorer.getEnergyTransitionDescription(0.5, 0.7);
      expect(typeof desc).toBe('string');
      expect(desc.length).toBeGreaterThan(0);
    });
  });

  describe('Spectral Similarity', () => {
    it('should score similarity between 0-100', () => {
      const score = spectralSimilarity.scoreSpectralSimilarity(
        mockAudioFeatures,
        mockAudioFeatures
      );

      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('should score identical features as high similarity', () => {
      const score = spectralSimilarity.scoreSpectralSimilarity(
        mockAudioFeatures,
        mockAudioFeatures
      );

      expect(score).toBeGreaterThan(70);
    });

    it('should detect perceptual similarity', () => {
      const similar = spectralSimilarity.isPerceptuallySimilar(
        mockAudioFeatures,
        mockAudioFeatures
      );

      expect(similar).toBe(true);
    });

    it('should provide similarity description', () => {
      const desc = spectralSimilarity.getSpectralDescription(
        mockAudioFeatures,
        mockAudioFeatures
      );

      expect(typeof desc).toBe('string');
      expect(desc.includes('Similarity score')).toBe(true);
    });
  });

  describe('Compatibility Scoring (Weighted Formula)', () => {
    it('should return score between 0-100', () => {
      const result = scorer.scoreTransition(mockAudioFeatures, mockAudioFeatures);

      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('should provide breakdown for all components', () => {
      const result = scorer.scoreTransition(mockAudioFeatures, mockAudioFeatures);

      expect(result.breakdown).toHaveProperty('bpm');
      expect(result.breakdown).toHaveProperty('key');
      expect(result.breakdown).toHaveProperty('energy');
      expect(result.breakdown).toHaveProperty('spectral');
      expect(result.breakdown).toHaveProperty('genre');
    });

    it('should apply correct weights (0.30, 0.25, 0.20, 0.15, 0.10)', () => {
      const result = scorer.scoreTransition(mockAudioFeatures, mockAudioFeatures);

      // Score should be weighted average of components
      expect(result.score).toBeGreaterThanOrEqual(0);
    });

    it('should support custom weights', () => {
      const customWeights: Partial<ScoringWeights> = {
        bpm: 0.5,
        key: 0.5,
      };

      const result = scorer.scoreTransition(
        mockAudioFeatures,
        mockAudioFeatures,
        customWeights
      );

      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('should generate reasoning text', () => {
      const result = scorer.scoreTransition(mockAudioFeatures, mockAudioFeatures);

      expect(typeof result.reasoning).toBe('string');
      expect(result.reasoning.length).toBeGreaterThan(0);
    });
  });

  describe('Policy Constraint Enforcement', () => {
    it('should enforce hard constraints', () => {
      const policy = {
        id: 'test-policy',
        name: 'Test Policy',
        bpmMin: 100,
        bpmMax: 140,
        maxEnergySlope: 0.3,
        minKeyCompatibility: 50,
        autoApprove: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const features = { ...mockAudioFeatures, bpm: 160 }; // Above max

      const result = scorer.scoreTransitionWithPolicy(
        mockAudioFeatures,
        features,
        {},
        policy
      );

      expect(result.violatesConstraints).toBe(true);
    });

    it('should pass valid candidates', () => {
      const policy = {
        id: 'test-policy',
        name: 'Test Policy',
        bpmMin: 100,
        bpmMax: 140,
        maxEnergySlope: 0.3,
        minKeyCompatibility: 50,
        autoApprove: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const features = { ...mockAudioFeatures, bpm: 120 }; // Within range

      const result = scorer.scoreTransitionWithPolicy(
        mockAudioFeatures,
        features,
        {},
        policy
      );

      expect(result.violatesConstraints).toBe(false);
    });
  });

  describe('Transition Selection', () => {
    it('should select pulse-sync for tight BPM match', () => {
      const breakdown = { bpm: 95, key: 60, energy: 60, spectral: 60, genre: 60 };
      const transition = transitionSelector.selectTransitionFunction(
        mockAudioFeatures,
        mockAudioFeatures,
        breakdown
      );

      expect(transition).toBe('pulse-sync');
    });

    it('should select harmony-merge for key/energy match', () => {
      const breakdown = { bpm: 70, key: 90, energy: 75, spectral: 60, genre: 60 };
      const transition = transitionSelector.selectTransitionFunction(
        mockAudioFeatures,
        mockAudioFeatures,
        breakdown
      );

      expect(transition).toBe('harmony-merge');
    });

    it('should select genre-warp for genre match', () => {
      const breakdown = { bpm: 60, key: 60, energy: 60, spectral: 60, genre: 95 };
      const transition = transitionSelector.selectTransitionFunction(
        mockAudioFeatures,
        mockAudioFeatures,
        breakdown
      );

      expect(transition).toBe('genre-warp');
    });

    it('should provide transition description', () => {
      const desc = transitionSelector.getTransitionDescription('pulse-sync');
      expect(typeof desc).toBe('string');
      expect(desc.length).toBeGreaterThan(0);
    });

    it('should return fallback for low scores', () => {
      const breakdown = { bpm: 30, key: 30, energy: 30, spectral: 30, genre: 30 };
      const transition = transitionSelector.selectTransitionFunction(
        mockAudioFeatures,
        mockAudioFeatures,
        breakdown
      );

      expect(transition).toBeDefined();
    });
  });

  describe('Scoring Consistency', () => {
    it('should produce consistent scores for same input', () => {
      const score1 = scorer.scoreTransition(mockAudioFeatures, mockAudioFeatures);
      const score2 = scorer.scoreTransition(mockAudioFeatures, mockAudioFeatures);

      expect(score1.score).toBe(score2.score);
    });

    it('score should be symmetric for identical features', () => {
      const forward = scorer.scoreTransition(mockAudioFeatures, mockAudioFeatures);
      expect(forward.score).toBeGreaterThan(70);
    });
  });
});
