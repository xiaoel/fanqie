import React, { useMemo, useState } from 'react';
import { FocusSessionRecord } from '../types';

interface PixelHeatmapProps {
  records: FocusSessionRecord[];
}

interface DayCell {
  key: string;
  dateLabel: string;
  minutes: number;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export const PixelHeatmap: React.FC<PixelHeatmapProps> = ({ records }) => {
  const [hovered, setHovered] = useState<DayCell | null>(null);

  const { weeks, activeDays } = useMemo(() => {
    const map = new Map<string, { minutes: number; count: number }>();
    records.forEach((r) => {
      const d = new Date(r.endedAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const cur = map.get(key) ?? { minutes: 0, count: 0 };
      cur.minutes += Math.round(r.durationSec / 60);
      cur.count += 1;
      map.set(key, cur);
    });

    const totalWeeks = 20;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDay = new Date(today);
    endDay.setDate(today.getDate() + (6 - today.getDay()));

    const startDay = new Date(endDay);
    startDay.setDate(endDay.getDate() - (totalWeeks * 7 - 1));

    const cols: DayCell[][] = [];
    let daysWithFocus = 0;

    for (let w = 0; w < totalWeeks; w++) {
      const col: DayCell[] = [];
      for (let d = 0; d < 7; d++) {
        const curDate = new Date(startDay);
        curDate.setDate(startDay.getDate() + w * 7 + d);
        const key = `${curDate.getFullYear()}-${String(curDate.getMonth() + 1).padStart(2, '0')}-${String(curDate.getDate()).padStart(2, '0')}`;
        const stat = map.get(key) ?? { minutes: 0, count: 0 };
        if (stat.minutes > 0) daysWithFocus += 1;

        let level: 0 | 1 | 2 | 3 | 4 = 0;
        if (stat.minutes >= 90) level = 4;
        else if (stat.minutes >= 55) level = 3;
        else if (stat.minutes >= 25) level = 2;
        else if (stat.minutes > 0) level = 1;

        col.push({
          key,
          dateLabel: `${curDate.getMonth() + 1}月${curDate.getDate()}日`,
          minutes: stat.minutes,
          count: stat.count,
          level,
        });
      }
      cols.push(col);
    }

    return { weeks: cols, activeDays: daysWithFocus };
  }, [records]);

  // Warm sage-watercolor ink shades for storybook paper
  const levelColor = (level: number) => {
    switch (level) {
      case 1:
        return '#D8E3CE';
      case 2:
        return '#B6C9A5';
      case 3:
        return '#88A77E';
      case 4:
        return '#5D8056';
      default:
        return 'rgba(142, 95, 61, 0.08)';
    }
  };

  return (
    <div className="paper-sheet-card" style={{ padding: '18px' }}>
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
          <div style={{ fontSize: '11.5px', color: 'var(--wood-brown)', fontWeight: 600, letterSpacing: '0.08em' }}>
            PIXEL LAMP CALENDAR · 像素手账点灯图
          </div>
          <div className="font-storybook-serif" style={{ fontSize: '16px', fontWeight: 700, marginTop: '2px' }}>
            近 20 周夜车点灯记录
          </div>
        </div>

        <div className="tabular-nums" style={{ fontSize: '12.5px', color: 'var(--ink-secondary)' }}>
          {hovered ? (
            <span>
              <strong style={{ color: 'var(--ink-primary)' }}>{hovered.dateLabel}</strong> ·{' '}
              {hovered.minutes > 0
                ? `${hovered.minutes} 分钟（${hovered.count} 班次）`
                : '站台休整日'}
            </span>
          ) : (
            <span>
              累计点灯 <strong style={{ color: 'var(--sage-deep)' }}>{activeDays}</strong> 天
            </span>
          )}
        </div>
      </div>

      <div style={{ overflowX: 'auto', paddingBottom: '4px' }}>
        <div style={{ display: 'inline-flex', gap: '5px', alignItems: 'flex-start' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateRows: 'repeat(7, 15px)',
              gap: '5px',
              marginRight: '4px',
              fontSize: '10px',
              color: 'var(--ink-muted)',
              lineHeight: '15px',
            }}
          >
            <span>日</span>
            <span />
            <span>二</span>
            <span />
            <span>四</span>
            <span />
            <span>六</span>
          </div>

          {weeks.map((week, wi) => (
            <div
              key={wi}
              style={{
                display: 'grid',
                gridTemplateRows: 'repeat(7, 15px)',
                gap: '5px',
              }}
            >
              {week.map((cell) => (
                <button
                  key={cell.key}
                  type="button"
                  onMouseEnter={() => setHovered(cell)}
                  onFocus={() => setHovered(cell)}
                  onClick={() => setHovered(cell)}
                  aria-label={`${cell.dateLabel} ${cell.minutes}分钟`}
                  style={{
                    width: '15px',
                    height: '15px',
                    padding: 0,
                    borderRadius: '3.5px',
                    border:
                      hovered?.key === cell.key
                        ? '1.5px solid var(--ink-primary)'
                        : '1px solid rgba(112, 82, 56, 0.16)',
                    background: levelColor(cell.level),
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          marginTop: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '11.5px',
          color: 'var(--ink-muted)',
        }}
      >
        <span>不惩罚断签，每一格微光都算数</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <span>浅</span>
          {[0, 1, 2, 3, 4].map((lv) => (
            <span
              key={lv}
              style={{
                width: '11px',
                height: '11px',
                borderRadius: '3px',
                background: levelColor(lv),
                border: '1px solid rgba(112, 82, 56, 0.16)',
                display: 'inline-block',
              }}
            />
          ))}
          <span>深</span>
        </div>
      </div>
    </div>
  );
};
