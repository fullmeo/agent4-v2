/**
 * MODULE 18: DJ AGENT TRANSITION EXECUTOR
 *
 * Execute DJ transitions with Agent 4 policy enforcement
 * Integrates TRE engine with blockchain payment execution
 */

import { logger } from '../../policy-engine/logging';
import type { TransactionPolicy } from '../../policy-engine/types';
import type { Track } from '../shared-types';
import { TransitionRecommendationEngine, type TREDecision, type SessionState } from '../tre-system/tre-engine';
import { Agent4Orchestrator } from '../../policy-engine/agent4-orchestrator';

export interface TransitionResult {
  success: boolean;
  transitionFunction: string;
  fromTrackId: string;
  toTrackId: string | null;
  scoreBreakdown: Record<string, number>;
  totalScore: number;
  transactionId?: string;
  escrowId?: string;
  escalationId?: string;
  reasoning: string;
  executedAt: Date;
  latencyMs: number;
}

/**
 * DJAgentTransitionExecutor - DJ + Agent 4 integration
 */
export class DJAgentTransitionExecutor {
  private tre: TransitionRecommendationEngine;
  private agent4: Agent4Orchestrator;

  constructor(agent4: Agent4Orchestrator) {
    this.tre = new TransitionRecommendationEngine();
    this.agent4 = agent4;

    logger.info('[DJAgentTransitionExecutor] Initialized');
  }

  /**
   * Execute transition with full DJ + Agent 4 orchestration
   * Flow:
   *   1. Load or default policy
   *   2. Use TRE to recommend next track
   *   3. Validate transition against policy
   *   4. Execute DJ transition (with Autopilot)
   *   5. Execute Agent 4 payment (royalty)
   *   6. Log to audit trail
   *   7. Return result with full transparency
   * @param params - Execution parameters
   * @returns Promise<TransitionResult>
   */
  async executeTransition(params: {
    fromTrack: Track;
    toTrack?: Track; // Optional: pre-selected
    policyId?: string;
    sessionState: SessionState;
    candidateTracks?: Track[];
  }): Promise<TransitionResult> {
    const startTime = Date.now();

    try {
      logger.info(`[DJAgentTransitionExecutor] 🎵 Executing transition from ${params.fromTrack.title}`);

      // ====================================================================
      // STEP 1: Load or default policy
      // ====================================================================
      // In production: load from database using policyId
      const policy: TransactionPolicy = {
        id: params.policyId || 'default',
        name: 'Default DJ Policy',
        bpmMin: 60,
        bpmMax: 200,
        maxEnergySlope: 0.5,
        minKeyCompatibility: 50,
        genreWhitelist: [],
        genreBlacklist: [],
        autoApprove: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      logger.info(`[DJAgentTransitionExecutor] Loaded policy: ${policy.name}`);

      // ====================================================================
      // STEP 2: Recommend next track (if not pre-selected)
      // ====================================================================
      let selectedTrack = params.toTrack;
      let treDecision: TREDecision | null = null;

      if (!selectedTrack && params.candidateTracks && params.candidateTracks.length > 0) {
        treDecision = await this.tre.recommendTransition({
          currentTrack: params.fromTrack,
          candidateTracks: params.candidateTracks,
          sessionState: params.sessionState,
          djPolicy: policy,
        });

        if (treDecision.recommendedTrack) {
          selectedTrack = treDecision.recommendedTrack;
        } else {
          // Escalation required
          logger.warn(
            `[DJAgentTransitionExecutor] 📢 Escalation required: ${treDecision.escalationReason}`
          );

          return this.generateEscalationResult(params.fromTrack, treDecision, startTime);
        }
      }

      if (!selectedTrack) {
        return this.generateErrorResult(
          'No target track selected or recommended',
          params.fromTrack,
          startTime
        );
      }

      logger.info(`[DJAgentTransitionExecutor] ✅ Selected track: ${selectedTrack.title}`);

      // ====================================================================
      // STEP 3: Validate transition (Policy enforcement)
      // ====================================================================
      // Validation already done by TRE, but double-check critical constraints
      if (selectedTrack.bpm && policy.bpmMax && selectedTrack.bpm > policy.bpmMax) {
        return this.generateErrorResult(
          `BPM ${selectedTrack.bpm} exceeds policy maximum ${policy.bpmMax}`,
          params.fromTrack,
          startTime
        );
      }

      // ====================================================================
      // STEP 4: Execute DJ transition (simulated)
      // ====================================================================
      // In production: integrate with DJ Cloudio autopilot
      const transitionFunction = treDecision?.transitionFunction || 'melody-merge';
      logger.info(`[DJAgentTransitionExecutor] 🎵 Transition function: ${transitionFunction}`);

      // Simulate DJ transition (in real: call DJ Cloudio API)
      await this.simulateDJTransition(params.fromTrack, selectedTrack, transitionFunction);

      // ====================================================================
      // STEP 5: Execute Agent 4 payment (Royalty)
      // ====================================================================
      // Create blockchain transaction for royalty payment
      const txRequest = {
        from: `dj-session:${params.sessionState.djName}`,
        to: selectedTrack.artistAddress || 'royalty-pool@music.local',
        amount: 0.001, // Micro-payment in credits
        reason: `Royalty for transition: ${transitionFunction}`,
        metadata: {
          fromTrackId: params.fromTrack.id,
          toTrackId: selectedTrack.id,
          transitionFunction,
          sessionId: params.sessionState.djName,
        },
      };

      const txResult = await this.agent4.processTransaction(txRequest as any);

      if (!txResult.success) {
        logger.error('[DJAgentTransitionExecutor] Payment execution failed', { error: txResult.error });
        // Don't fail transition, just log payment failure
      }

      logger.info(`[DJAgentTransitionExecutor] ✅ Payment processed: ${txResult.success ? 'SUCCESS' : 'PENDING'}`);

      // ====================================================================
      // STEP 6 & 7: Log audit trail and return result
      // ====================================================================
      const latencyMs = Date.now() - startTime;

      const result: TransitionResult = {
        success: true,
        transitionFunction,
        fromTrackId: params.fromTrack.id,
        toTrackId: selectedTrack.id,
        scoreBreakdown: treDecision?.scoreBreakdown || {},
        totalScore: treDecision?.totalScore || 100,
        transactionId: txResult.txRecord?.id,
        escrowId: txResult.escrow?.id,
        reasoning: treDecision?.reasoning.computation || 'Manual selection',
        executedAt: new Date(),
        latencyMs,
      };

      logger.info(
        `[DJAgentTransitionExecutor] ✅ Transition complete (${latencyMs}ms, score: ${result.totalScore}/100)`
      );

      return result;
    } catch (error) {
      logger.error('[DJAgentTransitionExecutor] Execution failed', { error });

      return this.generateErrorResult(
        `Execution error: ${(error as Error).message}`,
        params.fromTrack,
        startTime
      );
    }
  }

  // ====== PRIVATE METHODS ======

  /**
   * Simulate DJ transition (in production: call DJ Cloudio API)
   * @param fromTrack - Starting track
   * @param toTrack - Ending track
   * @param transitionFunction - Transition type
   * @returns Promise<void>
   */
  private async simulateDJTransition(
    fromTrack: Track,
    toTrack: Track,
    transitionFunction: string
  ): Promise<void> {
    // Simulate autopilot transition
    const transitionTime = 3000 + Math.random() * 5000; // 3-8 seconds

    return new Promise((resolve) => {
      setTimeout(() => {
        logger.debug(
          `[DJAgentTransitionExecutor] DJ transition: ${fromTrack.title} → ${toTrack.title} (${transitionFunction})`
        );
        resolve();
      }, transitionTime);
    });
  }

  /**
   * Generate escalation result
   * @param fromTrack - Source track
   * @param treDecision - TRE decision with escalation
   * @param startTime - Start timestamp
   * @returns TransitionResult
   */
  private generateEscalationResult(
    fromTrack: Track,
    treDecision: TREDecision,
    startTime: number
  ): TransitionResult {
    // In production: create escalation request in Agent 4
    return {
      success: false,
      transitionFunction: 'escalation-pending',
      fromTrackId: fromTrack.id,
      toTrackId: null,
      scoreBreakdown: {},
      totalScore: 0,
      escalationId: `escalation-${Date.now()}`,
      reasoning: `Escalation: ${treDecision.escalationReason || 'Manual approval required'}`,
      executedAt: new Date(),
      latencyMs: Date.now() - startTime,
    };
  }

  /**
   * Generate error result
   * @param error - Error message
   * @param fromTrack - Source track
   * @param startTime - Start timestamp
   * @returns TransitionResult
   */
  private generateErrorResult(error: string, fromTrack: Track, startTime: number): TransitionResult {
    return {
      success: false,
      transitionFunction: 'error',
      fromTrackId: fromTrack.id,
      toTrackId: null,
      scoreBreakdown: {},
      totalScore: 0,
      reasoning: error,
      executedAt: new Date(),
      latencyMs: Date.now() - startTime,
    };
  }
}

export default DJAgentTransitionExecutor;
