import { useState } from 'react';

/**
 * 30-day user growth area chart rendered as a crisp responsive SVG.
 */
export default function UserGrowthChart({ series = [], loading = false }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const width = 520;
  const height = 185;
  const padX = 14;
  const padTop = 14;
  const padBottom = 14;

  const hasData = Array.isArray(series) && series.length >= 2;
  const values = hasData ? series.map((item) => item.value) : [0, 0];
  const minRaw = Math.min(...values);
  const maxRaw = Math.max(...values);
  const minVal = Math.max(0, minRaw - 1);
  const maxVal = Math.max(minVal + 2, maxRaw + 1);

  const points = hasData
    ? series.map((item, idx) => {
        const x = padX + (idx / (series.length - 1)) * (width - padX * 2);
        const y =
          padTop +
          (1 - (item.value - minVal) / (maxVal - minVal)) *
            (height - padTop - padBottom);
        return { ...item, x, y };
      })
    : [];

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const baselineY = height - padBottom;
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY} L ${points[0].x.toFixed(1)} ${baselineY} Z`
      : '';

  const gridLines = [0.15, 0.38, 0.61, 0.84].map(
    (ratio) => padTop + ratio * (height - padTop - padBottom)
  );

  const hoveredPoint = hoveredIdx !== null ? points[hoveredIdx] : null;
  const axisLabels = hasData
    ? series.filter((_, idx) => idx === 0 || idx === series.length - 1 || idx % 2 === 0)
    : [];

  return (
    <section className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between">
      <div className="mb-3">
        <h2 className="text-[15.5px] font-semibold text-slate-900">
          User Growth
        </h2>
        <p className="text-[12px] text-slate-500 mt-0.5">Last 30 days</p>
      </div>

      {loading ? (
        <div className="h-44 flex items-center justify-center text-sm text-slate-400">
          Loading user growth...
        </div>
      ) : !hasData ? (
        <div className="h-44 flex items-center justify-center text-sm text-slate-400">
          No growth data available yet.
        </div>
      ) : (
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-44 overflow-visible"
            role="img"
            aria-label="User growth over the last 30 days"
          >
            <defs>
              <linearGradient id="userGrowthFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {gridLines.map((y, idx) => (
              <line
                key={idx}
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            ))}

            <path d={areaPath} fill="url(#userGrowthFill)" />
            <path
              d={linePath}
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {hoveredPoint && (
              <g>
                <line
                  x1={hoveredPoint.x}
                  x2={hoveredPoint.x}
                  y1={padTop}
                  y2={baselineY}
                  stroke="#93C5FD"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={hoveredPoint.x}
                  cy={hoveredPoint.y}
                  r="4.5"
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </g>
            )}

            {points.map((pt, idx) => (
              <circle
                key={`${pt.date}-${idx}`}
                cx={pt.x}
                cy={pt.y}
                r="14"
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            ))}
          </svg>

          {hoveredPoint && (
            <div
              className="pointer-events-none absolute -top-1 -translate-x-1/2 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white shadow-sm whitespace-nowrap"
              style={{
                left: `${(hoveredPoint.x / width) * 100}%`,
              }}
            >
              {hoveredPoint.date}: {hoveredPoint.value.toLocaleString()} accounts
            </div>
          )}

          <div className="mt-1 flex items-center justify-between px-1 text-[11px] text-slate-400">
            {axisLabels.map((tick, idx) => (
              <span key={`${tick.date}-${idx}`}>{tick.date}</span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

