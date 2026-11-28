import React, { useState } from 'react';
import { STATIONS } from '../data/stations';
import { FocusSessionRecord, Station } from '../types';

interface RailwayAtlasMapProps {
  records: FocusSessionRecord[];
}

export const RailwayAtlasMap: React.FC<RailwayAtlasMapProps> = ({ records }) => {
  const [selectedId, setSelectedId] = useState<string>(STATIONS[2].id);

  const visitStats = new Map<string, { count: number; totalMins: number; totalKm: number }>();
  records.forEach((rec) => {
    const cur = visitStats.get(rec.stationId) ?? { count: 0, totalMins: 0, totalKm: 0 };
    cur.count += 1;
    cur.totalMins += Math.round(rec.durationSec / 60);
    cur.totalKm = Math.round((cur.totalKm + rec.distanceKm) * 10) / 10;
    visitStats.set(rec.stationId, cur);
  });

  const highestVisitedOrder = STATIONS.reduce((max, st) => {
    return visitStats.has(st.id) ? Math.max(max, st.lineOrder) : max;
  }, -1);

  const selectedStation: Station =
    STATIONS.find((s) => s.id === selectedId) ?? STATIONS[0];
  const selectedStat = visitStats.get(selectedStation.id);

  // Smooth curve winding through the painted landmarks of /art/atlas_map.jpg (1600x900)
  const buildPath = (list: Station[]) => {
    if (list.length < 2) return '';
    let d = `M ${list[0].mapX} ${list[0].mapY}`;
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1];
      const curr = list[i];
      const cx = (prev.mapX + curr.mapX) / 2;
      const cy = (prev.mapY + curr.mapY) / 2 - (i % 2 === 0 ? 18 : -16);
      d += ` Q ${cx} ${cy} ${curr.mapX} ${curr.mapY}`;
    }
    return d;
  };

  const fullRoutePath = buildPath(STATIONS);
  const litStations = highestVisitedOrder >= 0 ? STATIONS.slice(0, highestVisitedOrder + 1) : [];
  const litRoutePath = litStations.length >= 2 ? buildPath(litStations) : '';
  const unlockedCount = STATIONS.filter((s) => visitStats.has(s.id)).length;

  return (
    <div className="paper-sheet-card" style={{ padding: '18px', overflow: 'hidden' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          marginBottom: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontSize: '11.5px', color: 'var(--wood-brown)', letterSpacing: '0.1em', fontWeight: 600 }}>
            WATERCOLOR RAILWAY ATLAS · 手绘水彩旅行路线图
          </div>
          <h3 className="font-storybook-serif" style={{ margin: '2px 0 0', fontSize: '19px', color: 'var(--ink-primary)' }}>
            跨夜慢车全线里程碑
          </h3>
        </div>
        <div
          className="paper-whisper-chip tabular-nums"
          style={{ cursor: 'default', background: 'var(--paper-subtle)' }}
        >
          已点亮 <strong style={{ color: 'var(--wax-red)' }}>{unlockedCount}</strong> / {STATIONS.length} 座车站
        </div>
      </div>

      {/* Watercolor Map Image Backdrop + Interactive Vector Railway Overlay */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          borderRadius: '16px',
          overflow: 'hidden',
          border: '1.5px solid var(--paper-border)',
          background: '#F4ECDD',
          filter: 'var(--stage-filter)',
        }}
      >
        <img
          src="/art/atlas_map.jpg"
          alt="夜行慢车水彩旅行地图"
          draggable={false}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            pointerEvents: 'none',
          }}
        />

        <svg
          viewBox="0 0 1600 900"
          style={{
            position: 'relative',
            zIndex: 2,
            width: '100%',
            height: '100%',
            display: 'block',
          }}
        >
          <defs>
            <filter id="routeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="7" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Unvisited dashed pencil railway track */}
          <path
            d={fullRoutePath}
            fill="none"
            stroke="#5C4A3A"
            strokeOpacity="0.48"
            strokeWidth="7"
            strokeDasharray="14 12"
            strokeLinecap="round"
          />

          {/* Lit glowing wax-gold railway line */}
          {litRoutePath && (
            <>
              <path
                d={litRoutePath}
                fill="none"
                stroke="#E59A4B"
                strokeOpacity="0.42"
                strokeWidth="18"
                strokeLinecap="round"
                filter="url(#routeGlow)"
              />
              <path
                d={litRoutePath}
                fill="none"
                stroke="#C85A42"
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              <path
                d={litRoutePath}
                fill="none"
                stroke="#FFF7E6"
                strokeWidth="2.5"
                strokeDasharray="10 12"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Interactive Hand-Drawn Station Pins */}
          {STATIONS.map((st) => {
            const visited = visitStats.has(st.id);
            const isSelected = st.id === selectedStation.id;
            const labelAbove = st.lineOrder === 3 || st.lineOrder === 5 || st.lineOrder === 7;

            return (
              <g
                key={st.id}
                transform={`translate(${st.mapX}, ${st.mapY})`}
                onClick={() => setSelectedId(st.id)}
                style={{ cursor: 'pointer' }}
              >
                {isSelected && (
                  <circle
                    r="34"
                    fill="#C85A42"
                    fillOpacity="0.18"
                    stroke="#C85A42"
                    strokeWidth="3"
                  />
                )}

                <circle
                  r={visited ? 18 : 13}
                  fill={visited ? '#C85A42' : '#FAF4E8'}
                  stroke={visited ? '#FAF4E8' : '#6B5847'}
                  strokeWidth={visited ? 4.5 : 3.5}
                />
                {visited && <circle r="5.5" fill="#FFF7E6" />}

                {/* Cream paper pill behind station name for crisp legibility over watercolor */}
                <g transform={`translate(0, ${labelAbove ? -44 : 42})`}>
                  <rect
                    x="-76"
                    y="-19"
                    width="152"
                    height="34"
                    rx="17"
                    fill="#FCF8EE"
                    fillOpacity={isSelected ? '0.96' : '0.88'}
                    stroke={visited || isSelected ? '#8E5F3D' : '#A69684'}
                    strokeWidth={isSelected ? '2.5' : '1.6'}
                  />
                  <text
                    x="0"
                    y="5"
                    textAnchor="middle"
                    fill="#2C303D"
                    fontSize="21"
                    fontWeight={visited || isSelected ? '700' : '500'}
                  >
                    {st.name}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Station Footnote Strip */}
      <div
        style={{
          marginTop: '12px',
          padding: '12px 14px',
          borderRadius: '14px',
          background: 'var(--paper-subtle)',
          border: '1px solid var(--paper-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <strong className="font-storybook-serif" style={{ fontSize: '16px' }}>
              {selectedStation.name}
            </strong>
            <span
              style={{
                fontSize: '11.5px',
                padding: '2px 9px',
                borderRadius: '999px',
                background: selectedStat ? 'var(--sage-soft)' : 'var(--paper-card)',
                color: selectedStat ? 'var(--sage-border)' : 'var(--ink-muted)',
                border: '1px solid var(--paper-border)',
                fontWeight: 600,
              }}
            >
              {selectedStat ? `已停靠 ${selectedStat.count} 次` : `待解锁 · 单程 ${selectedStation.minMinutes}~${selectedStation.maxMinutes}m`}
            </span>
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', marginTop: '3px' }}>
            “{selectedStation.stampQuote}”
          </div>
        </div>

        {selectedStat && (
          <div className="tabular-nums" style={{ textAlign: 'right', fontSize: '12.5px', color: 'var(--ink-secondary)' }}>
            <div>
              累计停留 <strong style={{ color: 'var(--ink-primary)' }}>{selectedStat.totalMins} 分钟</strong>
            </div>
            <div>
              累计里程 <strong style={{ color: 'var(--wax-red)' }}>{selectedStat.totalKm} km</strong>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
