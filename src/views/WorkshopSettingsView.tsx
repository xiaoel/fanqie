import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Play,
  Square,
  Moon,
  Sun,
  Lamp,
  Plus,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  Users,
  ShieldCheck,
  Coffee,
  RefreshCw,
  Heart,
} from 'lucide-react';
import { AppSettings, FocusSessionRecord, SoundMix } from '../types';
import { audioEngine } from '../utils/audioEngine';
import { SupportTipModal } from '../components/SupportTipModal';

interface WorkshopSettingsViewProps {
  settings: AppSettings;
  records: FocusSessionRecord[];
  onBackToDesk: () => void;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onImportData: (records: FocusSessionRecord[], importedSettings?: Partial<AppSettings>) => void;
  onResetSampleData: () => void;
  onClearAllRecords: () => void;
}

const TAG_SWATCHES = ['#C88442', '#6E9168', '#688FA8', '#C99846', '#C85A42', '#9A7AA0'];

export const WorkshopSettingsView: React.FC<WorkshopSettingsViewProps> = ({
  settings,
  records,
  onBackToDesk,
  onUpdateSettings,
  onImportData,
  onResetSampleData,
  onClearAllRecords,
}) => {
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState(TAG_SWATCHES[0]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      audioEngine.stop();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (previewPlaying) {
      if (settings.librarySilent) {
        audioEngine.enforceSilent();
        setPreviewPlaying(false);
      } else {
        audioEngine.update(settings.soundMix, false);
      }
    }
  }, [previewPlaying, settings.soundMix, settings.librarySilent]);

  const showToast = (msg: string) => {
    setStatusNotice(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setStatusNotice(null);
      toastTimerRef.current = null;
    }, 3400);
  };

  const toggleSoundPreview = () => {
    if (settings.librarySilent) {
      showToast('已开启「图书馆绝对静音」，请先关闭总开关再试听声景。');
      return;
    }
    if (previewPlaying) {
      audioEngine.stop();
      setPreviewPlaying(false);
    } else {
      audioEngine.start(settings.soundMix, false);
      setPreviewPlaying(true);
    }
  };

  const handleMixChange = (key: keyof SoundMix, val: number) => {
    onUpdateSettings((prev) => ({
      ...prev,
      soundMix: { ...prev.soundMix, [key]: val },
    }));
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTagName.trim();
    if (!trimmed) return;
    if (settings.tags.some((t) => t.name === trimmed)) {
      showToast('已存在同名科目标签。');
      return;
    }
    onUpdateSettings((prev) => ({
      ...prev,
      tags: [...prev.tags, { id: `tag-${Date.now()}`, name: trimmed, color: newTagColor }],
    }));
    setNewTagName('');
    showToast(`已新增科目标签「${trimmed}」`);
  };

  const handleDeleteTag = (id: string) => {
    onUpdateSettings((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t.id !== id),
    }));
  };

  const handleExportJson = () => {
    const payload = {
      app: 'NightTrain',
      version: 2,
      exportedAt: new Date().toISOString(),
      settings,
      records,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nighttrain-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`已导出 ${records.length} 条车票记录与车厢配置。`);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          records?: FocusSessionRecord[];
          settings?: Partial<AppSettings>;
        };
        if (!Array.isArray(parsed.records)) {
          showToast('备份文件格式不对，请换一个正确的备份文件试试。');
          return;
        }
        onImportData(parsed.records, parsed.settings);
        showToast(`已成功恢复 ${parsed.records.length} 条历史车票数据！`);
      } catch {
        showToast('读取失败，请确认选择的是夜行慢车导出的备份文件。');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="anim-sheet-up"
      style={{
        minHeight: '100vh',
        background: 'var(--paper-cream)',
        padding: '18px 18px 44px',
      }}
    >
      <div style={{ maxWidth: '880px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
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
              <span>返回窗边书桌</span>
            </button>
            <div>
              <div style={{ fontSize: '11.5px', color: 'var(--wood-brown)', fontWeight: 600, letterSpacing: '0.06em' }}>
                轻声混音与车厢偏好
              </div>
              <h1 className="font-storybook-serif" style={{ margin: '1px 0 0', fontSize: '22px' }}>
                定制你的夜行慢车
              </h1>
            </div>
          </div>
        </header>

        {statusNotice && (
          <div
            className="paper-sheet-card"
            style={{
              padding: '10px 14px',
              borderColor: 'var(--sage-deep)',
              background: 'var(--sage-soft)',
              color: 'var(--ink-primary)',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            {statusNotice}
          </div>
        )}

        {/* 1. Soundscape Mixer & Library Silent Mode */}
        <section className="paper-sheet-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {settings.librarySilent ? (
                <VolumeX size={18} style={{ color: 'var(--sage-deep)' }} />
              ) : (
                <Volume2 size={18} style={{ color: 'var(--wood-brown)' }} />
              )}
              <div>
                <div className="font-storybook-serif" style={{ fontSize: '16px', fontWeight: 700 }}>
                  轻声混音 & 图书馆防社死
                </div>
                <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
                  本机自然合成轻声，柔和耐听，不必担心外放尴尬
                </div>
              </div>
            </div>

            <button type="button" className="storybook-pill-secondary" style={{ padding: '7px 14px', fontSize: '12.5px' }} onClick={toggleSoundPreview}>
              {previewPlaying ? <Square size={13} /> : <Play size={13} />}
              <span>{previewPlaying ? '停止试听' : '试听混音'}</span>
            </button>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: '14px',
              background: settings.librarySilent ? 'var(--sage-soft)' : 'var(--paper-subtle)',
              border: `1.2px solid ${settings.librarySilent ? 'var(--sage-deep)' : 'var(--paper-border)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '14px' }}>
                <ShieldCheck size={16} style={{ color: 'var(--sage-deep)' }} />
                <span>图书馆绝对静音总开关</span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                开启后强制归零所有白噪音与到站铃声，到点改用屏幕柔和暖光呼吸 3 次提醒
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.librarySilent}
              className={`paper-switch ${settings.librarySilent ? 'on' : ''}`}
              onClick={() => onUpdateSettings((prev) => ({ ...prev, librarySilent: !prev.librarySilent }))}
            >
              <span className="paper-switch-knob" />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gap: '13px',
              opacity: settings.librarySilent ? 0.42 : 1,
              pointerEvents: settings.librarySilent ? 'none' : 'auto',
            }}
          >
            {[
              { key: 'rails' as const, label: '铁轨节奏', desc: '低频柔和铁轨枕木律动' },
              { key: 'rain' as const, label: '雨打车窗', desc: '细密窗前夜雨，伴随窗面轻轻落雨' },
              { key: 'fireplace' as const, label: '温暖壁炉', desc: '暖炉微响与柔和木柴噼啪声' },
            ].map((item) => (
              <div key={item.key}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                  <span>
                    <strong>{item.label}</strong>
                    <span style={{ color: 'var(--ink-muted)', marginLeft: '8px', fontSize: '12px' }}>{item.desc}</span>
                  </span>
                  <span className="tabular-nums" style={{ color: 'var(--wood-brown)', fontWeight: 600 }}>
                    {Math.round(settings.soundMix[item.key] * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  className="paper-slider"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.soundMix[item.key]}
                  onChange={(e) => handleMixChange(item.key, parseFloat(e.target.value))}
                />
              </div>
            ))}
          </div>
        </section>

        {/* 2. Classic Pomodoro Cycle & Station Tea Break */}
        <section className="paper-sheet-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Coffee size={18} style={{ color: 'var(--sage-deep)' }} />
            <div>
              <div className="font-storybook-serif" style={{ fontSize: '16px', fontWeight: 700 }}>
                经典番茄循环与休息
              </div>
              <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
                到站后进入站台茶歇，每满 4 轮完整专注自动升级为站台长休，劳逸结合更稳健
              </div>
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: '14px',
              background: settings.pomodoroAutoCycle ? 'var(--sage-soft)' : 'var(--paper-subtle)',
              border: `1.2px solid ${settings.pomodoroAutoCycle ? 'var(--sage-deep)' : 'var(--paper-border)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '14px' }}>
                <RefreshCw size={15} style={{ color: 'var(--sage-deep)' }} />
                <span>自动番茄循环</span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--ink-secondary)', marginTop: '2px' }}>
                茶歇倒计时满站后，5 秒温柔倒数并自动发车下一轮专注（随时可点取消）
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.pomodoroAutoCycle}
              className={`paper-switch ${settings.pomodoroAutoCycle ? 'on' : ''}`}
              onClick={() =>
                onUpdateSettings((prev) => ({ ...prev, pomodoroAutoCycle: !prev.pomodoroAutoCycle }))
              }
            >
              <span className="paper-switch-knob" />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 500 }}>站台茶歇短休时长</div>
              <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
                常规每轮专注结束后的短暂喝水、远眺休息时间
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              {[5, 10].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  className={`paper-whisper-chip tabular-nums ${settings.shortBreakMinutes === mins ? 'active' : ''}`}
                  onClick={() => onUpdateSettings((prev) => ({ ...prev, shortBreakMinutes: mins }))}
                >
                  {mins} 分钟
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              paddingTop: '12px',
              borderTop: '1px dashed var(--paper-border)',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: '14px', fontWeight: 500 }}>每 4 轮站台长休时长</div>
              <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
                当日每完成第 4、8、12… 轮完整专注时自动切换为大休息
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              {[15, 20, 30].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  className={`paper-whisper-chip tabular-nums ${settings.longBreakMinutes === mins ? 'active' : ''}`}
                  onClick={() => onUpdateSettings((prev) => ({ ...prev, longBreakMinutes: mins }))}
                >
                  {mins} 分钟
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Calico Conductor Cat Personality (using real /art/cat_calm.jpg & /art/cat_spicy.jpg portraits!) */}
        <section className="paper-sheet-card" style={{ padding: '18px' }}>
          <div className="font-storybook-serif" style={{ fontSize: '16px', fontWeight: 700, marginBottom: '4px' }}>
            列车长三花猫性格切换
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', marginBottom: '13px' }}>
            随时自由切换安静治愈或毒舌督促，绝不锁死、绝不惩罚清零
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
            {[
              {
                id: 'calm' as const,
                img: '/art/cat_calm.jpg',
                title: '安静治愈系',
                badge: '温柔低打扰',
                desc: '趴在窗台陪你喝茶看月色，专注时不打扰，到站送上温暖鼓励。',
                sample: '“茶还温着，窗外风很轻，我们慢慢往前开就好。”',
              },
              {
                id: 'spicy' as const,
                img: '/art/cat_spicy.jpg',
                title: '毒舌督促系',
                badge: '专治摸鱼拖延',
                desc: '检测到切出页面摸鱼超过 30 秒缓冲时，立刻指着你弹出幽默毒舌吐槽！',
                sample: '“喂！车都快开进雪山隧道了，快把魂收回来干活！”',
              },
            ].map((opt) => {
              const active = settings.catPersonality === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings((prev) => ({ ...prev, catPersonality: opt.id }))}
                  style={{
                    textAlign: 'left',
                    padding: '13px',
                    borderRadius: '16px',
                    border: `1.8px solid ${active ? 'var(--sage-deep)' : 'var(--paper-border)'}`,
                    background: active ? 'var(--sage-soft)' : 'var(--paper-subtle)',
                    color: 'var(--ink-primary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <img
                    src={opt.img}
                    alt={opt.title}
                    style={{
                      width: '74px',
                      height: '74px',
                      borderRadius: '14px',
                      objectFit: 'cover',
                      border: '1.5px solid var(--paper-border)',
                      flexShrink: 0,
                    }}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '14.5px' }}>{opt.title}</strong>
                      <span
                        style={{
                          fontSize: '10.5px',
                          padding: '1px 7px',
                          borderRadius: '999px',
                          background: 'var(--paper-card)',
                          color: 'var(--ink-secondary)',
                          border: '1px solid var(--paper-border)',
                        }}
                      >
                        {opt.badge}
                      </span>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-secondary)', marginTop: '4px', lineHeight: 1.45 }}>
                      {opt.desc}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--wood-brown)', marginTop: '5px', fontStyle: 'italic' }}>
                      {opt.sample}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Ambience, Eye-Care Filter & Demo Speed */}
        <section className="paper-sheet-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="font-storybook-serif" style={{ fontSize: '16px', fontWeight: 700 }}>
            纸感护眼与车厢偏好
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {settings.theme === 'paper' ? <Sun size={17} style={{ color: 'var(--amber-warm)' }} /> : <Moon size={17} style={{ color: 'var(--wood-brown)' }} />}
              <div>
                <div style={{ fontSize: '14px', fontWeight: 500 }}>奶油纸感 / 深夜微光护眼滤镜</div>
                <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
                  微光模式以低饱和暖纸滤镜柔和调暗画面，完整保留水彩绘本温度
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className={`paper-whisper-chip ${settings.theme === 'paper' ? 'active' : ''}`}
                onClick={() => onUpdateSettings((prev) => ({ ...prev, theme: 'paper' }))}
              >
                奶油暖纸
              </button>
              <button
                type="button"
                className={`paper-whisper-chip ${settings.theme === 'night' ? 'active' : ''}`}
                onClick={() => onUpdateSettings((prev) => ({ ...prev, theme: 'night' }))}
              >
                深夜微光
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingTop: '12px', borderTop: '1px dashed var(--paper-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Lamp size={17} style={{ color: 'var(--amber-warm)' }} />
              <div>
                <div style={{ fontSize: '14px', fontWeight: 500 }}>同车厢邻座暖黄台灯微光</div>
                <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
                  专注时窗角柔和提示邻座同频亮灯，无聊天框、零社交压迫
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showCompanionLamps}
              className={`paper-switch ${settings.showCompanionLamps ? 'on' : ''}`}
              onClick={() => onUpdateSettings((prev) => ({ ...prev, showCompanionLamps: !prev.showCompanionLamps }))}
            >
              <span className="paper-switch-knob" />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingTop: '12px', borderTop: '1px dashed var(--paper-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Users size={17} style={{ color: 'var(--sage-deep)' }} />
              <div>
                <div style={{ fontSize: '14px', fontWeight: 500 }}>顶部显示同车厢在线旅伴微标</div>
                <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
                  喜欢彻底独处时，可随时隐藏右上角在线人数
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showOnlineCount}
              className={`paper-switch ${settings.showOnlineCount ? 'on' : ''}`}
              onClick={() => onUpdateSettings((prev) => ({ ...prev, showOnlineCount: !prev.showOnlineCount }))}
            >
              <span className="paper-switch-knob" />
            </button>
          </div>
        </section>

        {/* 4. Custom Subject Tags Manager */}
        <section className="paper-sheet-card" style={{ padding: '18px' }}>
          <div className="font-storybook-serif" style={{ fontSize: '16px', fontWeight: 700, marginBottom: '4px' }}>
            自定义科目标签
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', marginBottom: '12px' }}>
            随时增删你的专注方向（发车时也可跳过不选）
          </div>

          <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap', marginBottom: '12px' }}>
            {settings.tags.map((tag) => (
              <div key={tag.id} className="paper-whisper-chip" style={{ cursor: 'default' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: tag.color }} />
                <span>{tag.name}</span>
                {settings.tags.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteTag(tag.id)}
                    aria-label={`删除标签 ${tag.name}`}
                    style={{ border: 'none', background: 'transparent', color: 'var(--ink-muted)', cursor: 'pointer', padding: '1px', display: 'inline-flex' }}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleAddTag} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="新增标签名（如：雅思口语、播客剪辑）"
              maxLength={14}
              style={{
                flex: '1 1 200px',
                padding: '8px 12px',
                borderRadius: '12px',
                border: '1.2px solid var(--paper-border)',
                background: 'var(--paper-cream)',
                color: 'var(--ink-primary)',
                fontSize: '13px',
                outline: 'none',
              }}
            />
            <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
              {TAG_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewTagColor(c)}
                  aria-label={`选择颜色 ${c}`}
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: c,
                    border: newTagColor === c ? '2px solid var(--ink-primary)' : '2px solid transparent',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                />
              ))}
            </div>
            <button type="submit" className="storybook-pill-secondary" style={{ padding: '7px 14px', fontSize: '12.5px' }}>
              <Plus size={14} />
              <span>添加标签</span>
            </button>
          </form>
        </section>

        {/* 5. Backup, Import & Reset */}
        <section className="paper-sheet-card" style={{ padding: '18px' }}>
          <div className="font-storybook-serif" style={{ fontSize: '16px', fontWeight: 700, marginBottom: '4px' }}>
            手账记录备份与恢复
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', marginBottom: '13px' }}>
            所有车票均保存在本机（当前 <strong className="tabular-nums">{records.length}</strong> 条记录），可随时导出备份或导入恢复。
          </div>

          <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImportFile} style={{ display: 'none' }} />

          <div style={{ display: 'flex', gap: '9px', flexWrap: 'wrap' }}>
            <button type="button" className="storybook-pill-secondary" style={{ padding: '8px 14px', fontSize: '13px' }} onClick={handleExportJson}>
              <Download size={14} />
              <span>导出旅程备份</span>
            </button>

            <button type="button" className="storybook-pill-secondary" style={{ padding: '8px 14px', fontSize: '13px' }} onClick={() => fileInputRef.current?.click()}>
              <Upload size={14} />
              <span>导入备份恢复</span>
            </button>

            <button
              type="button"
              className="storybook-pill-secondary"
              style={{ padding: '8px 14px', fontSize: '13px' }}
              onClick={() => {
                onResetSampleData();
                showToast('已加载示例手账，可前往手账足迹预览完整图表与车票效果。');
              }}
            >
              <RotateCcw size={14} />
              <span>体验示例手账</span>
            </button>

            {confirmClear ? (
              <div style={{ display: 'inline-flex', gap: '6px' }}>
                <button
                  type="button"
                  className="storybook-pill-secondary"
                  style={{ padding: '8px 14px', fontSize: '13px', borderColor: 'var(--wax-red)', color: 'var(--wax-red)' }}
                  onClick={() => {
                    onClearAllRecords();
                    setConfirmClear(false);
                    showToast('已清空所有历史车票记录。');
                  }}
                >
                  确认清空全部
                </button>
                <button type="button" className="storybook-pill-secondary" style={{ padding: '8px 12px', fontSize: '13px' }} onClick={() => setConfirmClear(false)}>
                  取消
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="storybook-pill-secondary"
                style={{ padding: '8px 14px', fontSize: '13px', color: 'var(--wax-red)' }}
                onClick={() => setConfirmClear(true)}
              >
                <Trash2 size={14} />
                <span>清空历史数据</span>
              </button>
            )}
          </div>
        </section>

        {/* 6. About & Voluntary Tea Support */}
        <section
          className="paper-sheet-card"
          style={{
            padding: '18px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '18px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
              <Coffee size={17} style={{ color: 'var(--wax-red)' }} />
              <span className="font-storybook-serif" style={{ fontSize: '16px', fontWeight: 700 }}>
                关于与赞赏 · 请夜行慢车喝杯热茶
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
              《夜行慢车》坚持零广告、不打扰、不内卷的陪伴初衷，所有核心专注功能与皮肤均可通过攒小鱼干免费解锁使用。如果这段窗边旅程曾帮你安静做完一件事，欢迎随喜请作者喝杯热茶，支持后续持续打磨更多温柔窗景。
            </p>
            <div style={{ paddingTop: '2px' }}>
              <button
                type="button"
                className="storybook-pill-secondary"
                style={{ padding: '8px 15px', fontSize: '13px', borderColor: 'rgba(142, 95, 61, 0.45)' }}
                onClick={() => setShowSupportModal(true)}
              >
                <Heart size={13.5} style={{ color: 'var(--wax-red)' }} />
                <span>打开赞赏二维码</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSupportModal(true)}
            title="点击放大查看微信赞赏二维码"
            aria-label="点击放大查看微信赞赏二维码"
            style={{
              padding: '7px',
              borderRadius: '14px',
              border: '1.5px solid var(--paper-border)',
              background: '#fff',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-soft)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '5px',
              flexShrink: 0,
            }}
          >
            <img
              src="/art/support_qr.jpg"
              alt="微信赞赏二维码缩略图"
              draggable={false}
              style={{
                width: '96px',
                height: 'auto',
                objectFit: 'contain',
                borderRadius: '8px',
                display: 'block',
                background: '#fff',
              }}
            />
            <span style={{ fontSize: '10.5px', color: 'var(--ink-muted)' }}>点按放大扫码</span>
          </button>
        </section>
      </div>

      {showSupportModal && <SupportTipModal onClose={() => setShowSupportModal(false)} />}
    </div>
  );
};
