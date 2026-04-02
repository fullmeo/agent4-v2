/**
 * MODULE 14: TRE ENGINE (MAIN)
 *
 * Main decision engine orchestrating all components
 * Entry point for transition recommendations
 */

import { logger } from '../../policy-engine/logging';
import type { AudioFeatures } from './acoustic-feature-extractor';
import type { TransactionPolicy } from '../policy-engine/types';
import type { Track } from '../shared-types';
import { AcousticFeatureExtractor } from './acoustic-feature-extractor';
import { CompatibilityScorer, type ScoringResult, type ScoringWeights } from './compatibility-scorer';
import { ConstraintValidator } from './constraint-validator';
import { TransitionSelector } from './transition-selector';
import { PhoneticCoefficient } from './phonetic-coefficient';

export interface SessionState {
  currentTrackId: string;
  djName: string;
  sessionStartTime: Date;
  transitionsCount: number;
}

export interface TREDecision {
  recommendedTrack: Track | null;
  transitionFunction: string;
  scoreBreakdown: Record<string, number>;
  totalScore: number;
  reasoning: {
    computation: string;
    constraints: string[];
    violations: string[];
  };
  phonetic_analysis?: {
    word_structure: string;
    frequency_correlation: string;
    confidence_interval: number;
  };
  escalationRequired: boolean;
  escalationReason?: string;
  timestamp: Date;
  auditHash: string;
}

/**
 * TransitionRecommendationEngine - Main TRE orchestrator
 */
export class TransitionRecommendationEngine {
  private featureExtractor: AcousticFeatureExtractor;
  private compatibilityScorer: CompatibilityScorer;
  private constraintValidator: ConstraintValidator;
  private transitionSelector: TransitionSelector;
  private phoneticAnalyzer: PhoneticCoefficient;

  constructor() {
    this.featureExtractor = new AcousticFeatureExtractor();
    this.compatibilityScorer = new CompatibilityScorer();
    this.constraintValidator = new ConstraintValidator();
    this.transitionSelector = new TransitionSelector();
    this.phoneticAnalyzer = new PhoneticCoefficient();

    logger.info('[TransitionRecommendationEngine] Initialized');
  }

  /**
   * Main entry point: Recommend next transition
   * Algorithm:
   *   1. Extract audio features (all candidates)
   *   2. Score compatibility (weighted formula)
   *   3. Filter by policy constraints (hard rules)
   *   4. Select best match
   *   5. Determine transition function (acoustic analysis)
   *   6. Analyze phonetic alignment (linguistic)
   *   7. Generate audit trail
   *   8. Return decision with full reasoning
   * @param params - Recommendation parameters
   * @returns Promise<TREDecision>
   */
  async recommendTransition(params: {
    currentTrack: Track;
    candidateTracks: Track[];
    sessionState: SessionState;
    djPolicy: TransactionPolicy;
    customWeights?: Partial<ScoringWeights>;
  }): Promise<TREDecision> {
    const startTime = Date.now();

    try {
      logger.info(
        `[TRE] 🎯 Recommending transition for ${params.currentTrack.title} (${params.candidateTracks.length} candidates)`
      );

      // ====================================================================
      // STEP 1: Extract audio features from all tracks
      // ====================================================================
      const currentFeatures = await this.featureExtractor.extract(params.currentTrack);

      const candidateFeatures: Record<string, AudioFeatures> = {};
      for (const candidate of params.candidateTracks) {
        try {
          candidateFeatures[candidate.id] = await this.featureExtractor.extract(candidate);
        } catch (error) {
          logger.warn(`[TRE] Failed to extract features for ${candidate.id}`, { error });
        }
      }

      if (Object.keys(candidateFeatures).length === 0) {
        return this.generateEscalationDecision(
          'No candidate tracks have valid audio features',
          params.currentTrack
        );
      }

      // ====================================================================
      // STEP 2: Score compatibility for all candidates
      // ====================================================================
      const scores: Record<string, ScoringResult> = {};

      for (const [trackId, features] of Object.entries(candidateFeatures)) {
        scores[trackId] = this.compatibilityScorer.scoreTransitionWithPolicy(
          currentFeatures,
          features,
          params.customWeights || {},
          params.djPolicy
        );
      }

      // ====================================================================
      // STEP 3: Filter by policy constraints
      // ====================================================================
      const validCandidates = params.candidateTracks.filter((track) => {
        const score = scores[track.id];
        if (!score || score.violatesConstraints) {
          logger.warn(
            `[TRE] Candidate ${track.id} violates policy: ${score?.constraintViolations.join(', ')}`
          );
          return false;
        }
        return true;
      });

      if (validCandidates.length === 0) {
        return this.generateEscalationDecision('No candidates meet policy constraints', params.currentTrack);
      }

      // ====================================================================
      // STEP 4: Select best match
      // ====================================================================
      const bestTrack = validCandidates.reduce((best, current) => {
        return scores[current.id].score > scores[best.id].score ? current : best;
      });

      const bestScore = scores[bestTrack.id];
      const bestFeatures = candidateFeatures[bestTrack.id];

      logger.info(`[TRE] ✅ Best match: ${bestTrack.title} (Score: ${bestScore.score}/100)`);

      // ====================================================================
      // STEP 5: Determine transition function
      // ====================================================================
      const transitionFunction = this.transitionSelector.selectTransitionFunction(
        currentFeatures,
        bestFeatures,
        bestScore.breakdown
      );

      logger.info(`[TRE] 🎵 Transition function: ${transitionFunction}`);

      // ====================================================================
      // STEP 6: Analyze phonetic alignment
      // ====================================================================
      const phoneticAnalysis = await this.analyzePhoneticAlignment(transitionFunction);

      // ====================================================================
      // STEP 7: Generate audit trail
      // ====================================================================
      const auditHash = this.generateAuditHash({
        current: params.currentTrack.id,
        recommended: bestTrack.id,
        score: bestScore.score,
        transition: transitionFunction,
        timestamp: Date.now(),
      });

      // ====================================================================
      // STEP 8: Return decision
      // ====================================================================
      const decision: TREDecision = {
        recommendedTrack: bestTrack,
        transitionFunction,
        scoreBreakdown: bestScore.breakdown,
        totalScore: bestScore.score,
        reasoning: {
          computation: bestScore.reasoning,
          constraints: this.constraintValidator.listAppliedConstraints(params.djPolicy),
          violations: [],
        },
        phonetic_analysis: phoneticAnalysis,
        escalationRequired: false,
        timestamp: new Date(),
        auditHash,
      };

      const latency = Date.now() - startTime;
      logger.info(`[TRE] ✅ Decision complete (latency: ${latency}ms)`);

      return decision;
    } catch (error) {
      logger.error('[TRE] Recommendation failed', { error });

      return this.generateEscalationDecision(`Recommendation error: ${(error as Error).message}`, params.currentTrack);
    }
  }

  // ====== PRIVATE METHODS ======

  /**
   * Analyze phonetic alignment of transition name
   * @param transitionName - Transition function name (e.g., "pulse-sync")
   * @returns Promise<TREDecision['phonetic_analysis']>
   */
  private async analyzePhoneticAlignment(transitionName: string): Promise<
    TREDecision['phonetic_analysis'] | undefined
  > {
    try {
      const analysis = await this.phoneticAnalyzer.analyzeWordRoot(transitionName);

      const reasoning = await this.phoneticAnalyzer.getPhoneticReasoning(transitionName);

      return {
        word_structure: analysis.word_root,
        frequency_correlation: reasoning,
        confidence_interval: analysis.confidence,
      };
    } catch (error) {
      logger.warn('[TRE] Phonetic analysis failed', { error });
      return undefined;
    }
  }

  /**
   * Generate escalation decision
   * @param reason - Escalation reason
   * @param currentTrack - Current track
   * @returns TREDecision
   */
  private generateEscalationDecision(reason: string, currentTrack: Track): TREDecision {
    logger.warn(`[TRE] 📢 Escalation required: ${reason}`);

    return {
      recommendedTrack: null,
      transitionFunction: 'escalation-pending',
      scoreBreakdown: { bpm: 0, key: 0, energy: 0, spectral: 0, genre: 0 },
      totalScore: 0,
      reasoning: {
        computation: 'No valid recommendation',
        constraints: [],
        violations: [reason],
      },
      escalationRequired: true,
      escalationReason: reason,
      timestamp: new Date(),
      auditHash: this.generateAuditHash({
        current: currentTrack.id,
        recommended: null,
        score: 0,
        transition: 'escalation-pending',
        timestamp: Date.now(),
      }),
    };
  }

  /**
   * Generate SHA256-like audit hash
   * @param context - Decision context
   * @returns string
   */
  private generateAuditHash(context: {
    current: string;
    recommended: string | null;
    score: number;
    transition: string;
    timestamp: number;
  }): string {
    const data = JSON.stringify(context);
    let hash = 0;

    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }

    return Math.abs(hash).toString(16).padStart(16, '0');
  }
}

export default TransitionRecommendationEngine;
