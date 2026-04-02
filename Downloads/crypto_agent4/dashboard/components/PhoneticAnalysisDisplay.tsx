/**
 * MODULE 23: PHONETIC ANALYSIS DISPLAY
 *
 * React component displaying phonetic analysis
 * Shows word root, phonemes, frequency bands, IPA notation
 */

import React from 'react';

export interface PhoneticData {
  word_root: string;
  phonemes: string[];
  frequency_spectrum: {
    low: number[];
    mid: number[];
    high: number[];
  };
  harmonic_content: {
    fundamental: number;
    overtones: number[];
  };
  confidence: number;
  interpretation: string;
}

interface PhoneticAnalysisDisplayProps {
  data: PhoneticData | null;
  darkMode?: boolean;
}

/**
 * PhoneticAnalysisDisplay - Visualize phonetic characteristics
 */
export const PhoneticAnalysisDisplay: React.FC<PhoneticAnalysisDisplayProps> = ({
  data,
  darkMode = true,
}) => {
  if (!data) {
    return (
      <div className={`phonetic-display ${darkMode ? 'dark' : 'light'}`}>
        <p style={{ textAlign: 'center', opacity: 0.5 }}>No phonetic data available</p>
      </div>
    );
  }

  const totalPhonemes = data.frequency_spectrum.low.length +
    data.frequency_spectrum.mid.length +
    data.frequency_spectrum.high.length;

  const lowPct = totalPhonemes > 0 ? (data.frequency_spectrum.low.length / totalPhonemes) * 100 : 0;
  const midPct = totalPhonemes > 0 ? (data.frequency_spectrum.mid.length / totalPhonemes) * 100 : 0;
  const highPct = totalPhonemes > 0 ? (data.frequency_spectrum.high.length / totalPhonemes) * 100 : 0;

  return (
    <div className={`phonetic-display ${darkMode ? 'dark' : 'light'}`}>
      <div className="header">
        <h3>🔤 Phonetic Analysis</h3>
        <div className="confidence-badge">
          Confidence: <strong>{data.confidence}%</strong>
        </div>
      </div>

      <div className="word-section">
        <h4>Word Root</h4>
        <div className="word-display">
          {data.word_root}
        </div>
      </div>

      <div className="phonemes-section">
        <h4>IPA Notation</h4>
        <div className="phonemes-list">
          {data.phonemes.length > 0 ? (
            data.phonemes.map((phoneme, idx) => (
              <span key={idx} className="phoneme-chip">
                {phoneme}
              </span>
            ))
          ) : (
            <span style={{ opacity: 0.5 }}>No phonemes extracted</span>
          )}
        </div>
      </div>

      <div className="frequency-section">
        <h4>Frequency Band Distribution</h4>

        <div className="band-chart">
          <div className="band-item">
            <div className="band-label">
              <span className="label-text">Low (0-250 Hz)</span>
              <span className="percentage">{lowPct.toFixed(1)}%</span>
            </div>
            <div className="band-bar low">
              <div
                className="band-fill"
                style={{
                  width: `${lowPct}%`,
                  backgroundColor: '#7c3aed',
                }}
              />
            </div>
            <span className="band-count">{data.frequency_spectrum.low.length} phonemes</span>
          </div>

          <div className="band-item">
            <div className="band-label">
              <span className="label-text">Mid (250-2000 Hz)</span>
              <span className="percentage">{midPct.toFixed(1)}%</span>
            </div>
            <div className="band-bar mid">
              <div
                className="band-fill"
                style={{
                  width: `${midPct}%`,
                  backgroundColor: '#f59e0b',
                }}
              />
            </div>
            <span className="band-count">{data.frequency_spectrum.mid.length} phonemes</span>
          </div>

          <div className="band-item">
            <div className="band-label">
              <span className="label-text">High (2000+ Hz)</span>
              <span className="percentage">{highPct.toFixed(1)}%</span>
            </div>
            <div className="band-bar high">
              <div
                className="band-fill"
                style={{
                  width: `${highPct}%`,
                  backgroundColor: '#10b981',
                }}
              />
            </div>
            <span className="band-count">{data.frequency_spectrum.high.length} phonemes</span>
          </div>
        </div>
      </div>

      <div className="harmonic-section">
        <h4>Harmonic Content</h4>

        <div className="harmonic-display">
          <div className="harmonic-fundamental">
            <span className="label">Fundamental Frequency</span>
            <span className="value">{Math.round(data.harmonic_content.fundamental)} Hz</span>
          </div>

          <div className="harmonic-overtones">
            <span className="label">Overtones</span>
            <div className="overtones-list">
              {data.harmonic_content.overtones.slice(0, 4).map((overtone, idx) => (
                <div key={idx} className="overtone-item">
                  <span className="frequency">{Math.round(overtone)} Hz</span>
                  <span className="ratio">×{(idx + 2).toFixed(1)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="interpretation">
        <h4>Linguistic Interpretation</h4>
        <p>{data.interpretation}</p>
      </div>

      <style jsx>{`
        .phonetic-display {
          border-radius: 12px;
          padding: 20px;
          border: 1px solid;
        }

        .phonetic-display.dark {
          background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
          border-color: #334155;
          color: #f1f5f9;
        }

        .phonetic-display.light {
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

        .confidence-badge {
          background: rgba(16, 185, 129, 0.1);
          border: 1px solid rgba(16, 185, 129, 0.3);
          border-radius: 6px;
          padding: 6px 12px;
          font-size: 12px;
          color: #10b981;
        }

        h4 {
          margin: 16px 0 8px 0;
          font-size: 13px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          opacity: 0.8;
        }

        .word-section {
          margin-bottom: 16px;
        }

        .word-display {
          background: rgba(59, 130, 246, 0.1);
          border: 1px solid rgba(59, 130, 246, 0.3);
          border-radius: 8px;
          padding: 12px;
          font-size: 20px;
          font-weight: 600;
          text-align: center;
          color: #3b82f6;
          letter-spacing: 2px;
        }

        .phonemes-section {
          margin-bottom: 16px;
        }

        .phonemes-list {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .phoneme-chip {
          background: rgba(139, 92, 246, 0.2);
          border: 1px solid rgba(139, 92, 246, 0.4);
          border-radius: 20px;
          padding: 4px 12px;
          font-family: 'Monaco', 'Menlo', monospace;
          font-size: 12px;
          color: #a78bfa;
          font-weight: 500;
        }

        .frequency-section {
          margin-bottom: 16px;
        }

        .band-chart {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .band-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .band-label {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          font-weight: 500;
        }

        .label-text {
          color: inherit;
        }

        .percentage {
          color: #10b981;
          font-weight: 600;
        }

        .band-bar {
          background: rgba(100, 116, 139, 0.2);
          border-radius: 6px;
          height: 24px;
          overflow: hidden;
        }

        .band-fill {
          height: 100%;
          border-radius: 6px;
          transition: width 0.3s ease;
        }

        .band-count {
          font-size: 11px;
          opacity: 0.6;
        }

        .harmonic-section {
          margin-bottom: 16px;
        }

        .harmonic-display {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .harmonic-fundamental,
        .harmonic-overtones {
          background: rgba(15, 23, 42, 0.8);
          border: 1px solid rgba(100, 116, 139, 0.3);
          border-radius: 8px;
          padding: 12px;
        }

        .harmonic-fundamental .label,
        .harmonic-overtones .label {
          display: block;
          font-size: 11px;
          text-transform: uppercase;
          opacity: 0.6;
          margin-bottom: 6px;
        }

        .harmonic-fundamental .value {
          display: block;
          font-size: 18px;
          font-weight: 600;
          color: #f59e0b;
        }

        .overtones-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .overtone-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          padding: 4px 0;
          border-bottom: 1px solid rgba(100, 116, 139, 0.2);
        }

        .overtone-item:last-child {
          border-bottom: none;
        }

        .frequency {
          color: #f59e0b;
          font-weight: 500;
        }

        .ratio {
          color: #64748b;
          font-size: 11px;
        }

        .interpretation {
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid;
          border-color: ${darkMode ? '#475569' : '#cbd5e1'};
        }

        .interpretation p {
          margin: 0;
          line-height: 1.6;
          font-size: 13px;
        }
      `}</style>
    </div>
  );
};

export default PhoneticAnalysisDisplay;
