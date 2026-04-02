/**
 * MODULE 06: COMPATIBILITY SCORER
 *
 * Main scoring formula for transition compatibility
 * Formula: Total = (bpm×0.30) + (key×0.25) + (energy×0.20) + (spectral×0.15) + (genre×0.10)
 */

import { logger } from '../../policy-engine/logging';
import type { AudioFeatures } from './acoustic-feature-extractor';
import type { TransactionPolicy } from '../policy-engine/types';
import { BPMMatcher } from './bpm-matcher';
import { KeyMatcher } from './key-matcher';
import { EnergyScorer } from './energy-scorer';
import { SpectralSimilarity } from './spectral-similarity';

export interface ScoringWeights {
  bpm: number; // 0.30 default
  key: number; // 0.25 default
  energy: number; // 0.20 default
  spectral: number; // 0.15 default
  genre: number; // 0.10 default
}

export interface ScoringResult {
  score: number; // 0-100
  breakdown: {
    bpm: number;
    key: number;
    energy: number;
    spectral: number;
    genre: number;
  };
  reasoning: string;
  violatesConstraints: boolean;
  constraintViolations: string[];
}

/**
 * CompatibilityScorer - Weighted scoring formula
 */
export class CompatibilityScorer {
  private bpmMatcher: BPMMatcher;
  private keyMatcher: KeyMatcher;
  private energyScorer: EnergyScorer;
  private spectralSimilarity: SpectralSimilarity;

  private readonly DEFAULT_WEIGHTS: ScoringWeights = {
    bpm: 0.30,
    key: 0.25,
    energy: 0.20,
    spectral: 0.15,
    genre: 0.10,
  };

  constructor() {
    this.bpmMatcher = new BPMMatcher();
    this.keyMatcher = new KeyMatcher();
    this.energyScorer = new EnergyScorer();
    this.spectralSimilarity = new SpectralSimilarity();

    logger.info('[CompatibilityScorer] Initialized');
  }

  /**
   * Score transition between two tracks
   * Applies weighted formula without policy constraints
   * @param current - Current track features
   * @param candidate - Candidate track features
   * @param weights - Custom weights (optional, uses defaults)
   * @returns ScoringResult
   */
  scoreTransition(
    current: AudioFeatures,
    candidate: AudioFeatures,
    weights: Partial<ScoringWeights> = {}
  ): ScoringResult {
    const w = { ...this.DEFAULT_WEIGHTS, ...weights };

    try {
      logger.debug('[CompatibilityScorer] Scoring transition');

      // Compute individual scores
      const bpmScore = this.bpmMatcher.scoreBPMMatch(current.bpm, candidate.bpm, 20);
      const keyScore = this.keyMatcher.scoreKeyMatch(current.key, candidate.key, 6);
      const energyScore = this.energyScorer.scoreEnergyTransition(
        current.rms_energy,
        candidate.rms_energy,
        0.5
      );
      const spectralScore = this.spectralSimilarity.scoreSpectralSimilarity(
        current,
        candidate,
        0.3
      );
      const genreScore = this.scoreGenre(current.genre_probability, candidate.genre_probability);

      // Apply weights
      const totalScore =
        bpmScore * w.bpm +
        keyScore * w.key +
        energyScore * w.energy +
        spectralScore * w.spectral +
        genreScore * w.genre;

      const reasoning = this.generateReasoning({
        current,
        candidate,
        scores: { bpmScore, keyScore, energyScore, spectralScore, genreScore },
        weights: w,
      });

      return {
        score: Math.round(totalScore),
        breakdown: {
          bpm: Math.round(bpmScore),
          key: Math.round(keyScore),
          energy: Math.round(energyScore),
          spectral: Math.round(spectralScore),
          genre: Math.round(genreScore),
        },
        reasoning,
        violatesConstraints: false,
        constraintViolations: [],
      };
    } catch (error) {
      logger.error('[CompatibilityScorer] Scoring failed', { error });

      return {
        score: 0,
        breakdown: { bpm: 0, key: 0, energy: 0, spectral: 0, genre: 0 },
        reasoning: `Scoring error: ${(error as Error).message}`,
        violatesConstraints: true,
        constraintViolations: ['Scoring computation failed'],
      };
    }
  }

  /**
   * Score transition with policy constraint enforcement
   * Hard constraints block the transition, soft constraints reduce score
   * @param current - Current track features
   * @param candidate - Candidate track features
   * @param weights - Custom weights (optional)
   * @param policy - Transaction policy with constraints
   * @returns ScoringResult
   */
  scoreTransitionWithPolicy(
    current: AudioFeatures,
    candidate: AudioFeatures,
    weights: Partial<ScoringWeights> = {},
    policy: TransactionPolicy
  ): ScoringResult {
    const baseScore = this.scoreTransition(current, candidate, weights);

    // Check hard constraints
    const violations: string[] = [];

    // BPM range constraint
    if (policy.bpmMin && candidate.bpm < policy.bpmMin) {
      violations.push(`BPM ${candidate.bpm} below minimum ${policy.bpmMin}`);
    }
    if (policy.bpmMax && candidate.bpm > policy.bpmMax) {
      violations.push(`BPM ${candidate.bpm} above maximum ${policy.bpmMax}`);
    }

    // Energy constraint
    const energyDiff = Math.abs(candidate.rms_energy - current.rms_energy);
    if (policy.maxEnergySlope && energyDiff > policy.maxEnergySlope) {
      violations.push(`Energy jump ${energyDiff.toFixed(2)} exceeds limit ${policy.maxEnergySlope}`);
    }

    if (violations.length > 0) {
      return {
        ...baseScore,
        violatesConstraints: true,
        constraintViolations: violations,
        score: 0,
      };
    }

    return {
      ...baseScore,
      violatesConstraints: false,
    };
  }

  // ====== PRIVATE METHODS ======

  /**
   * Score genre compatibility
   * @param currentGenres - Record<string, number>
   * @param candidateGenres - Record<string, number>
   * @returns number (0-100)
   */
  private scoreGenre(
    currentGenres: Record<string, number>,
    candidateGenres: Record<string, number>
  ): number {
    try {
      // Compute cosine similarity
      const currentVec = Object.values(currentGenres);
      const candidateVec = Object.values(candidateGenres);

      let dotProduct = 0, currentMag = 0, candidateMag = 0;

      for (let i = 0; i < Math.min(currentVec.length, candidateVec.length); i++) {
        dotProduct += currentVec[i] * candidateVec[i];
        currentMag += currentVec[i] ** 2;
        candidateMag += candidateVec[i] ** 2;
      }

      currentMag = Math.sqrt(currentMag);
      candidateMag = Math.sqrt(candidateMag);

      const similarity =
        currentMag > 0 && candidateMag > 0 ? dotProduct / (currentMag * candidateMag) : 0;

      return Math.round(Math.max(0, similarity * 100));
    } catch (error) {
      logger.error('[CompatibilityScorer] Genre scoring failed', { error });
      return 50;
    }
  }

  /**
   * Generate human-readable reasoning string
   * @param context - Scoring context
   * @returns string
   */
  private generateReasoning(context: {
    current: AudioFeatures;
    candidate: AudioFeatures;
    scores: Record<string, number>;
    weights: ScoringWeights;
  }): string {
    const { current, candidate, scores } = context;

    let reasoning = `Transition Analysis:\n`;
    reasoning += `  • BPM: ${current.bpm} → ${candidate.bpm} (score: ${scores.bpmScore})\n`;
    reasoning += `  • Key: ${current.key} → ${candidate.key} (score: ${scores.keyScore})\n`;
    reasoning += `  • Energy: ${current.rms_energy.toFixed(2)} → ${candidate.rms_energy.toFixed(2)} (score: ${scores.energyScore})\n`;
    reasoning += `  • Spectral: Centroid ${current.spectral_centroid.toFixed(0)}Hz → ${candidate.spectral_centroid.toFixed(0)}Hz (score: ${scores.spectralScore})\n`;
    reasoning += `  • Genre: ${Object.keys(current.genre_probability)[0]} → ${Object.keys(candidate.genre_probability)[0]} (score: ${scores.genreScore})`;

    return reasoning;
  }
}

export default CompatibilityScorer;
