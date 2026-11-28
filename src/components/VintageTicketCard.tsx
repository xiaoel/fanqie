import React from 'react';
import { CustomSkin, FocusSessionRecord, FocusTag } from '../types';
import { getStationById, LANDSCAPE_META } from '../data/stations';
import { resolveSkinMeta } from '../data/skins';

interface VintageTicketCardProps {
  record: FocusSessionRecord;
  tag?: FocusTag | null;
  customSkins?: CustomSkin[];
  animateStamp?: boolean;
  compact?: boolean;
}

export const VintageTicketCard: React.FC<VintageTicketCardProps> = ({
  record,
  tag,
  customSkins = [],
  animateStamp = false,
  compact = false,
}) => {
  const station = getStationById(record.stationId);
  const landscapeMeta = LANDSCAPE_META[record.landscape];
  const skinMeta = record.skinId ? resolveSkinMeta(record.skinId, customSkins) : null;
  const thumbImage =
    skinMeta && !skinMeta.isAutoDynamic ? skinMeta.imageUrl : landscapeMeta.sceneImage;
  const themeSubtitle =
    skinMeta && !skinMeta.isAutoDynamic
      ? `${skinMeta.name} · 主题纪念票`
      : `${station.enName} · ${station.ticketGrade}`;
  const durationDisplay =
    record.durationSec < 60
      ? `+${Math.max(1, Math.round(record.durationSec))}s`
      : `+${Math.round(record.durationSec / 60)} min`;
  const dateObj = new Date(record.endedAt);
  const dateLabel = `${dateObj.getFullYear()}.${String(dateObj.getMonth() + 1).padStart(2, '0')}.${String(dateObj.getDate()).padStart(2, '0')}`;
  const timeLabel = `${String(dateObj.getHours()).padStart(2, '0')}:${String(dateObj.getMinutes()).padStart(2, '0')}`;

  return (
    <div className="vintage-ticket" style={{ width: '100%' }}>
      {/* Warm wood-and-sage vintage header band */}
      <div
        style={{
          background: '#6D5440',
          color: '#FAF4E8',
          padding: compact ? '9px 14px' : '11px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '2px solid #C89B63',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#B6C7A3',
              display: 'inline-block',
            }}
          />
          <span style={{ fontSize: '11.5px', letterSpacing: '0.12em', fontWeight: 600 }}>
            NIGHTTRAIN · 夜行慢车纪念票
          </span>
        </div>
        <span className="tabular-nums" style={{ fontSize: '11px', color: '#EEDDC4', letterSpacing: '0.06em' }}>
          NO. {record.ticketNo}
        </span>
      </div>

      {/* Main cream ticket body */}
      <div style={{ padding: compact ? '13px 15px' : '16px 18px', position: 'relative' }}>
        {/* Animated Red Wax-Seal Ink Stamp */}
        <div
          className={animateStamp ? 'anim-stamp' : ''}
          style={{
            position: 'absolute',
            top: compact ? '10px' : '13px',
            right: compact ? '12px' : '16px',
            width: compact ? '64px' : '76px',
            height: compact ? '64px' : '76px',
            borderRadius: '50%',
            border: `2.4px solid ${record.completedFull ? '#C85A42' : '#6A8B64'}`,
            color: record.completedFull ? '#C85A42' : '#6A8B64',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            transform: animateStamp ? undefined : 'rotate(-10deg)',
            opacity: 0.9,
            pointerEvents: 'none',
            background: 'rgba(252, 247, 236, 0.72)',
          }}
        >
          <div
            style={{
              width: '86%',
              height: '86%',
              borderRadius: '50%',
              border: '1px dashed currentColor',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
            }}
          >
            <span style={{ fontSize: '8.5px', letterSpacing: '0.08em', fontWeight: 700 }}>
              {record.completedFull ? 'ARRIVED' : 'KEPT KM'}
            </span>
            <span className="font-storybook-serif" style={{ fontSize: compact ? '11.5px' : '13px', fontWeight: 700, lineHeight: 1.15 }}>
              {record.completedFull ? '准点抵达' : '里程留存'}
            </span>
            <span className="tabular-nums" style={{ fontSize: '8.5px', opacity: 0.85 }}>
              +{record.distanceKm}KM
            </span>
          </div>
        </div>

        {/* Mini Watercolor Thumbnail + Station Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingRight: '74px' }}>
          <img
            src={thumbImage}
            alt={record.stationName}
            style={{
              width: compact ? '52px' : '60px',
              height: compact ? '40px' : '46px',
              borderRadius: '10px',
              objectFit: 'cover',
              border: '1.5px solid rgba(142, 95, 61, 0.32)',
              flexShrink: 0,
            }}
          />
          <div>
            <div style={{ fontSize: '10.5px', color: '#7A6E5E', letterSpacing: '0.07em' }}>
              {themeSubtitle}
            </div>
            <div
              className="font-storybook-serif"
              style={{ fontSize: compact ? '19px' : '22px', fontWeight: 700, color: '#2C303D', lineHeight: 1.2 }}
            >
              驶向 · {record.stationName}
            </div>
          </div>
        </div>

        {/* Metrics row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '8px',
            marginTop: '13px',
            padding: '9px 11px',
            borderRadius: '12px',
            background: 'rgba(142, 95, 61, 0.07)',
            border: '1px solid rgba(142, 95, 61, 0.14)',
          }}
        >
          <div>
            <div style={{ fontSize: '10.5px', color: '#7A6E5E' }}>本次专注</div>
            <div className="tabular-nums" style={{ fontSize: '15.5px', fontWeight: 700, color: '#2C303D' }}>
              {durationDisplay}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '10.5px', color: '#7A6E5E' }}>行驶里程</div>
            <div className="tabular-nums" style={{ fontSize: '15.5px', fontWeight: 700, color: '#C85A42' }}>
              {record.distanceKm} km
            </div>
          </div>
          <div>
            <div style={{ fontSize: '10.5px', color: '#7A6E5E' }}>抵达时刻</div>
            <div className="tabular-nums" style={{ fontSize: '13.5px', fontWeight: 600, color: '#2C303D', marginTop: '2px' }}>
              {timeLabel}
            </div>
          </div>
        </div>

        {!compact && (
          <div style={{ marginTop: '11px', fontSize: '12.5px', color: '#5A5349', fontStyle: 'italic' }}>
            “{record.note.trim() || station.stampQuote}”
          </div>
        )}
      </div>

      <div className="vintage-ticket-divider" />

      {/* Ticket Stub Footer */}
      <div
        style={{
          padding: compact ? '9px 14px' : '10px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          fontSize: '11.5px',
          color: '#766B5D',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span className="tabular-nums">{dateLabel}</span>
          {tag && (
            <span
              style={{
                padding: '2px 8px',
                borderRadius: '999px',
                background: `${tag.color}26`,
                color: '#2C303D',
                border: `1px solid ${tag.color}72`,
                fontWeight: 600,
                fontSize: '11px',
              }}
            >
              # {tag.name}
            </span>
          )}
          {record.microGoal && (
            <span style={{ color: '#4B4843', maxWidth: '185px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              · {record.microGoal}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: '1.5px', alignItems: 'center', opacity: 0.4, flexShrink: 0 }}>
          {[2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1].map((w, i) => (
            <span key={i} style={{ width: `${w}px`, height: '13px', background: '#4B3C2E', display: 'inline-block' }} />
          ))}
        </div>
      </div>
    </div>
  );
};
