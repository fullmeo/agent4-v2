/**
 * MODULE 20: TRE INSIGHTS PANEL
 *
 * React component displaying TRE recommendation details
 * Shows top 3 candidates, scores, and reasoning
 */

import React, { useState, useEffect } from 'react';
import type { TREDecision } from '../../unified-platform/tre-system/tre-engine';

interface TREInsightsPanelProps {
  decision: TREDecision | null;
  isLoading?: boolean;
  error?: string;
}

/**
 * TREInsightsPanel - Display TRE recommendation with interactive details
 */
export const TREInsightsPanel: React.FC<TREInsightsPanelProps> = ({
  decision,
  isLoading = false,
  error,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (isLoading) {
    return (
      <div className="tre-insights-panel loading">
        <div className="spinner">Analyzing transition...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="tre-insights-panel error">
        <h3>Error</h3>
        <p>{error}</p>
      </div>
    );
  }

  if (!decision) {
    return (
      <div className="tre-insights-panel empty">
        <p>No decision available</p>
      </div>
    );
  }

  const getScoreColor = (score: number): string => {
    if (score >= 80) return '#10b981'; // green
    if (score >= 60) return '#f59e0b'; // amber
    return '#ef4444'; // red
  };

  return (
    <div className="tre-insights-panel">
      <div className="header">
        <h2>🎯 TRE Recommendation</h2>
        <button
          className="toggle-btn"
          onClick={() => setExpanded(!expanded)}
          aria-label="Toggle details"
        >
          {expanded ? '▼' : '▶'}
        </button>
      </div>

      <div className="recommendation">
        {decision.recommendedTrack ? (
          <>
            <h3 className="track-title">{decision.recommendedTrack.title}</h3>
            <p className="artist">{decision.recommendedTrack.artist || 'Unknown Artist'}</p>
          </>
        ) : (
          <>
            <h3 className="escalation">🔴 Escalation Required</h3>
            <p className="reason">{decision.escalationReason || 'Manual approval needed'}</p>
          </>
        )}
      </div>

      <div className="score-section">
        <div className="total-score">
          <span className="label">Overall Score</span>
          <div
            className="score-display"
            style={{ color: getScoreColor(decision.totalScore) }}
          >
            {decision.totalScore}
            <span className="unit">/100</span>
          </div>
        </div>

        <div className="transition-function">
          <span className="label">Transition</span>
          <span className="value">{decision.transitionFunction}</span>
        </div>
      </div>

      {expanded && (
        <div className="details">
          <div className="score-breakdown">
            <h4>Score Breakdown</h4>
            {Object.entries(decision.scoreBreakdown).map(([key, value]) => (
              <div key={key} className="breakdown-item">
                <span className="label">{key.charAt(0).toUpperCase() + key.slice(1)}</span>
                <div className="progress-bar">
                  <div
                    className="progress"
                    style={{ width: `${value}%`, backgroundColor: getScoreColor(value) }}
                  />
                </div>
                <span className="value">{value}/100</span>
              </div>
            ))}
          </div>

          <div className="reasoning">
            <h4>Analysis</h4>
            <pre>{decision.reasoning.computation}</pre>
          </div>

          {decision.phonetic_analysis && (
            <div className="phonetic-analysis">
              <h4>🔤 Phonetic Analysis</h4>
              <p>
                <strong>Word:</strong> {decision.phonetic_analysis.word_structure}
              </p>
              <p>
                <strong>Confidence:</strong> {decision.phonetic_analysis.confidence_interval}%
              </p>
              <pre>{decision.phonetic_analysis.frequency_correlation}</pre>
            </div>
          )}

          <div className="metadata">
            <p>
              <strong>Hash:</strong> <code>{decision.auditHash}</code>
            </p>
            <p>
              <strong>Timestamp:</strong> {decision.timestamp.toISOString()}
            </p>
          </div>
        </div>
      )}

      <style jsx>{`
        .tre-insights-panel {
          background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
          border: 1px solid #334155;
          border-radius: 12px;
          padding: 20px;
          color: #f1f5f9;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .tre-insights-panel.loading,
        .tre-insights-panel.error,
        .tre-insights-panel.empty {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 200px;
          text-align: center;
        }

        .tre-insights-panel.error {
          background-color: rgba(239, 68, 68, 0.1);
          border-color: #ef4444;
        }

        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          border-bottom: 1px solid #475569;
          padding-bottom: 10px;
        }

        .header h2 {
          margin: 0;
          font-size: 18px;
          font-weight: 600;
        }

        .toggle-btn {
          background: none;
          border: none;
          color: #94a3b8;
          cursor: pointer;
          font-size: 16px;
          padding: 0;
        }

        .toggle-btn:hover {
          color: #f1f5f9;
        }

        .recommendation {
          background-color: rgba(15, 23, 42, 0.8);
          border-radius: 8px;
          padding: 12px;
          margin-bottom: 16px;
        }

        .track-title {
          margin: 0 0 6px 0;
          font-size: 16px;
          font-weight: 600;
          color: #10b981;
        }

        .artist {
          margin: 0;
          font-size: 13px;
          color: #94a3b8;
        }

        .escalation {
          margin: 0 0 6px 0;
          font-size: 16px;
          font-weight: 600;
          color: #ef4444;
        }

        .reason {
          margin: 0;
          font-size: 13px;
          color: #fca5a5;
        }

        .score-section {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 16px;
        }

        .total-score,
        .transition-function {
          background-color: rgba(15, 23, 42, 0.8);
          border-radius: 8px;
          padding: 12px;
        }

        .label {
          display: block;
          font-size: 12px;
          color: #94a3b8;
          margin-bottom: 6px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .score-display {
          font-size: 32px;
          font-weight: 700;
        }

        .unit {
          font-size: 14px;
          margin-left: 4px;
          opacity: 0.7;
        }

        .value {
          font-size: 14px;
          font-weight: 500;
          color: #f1f5f9;
        }

        .details {
          margin-top: 20px;
          border-top: 1px solid #475569;
          padding-top: 16px;
        }

        .score-breakdown,
        .reasoning,
        .phonetic-analysis,
        .metadata {
          margin-bottom: 16px;
        }

        .score-breakdown h4,
        .reasoning h4,
        .phonetic-analysis h4,
        .metadata h4 {
          margin: 0 0 12px 0;
          font-size: 13px;
          font-weight: 600;
          text-transform: uppercase;
          color: #94a3b8;
          letter-spacing: 0.5px;
        }

        .breakdown-item {
          display: grid;
          grid-template-columns: 100px 1fr 50px;
          gap: 12px;
          align-items: center;
          margin-bottom: 8px;
          font-size: 13px;
        }

        .progress-bar {
          background-color: rgba(100, 116, 139, 0.2);
          border-radius: 4px;
          height: 6px;
          overflow: hidden;
        }

        .progress {
          height: 100%;
          border-radius: 4px;
          transition: width 0.3s ease;
        }

        .reasoning pre,
        .phonetic-analysis pre {
          background-color: rgba(15, 23, 42, 0.8);
          border: 1px solid #334155;
          border-radius: 6px;
          padding: 12px;
          font-size: 12px;
          line-height: 1.4;
          color: #cbd5e1;
          overflow-x: auto;
          margin: 0;
          max-height: 200px;
        }

        .phonetic-analysis p {
          margin: 8px 0;
          font-size: 13px;
        }

        .metadata p {
          margin: 8px 0;
          font-size: 12px;
        }

        .metadata code {
          background-color: rgba(15, 23, 42, 0.8);
          border: 1px solid #334155;
          border-radius: 4px;
          padding: 2px 6px;
          font-family: 'Monaco', 'Menlo', monospace;
          color: #10b981;
          font-size: 11px;
        }

        .spinner {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
};

export default TREInsightsPanel;
