/**
 * MODULE 22: AUDIT TRAIL VIEWER
 *
 * React component displaying immutable audit trail
 * Searchable by track, time, and policy
 * Export to CSV/JSON
 */

import React, { useState, useMemo } from 'react';

export interface AuditEntry {
  timestamp: Date;
  fromTrackId: string;
  fromTrackTitle: string;
  toTrackId: string;
  toTrackTitle: string;
  transitionFunction: string;
  score: number;
  policyId: string;
  reasoning: string;
  auditHash: string;
}

interface AuditTrailViewerProps {
  entries: AuditEntry[];
  darkMode?: boolean;
}

/**
 * AuditTrailViewer - Display and search audit trail
 */
export const AuditTrailViewer: React.FC<AuditTrailViewerProps> = ({ entries, darkMode = true }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'track' | 'date' | 'policy'>('all');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Filter and search
  const filtered = useMemo(() => {
    let result = [...entries];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (entry) =>
          entry.fromTrackTitle.toLowerCase().includes(term) ||
          entry.toTrackTitle.toLowerCase().includes(term) ||
          entry.transitionFunction.toLowerCase().includes(term) ||
          entry.policyId.toLowerCase().includes(term)
      );
    }

    // Sort
    result.sort((a, b) => {
      const timeA = a.timestamp.getTime();
      const timeB = b.timestamp.getTime();
      return sortOrder === 'desc' ? timeB - timeA : timeA - timeB;
    });

    return result;
  }, [entries, searchTerm, sortOrder]);

  const handleExportJSON = () => {
    const dataStr = JSON.stringify(filtered, null, 2);
    downloadFile(dataStr, 'audit-trail.json', 'application/json');
  };

  const handleExportCSV = () => {
    const headers = [
      'Timestamp',
      'From Track',
      'To Track',
      'Transition',
      'Score',
      'Policy',
      'Hash',
    ];
    const rows = filtered.map((entry) => [
      entry.timestamp.toISOString(),
      entry.fromTrackTitle,
      entry.toTrackTitle,
      entry.transitionFunction,
      entry.score.toString(),
      entry.policyId,
      entry.auditHash,
    ]);

    const csv = [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(','))
      .join('\n');

    downloadFile(csv, 'audit-trail.csv', 'text/csv');
  };

  return (
    <div className={`audit-trail-viewer ${darkMode ? 'dark' : 'light'}`}>
      <div className="header">
        <h3>📋 Audit Trail</h3>
        <div className="export-buttons">
          <button onClick={handleExportJSON} title="Export as JSON">
            JSON
          </button>
          <button onClick={handleExportCSV} title="Export as CSV">
            CSV
          </button>
        </div>
      </div>

      <div className="controls">
        <input
          type="text"
          placeholder="Search by track, transition, or policy..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />

        <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
          className="sort-select">
          <option value="desc">Newest First</option>
          <option value="asc">Oldest First</option>
        </select>
      </div>

      <div className="entries">
        {filtered.length === 0 ? (
          <div className="no-results">No matching entries</div>
        ) : (
          filtered.map((entry, idx) => (
            <div key={idx} className="entry">
              <div className="entry-header">
                <div className="time">
                  <span className="label">Time:</span>
                  <span className="value">{entry.timestamp.toLocaleString()}</span>
                </div>
                <div className="score">
                  <span className="label">Score:</span>
                  <span className="value" style={{ color: getScoreColor(entry.score) }}>
                    {entry.score}/100
                  </span>
                </div>
              </div>

              <div className="entry-body">
                <div className="transition">
                  <span className="from-track">{entry.fromTrackTitle}</span>
                  <span className="transition-arrow">→</span>
                  <span className="to-track">{entry.toTrackTitle}</span>
                </div>

                <div className="transition-details">
                  <span className="transition-name">{entry.transitionFunction}</span>
                  <span className="policy">{entry.policyId}</span>
                </div>
              </div>

              <div className="entry-footer">
                <code className="hash-display" title={entry.auditHash}>
                  {entry.auditHash.substring(0, 16)}...
                </code>
                <span className="verified">✓ Immutable</span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="stats">
        <div className="stat">
          <span className="label">Total Entries:</span>
          <span className="value">{filtered.length}</span>
        </div>
        <div className="stat">
          <span className="label">Average Score:</span>
          <span className="value">
            {filtered.length > 0
              ? (filtered.reduce((sum, e) => sum + e.score, 0) / filtered.length).toFixed(1)
              : 'N/A'}
          </span>
        </div>
      </div>

      <style jsx>{`
        .audit-trail-viewer {
          border-radius: 12px;
          padding: 20px;
          border: 1px solid;
        }

        .audit-trail-viewer.dark {
          background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
          border-color: #334155;
          color: #f1f5f9;
        }

        .audit-trail-viewer.light {
          background: #f8fafc;
          border-color: #e2e8f0;
          color: #1e293b;
        }

        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          padding-bottom: 12px;
          border-bottom: 1px solid;
          border-color: ${darkMode ? '#475569' : '#cbd5e1'};
        }

        .header h3 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
        }

        .export-buttons {
          display: flex;
          gap: 8px;
        }

        .export-buttons button {
          background: none;
          border: 1px solid;
          border-radius: 6px;
          padding: 6px 12px;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .dark .export-buttons button {
          border-color: #475569;
          color: #94a3b8;
        }

        .dark .export-buttons button:hover {
          border-color: #94a3b8;
          color: #f1f5f9;
        }

        .controls {
          display: flex;
          gap: 12px;
          margin-bottom: 16px;
        }

        .search-input,
        .sort-select {
          flex: 1;
          padding: 8px 12px;
          border-radius: 6px;
          border: 1px solid;
          font-size: 13px;
        }

        .dark .search-input,
        .dark .sort-select {
          background: rgba(15, 23, 42, 0.8);
          border-color: #334155;
          color: #f1f5f9;
        }

        .light .search-input,
        .light .sort-select {
          background: white;
          border-color: #cbd5e1;
          color: #1e293b;
        }

        .entries {
          max-height: 500px;
          overflow-y: auto;
          margin-bottom: 16px;
          border-radius: 8px;
        }

        .entry {
          padding: 12px;
          margin-bottom: 8px;
          border-radius: 6px;
          border: 1px solid;
        }

        .dark .entry {
          background: rgba(15, 23, 42, 0.8);
          border-color: #334155;
        }

        .light .entry {
          background: white;
          border-color: #e2e8f0;
        }

        .entry-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
          font-size: 12px;
        }

        .time,
        .score {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .label {
          opacity: 0.7;
          font-weight: 500;
        }

        .entry-body {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 8px;
        }

        .transition {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          font-weight: 500;
        }

        .from-track,
        .to-track {
          padding: 2px 8px;
          border-radius: 4px;
          background: rgba(16, 185, 129, 0.1);
          color: #10b981;
        }

        .transition-arrow {
          color: #64748b;
          font-weight: 600;
        }

        .transition-details {
          display: flex;
          gap: 12px;
          font-size: 12px;
        }

        .transition-name {
          font-weight: 600;
          color: #f59e0b;
        }

        .policy {
          opacity: 0.7;
        }

        .entry-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 11px;
        }

        .hash-display {
          background: rgba(0, 0, 0, 0.2);
          padding: 2px 6px;
          border-radius: 3px;
          font-family: monospace;
          color: #10b981;
        }

        .verified {
          color: #10b981;
          font-weight: 600;
        }

        .no-results {
          text-align: center;
          padding: 32px;
          opacity: 0.5;
        }

        .stats {
          display: flex;
          gap: 32px;
          padding-top: 12px;
          border-top: 1px solid;
          border-color: ${darkMode ? '#475569' : '#cbd5e1'};
          font-size: 13px;
        }

        .stat {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .stat .label {
          opacity: 0.7;
          font-weight: 500;
        }

        .stat .value {
          font-weight: 600;
          color: #10b981;
        }
      `}</style>
    </div>
  );
};

function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getScoreColor(score: number): string {
  if (score >= 80) return '#10b981';
  if (score >= 60) return '#f59e0b';
  return '#ef4444';
}

export default AuditTrailViewer;
