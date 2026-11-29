import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  Trash2,
  Check,
  X,
  Clock,
  Route,
  Ticket,
  Calendar,
} from 'lucide-react';
import { CustomSkin, FocusSessionRecord, FocusTag } from '../types';
import { formatMinutesHuman, STATIONS } from '../data/stations';
import { RailwayAtlasMap } from '../components/RailwayAtlasMap';
import { PixelHeatmap } from '../components/PixelHeatmap';
import { SharePosterCard } from '../components/SharePosterCard';
import { VintageTicketCard } from '../components/VintageTicketCard';

interface AtlasInsightsViewProps {
  records: FocusSessionRecord[];
  tags: FocusTag[];
  activeSkinId: string;
  customSkins?: CustomSkin[];
  onBackToDesk: () => void;
  onUpdateRecord: (id: string, patch: Partial<Pick<FocusSessionRecord, 'tagId' | 'note'>>) => void;
  onDeleteRecord: (id: string) => void;
}

type PeriodFilter = 'all' | 'week' | 'month' | 'today';

export const AtlasInsightsView: React.FC<AtlasInsightsViewProps> = ({
  records,
  tags,
  activeSkinId,
  customSkins = [],
  onBackToDesk,
  onUpdateRecord,
  onDeleteRecord,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTagId, setEditTagId] = useState<string | null>(null);
  const [editNote, setEditNote] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredRecords = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const dayMs = 86400000;

    return records.filter((r) => {
      const t = new Date(r.endedAt).getTime();
      if (period === 'today') return t >= startOfToday;
      if (period === 'week') return t >= startOfToday - 6 * dayMs;
      if (period === 'month') return t >= startOfToday - 29 * dayMs;
      return true;
    });
  }, [records, period]);

  const totalSec = filteredRecords.reduce((s, r) => s + r.durationSec, 0);
  const totalKm = Math.round(filteredRecords.reduce((s, r) => s + r.distanceKm, 0) * 10) / 10;
  const unlockedStations = new Set(records.map((r) => r.stationId)).size;

  const tagDistribution = useMemo(() => {
    const buckets = new Map<string, { id: string; name: string; color: string; seconds: number; count: number }>();
    filteredRecords.forEach((r) => {
      const matched = r.tagId ? tags.find((t) => t.id === r.tagId) : null;
      const key = matched ? matched.id : '__none__';
      const cur = buckets.get(key) ?? {
        id: key,
        name: matched ? matched.name : '自由漫游（未分类）',
        color: matched ? matched.color : '#9A9285',
        seconds: 0,
        count: 0,
      };
      cur.seconds += r.durationSec;
      cur.count += 1;
      buckets.set(key, cur);
    });
    return Array.from(buckets.values()).sort((a, b) => b.seconds - a.seconds);
  }, [filteredRecords, tags]);

  const donutSlices = useMemo(() => {
    if (totalSec <= 0) return [];
    const r = 56;
    const circumference = 2 * Math.PI * r;
    let offset = 0;
    return tagDistribution.map((item) => {
      const ratio = item.seconds / totalSec;
      const length = ratio * circumference;
      const slice = {
        ...item,
        dashArray: `${Math.max(0, length - 2)} ${circumference}`,
        dashOffset: -offset,
        percent: Math.round(ratio * 100),
      };
      offset += length;
      return slice;
    });
  }, [tagDistribution, totalSec]);

  const startEdit = (rec: FocusSessionRecord) => {
    setEditingId(rec.id);
    setEditTagId(rec.tagId);
    setEditNote(rec.note);
    setConfirmDeleteId(null);
  };

  const commitEdit = (id: string) => {
    onUpdateRecord(id, { tagId: editTagId, note: editNote });
    setEditingId(null);
  };

  const periodTabs: Array<{ id: PeriodFilter; label: string }> = [
    { id: 'all', label: '全部旅程' },
    { id: 'month', label: '近 30 天' },
    { id: 'week', label: '近 7 天' },
    { id: 'today', label: '今日' },
  ];

  return (
    <div
      className="anim-sheet-up"
      style={{
        minHeight: '100vh',
        background: 'var(--paper-cream)',
        padding: '18px 18px 44px',
      }}
    >
      <div style={{ maxWidth: '1040px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* Top Sketchbook Navigation Bar */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            paddingBottom: '10px',
            borderBottom: '1.5px dashed var(--paper-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button type="button" className="storybook-pill-secondary" style={{ padding: '7px 14px', fontSize: '13px' }} onClick={onBackToDesk}>
              <ArrowLeft size={15} />
              <span>合上手账 · 返回书桌</span>
            </button>
            <div>
              <div style={{ fontSize: '11.5px', color: 'var(--wood-brown)', fontWeight: 600, letterSpacing: '0.06em' }}>
                手账足迹与复盘簿
              </div>
              <h1 className="font-storybook-serif" style={{ margin: '1px 0 0', fontSize: '22px' }}>
                夜行慢车里程手账
              </h1>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {periodTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`paper-whisper-chip ${period === tab.id ? 'active' : ''}`}
                onClick={() => setPeriod(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </header>

        {/* Key Metric Summary */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
          }}
        >
          <div className="paper-sheet-card" style={{ padding: '15px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--ink-muted)' }}>
              <Clock size={14} style={{ color: 'var(--sage-deep)' }} />
              <span>统计周期专注总时长</span>
            </div>
            <div className="tabular-nums" style={{ fontSize: '25px', fontWeight: 700, marginTop: '5px' }}>
              {formatMinutesHuman(totalSec)}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
              共完成 {filteredRecords.length} 班专注列车
            </div>
          </div>

          <div className="paper-sheet-card" style={{ padding: '15px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--ink-muted)' }}>
              <Route size={14} style={{ color: 'var(--wax-red)' }} />
              <span>累计驶行里程</span>
            </div>
            <div className="tabular-nums" style={{ fontSize: '25px', fontWeight: 700, marginTop: '5px', color: 'var(--wax-red)' }}>
              {totalKm} <span style={{ fontSize: '14px', fontWeight: 500 }}>km</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
              每一公里均永久留存
            </div>
          </div>

          <div className="paper-sheet-card" style={{ padding: '15px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--ink-muted)' }}>
              <Ticket size={14} style={{ color: 'var(--wood-brown)' }} />
              <span>车站图鉴点亮</span>
            </div>
            <div className="tabular-nums" style={{ fontSize: '25px', fontWeight: 700, marginTop: '5px' }}>
              {unlockedStations}{' '}
              <span style={{ fontSize: '14px', color: 'var(--ink-muted)', fontWeight: 500 }}>/ {STATIONS.length}</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
              {unlockedStations === STATIONS.length ? '全线水彩车站已点亮！' : '拖长单程解锁沿途新地貌'}
            </div>
          </div>
        </div>

        {/* 1. Watercolor Railway Atlas Map (/art/atlas_map.jpg + interactive vector route) */}
        <RailwayAtlasMap records={records} />

        {/* 2. Pixel Heatmap */}
        <PixelHeatmap records={records} />

        {/* 3. Subject Distribution & Xiaohongshu 3:4 Share Poster */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '16px',
            alignItems: 'start',
          }}
        >
          <div className="paper-sheet-card" style={{ padding: '18px' }}>
            <div style={{ fontSize: '11.5px', color: 'var(--wood-brown)', fontWeight: 600, letterSpacing: '0.06em' }}>
              科目分布统计
            </div>
            <div className="font-storybook-serif" style={{ fontSize: '16px', fontWeight: 700, marginTop: '2px', marginBottom: '16px' }}>
              时间流向环图与占比
            </div>

            {filteredRecords.length === 0 ? (
              <div style={{ padding: '32px 12px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '13.5px' }}>
                该统计周期暂无车票记录，回书桌发一班慢车吧。
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                  <svg width="152" height="152" viewBox="0 0 152 152">
                    <circle cx="76" cy="76" r="56" fill="none" stroke="var(--paper-subtle)" strokeWidth="18" />
                    {donutSlices.map((s) => (
                      <circle
                        key={s.id}
                        cx="76"
                        cy="76"
                        r="56"
                        fill="none"
                        stroke={s.color}
                        strokeWidth="18"
                        strokeDasharray={s.dashArray}
                        strokeDashoffset={s.dashOffset}
                        transform="rotate(-90 76 76)"
                      />
                    ))}
                  </svg>
                  <div style={{ position: 'absolute', textAlign: 'center', pointerEvents: 'none' }}>
                    <div style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>总计</div>
                    <div className="tabular-nums" style={{ fontSize: '16px', fontWeight: 700 }}>
                      {formatMinutesHuman(totalSec)}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {donutSlices.map((s) => (
                    <div key={s.id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                          <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: s.color }} />
                          <span>{s.name}</span>
                        </span>
                        <span className="tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                          {formatMinutesHuman(s.seconds)} ({s.percent}%)
                        </span>
                      </div>
                      <div style={{ height: '7px', borderRadius: '999px', background: 'var(--paper-subtle)', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${Math.max(4, s.percent)}%`, borderRadius: '999px', background: s.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <SharePosterCard
            records={records}
            tags={tags}
            activeSkinId={activeSkinId}
            customSkins={customSkins}
          />
        </div>

        {/* 4. Historical Ticket Collection Archive (AC-08: Post-edit tags/notes & delete dirty records) */}
        <section className="paper-sheet-card" style={{ padding: '18px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              marginBottom: '14px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: '11.5px', color: 'var(--wood-brown)', fontWeight: 600, letterSpacing: '0.06em' }}>
                车票收藏册 · 点按可补写复盘
              </div>
              <div className="font-storybook-serif" style={{ fontSize: '16px', fontWeight: 700, marginTop: '2px' }}>
                历史车票记录（支持随时修改标签、补写复盘与删除误记）
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: 'var(--ink-muted)' }}>
              <Calendar size={14} />
              <span className="tabular-nums">共 {filteredRecords.length} 张</span>
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div style={{ padding: '28px 12px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: '13.5px' }}>
              {records.length === 0
                ? '尚无车票收藏，回书桌开启第一班慢车吧。'
                : '当前统计周期暂无车票记录，可切换「全部旅程」查看全部收藏。'}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
              {filteredRecords.map((rec) => {
                const tag = rec.tagId ? tags.find((t) => t.id === rec.tagId) ?? null : null;
                const isEditing = editingId === rec.id;
                const isConfirmDel = confirmDeleteId === rec.id;

                return (
                  <div
                    key={rec.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      padding: '12px',
                      borderRadius: '18px',
                      background: 'var(--paper-subtle)',
                      border: '1px solid var(--paper-border)',
                    }}
                  >
                    <VintageTicketCard record={rec} tag={tag} customSkins={customSkins} compact={true} />

                    {!isEditing && rec.note.trim() && (
                      <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', padding: '2px 4px' }}>
                        复盘：{rec.note}
                      </div>
                    )}

                    {isEditing ? (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                          padding: '10px',
                          borderRadius: '12px',
                          background: 'var(--paper-card)',
                          border: '1.2px solid var(--paper-border-strong)',
                        }}
                      >
                        <div style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>修改科目标签</div>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className={`paper-whisper-chip ${editTagId === null ? 'active' : ''}`}
                            style={{ padding: '3px 9px', fontSize: '11.5px' }}
                            onClick={() => setEditTagId(null)}
                          >
                            无标签
                          </button>
                          {tags.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              className={`paper-whisper-chip ${editTagId === t.id ? 'active' : ''}`}
                              style={{ padding: '3px 9px', fontSize: '11.5px' }}
                              onClick={() => setEditTagId(t.id)}
                            >
                              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: t.color }} />
                              {t.name}
                            </button>
                          ))}
                        </div>

                        <input
                          type="text"
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="补记或修改一句复盘笔记…"
                          maxLength={64}
                          style={{
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: '10px',
                            border: '1px solid var(--paper-border)',
                            background: 'var(--paper-cream)',
                            color: 'var(--ink-primary)',
                            fontSize: '12.5px',
                            outline: 'none',
                          }}
                        />

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                          <button
                            type="button"
                            className="paper-whisper-chip"
                            onClick={() => setEditingId(null)}
                          >
                            <X size={13} /> 取消
                          </button>
                          <button
                            type="button"
                            className="storybook-pill-primary"
                            style={{ padding: '5px 12px', fontSize: '12px' }}
                            onClick={() => commitEdit(rec.id)}
                          >
                            <Check size={13} /> 保存修改
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                        <button
                          type="button"
                          className="paper-whisper-chip"
                          style={{ padding: '4px 10px', fontSize: '11.5px' }}
                          onClick={() => startEdit(rec)}
                        >
                          <Edit3 size={12} />
                          <span>改标签 / 补记</span>
                        </button>

                        {isConfirmDel ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <button
                              type="button"
                              className="paper-whisper-chip"
                              style={{ padding: '4px 10px', fontSize: '11.5px', borderColor: 'var(--wax-red)', color: 'var(--wax-red)' }}
                              onClick={() => {
                                onDeleteRecord(rec.id);
                                setConfirmDeleteId(null);
                              }}
                            >
                              确认删除
                            </button>
                            <button
                              type="button"
                              className="paper-whisper-chip"
                              style={{ padding: '4px 8px', fontSize: '11.5px' }}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              取消
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="paper-whisper-chip"
                            style={{ padding: '4px 10px', fontSize: '11.5px', color: 'var(--ink-muted)' }}
                            onClick={() => setConfirmDeleteId(rec.id)}
                          >
                            <Trash2 size={12} />
                            <span>删除</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
