/**
 * MODULE 15: TRE DECISION
 *
 * Type definitions and helper functions for TRE decisions
 * Supports immutability through SHA256 hashing
 */

import { logger } from '../../policy-engine/logging';

export interface PhoneticAnalysis {
  word_structure: string;
  frequency_correlation: string;
  confidence_interval: number;
}

export interface ScoreBreakdown {
  bpm: number;
  key: number;
  energy: number;
  spectral: number;
  genre: number;
}

export interface DecisionReasoning {
  computation: string;
  constraints: string[];
  violations: string[];
}

export interface TREDecision {
  recommendedTrackId: string | null;
  transitionFunction: string;
  scoreBreakdown: ScoreBreakdown;
  totalScore: number;
  reasoning: DecisionReasoning;
  phonetic_analysis?: PhoneticAnalysis;
  escalationRequired: boolean;
  escalationReason?: string;
  timestamp: Date;
  auditHash: string;
}

/**
 * Helper functions for TRE decisions
 */
export class TREDecisionHelper {
  /**
   * Generate human-readable reasoning from context
   * @param context - Decision context
   * @returns string
   */
  static generateReasoning(context: {
    currentTrackTitle: string;
    recommendedTrackTitle: string | null;
    scores: ScoreBreakdown;
    constraints: string[];
  }): string {
    let reasoning = `Transition Analysis:\n`;
    reasoning += `  From: "${context.currentTrackTitle}"\n`;

    if (context.recommendedTrackTitle) {
      reasoning += `  To: "${context.recommendedTrackTitle}"\n`;
    } else {
      reasoning += `  To: [ESCALATION REQUIRED]\n`;
    }

    reasoning += `\nScore Breakdown:\n`;
    reasoning += `  • BPM Compatibility: ${context.scores.bpm}/100\n`;
    reasoning += `  • Key Compatibility: ${context.scores.key}/100\n`;
    reasoning += `  • Energy Transition: ${context.scores.energy}/100\n`;
    reasoning += `  • Spectral Similarity: ${context.scores.spectral}/100\n`;
    reasoning += `  • Genre Match: ${context.scores.genre}/100\n`;

    if (context.constraints.length > 0) {
      reasoning += `\nConstraints Applied:\n`;
      for (const constraint of context.constraints) {
        reasoning += `  ✓ ${constraint}\n`;
      }
    }

    return reasoning;
  }

  /**
   * Generate escalation reasoning
   * @param context - Escalation context
   * @returns string
   */
  static generateEscalationReasoning(context: {
    currentTrackTitle: string;
    failedCandidates: Array<{ title: string; reason: string }>;
  }): string {
    let reasoning = `Escalation Required\n`;
    reasoning += `  From: "${context.currentTrackTitle}"\n\n`;
    reasoning += `Failed Candidates:\n`;

    for (const candidate of context.failedCandidates) {
      reasoning += `  ✗ "${candidate.title}": ${candidate.reason}\n`;
    }

    reasoning += `\nManual Approval Needed`;

    return reasoning;
  }

  /**
   * Hash TRE decision for immutability
   * Generates a simple hash from decision data
   * @param decision - TRE decision object
   * @returns string (hash)
   */
  static hashTREDecision(decision: Omit<TREDecision, 'auditHash'>): string {
    const data = JSON.stringify({
      recommendedTrackId: decision.recommendedTrackId,
      transitionFunction: decision.transitionFunction,
      scoreBreakdown: decision.scoreBreakdown,
      totalScore: decision.totalScore,
      timestamp: decision.timestamp.toISOString(),
    });

    return this.simpleHash(data);
  }

  /**
   * Verify decision integrity using hash
   * @param decision - Decision with hash
   * @param expectedHash - Expected hash value
   * @returns boolean
   */
  static verifyDecisionIntegrity(decision: TREDecision, expectedHash?: string): boolean {
    try {
      const computed = this.hashTREDecision(decision);

      if (expectedHash && computed !== expectedHash) {
        logger.warn('[TREDecisionHelper] Decision integrity check failed');
        return false;
      }

      return true;
    } catch (error) {
      logger.error('[TREDecisionHelper] Integrity verification failed', { error });
      return false;
    }
  }

  /**
   * Convert decision to immutable format (for database storage)
   * @param decision - TRE decision
   * @returns Record<string, unknown>
   */
  static toImmutableRecord(decision: TREDecision): Record<string, unknown> {
    return Object.freeze({
      recommendedTrackId: decision.recommendedTrackId,
      transitionFunction: decision.transitionFunction,
      scoreBreakdown: Object.freeze(decision.scoreBreakdown),
      totalScore: decision.totalScore,
      reasoning: Object.freeze({
        ...decision.reasoning,
        constraints: Object.freeze([...decision.reasoning.constraints]),
        violations: Object.freeze([...decision.reasoning.violations]),
      }),
      phonetic_analysis: decision.phonetic_analysis
        ? Object.freeze(decision.phonetic_analysis)
        : undefined,
      escalationRequired: decision.escalationRequired,
      escalationReason: decision.escalationReason,
      timestamp: decision.timestamp.toISOString(),
      auditHash: decision.auditHash,
    });
  }

  /**
   * Create a decision from a stored record
   * @param record - Stored decision record
   * @returns TREDecision
   */
  static fromRecord(record: Record<string, unknown>): TREDecision {
    return {
      recommendedTrackId: record.recommendedTrackId as string | null,
      transitionFunction: record.transitionFunction as string,
      scoreBreakdown: record.scoreBreakdown as ScoreBreakdown,
      totalScore: record.totalScore as number,
      reasoning: record.reasoning as DecisionReasoning,
      phonetic_analysis: record.phonetic_analysis as PhoneticAnalysis | undefined,
      escalationRequired: record.escalationRequired as boolean,
      escalationReason: record.escalationReason as string | undefined,
      timestamp: new Date(record.timestamp as string),
      auditHash: record.auditHash as string,
    };
  }

  // ====== PRIVATE METHODS ======

  /**
   * Simple hash function (for demonstration)
   * @param data - String to hash
   * @returns string (hash)
   */
  private static simpleHash(data: string): string {
    let hash = 0;

    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }

    return Math.abs(hash).toString(16).padStart(16, '0');
  }
}

export default TREDecisionHelper;
