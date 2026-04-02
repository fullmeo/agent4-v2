/**
 * MODULE 19: DJ SESSION MANAGER
 *
 * Manage DJ session state, policy context, narrative progression
 * Handles session lifecycle from start to end
 */

import { logger } from '../../policy-engine/logging';
import type { TransactionPolicy } from '../../policy-engine/types';
import type { Track } from '../shared-types';
import type { TransitionResult } from './dj-agent-transition-executor';

export interface DJSession {
  id: string;
  dj: string;
  policy: TransactionPolicy;
  currentTrackId: string | null;
  sessionTracks: Track[];
  startTime: Date;
  endTime?: Date;
  duration: number; // milliseconds
  transitions: TransitionResult[];
  totalEarnings: number; // Royalties distributed
  totalCost: number; // Fees incurred
  auditLog: AuditEvent[];
  status: 'active' | 'paused' | 'ended';
}

export interface AuditEvent {
  timestamp: Date;
  eventType: 'session_start' | 'transition' | 'escalation' | 'payment' | 'session_end';
  description: string;
  metadata?: Record<string, unknown>;
}

export interface SessionSummary {
  sessionId: string;
  dj: string;
  duration: number;
  trackCount: number;
  transitionCount: number;
  totalEarnings: number;
  totalCost: number;
  averageScore: number;
  status: 'completed' | 'escalated' | 'ended';
}

/**
 * DJSessionManager - Session lifecycle management
 */
export class DJSessionManager {
  private sessions: Map<string, DJSession> = new Map();
  private activeSessionId: string | null = null;

  constructor() {
    logger.info('[DJSessionManager] Initialized');
  }

  /**
   * Create new DJ session
   * @param dj - DJ name/identifier
   * @param policy - Transaction policy (optional, uses default)
   * @returns Promise<DJSession>
   */
  async createSession(dj: string, policy?: TransactionPolicy): Promise<DJSession> {
    try {
      const sessionId = `session-${dj}-${Date.now()}`;

      const defaultPolicy: TransactionPolicy = {
        id: 'dj-default',
        name: 'DJ Default Policy',
        bpmMin: 60,
        bpmMax: 200,
        maxEnergySlope: 0.5,
        minKeyCompatibility: 50,
        autoApprove: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const session: DJSession = {
        id: sessionId,
        dj,
        policy: policy || defaultPolicy,
        currentTrackId: null,
        sessionTracks: [],
        startTime: new Date(),
        duration: 0,
        transitions: [],
        totalEarnings: 0,
        totalCost: 0,
        auditLog: [
          {
            timestamp: new Date(),
            eventType: 'session_start',
            description: `DJ session started by ${dj}`,
            metadata: { dj, policyId: (policy || defaultPolicy).id },
          },
        ],
        status: 'active',
      };

      this.sessions.set(sessionId, session);
      this.activeSessionId = sessionId;

      logger.info(`[DJSessionManager] ✅ Session created: ${sessionId}`);

      return session;
    } catch (error) {
      logger.error('[DJSessionManager] Session creation failed', { error });
      throw error;
    }
  }

  /**
   * Start autopilot mode
   * @returns Promise<void>
   */
  async startAutopilot(): Promise<void> {
    try {
      if (!this.activeSessionId) {
        throw new Error('No active session');
      }

      const session = this.sessions.get(this.activeSessionId);
      if (!session) throw new Error('Session not found');

      logger.info(`[DJSessionManager] 🤖 Autopilot started for session ${this.activeSessionId}`);

      session.auditLog.push({
        timestamp: new Date(),
        eventType: 'session_start',
        description: 'Autopilot mode activated',
      });
    } catch (error) {
      logger.error('[DJSessionManager] Autopilot start failed', { error });
      throw error;
    }
  }

  /**
   * Stop autopilot mode
   * @returns Promise<void>
   */
  async stopAutopilot(): Promise<void> {
    try {
      if (!this.activeSessionId) {
        throw new Error('No active session');
      }

      const session = this.sessions.get(this.activeSessionId);
      if (!session) throw new Error('Session not found');

      logger.info(`[DJSessionManager] ⏸️ Autopilot stopped for session ${this.activeSessionId}`);

      session.auditLog.push({
        timestamp: new Date(),
        eventType: 'session_end',
        description: 'Autopilot mode deactivated',
      });
    } catch (error) {
      logger.error('[DJSessionManager] Autopilot stop failed', { error });
      throw error;
    }
  }

  /**
   * Execute next transition
   * @returns Promise<TransitionResult>
   */
  async executeNextTransition(): Promise<TransitionResult> {
    try {
      if (!this.activeSessionId) {
        throw new Error('No active session');
      }

      const session = this.sessions.get(this.activeSessionId);
      if (!session) throw new Error('Session not found');

      // Mock transition result for demonstration
      const mockResult: TransitionResult = {
        success: true,
        transitionFunction: 'pulse-sync',
        fromTrackId: session.currentTrackId || '',
        toTrackId: 'mock-track-id',
        scoreBreakdown: { bpm: 100, key: 85, energy: 75, spectral: 80, genre: 90 },
        totalScore: 86,
        transactionId: `tx-${Date.now()}`,
        reasoning: 'Tight BPM match selected pulse-sync transition',
        executedAt: new Date(),
        latencyMs: 45,
      };

      // Update session
      if (mockResult.success) {
        session.transitions.push(mockResult);
        session.currentTrackId = mockResult.toTrackId;
        session.totalEarnings += 0.001;

        session.auditLog.push({
          timestamp: new Date(),
          eventType: 'transition',
          description: `Transition: ${mockResult.transitionFunction} (score: ${mockResult.totalScore})`,
          metadata: {
            fromTrackId: mockResult.fromTrackId,
            toTrackId: mockResult.toTrackId,
            score: mockResult.totalScore,
          },
        });
      }

      return mockResult;
    } catch (error) {
      logger.error('[DJSessionManager] Transition execution failed', { error });
      throw error;
    }
  }

  /**
   * End session and generate summary
   * @returns Promise<SessionSummary>
   */
  async endSession(): Promise<SessionSummary> {
    try {
      if (!this.activeSessionId) {
        throw new Error('No active session');
      }

      const session = this.sessions.get(this.activeSessionId);
      if (!session) throw new Error('Session not found');

      // Mark session as ended
      session.endTime = new Date();
      session.status = 'ended';
      session.duration = session.endTime.getTime() - session.startTime.getTime();

      // Calculate average score
      const avgScore =
        session.transitions.length > 0
          ? session.transitions.reduce((sum, t) => sum + t.totalScore, 0) / session.transitions.length
          : 0;

      session.auditLog.push({
        timestamp: new Date(),
        eventType: 'session_end',
        description: `DJ session ended`,
        metadata: {
          duration: session.duration,
          transitionCount: session.transitions.length,
          totalEarnings: session.totalEarnings,
        },
      });

      const summary: SessionSummary = {
        sessionId: session.id,
        dj: session.dj,
        duration: session.duration,
        trackCount: session.sessionTracks.length,
        transitionCount: session.transitions.length,
        totalEarnings: session.totalEarnings,
        totalCost: session.totalCost,
        averageScore: Math.round(avgScore),
        status: 'completed',
      };

      logger.info(`[DJSessionManager] ✅ Session ended: ${session.id}`);
      logger.info(`[DJSessionManager] Summary:`, summary);

      this.activeSessionId = null;

      return summary;
    } catch (error) {
      logger.error('[DJSessionManager] Session end failed', { error });
      throw error;
    }
  }

  /**
   * Get active session
   * @returns DJSession | null
   */
  getActiveSession(): DJSession | null {
    if (!this.activeSessionId) {
      return null;
    }

    return this.sessions.get(this.activeSessionId) || null;
  }

  /**
   * Get session by ID
   * @param sessionId - Session identifier
   * @returns DJSession | null
   */
  getSession(sessionId: string): DJSession | null {
    return this.sessions.get(sessionId) || null;
  }

  /**
   * List all sessions
   * @returns DJSession[]
   */
  listSessions(): DJSession[] {
    return Array.from(this.sessions.values());
  }
}

export default DJSessionManager;
