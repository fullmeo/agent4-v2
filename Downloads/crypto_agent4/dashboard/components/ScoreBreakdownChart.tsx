/**
 * MODULE 21: SCORE BREAKDOWN CHART
 *
 * React component displaying score breakdown as radar/spider chart
 * Color-coded zones: green (high), yellow (medium), red (low)
 */

import React from 'react';

interface ScoreBreakdownChartProps {
  scores: Record<string, number>;
  size?: number;
  darkMode?: boolean;
}

/**
 * ScoreBreakdownChart - Radar chart for score visualization
 */
export const ScoreBreakdownChart: React.FC<ScoreBreakdownChartProps> = ({
  scores,
  size = 250,
  darkMode = true,
}) => {
  const categories = Object.keys(scores);
  const values = Object.values(scores);

  if (categories.length === 0) {
    return <div style={{ textAlign: 'center', padding: '20px' }}>No data</div>;
  }

  // Prepare data for SVG
  const angleSlice = (Math.PI * 2) / categories.length;
  const radius = (size / 2) * 0.7;
  const centerX = size / 2;
  const centerY = size / 2;

  // Generate points for the polygon
  const points = values.map((value, i) => {
    const angle = angleSlice * i - Math.PI / 2;
    const r = (value / 100) * radius;
    const x = centerX + r * Math.cos(angle);
    const y = centerY + r * Math.sin(angle);
    return `${x},${y}`;
  });

  const pointsString = points.join(' ');

  // Generate grid circles
  const gridCircles = [20, 40, 60, 80, 100].map((value) => {
    const r = (value / 100) * radius;
    return (
      <circle
        key={`grid-${value}`}
        cx={centerX}
        cy={centerY}
        r={r}
        fill="none"
        stroke={darkMode ? '#475569' : '#cbd5e1'}
        strokeWidth="1"
        opacity="0.5"
      />
    );
  });

  // Generate axes
  const axes = categories.map((_, i) => {
    const angle = angleSlice * i - Math.PI / 2;
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);
    return (
      <line
        key={`axis-${i}`}
        x1={centerX}
        y1={centerY}
        x2={x}
        y2={y}
        stroke={darkMode ? '#334155' : '#e2e8f0'}
        strokeWidth="1"
      />
    );
  });

  // Generate labels
  const labels = categories.map((category, i) => {
    const angle = angleSlice * i - Math.PI / 2;
    const r = radius * 1.2;
    const x = centerX + r * Math.cos(angle);
    const y = centerY + r * Math.sin(angle);

    return (
      <text
        key={`label-${i}`}
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={darkMode ? '#e2e8f0' : '#1e293b'}
        fontSize="12"
        fontWeight="500"
      >
        {category}
      </text>
    );
  });

  // Generate value labels (on the polygon points)
  const valueLabels = values.map((value, i) => {
    const angle = angleSlice * i - Math.PI / 2;
    const r = (value / 100) * radius * 1.1;
    const x = centerX + r * Math.cos(angle);
    const y = centerY + r * Math.sin(angle);

    const color = getColorForScore(value);

    return (
      <text
        key={`value-${i}`}
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={color}
        fontSize="11"
        fontWeight="600"
      >
        {value}
      </text>
    );
  });

  // Get polygon fill color
  const avgScore = values.reduce((a, b) => a + b, 0) / values.length;
  const fillColor = getColorForScore(avgScore);

  return (
    <div className="score-breakdown-chart">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Grid circles */}
        {gridCircles}

        {/* Axes */}
        {axes}

        {/* Data polygon */}
        <polygon
          points={pointsString}
          fill={fillColor}
          fillOpacity="0.25"
          stroke={fillColor}
          strokeWidth="2"
        />

        {/* Grid labels */}
        {[20, 40, 60, 80, 100].map((value) => {
          const r = (value / 100) * radius;
          return (
            <text
              key={`grid-label-${value}`}
              x={centerX + r + 4}
              y={centerY - 4}
              fill={darkMode ? '#64748b' : '#94a3b8'}
              fontSize="10"
              opacity="0.7"
            >
              {value}
            </text>
          );
        })}

        {/* Category labels */}
        {labels}

        {/* Value labels */}
        {valueLabels}

        {/* Center circle */}
        <circle cx={centerX} cy={centerY} r="3" fill={fillColor} />
      </svg>

      <div className="legend">
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: '#10b981' }} />
          <span>High (80+)</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: '#f59e0b' }} />
          <span>Medium (60-79)</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: '#ef4444' }} />
          <span>Low (&lt;60)</span>
        </div>
      </div>

      <style jsx>{`
        .score-breakdown-chart {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          padding: 16px;
          background: ${darkMode
            ? 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)'
            : '#f8fafc'};
          border-radius: 12px;
          border: 1px solid ${darkMode ? '#334155' : '#e2e8f0'};
        }

        svg {
          filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1));
        }

        .legend {
          display: flex;
          gap: 16px;
          justify-content: center;
          flex-wrap: wrap;
        }

        .legend-item {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          color: ${darkMode ? '#e2e8f0' : '#1e293b'};
        }

        .legend-color {
          width: 12px;
          height: 12px;
          border-radius: 3px;
        }
      `}</style>
    </div>
  );
};

function getColorForScore(score: number): string {
  if (score >= 80) return '#10b981'; // green
  if (score >= 60) return '#f59e0b'; // amber
  return '#ef4444'; // red
}

export default ScoreBreakdownChart;
