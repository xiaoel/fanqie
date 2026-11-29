import React, { useState } from 'react';
import { RotateCcw, TicketCheck, Tag as TagIcon, PenLine, Coffee } from 'lucide-react';
import { CustomSkin, FocusSessionRecord, FocusTag } from '../types';
import { VintageTicketCard } from '../components/VintageTicketCard';

interface ArrivalStampSheetProps {
  draftRecord: FocusSessionRecord;
  tags: FocusTag[];
  customSkins?: CustomSkin[];
  nextBreakMinutes: number;
  nextIsLongBreak: boolean;
  onSaveAndReturn: (finalRecord: FocusSessionRecord) => void;
  onSaveAndStartBreak: (finalRecord: FocusSessionRecord) => void;
  onSaveAndRideAgain: (finalRecord: FocusSessionRecord) => void;
}

export const ArrivalStampSheet: React.FC<ArrivalStampSheetProps> = ({
  draftRecord,
  tags,
  customSkins = [],
  nextBreakMinutes,
  nextIsLongBreak,
  onSaveAndReturn,
  onSaveAndStartBreak,
  onSaveAndRideAgain,
}) => {
  const [tagId, setTagId] = useState<string | null>(draftRecord.tagId);
  const [note, setNote] = useState<string>(draftRecord.note);

  const liveRecord: FocusSessionRecord = {
    ...draftRecord,
    tagId,
    note,
  };

  const activeTag = tags.find((t) => t.id === tagId) ?? null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        background: 'rgba(54, 40, 28, 0.36)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      {/* Single-Layer Warm Watercolor Paper Bottom Sheet (Zero Nested Modals - AC-02) */}
      <div
        className="paper-sheet-card anim-sheet-up"
        style={{
          width: '100%',
          maxWidth: '540px',
          padding: '18px 20px 22px',
          margin: 'auto 0 0',
          background: 'var(--paper-card)',
          boxShadow: '0 22px 54px rgba(54, 38, 22, 0.28)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: '38px',
              height: '4px',
              borderRadius: '999px',
              background: 'var(--paper-border)',
              margin: '0 auto 9px',
            }}
          />
          <div style={{ fontSize: '11.5px', color: 'var(--wax-red)', fontWeight: 700, letterSpacing: '0.1em' }}>
            ARRIVAL & STAMP · 抵达纪念盖章
          </div>
          <h2 className="font-storybook-serif" style={{ margin: '3px 0 0', fontSize: '20px' }}>
            {draftRecord.completedFull ? '辛苦了，欢迎抵达这一站' : '已为你妥善收存本次行驶里程'}
          </h2>
        </div>

        {/* Collectible Paper Ticket with Animated Ink Stamp */}
        <VintageTicketCard record={liveRecord} tag={activeTag} customSkins={customSkins} animateStamp={true} />

        {/* Optional Wrapping Tag Selector */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: 'var(--ink-secondary)', marginBottom: '7px' }}>
            <TagIcon size={13} />
            <span>可选补填 / 修改科目标签</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
            <button
              type="button"
              className={`paper-whisper-chip ${tagId === null ? 'active' : ''}`}
              onClick={() => setTagId(null)}
            >
              不设标签
            </button>
            {tags.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`paper-whisper-chip ${tagId === t.id ? 'active' : ''}`}
                onClick={() => setTagId(t.id)}
              >
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: t.color }} />
                {t.name}
              </button>
            ))}
          </div>
        </div>

        {/* Optional One-Line Micro Reflection */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '9px 13px',
            borderRadius: '13px',
            background: 'var(--paper-subtle)',
            border: '1px solid var(--paper-border)',
          }}
        >
          <PenLine size={15} style={{ color: 'var(--ink-muted)', flexShrink: 0 }} />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="记一句微复盘（留空也可直接收好车票）"
            maxLength={64}
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: 'var(--ink-primary)',
              fontSize: '13.5px',
            }}
          />
        </div>

        {/* Single-Step Action Footer (AC-02 + Classic Pomodoro Tea Break) */}
        <div className="arrival-action-footer">
          <button
            type="button"
            className="storybook-pill-secondary"
            style={{ padding: '11px 12px', fontSize: '13px' }}
            onClick={() => onSaveAndReturn(liveRecord)}
          >
            <TicketCheck size={15} />
            <span>收好车票返回</span>
          </button>

          <button
            type="button"
            className="storybook-pill-primary arrival-break-btn"
            style={{ padding: '11px 14px', fontSize: '14px' }}
            onClick={() => onSaveAndStartBreak(liveRecord)}
          >
            <Coffee size={15} />
            <span>
              停靠站台 · {nextIsLongBreak ? `长休 ${nextBreakMinutes}m` : `休息 ${nextBreakMinutes}m`}
            </span>
          </button>

          <button
            type="button"
            className="storybook-pill-secondary"
            style={{ padding: '11px 12px', fontSize: '13px' }}
            onClick={() => onSaveAndRideAgain(liveRecord)}
          >
            <RotateCcw size={14} />
            <span>再来一班</span>
          </button>
        </div>
      </div>
    </div>
  );
};
