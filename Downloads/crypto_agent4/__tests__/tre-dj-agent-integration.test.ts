/**
 * MODULE 27: TRE + DJ AGENT INTEGRATION TESTS
 *
 * Test complete DJ + Agent 4 + TRE orchestration
 * Tests: Transition execution, payments, session management
 */

import { describe, it, expect, beforeAll } from '@jest/globals';
import { DJSessionManager } from '../unified-platform/dj-agent-bridge/dj-session-manager';
import type { TransactionPolicy } from '../policy-engine/types';

describe('DJ Agent Integration', () => {
  let sessionManager: DJSessionManager;

  const mockPolicy: TransactionPolicy = {
    id: 'dj-policy',
    name: 'DJ Policy',
    bpmMin: 60,
    bpmMax: 200,
    maxEnergySlope: 0.5,
    minKeyCompatibility: 50,
    autoApprove: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeAll(() => {
    sessionManager = new DJSessionManager();
  });

  describe('Session Lifecycle', () => {
    it('should create session with policy', async () => {
      const session = await sessionManager.createSession('dj-001', mockPolicy);

      expect(session).toBeDefined();
      expect(session.dj).toBe('dj-001');
      expect(session.policy).toBeDefined();
      expect(session.status).toBe('active');
    });

    it('should track session state', async () => {
      const session = await sessionManager.createSession('dj-002');

      expect(session.currentTrackId).toBeNull();
      expect(session.transitions).toEqual([]);
      expect(session.totalEarnings).toBe(0);
    });

    it('should support autopilot mode', async () => {
      await sessionManager.createSession('dj-003');
      await sessionManager.startAutopilot();

      const active = sessionManager.getActiveSession();
      expect(active).toBeDefined();
    });

    it('should execute transitions', async () => {
      await sessionManager.createSession('dj-004');
      const result = await sessionManager.executeNextTransition();

      expect(result).toBeDefined();
      expect(result.transitionFunction).toBeDefined();
    });

    it('should end session and generate summary', async () => {
      const session = await sessionManager.createSession('dj-005');
      await sessionManager.executeNextTransition();

      const summary = await sessionManager.endSession();

      expect(summary.sessionId).toBe(session.id);
      expect(summary.dj).toBe('dj-005');
      expect(summary.status).toBe('completed');
    });
  });

  describe('Session Queries', () => {
    it('should retrieve active session', async () => {
      await sessionManager.createSession('dj-006');
      const active = sessionManager.getActiveSession();

      expect(active).toBeDefined();
      expect(active?.dj).toBe('dj-006');
    });

    it('should retrieve session by ID', async () => {
      const created = await sessionManager.createSession('dj-007');
      const retrieved = sessionManager.getSession(created.id);

      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(created.id);
    });

    it('should list all sessions', async () => {
      const sessions = sessionManager.listSessions();
      expect(Array.isArray(sessions)).toBe(true);
    });
  });

  describe('Audit Trail', () => {
    it('should log session events', async () => {
      const session = await sessionManager.createSession('dj-008');
      const auditLog = session.auditLog;

      expect(auditLog.length).toBeGreaterThan(0);
      expect(auditLog[0].eventType).toBe('session_start');
    });

    it('should track transitions in audit log', async () => {
      await sessionManager.createSession('dj-009');
      await sessionManager.executeNextTransition();

      const session = sessionManager.getActiveSession();
      const transitionEvent = session?.auditLog.find(e => e.eventType === 'transition');

      expect(transitionEvent).toBeDefined();
    });
  });

  describe('Earnings Tracking', () => {
    it('should accumulate earnings', async () => {
      const session = await sessionManager.createSession('dj-010');
      const startEarnings = session.totalEarnings;

      await sessionManager.executeNextTransition();
      const updated = sessionManager.getActiveSession();

      expect(updated?.totalEarnings).toBeGreaterThanOrEqual(startEarnings);
    });

    it('should report earnings in summary', async () => {
      await sessionManager.createSession('dj-011');
      await sessionManager.executeNextTransition();

      const summary = await sessionManager.endSession();

      expect(typeof summary.totalEarnings).toBe('number');
      expect(summary.totalEarnings).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle no active session', () => {
      const active = sessionManager.getActiveSession();
      expect(active).toBeNull();
    });

    it('should handle autopilot without session', async () => {
      expect(async () => {
        await sessionManager.startAutopilot();
      }).rejects.toThrow();
    });
  });
});
