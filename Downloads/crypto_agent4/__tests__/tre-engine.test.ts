/**
 * MODULE 26: TRE ENGINE INTEGRATION TESTS
 *
 * Test complete TRE orchestration
 * Tests: Full decision flow, recommendation, escalation
 */

import { describe, it, expect, beforeAll } from '@jest/globals';
import { TransitionRecommendationEngine } from '../unified-platform/tre-system/tre-engine';
import type { Track } from '../unified-platform/shared-types';
import type { TransactionPolicy } from '../policy-engine/types';

describe('TransitionRecommendationEngine', () => {
  let tre: TransitionRecommendationEngine;

  const mockPolicy: TransactionPolicy = {
    id: 'default-policy',
    name: 'Default Policy',
    bpmMin: 60,
    bpmMax: 200,
    maxEnergySlope: 0.5,
    minKeyCompatibility: 50,
    autoApprove: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const createMockTrack = (id: string, title: string, bpm: number = 120): Track => ({
    id,
    title,
    artist: 'Test Artist',
    album: 'Test Album',
    genre: 'electronic',
    duration: 240,
    bpm,
    key: 'C',
    energy: 0.5,
    artistAddress: 'artist@music.local',
  });

  beforeAll(() => {
    tre = new TransitionRecommendationEngine();
  });

  describe('Recommendation Flow', () => {
    it('should initialize engine successfully', () => {
      expect(tre).toBeDefined();
    });

    it('should recommend transition from candidates', async () => {
      const currentTrack = createMockTrack('track-1', 'Track 1');
      const candidates = [
        createMockTrack('track-2', 'Track 2', 125),
        createMockTrack('track-3', 'Track 3', 130),
      ];

      const decision = await tre.recommendTransition({
        currentTrack,
        candidateTracks: candidates,
        sessionState: {
          currentTrackId: 'track-1',
          djName: 'test-dj',
          sessionStartTime: new Date(),
          transitionsCount: 0,
        },
        djPolicy: mockPolicy,
      });

      expect(decision).toBeDefined();
      expect(decision.timestamp).toBeInstanceOf(Date);
      expect(decision.auditHash).toBeDefined();
    });

    it('should set escalation if no valid candidates', async () => {
      const currentTrack = createMockTrack('track-1', 'Track 1');
      const candidates: Track[] = []; // No candidates

      const decision = await tre.recommendTransition({
        currentTrack,
        candidateTracks: candidates,
        sessionState: {
          currentTrackId: 'track-1',
          djName: 'test-dj',
          sessionStartTime: new Date(),
          transitionsCount: 0,
        },
        djPolicy: mockPolicy,
      });

      expect(decision.escalationRequired).toBe(true);
      expect(decision.recommendedTrack).toBeNull();
    });

    it('should respect policy BPM constraints', async () => {
      const currentTrack = createMockTrack('track-1', 'Track 1', 120);
      const restrictivePolicy: TransactionPolicy = {
        ...mockPolicy,
        bpmMin: 100,
        bpmMax: 130, // Tight range
      };

      const candidates = [
        createMockTrack('track-2', 'Track 2', 125), // Valid
        createMockTrack('track-3', 'Track 3', 180), // Invalid
      ];

      const decision = await tre.recommendTransition({
        currentTrack,
        candidateTracks: candidates,
        sessionState: {
          currentTrackId: 'track-1',
          djName: 'test-dj',
          sessionStartTime: new Date(),
          transitionsCount: 0,
        },
        djPolicy: restrictivePolicy,
      });

      // Should recommend valid candidate or escalate
      if (!decision.escalationRequired) {
        expect(decision.recommendedTrack?.bpm).toBeLessThanOrEqual(130);
        expect(decision.recommendedTrack?.bpm).toBeGreaterThanOrEqual(100);
      }
    });
  });

  describe('Decision Structure', () => {
    it('should include reasoning', async () => {
      const currentTrack = createMockTrack('track-1', 'Track 1');
      const candidates = [createMockTrack('track-2', 'Track 2')];

      const decision = await tre.recommendTransition({
        currentTrack,
        candidateTracks: candidates,
        sessionState: {
          currentTrackId: 'track-1',
          djName: 'test-dj',
          sessionStartTime: new Date(),
          transitionsCount: 0,
        },
        djPolicy: mockPolicy,
      });

      expect(decision.reasoning).toBeDefined();
      expect(decision.reasoning.computation).toBeDefined();
      expect(Array.isArray(decision.reasoning.constraints)).toBe(true);
      expect(Array.isArray(decision.reasoning.violations)).toBe(true);
    });

    it('should include score breakdown', async () => {
      const currentTrack = createMockTrack('track-1', 'Track 1');
      const candidates = [createMockTrack('track-2', 'Track 2')];

      const decision = await tre.recommendTransition({
        currentTrack,
        candidateTracks: candidates,
        sessionState: {
          currentTrackId: 'track-1',
          djName: 'test-dj',
          sessionStartTime: new Date(),
          transitionsCount: 0,
        },
        djPolicy: mockPolicy,
      });

      expect(decision.scoreBreakdown).toHaveProperty('bpm');
      expect(decision.scoreBreakdown).toHaveProperty('key');
      expect(decision.scoreBreakdown).toHaveProperty('energy');
      expect(decision.scoreBreakdown).toHaveProperty('spectral');
      expect(decision.scoreBreakdown).toHaveProperty('genre');
    });

    it('should include transition function', async () => {
      const currentTrack = createMockTrack('track-1', 'Track 1');
      const candidates = [createMockTrack('track-2', 'Track 2')];

      const decision = await tre.recommendTransition({
        currentTrack,
        candidateTracks: candidates,
        sessionState: {
          currentTrackId: 'track-1',
          djName: 'test-dj',
          sessionStartTime: new Date(),
          transitionsCount: 0,
        },
        djPolicy: mockPolicy,
      });

      const validTransitions = [
        'pulse-sync',
        'harmony-merge',
        'genre-warp',
        'drop-echo',
        'reverse-surge',
        'strobe-cut',
        'energy-spiral',
        'silence-ritual',
        'bass-tunnel',
        'melody-merge',
      ];

      expect(validTransitions).toContain(decision.transitionFunction);
    });

    it('should include audit hash', async () => {
      const currentTrack = createMockTrack('track-1', 'Track 1');
      const candidates = [createMockTrack('track-2', 'Track 2')];

      const decision = await tre.recommendTransition({
        currentTrack,
        candidateTracks: candidates,
        sessionState: {
          currentTrackId: 'track-1',
          djName: 'test-dj',
          sessionStartTime: new Date(),
          transitionsCount: 0,
        },
        djPolicy: mockPolicy,
      });

      expect(decision.auditHash).toBeDefined();
      expect(typeof decision.auditHash).toBe('string');
      expect(decision.auditHash.length).toBeGreaterThan(0);
    });
  });

  describe('Phonetic Analysis', () => {
    it('should include phonetic analysis for valid transition', async () => {
      const currentTrack = createMockTrack('track-1', 'Track 1');
      const candidates = [createMockTrack('track-2', 'Track 2')];

      const decision = await tre.recommendTransition({
        currentTrack,
        candidateTracks: candidates,
        sessionState: {
          currentTrackId: 'track-1',
          djName: 'test-dj',
          sessionStartTime: new Date(),
          transitionsCount: 0,
        },
        djPolicy: mockPolicy,
      });

      // Phonetic analysis is optional but if present should be complete
      if (decision.phonetic_analysis) {
        expect(decision.phonetic_analysis.word_structure).toBeDefined();
        expect(decision.phonetic_analysis.frequency_correlation).toBeDefined();
        expect(decision.phonetic_analysis.confidence_interval).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe('Error Handling', () => {
    it('should handle empty candidate list gracefully', async () => {
      const currentTrack = createMockTrack('track-1', 'Track 1');

      const decision = await tre.recommendTransition({
        currentTrack,
        candidateTracks: [],
        sessionState: {
          currentTrackId: 'track-1',
          djName: 'test-dj',
          sessionStartTime: new Date(),
          transitionsCount: 0,
        },
        djPolicy: mockPolicy,
      });

      expect(decision.escalationRequired).toBe(true);
    });

    it('should handle invalid policy constraints gracefully', async () => {
      const currentTrack = createMockTrack('track-1', 'Track 1');
      const candidates = [createMockTrack('track-2', 'Track 2')];

      const invalidPolicy: TransactionPolicy = {
        id: 'invalid',
        name: 'Invalid',
        bpmMin: 200, // Backwards
        bpmMax: 50,  // Backwards
        autoApprove: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const decision = await tre.recommendTransition({
        currentTrack,
        candidateTracks: candidates,
        sessionState: {
          currentTrackId: 'track-1',
          djName: 'test-dj',
          sessionStartTime: new Date(),
          transitionsCount: 0,
        },
        djPolicy: invalidPolicy,
      });

      // Should still return a decision (escalation or recommendation)
      expect(decision).toBeDefined();
    });
  });

  describe('Custom Weights', () => {
    it('should support custom scoring weights', async () => {
      const currentTrack = createMockTrack('track-1', 'Track 1');
      const candidates = [createMockTrack('track-2', 'Track 2')];

      const customWeights = {
        bpm: 0.5,
        key: 0.5,
        energy: 0,
        spectral: 0,
        genre: 0,
      };

      const decision = await tre.recommendTransition({
        currentTrack,
        candidateTracks: candidates,
        sessionState: {
          currentTrackId: 'track-1',
          djName: 'test-dj',
          sessionStartTime: new Date(),
          transitionsCount: 0,
        },
        djPolicy: mockPolicy,
        customWeights,
      });

      expect(decision.scoreBreakdown).toBeDefined();
    });
  });

  describe('Performance', () => {
    it('should complete recommendation within 100ms', async () => {
      const currentTrack = createMockTrack('track-1', 'Track 1');
      const candidates = [
        createMockTrack('track-2', 'Track 2'),
        createMockTrack('track-3', 'Track 3'),
        createMockTrack('track-4', 'Track 4'),
      ];

      const startTime = performance.now();

      await tre.recommendTransition({
        currentTrack,
        candidateTracks: candidates,
        sessionState: {
          currentTrackId: 'track-1',
          djName: 'test-dj',
          sessionStartTime: new Date(),
          transitionsCount: 0,
        },
        djPolicy: mockPolicy,
      });

      const endTime = performance.now();
      expect(endTime - startTime).toBeLessThan(100);
    });
  });
});
