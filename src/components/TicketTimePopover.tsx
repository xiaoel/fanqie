import React from 'react';
import { X, Sparkles, Tag as TagIcon, TrainFront, RefreshCw } from 'lucide-react';
import { FocusTag, TimerMode } from '../types';
import { getStationByMinutes, LANDSCAPE_META } from '../data/stations';

interface TicketTimePopoverProps {
  mode: TimerMode;
  minutes: number;
  selectedTagId: string | null;
  microGoal: string;
  tags: FocusTag[];
  activeSkinName?: string;
  activeSkinStation?: string;
  isAutoDynamicSkin?: boolean;
  pomodoroAutoCycle: boolean;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  todayCompletedPomodoroCount: number;
  onTogglePomodoroAutoCycle: () => void;
  onChangeMode: (mode: TimerMode) => void;
  onChangeMinutes: (mins: number) => void;
  onSelectTag: (tagId: string | null) => void;
  onChangeMicroGoal: (goal: string) => void;
  onClose: () => void;
  onDepartNow: () => void;
}

const QUICK_STOPS = [15, 25, 45, 60, 90, 120];

export const TicketTimePopover: React.FC<TicketTimePopoverProps> = ({
  mode,
  minutes,
  selectedTagId,
  microGoal,
  tags,
  activeSkinName,
  activeSkinStation,
  isAutoDynamicSkin = true,
  pomodoroAutoCycle,
  shortBreakMinutes,
  longBreakMinutes,
  todayCompletedPomodoroCount,
  onTogglePomodoroAutoCycle,
  onChangeMode,
  onChangeMinutes,
  onSelectTag,
  onChangeMicroGoal,
  onClose,
  onDepartNow,
}) => {
  const effectiveMins = mode === 'micro' ? 5 : minutes;
  const station = getStationByMinutes(effectiveMins);
  const landscapeMeta = LANDSCAPE_META[station.landscape];
  const cycleDotCount =
    todayCompletedPomodoroCount === 0
      ? 0
      : todayCompletedPomodoroCount % 4 === 0
        ? 4
        : todayCompletedPomodoroCount % 4;

  const modeOptions: Array<{ id: TimerMode; label: string; hint: string }> = [
    { id: 'countdown', label: '倒计时', hint: '定时抵达' },
    { id: 'countup', label: '正计时', hint: '盲盒探索' },
    { id: 'micro', label: '微启动', hint: '先坐5m' },
  ];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 55,
        background: 'rgba(54, 42, 30, 0.22)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Translucent warm paper ticket card anchored at bottom so user sees the 4 window scenes crossfade live behind it! */}
      <div
        className="paper-sheet-card anim-sheet-up"
        style={{
          width: '100%',
          maxWidth: '520px',
          padding: '18px 20px 20px',
          background: 'rgba(252, 248, 238, 0.96)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          border: '1.6px solid rgba(142, 95, 61, 0.34)',
          boxShadow: '0 18px 42px rgba(56, 40, 24, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                width: '11px',
                height: '11px',
                borderRadius: '50%',
                background: 'var(--wax-red)',
                boxShadow: '0 0 0 3px var(--wax-red-soft)',
              }}
            />
            <span className="font-storybook-serif" style={{ fontSize: '16.5px', fontWeight: 700 }}>
              车票调时与目标纸签
            </span>
          </div>
          <button
            type="button"
            className="paper-whisper-chip"
            style={{ padding: '4px 9px' }}
            onClick={onClose}
            aria-label="关闭车票调时"
          >
            <X size={14} />
            <span>收起</span>
          </button>
        </div>

        {/* Mode Switch */}
        <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
          {modeOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`paper-whisper-chip ${mode === opt.id ? 'active' : ''}`}
              style={{ padding: '6px 12px' }}
              onClick={() => onChangeMode(opt.id)}
            >
              <span>{opt.label}</span>
              <span style={{ opacity: 0.72, fontSize: '11px' }}>· {opt.hint}</span>
            </button>
          ))}
        </div>

        {/* Duration Slider (Live cross-fades the background watercolor scene!) */}
        {mode === 'countdown' ? (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '14px',
              background: 'var(--paper-subtle)',
              border: '1px solid var(--paper-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <div>
                <span className="font-hand-clock" style={{ fontSize: '26px', fontWeight: 700, color: 'var(--ink-primary)' }}>
                  {minutes} 分钟
                </span>
                <span style={{ fontSize: '12.5px', color: 'var(--wood-brown)', marginLeft: '10px', fontWeight: 600 }}>
                  {isAutoDynamicSkin
                    ? `${landscapeMeta.label} · 驶向 ${station.name}`
                    : `${activeSkinName ?? landscapeMeta.label} · 停靠 ${activeSkinStation ?? station.name}`}
                </span>
              </div>
              <span className="tabular-nums" style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                约 {Math.round(minutes * station.kmPerMinute)} km
              </span>
            </div>

            <input
              type="range"
              className="paper-slider"
              min={5}
              max={120}
              step={1}
              value={minutes}
              onChange={(e) => onChangeMinutes(parseInt(e.target.value, 10))}
              aria-label="调节专注时长"
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
              {QUICK_STOPS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`paper-whisper-chip tabular-nums ${minutes === s ? 'active' : ''}`}
                  style={{ padding: '3px 10px', fontSize: '11.5px' }}
                  onClick={() => onChangeMinutes(s)}
                >
                  {s}m
                </button>
              ))}
            </div>

            <div style={{ fontSize: '11.5px', color: 'var(--ink-secondary)' }}>
              {isAutoDynamicSkin
                ? '拖动滑块可实时预览窗外风景：星夜近郊(5-25m) → 月夜麦田(26-55m) → 雪山隧道(56-85m) → 海上日出(86-120m)'
                : `当前停靠主题站「${activeSkinStation ?? station.name}」，本次专注同样会累积约 ${Math.round(minutes * station.kmPerMinute)} km 铁路里程。`}
            </div>
          </div>
        ) : (
          <div
            style={{
              padding: '11px 14px',
              borderRadius: '14px',
              background: 'var(--paper-subtle)',
              border: '1px solid var(--paper-border)',
              fontSize: '13px',
              color: 'var(--ink-secondary)',
            }}
          >
            {mode === 'countup'
              ? '正计时盲盒模式：无预设倒计时压力，下车时按实际专注时长自动点亮对应车站。'
              : '破冰微启动：先安心坐 5 分钟驶离站台，到点不断电，可顺滑延时或转正计时继续。'}
          </div>
        )}

        {/* Subject Tags (Optional, wraps cleanly) */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: 'var(--ink-muted)', marginBottom: '6px' }}>
            <TagIcon size={13} />
            <span>科目标签（可选跳过）</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            <button
              type="button"
              className={`paper-whisper-chip ${selectedTagId === null ? 'active' : ''}`}
              onClick={() => onSelectTag(null)}
            >
              跳过标签
            </button>
            {tags.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`paper-whisper-chip ${selectedTagId === t.id ? 'active' : ''}`}
                onClick={() => onSelectTag(selectedTagId === t.id ? null : t.id)}
              >
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: t.color }} />
                {t.name}
              </button>
            ))}
          </div>
        </div>

        {/* Optional Micro-Goal */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 12px',
            borderRadius: '12px',
            background: 'var(--paper-subtle)',
            border: '1px solid var(--paper-border)',
          }}
        >
          <Sparkles size={14} style={{ color: 'var(--amber-warm)', flexShrink: 0 }} />
          <input
            type="text"
            value={microGoal}
            onChange={(e) => onChangeMicroGoal(e.target.value)}
            placeholder="可选微目标：本轮只推进这一小块…"
            maxLength={48}
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: 'var(--ink-primary)',
              fontSize: '13px',
            }}
          />
        </div>

        {/* Classic Pomodoro Auto-Cycle Strip */}
        <div
          style={{
            padding: '9px 12px',
            borderRadius: '13px',
            background: pomodoroAutoCycle ? 'var(--sage-soft)' : 'var(--paper-subtle)',
            border: `1.2px solid ${pomodoroAutoCycle ? 'var(--sage-deep)' : 'var(--paper-border)'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-primary)' }}>
              经典番茄循环
            </span>
            <button
              type="button"
              className={`paper-whisper-chip ${pomodoroAutoCycle ? 'active' : ''}`}
              style={{ padding: '3px 10px', fontSize: '11.5px' }}
              onClick={onTogglePomodoroAutoCycle}
            >
              <RefreshCw size={11} />
              <span>到点休后自动发车：{pomodoroAutoCycle ? '开' : '关'}</span>
            </button>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11.5px',
              color: 'var(--ink-secondary)',
            }}
            title={`今日已完成 ${todayCompletedPomodoroCount} 轮完整专注 · 短休 ${shortBreakMinutes}m / 每4轮长休 ${longBreakMinutes}m`}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }} aria-label={`当前第 ${cycleDotCount} / 4 轮`}>
              {[0, 1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  style={{
                    width: '7px',
                    height: '7px',
                    borderRadius: '50%',
                    background: idx < cycleDotCount ? 'var(--sage-deep)' : 'transparent',
                    border: `1.4px solid ${idx < cycleDotCount ? 'var(--sage-deep)' : 'var(--ink-muted)'}`,
                  }}
                />
              ))}
            </span>
            <span className="tabular-nums">· 每4轮享{longBreakMinutes}m长休</span>
          </div>
        </div>

        {/* Action Row */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button type="button" className="storybook-pill-secondary" onClick={onClose}>
            保存收好
          </button>
          <button
            type="button"
            className="storybook-pill-primary"
            onClick={() => {
              onClose();
              onDepartNow();
            }}
          >
            <TrainFront size={15} />
            <span>直接发车</span>
          </button>
        </div>
      </div>
    </div>
  );
};
