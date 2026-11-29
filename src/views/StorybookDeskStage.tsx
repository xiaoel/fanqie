import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Lock,
  Unlock,
  Monitor,
  Minimize2,
  Maximize2,
  Pin,
  Cat,
  Plus,
  Compass,
  TicketCheck,
  LogOut,
  Gauge,
  Moon,
  Sun,
  Users,
  ShieldAlert,
  SlidersHorizontal,
  Ticket,
  Sparkles,
  Palette,
  Coffee,
  SkipForward,
  RotateCcw,
} from 'lucide-react';
import {
  ActiveTripState,
  AppSettings,
  BreakSessionState,
  LandscapeId,
  SoundMix,
  TimerMode,
} from '../types';
import {
  estimateDistanceKm,
  formatClockMMSS,
  formatMinutesHuman,
  getStationById,
  getStationByMinutes,
  LANDSCAPE_META,
} from '../data/stations';
import { resolveSkinMeta } from '../data/skins';
import { audioEngine } from '../utils/audioEngine';
import {
  enterMiniCompanionWindow,
  getWindowAlwaysOnTop,
  isDesktopRuntime,
  restoreFullDeskWindow,
  setWindowAlwaysOnTop,
  startWindowDrag,
  WindowDimensions,
} from '../utils/desktopWindow';
import { TicketTimePopover } from '../components/TicketTimePopover';

interface StorybookDeskStageProps {
  todaySeconds: number;
  todayTripsCount: number;
  todayCompletedPomodoroCount: number;
  onlineCount: number;
  settings: AppSettings;
  mode: TimerMode;
  minutes: number;
  selectedTagId: string | null;
  microGoal: string;
  activeTrip: ActiveTripState | null;
  activeBreak: BreakSessionState | null;
  deskToast: string | null;
  onChangeMode: (mode: TimerMode) => void;
  onChangeMinutes: (mins: number) => void;
  onSelectTag: (tagId: string | null) => void;
  onChangeMicroGoal: (goal: string) => void;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onDepart: () => void;
  onUpdateTrip: (updater: (prev: ActiveTripState) => ActiveTripState) => void;
  onFinishTrip: (finalElapsedSec: number, completedFull: boolean) => void;
  onUpdateBreak: (updater: (prev: BreakSessionState) => BreakSessionState) => void;
  onFinishFocusToBreak: (finalElapsedSec: number, completedFull: boolean) => void;
  onCompleteBreakStartNext: () => void;
  onCancelBreak: () => void;
  onOpenMarket: () => void;
  onOpenAtlas: () => void;
  onOpenWorkshop: () => void;
}

const SCENE_IDS: LandscapeId[] = ['suburb', 'wheatfield', 'snowtunnel', 'sea_sunrise'];

const CALM_CAT_LINES = [
  '茶还温着，窗外风很轻，我们慢慢往前开就好。',
  '不用紧盯秒针，手头这一小段写完就很棒。',
  '呼噜呼噜……我就在窗台陪你，车厢暖灯一直亮着。',
  '累了就看看窗外的月色，列车从不催你赶路。',
];

const SPICY_CAT_LINES = [
  '手机扣好！别以为本列车长没看见你手在蠢蠢欲动。',
  '茶已沏好，这页没写完之前不许偷偷刷短视频！',
  '哼，刚才专注的样子还挺像回事，继续保持别掉链子。',
  '摸鱼警报待命中——再坚持一会儿就能进站盖章啦！',
];

const SPICY_AWAY_LINES = [
  '喂！切出去超过 30 秒了！车都快开进雪山隧道了，快把魂收回来！',
  '抓到啦！刚出去摸鱼了吧？念在里程没清空，快回来继续干活！',
  '本列车长记性好着呢：再乱跑，下一站的日出可不等你哦~',
];

const TEA_BREAK_CALM_LINES = [
  '刚泡好的温热焙茶，站起身伸个懒腰、看看窗外远处的树梢吧。',
  '辛苦完成一程啦，闭眼深呼吸三下，让肩膀和眼睛都松一口气。',
  '茶歇时间不用看屏幕，喝两口温水，列车会在站台静静等你。',
];

const TEA_BREAK_SPICY_LINES = [
  '这轮表现不错！赏你站台茶歇，快去喝水活动脖子，别瘫着刷手机！',
  '本列车长批准你歇一会儿，等发车哨一响，可要准时回到书桌前哦~',
  '四轮大休才是最爽的！趁现在把眼睛从屏幕移开，充好电再战！',
];

export const StorybookDeskStage: React.FC<StorybookDeskStageProps> = ({
  todaySeconds,
  todayTripsCount,
  todayCompletedPomodoroCount,
  onlineCount,
  settings,
  mode,
  minutes,
  selectedTagId,
  microGoal,
  activeTrip,
  activeBreak,
  deskToast,
  onChangeMode,
  onChangeMinutes,
  onSelectTag,
  onChangeMicroGoal,
  onUpdateSettings,
  onDepart,
  onUpdateTrip,
  onFinishTrip,
  onUpdateBreak,
  onFinishFocusToBreak,
  onCompleteBreakStartNext,
  onCancelBreak,
  onOpenMarket,
  onOpenAtlas,
  onOpenWorkshop,
}) => {
  const isFocusing = activeTrip !== null;
  const isBreaking = activeBreak !== null;

  // Focus & Break telemetry state
  const [elapsedSec, setElapsedSec] = useState<number>(activeTrip?.accumulatedSec ?? 0);
  const [breakElapsedSec, setBreakElapsedSec] = useState<number>(activeBreak?.accumulatedSec ?? 0);
  const [autoDepartSec, setAutoDepartSec] = useState<number | null>(null);
  const [showExactClock, setShowExactClock] = useState(false);
  const [standByMode, setStandByMode] = useState(false);
  const [touchLocked, setTouchLocked] = useState(false);
  const [lockShake, setLockShake] = useState(false);
  const [controlsDimmed, setControlsDimmed] = useState(false);
  const [silentFlashKey, setSilentFlashKey] = useState(0);

  // Interactive popovers on desk
  const [showTicketSheet, setShowTicketSheet] = useState(false);
  const [showQuickSound, setShowQuickSound] = useState(false);

  // Desktop Mini Companion Window & Always-on-Top state
  const [isMiniMode, setIsMiniMode] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [webPinHint, setWebPinHint] = useState<string | null>(null);
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 420 && window.innerHeight <= 320 : false
  );
  const savedSizeRef = useRef<WindowDimensions | null>(null);
  const wasPinnedBeforeMiniRef = useRef<boolean>(false);
  const webPinHintTimerRef = useRef<number | null>(null);

  // Calico cat speech bubble & away buffer
  const [catBubble, setCatBubble] = useState<{ text: string; spicyAlert?: boolean } | null>(null);
  const [awayBanner, setAwayBanner] = useState<{ type: 'grace' | 'over30'; awaySec: number } | null>(null);
  const [burnInShift, setBurnInShift] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Cleanly managed refs
  const hiddenSinceRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const catBubbleTimerRef = useRef<number | null>(null);
  const awayBannerTimerRef = useRef<number | null>(null);
  const lockShakeTimerRef = useRef<number | null>(null);
  const arrivalTriggeredRef = useRef<boolean>(activeTrip?.overtimePrompted ?? false);
  const breakNotifiedRef = useRef<boolean>(activeBreak?.completedNotified ?? false);
  const autoDepartTimerRef = useRef<number | null>(null);
  const autoDepartFiredRef = useRef<boolean>(false);

  const showCatBubble = useCallback((text: string, spicyAlert = false, durationMs = 6500) => {
    setCatBubble({ text, spicyAlert });
    if (catBubbleTimerRef.current !== null) {
      window.clearTimeout(catBubbleTimerRef.current);
    }
    if (durationMs > 0) {
      catBubbleTimerRef.current = window.setTimeout(() => {
        setCatBubble(null);
        catBubbleTimerRef.current = null;
      }, durationMs);
    }
  }, []);

  // Unmount cleanup
  useEffect(() => {
    return () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      if (catBubbleTimerRef.current !== null) window.clearTimeout(catBubbleTimerRef.current);
      if (awayBannerTimerRef.current !== null) window.clearTimeout(awayBannerTimerRef.current);
      if (lockShakeTimerRef.current !== null) window.clearTimeout(lockShakeTimerRef.current);
      if (webPinHintTimerRef.current !== null) window.clearTimeout(webPinHintTimerRef.current);
      if (autoDepartTimerRef.current !== null) window.clearInterval(autoDepartTimerRef.current);
      audioEngine.stop();
    };
  }, []);

  // Sync initial Tauri always-on-top status & listen for manual compact resize
  useEffect(() => {
    let mounted = true;
    getWindowAlwaysOnTop().then((pinned) => {
      if (mounted) setIsPinned(pinned);
    });
    const onResize = () => {
      setIsCompactViewport(window.innerWidth <= 420 && window.innerHeight <= 320);
    };
    window.addEventListener('resize', onResize);
    return () => {
      mounted = false;
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Compute real-time elapsed seconds using absolute wall-clock timestamps (AC-07)
  const computeCurrentElapsed = useCallback(
    (t: ActiveTripState, speed: 1 | 60): number => {
      if (t.paused || t.lastResumedAtMs === null) {
        return t.accumulatedSec;
      }
      const deltaRealSec = Math.max(0, (Date.now() - t.lastResumedAtMs) / 1000);
      return t.accumulatedSec + deltaRealSec * speed;
    },
    []
  );

  const computeBreakElapsed = useCallback(
    (b: BreakSessionState, speed: 1 | 60): number => {
      if (b.paused || b.lastResumedAtMs === null) {
        return b.accumulatedSec;
      }
      const deltaRealSec = Math.max(0, (Date.now() - b.lastResumedAtMs) / 1000);
      return b.accumulatedSec + deltaRealSec * speed;
    },
    []
  );

  // Sync audio playback during active focus
  useEffect(() => {
    if (activeTrip && !activeTrip.paused) {
      audioEngine.start(settings.soundMix, settings.librarySilent);
    } else {
      audioEngine.stop();
    }
  }, [activeTrip?.id, activeTrip?.paused]);

  useEffect(() => {
    if (activeTrip && !activeTrip.paused) {
      audioEngine.update(settings.soundMix, settings.librarySilent);
    } else if (settings.librarySilent) {
      audioEngine.enforceSilent();
    }
  }, [activeTrip, settings.soundMix, settings.librarySilent]);

  // Reset UI states cleanly when trip starts/ends
  useEffect(() => {
    if (activeTrip) {
      setShowTicketSheet(false);
      setElapsedSec(activeTrip.accumulatedSec);
      arrivalTriggeredRef.current = activeTrip.overtimePrompted;
      showCatBubble(
        settings.catPersonality === 'spicy'
          ? '检票完毕！手机扣桌面上，咱准点发车干正事。'
          : '列车平稳驶离站台，桌边热茶刚沏好，安心开始吧。',
        false,
        5500
      );
    } else {
      setStandByMode(false);
      setTouchLocked(false);
      setControlsDimmed(false);
      setAwayBanner(null);
      setShowQuickSound(false);
      setShowExactClock(false);
    }
  }, [activeTrip?.id]);

  useEffect(() => {
    if (activeTrip) {
      arrivalTriggeredRef.current = activeTrip.overtimePrompted;
    }
  }, [activeTrip?.overtimePrompted, activeTrip?.plannedSec, activeTrip?.switchedToCountup]);

  // Main Focus Timer Loop
  useEffect(() => {
    if (!activeTrip) return;

    const tick = () => {
      const cur = computeCurrentElapsed(activeTrip, settings.demoSpeed);
      setElapsedSec(cur);

      const isCountdownActive = activeTrip.plannedSec > 0 && !activeTrip.switchedToCountup;
      if (isCountdownActive && cur >= activeTrip.plannedSec && !arrivalTriggeredRef.current) {
        arrivalTriggeredRef.current = true;
        onUpdateTrip((prev) => ({ ...prev, overtimePrompted: true }));

        if (settings.librarySilent) {
          setSilentFlashKey((k) => k + 1);
        } else {
          audioEngine.playGentleArrivalBell();
        }

        showCatBubble(
          settings.catPersonality === 'spicy'
            ? '到站啦！要趁热打铁延时 10 分钟，还是体面下车领车票？'
            : '列车已抵达预定站台，若正在心流中，可以继续延时哦。',
          false,
          9000
        );
      }
    };

    tick();
    const interval = window.setInterval(tick, settings.demoSpeed === 60 ? 150 : 500);
    return () => window.clearInterval(interval);
  }, [
    activeTrip,
    settings.demoSpeed,
    settings.librarySilent,
    settings.catPersonality,
    computeCurrentElapsed,
    onUpdateTrip,
    showCatBubble,
  ]);

  // Reset tea-break UI cleanly when break session starts/ends
  useEffect(() => {
    if (activeBreak) {
      setShowTicketSheet(false);
      setShowQuickSound(false);
      setStandByMode(false);
      setTouchLocked(false);
      setBreakElapsedSec(activeBreak.accumulatedSec);
      breakNotifiedRef.current = activeBreak.completedNotified;
      autoDepartFiredRef.current = false;
      setAutoDepartSec(null);
      const pool = settings.catPersonality === 'spicy' ? TEA_BREAK_SPICY_LINES : TEA_BREAK_CALM_LINES;
      showCatBubble(
        activeBreak.kind === 'long'
          ? `已完成第 ${activeBreak.completedCycleIndex} 轮，解锁 ${Math.round(activeBreak.plannedSec / 60)} 分钟站台长休！起身活动一下吧。`
          : pool[Math.floor(Math.random() * pool.length)],
        false,
        6800
      );
    } else {
      setBreakElapsedSec(0);
      setAutoDepartSec(null);
      breakNotifiedRef.current = false;
      autoDepartFiredRef.current = false;
      if (autoDepartTimerRef.current !== null) {
        window.clearInterval(autoDepartTimerRef.current);
        autoDepartTimerRef.current = null;
      }
    }
  }, [activeBreak?.id]);

  // Station Tea Break Timer Loop (supports 1x/60x demo speed & refresh recovery)
  useEffect(() => {
    if (!activeBreak) return;

    const tickBreak = () => {
      const cur = computeBreakElapsed(activeBreak, settings.demoSpeed);
      setBreakElapsedSec(cur);

      if (cur >= activeBreak.plannedSec && !breakNotifiedRef.current) {
        breakNotifiedRef.current = true;
        onUpdateBreak((prev) => ({ ...prev, completedNotified: true }));

        if (settings.librarySilent) {
          setSilentFlashKey((k) => k + 1);
        } else {
          audioEngine.playGentleArrivalBell();
        }

        showCatBubble(
          settings.pomodoroAutoCycle
            ? `休息满站啦！5 秒后将自动开启下一轮 ${activeBreak.nextFocusMinutes}m，也可随时点取消。`
            : '茶歇时间到啦，喝完最后一口热茶就准备发车下一轮吧。',
          false,
          7200
        );
      }
    };

    tickBreak();
    const interval = window.setInterval(tickBreak, settings.demoSpeed === 60 ? 150 : 500);
    return () => window.clearInterval(interval);
  }, [
    activeBreak,
    settings.demoSpeed,
    settings.librarySilent,
    settings.pomodoroAutoCycle,
    computeBreakElapsed,
    onUpdateBreak,
    showCatBubble,
  ]);

  const breakRemainingSec = activeBreak ? Math.max(0, activeBreak.plannedSec - breakElapsedSec) : 0;
  const isBreakDone = activeBreak !== null && breakElapsedSec >= activeBreak.plannedSec;
  const breakProgress =
    activeBreak && activeBreak.plannedSec > 0
      ? Math.min(1, breakElapsedSec / activeBreak.plannedSec)
      : 0;

  // Gentle 5-second auto-depart buffer when break completes and pomodoroAutoCycle is ON
  useEffect(() => {
    if (autoDepartTimerRef.current !== null) {
      window.clearInterval(autoDepartTimerRef.current);
      autoDepartTimerRef.current = null;
    }

    if (!activeBreak || !isBreakDone || !settings.pomodoroAutoCycle) {
      setAutoDepartSec(null);
      autoDepartFiredRef.current = false;
      return;
    }

    let remaining = 5;
    setAutoDepartSec(remaining);
    autoDepartFiredRef.current = false;

    autoDepartTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (autoDepartTimerRef.current !== null) {
          window.clearInterval(autoDepartTimerRef.current);
          autoDepartTimerRef.current = null;
        }
        setAutoDepartSec(0);
        if (!autoDepartFiredRef.current) {
          autoDepartFiredRef.current = true;
          onCompleteBreakStartNext();
        }
      } else {
        setAutoDepartSec(remaining);
      }
    }, 1000);

    return () => {
      if (autoDepartTimerRef.current !== null) {
        window.clearInterval(autoDepartTimerRef.current);
        autoDepartTimerRef.current = null;
      }
    };
  }, [activeBreak?.id, isBreakDone, settings.pomodoroAutoCycle, onCompleteBreakStartNext]);

  // AC-06: 30-second away grace buffer + Spicy Cat nudge
  useEffect(() => {
    if (!activeTrip) return;

    const handleVisibility = () => {
      if (document.hidden) {
        if (!activeTrip.paused) {
          hiddenSinceRef.current = Date.now();
        }
      } else if (hiddenSinceRef.current !== null) {
        const awaySec = Math.round((Date.now() - hiddenSinceRef.current) / 1000);
        hiddenSinceRef.current = null;
        if (awaySec <= 1) return;

        if (awaySec <= 30) {
          setAwayBanner({ type: 'grace', awaySec });
          showCatBubble(
            settings.catPersonality === 'spicy'
              ? `切出去 ${awaySec} 秒就回来了？算你识相，里程一公里没扣！`
              : `已保留 30 秒无责缓冲（离开 ${awaySec} 秒），心流未中断。`,
            false,
            5200
          );
          if (awayBannerTimerRef.current !== null) {
            window.clearTimeout(awayBannerTimerRef.current);
          }
          awayBannerTimerRef.current = window.setTimeout(() => {
            setAwayBanner(null);
            awayBannerTimerRef.current = null;
          }, 5000);
        } else {
          setAwayBanner({ type: 'over30', awaySec });
          if (settings.catPersonality === 'spicy') {
            showCatBubble(
              SPICY_AWAY_LINES[Math.floor(Math.random() * SPICY_AWAY_LINES.length)],
              true,
              9000
            );
          } else {
            showCatBubble(`刚才离开车厢 ${awaySec} 秒，里程都帮你留着呢，要继续还是就地结算？`, false, 8000);
          }
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [activeTrip, settings.catPersonality, showCatBubble]);

  // Quiet fade-out after 8 seconds idle during focus
  const resetIdleTimer = useCallback(() => {
    setControlsDimmed(false);
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    if (!activeTrip || showQuickSound || activeTrip.overtimePrompted) return;
    idleTimerRef.current = window.setTimeout(() => {
      setControlsDimmed(true);
    }, 8000);
  }, [activeTrip, showQuickSound]);

  useEffect(() => {
    if (!activeTrip) return;
    resetIdleTimer();
    const evs = ['mousemove', 'mousedown', 'touchstart', 'keydown'];
    evs.forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));
    return () => {
      evs.forEach((ev) => window.removeEventListener(ev, resetIdleTimer));
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
  }, [activeTrip, resetIdleTimer]);

  // StandBy OLED anti-burn-in micro pixel shift every 60s (AC-11)
  useEffect(() => {
    if (!standByMode) {
      setBurnInShift({ x: 0, y: 0 });
      return;
    }
    const shifts = [
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
      { x: -1, y: 1 },
      { x: -1, y: 0 },
      { x: 0, y: -1 },
    ];
    let idx = 0;
    const t = window.setInterval(() => {
      idx = (idx + 1) % shifts.length;
      setBurnInShift(shifts[idx]);
    }, 60000);
    return () => window.clearInterval(t);
  }, [standByMode]);

  // Derived scenery & station state
  const isPureCountup = activeTrip
    ? activeTrip.mode === 'countup' || activeTrip.switchedToCountup
    : mode === 'countup';

  const elapsedMins = Math.floor(elapsedSec / 60);

  const displayStation = useMemo(() => {
    if (activeTrip) {
      return isPureCountup
        ? getStationByMinutes(Math.max(5, elapsedMins))
        : getStationById(activeTrip.stationId);
    }
    if (mode === 'micro') return getStationByMinutes(5);
    if (mode === 'countup') return getStationByMinutes(35);
    return getStationByMinutes(minutes);
  }, [activeTrip, isPureCountup, elapsedMins, mode, minutes]);

  const activeLandscape: LandscapeId = activeTrip
    ? isPureCountup
      ? displayStation.landscape
      : activeTrip.landscape
    : mode === 'countup'
      ? 'wheatfield'
      : displayStation.landscape;

  const landscapeMeta = LANDSCAPE_META[activeLandscape];

  const remainingSec = activeTrip && !isPureCountup ? Math.max(0, activeTrip.plannedSec - elapsedSec) : 0;
  const progress = activeTrip
    ? isPureCountup
      ? Math.min(1, (elapsedSec % 3600) / 3600)
      : activeTrip.plannedSec > 0
        ? Math.min(1, elapsedSec / activeTrip.plannedSec)
        : 0
    : 0;

  const isOvertimeReady =
    activeTrip !== null && !isPureCountup && activeTrip.plannedSec > 0 && elapsedSec >= activeTrip.plannedSec;
  const currentKm = activeTrip ? estimateDistanceKm(elapsedSec, displayStation) : 0;
  const activeTagId = activeTrip ? activeTrip.tagId : selectedTagId;
  const activeTag = settings.tags.find((t) => t.id === activeTagId) ?? null;

  // Next station break preview during active focus (every 4th completed round = long break)
  const nextCycleIndexIfComplete = todayCompletedPomodoroCount + 1;
  const nextIsLongBreak = nextCycleIndexIfComplete > 0 && nextCycleIndexIfComplete % 4 === 0;
  const nextBreakMins = nextIsLongBreak ? settings.longBreakMinutes : settings.shortBreakMinutes;
  const breakCyclePos = activeBreak ? ((activeBreak.completedCycleIndex - 1) % 4) + 1 : 1;
  const breakPlannedMins = activeBreak ? Math.max(1, Math.round(activeBreak.plannedSec / 60)) : settings.shortBreakMinutes;

  const activeSkinMeta = useMemo(
    () => resolveSkinMeta(activeTrip?.skinId ?? settings.activeSkinId, settings.customSkins),
    [activeTrip?.skinId, settings.activeSkinId, settings.customSkins]
  );

  const effectiveStationName = activeSkinMeta.isAutoDynamic
    ? displayStation.name
    : activeSkinMeta.stationName;
  const effectiveSceneThumb = activeSkinMeta.isAutoDynamic
    ? landscapeMeta.sceneImage
    : activeSkinMeta.imageUrl;

  const resolvedParticleMode =
    activeSkinMeta.particleMode === 'auto'
      ? activeLandscape === 'suburb'
        ? 'fireflies'
        : activeLandscape === 'snowtunnel'
          ? 'snow'
          : 'steam'
      : activeSkinMeta.particleMode;

  // Guard touch-locked actions
  const guardLocked = (fn: () => void) => {
    if (touchLocked) {
      setLockShake(true);
      if (lockShakeTimerRef.current !== null) window.clearTimeout(lockShakeTimerRef.current);
      lockShakeTimerRef.current = window.setTimeout(() => {
        setLockShake(false);
        lockShakeTimerRef.current = null;
      }, 380);
      return;
    }
    fn();
  };

  const handleTogglePause = () => {
    if (!activeTrip) return;
    guardLocked(() => {
      const nowElapsed = computeCurrentElapsed(activeTrip, settings.demoSpeed);
      if (activeTrip.paused) {
        onUpdateTrip((prev) => ({
          ...prev,
          paused: false,
          accumulatedSec: nowElapsed,
          lastResumedAtMs: Date.now(),
        }));
        showCatBubble(
          settings.catPersonality === 'spicy' ? '歇够了吧？车轮转起来，继续干活！' : '列车重新启程，慢慢接上刚才的思绪。',
          false,
          4500
        );
      } else {
        onUpdateTrip((prev) => ({
          ...prev,
          paused: true,
          accumulatedSec: nowElapsed,
          lastResumedAtMs: null,
        }));
        showCatBubble('临时靠站小憩，已行里程已稳稳留存。', false, 4500);
      }
    });
  };

  const handleExtendTenMin = () => {
    if (!activeTrip) return;
    guardLocked(() => {
      const nowElapsed = computeCurrentElapsed(activeTrip, settings.demoSpeed);
      const newPlanned = Math.max(activeTrip.plannedSec, Math.floor(nowElapsed)) + 10 * 60;
      const upgraded = getStationByMinutes(Math.round(newPlanned / 60));
      arrivalTriggeredRef.current = false;
      onUpdateTrip((prev) => ({
        ...prev,
        plannedSec: newPlanned,
        stationId: upgraded.id,
        landscape: upgraded.landscape,
        overtimePrompted: false,
        extendedCount: prev.extendedCount + 1,
      }));
      showCatBubble(`已顺滑延时 +10 分钟，下一站驶向「${upgraded.name}」！`, false, 5200);
    });
  };

  const handleSwitchToCountup = () => {
    if (!activeTrip) return;
    guardLocked(() => {
      onUpdateTrip((prev) => ({
        ...prev,
        switchedToCountup: true,
        overtimePrompted: false,
      }));
      showCatBubble('已转为自由探索正计时，心流不断电。', false, 5200);
    });
  };

  const showWebHint = useCallback((msg: string) => {
    setWebPinHint(msg);
    if (webPinHintTimerRef.current !== null) {
      window.clearTimeout(webPinHintTimerRef.current);
    }
    webPinHintTimerRef.current = window.setTimeout(() => {
      setWebPinHint(null);
      webPinHintTimerRef.current = null;
    }, 2200);
  }, []);

  const handleTogglePin = useCallback(async () => {
    const next = !isPinned;
    const actual = await setWindowAlwaysOnTop(next);
    setIsPinned(actual);
    if (!isDesktopRuntime()) {
      showWebHint('网页端预览态 · 桌面软件中支持系统级窗口置顶');
    }
  }, [isPinned, showWebHint]);

  const handleEnterMini = useCallback(async () => {
    wasPinnedBeforeMiniRef.current = isPinned;
    setShowTicketSheet(false);
    setShowQuickSound(false);
    setStandByMode(false);
    await enterMiniCompanionWindow(savedSizeRef);
    setIsMiniMode(true);
    const actualPinned = await setWindowAlwaysOnTop(true);
    setIsPinned(actualPinned);
  }, [isPinned]);

  const handleExitMini = useCallback(async () => {
    setIsMiniMode(false);
    await restoreFullDeskWindow(savedSizeRef.current);
    if (!wasPinnedBeforeMiniRef.current) {
      const actualPinned = await setWindowAlwaysOnTop(false);
      setIsPinned(actualPinned);
    }
  }, []);

  const handleCycleMiniPreset = () => {
    const presets: Array<{ mode: TimerMode; mins: number }> = [
      { mode: 'countdown', mins: 15 },
      { mode: 'countdown', mins: 25 },
      { mode: 'countdown', mins: 45 },
      { mode: 'countdown', mins: 90 },
      { mode: 'micro', mins: 5 },
    ];
    const currentIdx = presets.findIndex(
      (p) => p.mode === mode && (p.mode === 'micro' || p.mins === minutes)
    );
    const next = presets[(currentIdx + 1) % presets.length];
    onChangeMode(next.mode);
    if (next.mode === 'countdown') {
      onChangeMinutes(next.mins);
    }
  };

  const handleExitAndClaim = (completedFull: boolean) => {
    if (!activeTrip) return;
    guardLocked(() => {
      const rawSec = Math.round(computeCurrentElapsed(activeTrip, settings.demoSpeed));
      const finalSec = completedFull ? Math.max(60, rawSec) : Math.max(1, rawSec);
      audioEngine.stop();
      if (isMiniMode || isCompactViewport) {
        void handleExitMini();
      }
      onFinishTrip(finalSec, completedFull);
    });
  };

  const handleFocusToBreak = () => {
    if (!activeTrip) return;
    guardLocked(() => {
      const rawSec = Math.round(computeCurrentElapsed(activeTrip, settings.demoSpeed));
      const finalSec = Math.max(60, rawSec);
      audioEngine.stop();
      setStandByMode(false);
      onFinishFocusToBreak(finalSec, true);
    });
  };

  const handleToggleBreakPause = () => {
    if (!activeBreak) return;
    const nowElapsed = computeBreakElapsed(activeBreak, settings.demoSpeed);
    if (activeBreak.paused) {
      onUpdateBreak((prev) => ({
        ...prev,
        paused: false,
        accumulatedSec: nowElapsed,
        lastResumedAtMs: Date.now(),
      }));
      showCatBubble('继续茶歇计时，慢慢喝口温水吧。', false, 4000);
    } else {
      onUpdateBreak((prev) => ({
        ...prev,
        paused: true,
        accumulatedSec: nowElapsed,
        lastResumedAtMs: null,
      }));
      showCatBubble('茶歇已暂停，随时点继续或直接发车。', false, 4000);
    }
  };

  const handleSkipOrStartNextFromBreak = () => {
    if (autoDepartTimerRef.current !== null) {
      window.clearInterval(autoDepartTimerRef.current);
      autoDepartTimerRef.current = null;
    }
    autoDepartFiredRef.current = true;
    setAutoDepartSec(null);
    onCompleteBreakStartNext();
  };

  const handleCancelBreakToStation = () => {
    if (autoDepartTimerRef.current !== null) {
      window.clearInterval(autoDepartTimerRef.current);
      autoDepartTimerRef.current = null;
    }
    setAutoDepartSec(null);
    onCancelBreak();
  };

  const handlePetCat = () => {
    if (isBreaking) {
      const teaPool = settings.catPersonality === 'spicy' ? TEA_BREAK_SPICY_LINES : TEA_BREAK_CALM_LINES;
      showCatBubble(teaPool[Math.floor(Math.random() * teaPool.length)], false, 6500);
      return;
    }
    const pool = settings.catPersonality === 'spicy' ? SPICY_CAT_LINES : CALM_CAT_LINES;
    showCatBubble(pool[Math.floor(Math.random() * pool.length)], false, 7000);
  };

  const handleSimulateAway = () => {
    setAwayBanner({ type: 'over30', awaySec: 42 });
    showCatBubble(
      SPICY_AWAY_LINES[Math.floor(Math.random() * SPICY_AWAY_LINES.length)],
      true,
      9000
    );
  };

  const handleMixChange = (key: keyof SoundMix, value: number) => {
    onUpdateSettings((prev) => ({
      ...prev,
      librarySilent: value > 0 && prev.librarySilent ? false : prev.librarySilent,
      soundMix: { ...prev.soundMix, [key]: value },
    }));
  };

  const handleToggleDemoSpeed = () => {
    if (activeTrip) {
      const nowElapsed = computeCurrentElapsed(activeTrip, settings.demoSpeed);
      onUpdateTrip((prev) => ({
        ...prev,
        accumulatedSec: nowElapsed,
        lastResumedAtMs: prev.paused ? null : Date.now(),
      }));
    }
    if (activeBreak) {
      const nowBreakElapsed = computeBreakElapsed(activeBreak, settings.demoSpeed);
      onUpdateBreak((prev) => ({
        ...prev,
        accumulatedSec: nowBreakElapsed,
        lastResumedAtMs: prev.paused ? null : Date.now(),
      }));
    }
    onUpdateSettings((prev) => ({ ...prev, demoSpeed: prev.demoSpeed === 1 ? 60 : 1 }));
  };

  // Clock headline strings
  const idleClockText =
    mode === 'countup' ? '自由探索' : mode === 'micro' ? '05:00' : `${String(minutes).padStart(2, '0')}:00`;

  const focusCalmText = isPureCountup
    ? `已静静行驶 ${Math.max(1, elapsedMins)} 分钟`
    : isOvertimeReady
      ? `已抵达 ${effectiveStationName} · 心流续航`
      : `距 ${effectiveStationName} 约 ${Math.max(1, Math.ceil(remainingSec / 60))} 分钟`;

  const focusExactText = isPureCountup
    ? formatClockMMSS(elapsedSec)
    : isOvertimeReady
      ? `+${formatClockMMSS(Math.max(0, elapsedSec - (activeTrip?.plannedSec ?? 0)))}`
      : formatClockMMSS(remainingSec);

  const isRaining = isFocusing && !activeTrip?.paused && !settings.librarySilent && settings.soundMix.rain > 0.05;
  const catPortraitSrc =
    catBubble?.spicyAlert || settings.catPersonality === 'spicy' ? '/art/cat_spicy.jpg' : '/art/cat_calm.jpg';
  const effectiveMiniMode = isMiniMode || isCompactViewport;

  /* =====================================================================
     MINI COMPANION FLOATING WINDOW (340x224 Desktop / Web Centered Card)
     ===================================================================== */
  if (effectiveMiniMode) {
    const isDesktop = isDesktopRuntime();
    const miniClockDisplay =
      isBreaking && activeBreak
        ? isBreakDone
          ? settings.pomodoroAutoCycle
            ? '休满待发'
            : '茶歇到啦'
          : formatClockMMSS(breakRemainingSec)
        : isFocusing
          ? showExactClock
            ? focusExactText
            : isPureCountup
              ? `${Math.max(1, elapsedMins)}m`
              : isOvertimeReady
                ? '已抵达'
                : `${Math.max(1, Math.ceil(remainingSec / 60))}m`
          : idleClockText;

    const miniSubtext =
      isBreaking && activeBreak
        ? isBreakDone
          ? settings.pomodoroAutoCycle
            ? `休息满站，${autoDepartSec ?? 5} 秒后自动开启下一轮 ${activeBreak.nextFocusMinutes}m…`
            : '茶歇时间到啦，准备好即可开启下一轮'
          : deskToast
            ? deskToast
            : activeBreak.paused
              ? '茶歇已暂停 · 喝口水伸个懒腰'
              : `第 ${breakCyclePos}/4 轮 · 起来喝口水、远眺放松`
        : activeSkinMeta.hasCat && catBubble?.text
          ? catBubble.text
          : isFocusing
            ? activeTrip?.microGoal?.trim() ||
              (activeTrip?.paused
                ? '临时靠站小憩，里程已留存'
                : `已行 ${currentKm} km · ${activeSkinMeta.isAutoDynamic ? landscapeMeta.label : activeSkinMeta.name.split('·')[0]}`)
            : microGoal.trim() || `${activeSkinMeta.isAutoDynamic ? landscapeMeta.label : activeSkinMeta.name.split('·')[0]} · 点击开始专注`;

    const miniPresetLabel = mode === 'micro' ? '5m' : mode === 'countup' ? '自由' : `${minutes}m`;
    const miniTopBadgeLabel =
      isBreaking && activeBreak
        ? `茶歇 · ${activeBreak.kind === 'long' ? `长休${breakPlannedMins}m` : `休${breakPlannedMins}m`}`
        : effectiveStationName;

    return (
      <div
        key={silentFlashKey > 0 ? `mini-flash-${silentFlashKey}` : 'mini-root'}
        className={`mini-companion-backdrop ${isDesktop ? 'desktop-fit' : ''} ${
          silentFlashKey > 0 ? 'anim-silent-flash' : ''
        }`}
      >
        <div className="mini-companion-card">
          {/* Background current skin artwork */}
          <img
            src={effectiveSceneThumb}
            alt={activeSkinMeta.name}
            draggable={false}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'var(--stage-filter)',
              pointerEvents: 'none',
            }}
          />

          {/* Warm watercolor readability scrim */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(250,244,232,0.88) 0%, rgba(250,244,232,0.52) 44%, rgba(44,34,24,0.16) 72%, rgba(44,32,20,0.56) 100%)',
              pointerEvents: 'none',
            }}
          />

          {/* Top Draggable Bar */}
          <div
            onMouseDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              void startWindowDrag();
            }}
            style={{
              position: 'relative',
              zIndex: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
              cursor: isDesktop ? 'grab' : 'default',
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '2px 9px',
                borderRadius: '999px',
                background: isBreaking ? 'rgba(232, 241, 224, 0.94)' : 'rgba(252, 248, 238, 0.9)',
                border: `1px solid ${isBreaking ? 'rgba(94, 117, 89, 0.45)' : 'rgba(142, 95, 61, 0.3)'}`,
                color: isBreaking ? 'var(--sage-clock)' : 'var(--ink-primary)',
                fontSize: '11px',
                fontWeight: 600,
                maxWidth: '205px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: isBreaking
                    ? 'var(--sage-deep)'
                    : isFocusing && !activeTrip?.paused
                      ? 'var(--sage-deep)'
                      : 'var(--wax-red)',
                  flexShrink: 0,
                }}
              />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{miniTopBadgeLabel}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <button
                type="button"
                className={`mini-icon-btn ${isPinned ? 'pinned' : ''}`}
                onClick={() => void handleTogglePin()}
                title={isPinned ? '取消窗口置顶' : '窗口置顶'}
                aria-label={isPinned ? '取消窗口置顶' : '窗口置顶'}
              >
                <Pin size={12} />
              </button>
              <button
                type="button"
                className="mini-icon-btn"
                onClick={() => void handleExitMini()}
                title="还原完整绘本书桌"
                aria-label="还原完整绘本书桌"
              >
                <Maximize2 size={12} />
              </button>
            </div>
          </div>

          {/* Center Handwritten Clock & One-Line Companion Whisper */}
          <div
            onMouseDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              void startWindowDrag();
            }}
            style={{
              position: 'relative',
              zIndex: 3,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              gap: '3px',
              margin: '2px 0',
              cursor: isDesktop ? 'grab' : 'default',
            }}
          >
            <button
              type="button"
              onClick={() => {
                if (isBreaking) {
                  if (activeSkinMeta.hasCat) handlePetCat();
                } else if (isFocusing) {
                  setShowExactClock((v) => !v);
                } else {
                  handleCycleMiniPreset();
                }
              }}
              className="font-hand-clock"
              style={{
                border: 'none',
                background: 'transparent',
                color: isBreaking ? 'var(--sage-clock)' : '#262936',
                fontSize:
                  (isBreaking && isBreakDone) || (isFocusing && !showExactClock && isOvertimeReady)
                    ? '26px'
                    : '38px',
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: '0.03em',
                cursor: 'pointer',
                padding: '0 6px',
                textShadow: '0 1px 10px rgba(250, 244, 232, 0.92)',
              }}
              title={
                isBreaking
                  ? '站台茶歇倒计时'
                  : isFocusing
                    ? '点击切换分钟与精确秒数'
                    : '点击循环切换预设时长'
              }
            >
              {miniClockDisplay}
            </button>

            <div
              style={{
                maxWidth: '96%',
                padding: '2px 9px',
                borderRadius: '999px',
                background: isBreaking && isBreakDone ? 'rgba(232, 241, 224, 0.95)' : 'rgba(252, 248, 238, 0.86)',
                color: isBreaking && isBreakDone ? 'var(--sage-clock)' : 'var(--ink-primary)',
                fontSize: '10.8px',
                fontWeight: isBreaking && isBreakDone ? 600 : 500,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {miniSubtext}
            </div>
          </div>

          {/* Bottom Compact Controls */}
          <div
            style={{
              position: 'relative',
              zIndex: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
            }}
          >
            {isBreaking && activeBreak ? (
              isBreakDone ? (
                <>
                  <button
                    type="button"
                    className="storybook-pill-primary"
                    style={{ padding: '5px 12px', fontSize: '11.5px' }}
                    onClick={handleSkipOrStartNextFromBreak}
                  >
                    <SkipForward size={12} />
                    <span>{settings.pomodoroAutoCycle ? '立即发车' : '开启下一轮'}</span>
                  </button>
                  <button
                    type="button"
                    className="storybook-pill-secondary"
                    style={{ padding: '5px 10px', fontSize: '11.5px' }}
                    onClick={handleCancelBreakToStation}
                  >
                    <RotateCcw size={11.5} />
                    <span>{settings.pomodoroAutoCycle ? '取消循环' : '回到站台'}</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="storybook-pill-secondary"
                    style={{ padding: '5px 9px', fontSize: '11px' }}
                    onClick={handleToggleBreakPause}
                  >
                    {activeBreak.paused ? <Play size={11.5} /> : <Pause size={11.5} />}
                    <span>{activeBreak.paused ? '继续' : '暂停'}</span>
                  </button>
                  <button
                    type="button"
                    className="storybook-pill-primary"
                    style={{ padding: '5px 10px', fontSize: '11.5px' }}
                    onClick={handleSkipOrStartNextFromBreak}
                  >
                    <SkipForward size={11.5} />
                    <span>跳休发车</span>
                  </button>
                  <button
                    type="button"
                    className="storybook-pill-secondary"
                    style={{ padding: '5px 9px', fontSize: '11px', color: 'var(--wax-red)' }}
                    onClick={handleCancelBreakToStation}
                  >
                    <span>回站台</span>
                  </button>
                </>
              )
            ) : isFocusing && activeTrip ? (
              isOvertimeReady ? (
                <>
                  <button
                    type="button"
                    className="storybook-pill-primary"
                    style={{ padding: '5px 10px', fontSize: '11.5px' }}
                    onClick={handleFocusToBreak}
                  >
                    <Coffee size={12} />
                    <span>{nextIsLongBreak ? `长休${nextBreakMins}m` : `休 ${nextBreakMins}m`}</span>
                  </button>
                  <button
                    type="button"
                    className="storybook-pill-secondary"
                    style={{ padding: '5px 9px', fontSize: '11px' }}
                    onClick={handleExtendTenMin}
                  >
                    <Plus size={11.5} />
                    <span>+10m</span>
                  </button>
                  <button
                    type="button"
                    className="storybook-pill-secondary"
                    style={{ padding: '5px 9px', fontSize: '11px' }}
                    onClick={() => handleExitAndClaim(true)}
                  >
                    <TicketCheck size={12} />
                    <span>领票</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="storybook-pill-primary"
                    style={{ padding: '5px 12px', fontSize: '12px' }}
                    onClick={handleTogglePause}
                  >
                    {activeTrip.paused ? <Play size={12} /> : <Pause size={12} />}
                    <span>{activeTrip.paused ? '继续' : '暂停'}</span>
                  </button>
                  <button
                    type="button"
                    className="storybook-pill-secondary"
                    style={{ padding: '5px 11px', fontSize: '11.5px', color: 'var(--wax-red)' }}
                    onClick={() => handleExitAndClaim(isPureCountup)}
                  >
                    <LogOut size={12} />
                    <span>结束</span>
                  </button>
                  <button
                    type="button"
                    className="mini-icon-btn"
                    onClick={() =>
                      onUpdateSettings((prev) => ({ ...prev, librarySilent: !prev.librarySilent }))
                    }
                    title={settings.librarySilent ? '解除静音' : '开启图书馆静音'}
                    aria-label={settings.librarySilent ? '解除静音' : '开启图书馆静音'}
                  >
                    {settings.librarySilent ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  </button>
                  {activeSkinMeta.hasCat && (
                    <button
                      type="button"
                      className="mini-icon-btn"
                      onClick={handlePetCat}
                      title="撸一撸猫长"
                      aria-label="撸一撸猫长"
                    >
                      <Cat size={13} />
                    </button>
                  )}
                </>
              )
            ) : (
              <>
                <button
                  type="button"
                  className="storybook-pill-primary"
                  style={{ padding: '6px 15px', fontSize: '12.5px' }}
                  onClick={onDepart}
                >
                  <span>开始专注</span>
                </button>
                <button
                  type="button"
                  className="storybook-pill-secondary tabular-nums"
                  style={{ padding: '5px 10px', fontSize: '11.5px' }}
                  onClick={handleCycleMiniPreset}
                  title="循环切换 15m / 25m / 45m / 90m / 5m"
                >
                  <span>{miniPresetLabel}</span>
                </button>
                <button
                  type="button"
                  className="mini-icon-btn"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, librarySilent: !prev.librarySilent }))
                  }
                  title={settings.librarySilent ? '解除静音' : '开启图书馆静音'}
                  aria-label={settings.librarySilent ? '解除静音' : '开启图书馆静音'}
                >
                  {settings.librarySilent ? <VolumeX size={13} /> : <Volume2 size={13} />}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Web Preview Caption & Optional Non-Blocking Pin Hint */}
        {!isDesktop && !isCompactViewport && (
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
            <div style={{ fontSize: '12px', color: 'var(--ink-secondary)' }}>
              迷你陪伴小窗预览（340×224）· 桌面端支持系统级悬浮置顶与自由拖拽
            </div>
            {webPinHint && (
              <div
                className="paper-whisper-chip anim-sheet-up"
                style={{ cursor: 'default', borderColor: 'var(--wax-red)', color: 'var(--wax-red)' }}
              >
                {webPinHint}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  /* =====================================================================
     STANDBY FULLSCREEN LANDSCAPE PAPER MODE (AC-11 OLED Anti-Burn-In)
     ===================================================================== */
  if (standByMode && activeTrip) {
    return (
      <div
        key={silentFlashKey > 0 ? `sb-flash-${silentFlashKey}` : 'sb-root'}
        className={silentFlashKey > 0 ? 'anim-silent-flash' : ''}
        style={{
          minHeight: '100vh',
          width: '100%',
          background: 'var(--paper-cream)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '22px 26px',
          gap: '18px',
        }}
      >
        <div
          style={{
            flex: 1,
            maxWidth: '1200px',
            width: '100%',
            margin: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: '26px',
            alignItems: 'center',
            transform: `translate(${burnInShift.x}px, ${burnInShift.y}px)`,
            transition: 'transform 1.2s ease',
          }}
        >
          {/* Left: Framed Watercolor Window */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '16 / 9',
              borderRadius: '22px',
              overflow: 'hidden',
              border: '2px solid var(--paper-border)',
              boxShadow: 'var(--shadow-paper)',
              filter: 'var(--stage-filter)',
            }}
          >
            <img
              src={effectiveSceneThumb}
              alt={activeSkinMeta.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </div>

          {/* Right: Calm Giant Handwritten Clock & Goal */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: 'var(--wood-brown)', letterSpacing: '0.14em', fontWeight: 600 }}>
              STANDBY · 桌面摆件模式 · {activeSkinMeta.isAutoDynamic ? landscapeMeta.label : activeSkinMeta.name}
            </div>
            <button
              type="button"
              onClick={() => setShowExactClock((v) => !v)}
              className="font-hand-clock"
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--ink-primary)',
                fontSize: 'clamp(48px, 6.2vw, 82px)',
                fontWeight: 700,
                lineHeight: 1.05,
                cursor: 'pointer',
              }}
              title="轻触切换分钟与精确秒数"
            >
              {showExactClock
                ? focusExactText
                : isPureCountup
                  ? `${Math.max(1, elapsedMins)}m`
                  : `${Math.max(1, Math.ceil(remainingSec / 60))}m`}
            </button>
            <div className="font-storybook-serif" style={{ fontSize: '18px', color: 'var(--ink-secondary)' }}>
              {activeSkinMeta.isAutoDynamic ? `驶向 · ${effectiveStationName}` : `停靠 · ${effectiveStationName}`}（已行 {currentKm} km）
            </div>
            <div
              style={{
                padding: '10px 16px',
                borderRadius: '14px',
                background: 'var(--paper-subtle)',
                border: '1px solid var(--paper-border)',
                fontSize: '13.5px',
                color: 'var(--ink-secondary)',
                maxWidth: '380px',
              }}
            >
              {activeTrip.microGoal || displayStation.stampQuote}
            </div>
          </div>
        </div>

        {/* StandBy Bottom Quiet Controls */}
        <div
          className={lockShake ? 'anim-lock-shake' : ''}
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            opacity: controlsDimmed && !isOvertimeReady ? 0.22 : 1,
            transition: 'opacity 0.6s ease',
          }}
        >
          <button
            type="button"
            className="storybook-pill-secondary"
            onClick={() => setTouchLocked((v) => !v)}
            style={{ borderColor: touchLocked ? 'var(--sage-deep)' : undefined }}
          >
            {touchLocked ? <Lock size={14} /> : <Unlock size={14} />}
            <span>{touchLocked ? '已防误触锁定' : '防误触锁'}</span>
          </button>
          <button
            type="button"
            className="storybook-pill-secondary"
            onClick={() => guardLocked(() => setStandByMode(false))}
          >
            <Minimize2 size={14} />
            <span>返回绘本书桌</span>
          </button>
          {isOvertimeReady ? (
            <>
              <button
                type="button"
                className="storybook-pill-primary"
                onClick={handleFocusToBreak}
              >
                <Coffee size={15} />
                <span>{nextIsLongBreak ? `站台长休 ${nextBreakMins}m` : `站台休 ${nextBreakMins}m`}</span>
              </button>
              <button
                type="button"
                className="storybook-pill-secondary"
                onClick={() => handleExitAndClaim(true)}
              >
                <TicketCheck size={15} />
                <span>到达下车领车票</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              className="storybook-pill-secondary"
              onClick={handleTogglePause}
            >
              {activeTrip.paused ? <Play size={14} /> : <Pause size={14} />}
              <span>{activeTrip.paused ? '继续' : '小憩'}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  /* =====================================================================
     REUSABLE SUB-ELEMENTS (Shared cleanly between Desktop Overlay & Mobile)
     ===================================================================== */
  const renderTopLeftBadge = () => (
    <button
      type="button"
      className="paper-whisper-chip"
      onClick={() => {
        if (isFocusing) {
          showCatBubble('正在赶路中，下车领完车票就能翻开手账复盘啦。', false, 4000);
        } else if (isBreaking) {
          showCatBubble('正在站台茶歇中，结束循环或回站台后就能翻开手账复盘啦。', false, 4000);
        } else {
          onOpenAtlas();
        }
      }}
      title="查看今日与全周期手账足迹"
    >
      <BookOpen size={13} style={{ color: 'var(--wood-brown)' }} />
      <span>今日已专注</span>
      <strong className="tabular-nums" style={{ color: 'var(--ink-primary)' }}>
        {formatMinutesHuman(todaySeconds)}
      </strong>
      {todayTripsCount > 0 && (
        <span className="tabular-nums" style={{ opacity: 0.72 }}>
          · {todayTripsCount}班
        </span>
      )}
    </button>
  );

  const renderTopRightChips = () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
      {settings.showOnlineCount && (
        <span className="paper-whisper-chip tabular-nums" style={{ cursor: 'default' }} title="同车厢无压伴学人数">
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--sage-deep)' }} />
          <Users size={12} />
          <span>{onlineCount} 旅伴</span>
        </span>
      )}

      <button
        type="button"
        className={`paper-whisper-chip tabular-nums ${settings.demoSpeed === 60 ? 'active' : ''}`}
        onClick={handleToggleDemoSpeed}
        title="切换 1x 实速 / 60x 演示倍速"
      >
        <Gauge size={12} />
        <span>{settings.demoSpeed === 60 ? '60x 演示' : '1x'}</span>
      </button>

      <button
        type="button"
        className="paper-whisper-chip"
        onClick={() =>
          onUpdateSettings((prev) => ({ ...prev, theme: prev.theme === 'paper' ? 'night' : 'paper' }))
        }
        title="切换奶油纸质 / 深夜微光护眼滤镜"
      >
        {settings.theme === 'paper' ? <Moon size={12} /> : <Sun size={12} />}
        <span>{settings.theme === 'paper' ? '微光' : '日间纸'}</span>
      </button>

      <button
        type="button"
        className={`paper-whisper-chip ${isPinned ? 'pinned' : ''}`}
        onClick={() => void handleTogglePin()}
        title={isPinned ? '取消窗口置顶' : '窗口置顶（Always on Top）'}
      >
        <Pin size={12} />
        <span>{isPinned ? '已置顶' : '置顶'}</span>
      </button>

      <button
        type="button"
        className="paper-whisper-chip"
        onClick={() => void handleEnterMini()}
        title="一键切换为 340×224 迷你陪伴小窗"
      >
        <Minimize2 size={12} />
        <span>小窗</span>
      </button>
    </div>
  );

  const renderClockBlock = (mobile = false) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
      {isBreaking && activeBreak ? (
        <>
          <div
            className={isBreakDone ? 'font-storybook-serif' : 'font-hand-clock'}
            style={{
              color: 'var(--sage-clock)',
              fontSize: isBreakDone
                ? mobile
                  ? '30px'
                  : 'clamp(26px, 3vw, 38px)'
                : mobile
                  ? '46px'
                  : 'clamp(38px, 4.6vw, 56px)',
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: isBreakDone ? '0.04em' : '0.04em',
            }}
          >
            {isBreakDone
              ? settings.pomodoroAutoCycle
                ? '休满待发'
                : '茶歇时间到啦'
              : formatClockMMSS(breakRemainingSec)}
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: mobile ? '12px' : '12.5px',
              color: isBreakDone ? 'var(--sage-clock)' : 'var(--ink-secondary)',
              fontWeight: isBreakDone ? 600 : 500,
              padding: isBreakDone ? '2px 11px' : 0,
              borderRadius: '999px',
              background: isBreakDone ? 'var(--sage-soft)' : 'transparent',
              textAlign: 'center',
            }}
          >
            {isBreakDone
              ? settings.pomodoroAutoCycle
                ? `休息满站，${autoDepartSec ?? 5} 秒后自动开启下一轮 ${activeBreak.nextFocusMinutes}m…`
                : `茶歇时间到啦，随时可以开启下一轮 ${activeBreak.nextFocusMinutes}m`
              : `站台茶歇中（今日第 ${breakCyclePos}/4 轮${activeBreak.kind === 'long' ? ' · 长休补给' : ''}）· 起来喝口水、远眺放松`}
          </div>

          {/* Delicate sage tea-break progress line */}
          {!isBreakDone && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: mobile ? '230px' : 'clamp(200px, 24vw, 300px)' }}>
              <div
                style={{
                  flex: 1,
                  height: '3.5px',
                  borderRadius: '999px',
                  background: 'rgba(120, 153, 113, 0.22)',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${Math.max(4, Math.round(breakProgress * 100))}%`,
                    borderRadius: '999px',
                    background: 'var(--sage-deep)',
                    transition: 'width 0.5s ease',
                  }}
                />
              </div>
              <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--sage-clock)', whiteSpace: 'nowrap', fontWeight: 600 }}>
                {activeBreak.kind === 'long' ? `长休 ${breakPlannedMins}m` : `休 ${breakPlannedMins}m`}
              </span>
            </div>
          )}
        </>
      ) : isFocusing ? (
        <>
          <button
            type="button"
            onClick={() => setShowExactClock((v) => !v)}
            className={showExactClock ? 'font-hand-clock' : 'font-storybook-serif'}
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--ink-primary)',
              fontSize: showExactClock
                ? mobile
                  ? '42px'
                  : 'clamp(36px, 4.2vw, 54px)'
                : mobile
                  ? '22px'
                  : 'clamp(20px, 2.2vw, 29px)',
              fontWeight: 700,
              lineHeight: 1.15,
              cursor: 'pointer',
              padding: '2px 8px',
            }}
            title="轻触切换精确 MM:SS / 反焦虑分钟提示"
          >
            {showExactClock ? focusExactText : focusCalmText}
          </button>

          {/* Ultra-delicate ink railway progress line */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: mobile ? '240px' : 'clamp(200px, 24vw, 310px)' }}>
            <div
              style={{
                flex: 1,
                height: '3.5px',
                borderRadius: '999px',
                background: 'rgba(112, 82, 56, 0.2)',
                position: 'relative',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${Math.max(3, Math.round(progress * 100))}%`,
                  borderRadius: '999px',
                  background: 'var(--sage-deep)',
                  transition: 'width 0.6s ease',
                }}
              />
            </div>
            <span className="tabular-nums" style={{ fontSize: '11.5px', color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
              {currentKm} km
            </span>
          </div>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setShowTicketSheet(true)}
            className="font-hand-clock"
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--ink-primary)',
              fontSize: mobile ? '46px' : 'clamp(38px, 4.6vw, 58px)',
              fontWeight: 600,
              lineHeight: 1.05,
              letterSpacing: '0.04em',
              cursor: 'pointer',
              padding: 0,
            }}
            title="点击数字或桌左车票调节时长与目标"
          >
            {idleClockText}
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--ink-secondary)', flexWrap: 'wrap', justifyContent: 'center' }}>
            <span>
              {mode === 'countup'
                ? activeSkinMeta.isAutoDynamic
                  ? '盲盒探索 · 按实际时长解锁站点'
                  : `${activeSkinMeta.stationName} · 盲盒自由探索`
                : activeSkinMeta.isAutoDynamic
                  ? `${landscapeMeta.label} · 驶向 ${effectiveStationName}`
                  : `${activeSkinMeta.name.split('·')[0]} · 停靠 ${effectiveStationName}`}
            </span>
            {activeTag && (
              <span
                style={{
                  padding: '1px 7px',
                  borderRadius: '999px',
                  background: `${activeTag.color}26`,
                  color: 'var(--ink-primary)',
                  fontWeight: 600,
                  fontSize: '11px',
                }}
              >
                #{activeTag.name}
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );

  const renderActionBar = (mobile = false) => {
    if (isBreaking && activeBreak) {
      return (
        <div
          style={{
            display: 'flex',
            gap: mobile ? '7px' : '6px',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          {isBreakDone ? (
            <>
              <button
                type="button"
                className="storybook-pill-primary"
                style={{ padding: mobile ? '9px 18px' : '8px 18px', fontSize: '13.5px' }}
                onClick={handleSkipOrStartNextFromBreak}
              >
                <SkipForward size={14} />
                <span>{settings.pomodoroAutoCycle ? '立即发车' : '开启下一轮'}</span>
              </button>
              <button
                type="button"
                className="storybook-pill-secondary"
                style={{ padding: mobile ? '8px 14px' : '8px 14px', fontSize: '12.5px' }}
                onClick={handleCancelBreakToStation}
              >
                <RotateCcw size={13.5} />
                <span>{settings.pomodoroAutoCycle ? '取消循环回站台' : '回到站台'}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="storybook-pill-secondary"
                style={{ padding: mobile ? '8px 13px' : '7px 13px', fontSize: '12.5px' }}
                onClick={handleToggleBreakPause}
              >
                {activeBreak.paused ? <Play size={13} /> : <Pause size={13} />}
                <span>{activeBreak.paused ? '继续' : '暂停'}</span>
              </button>

              <button
                type="button"
                className="storybook-pill-primary"
                style={{ padding: mobile ? '8px 15px' : '7px 15px', fontSize: '13px' }}
                onClick={handleSkipOrStartNextFromBreak}
              >
                <SkipForward size={13.5} />
                <span>跳过休息 · 立即发车</span>
              </button>

              <button
                type="button"
                className="storybook-pill-secondary"
                style={{
                  padding: mobile ? '8px 13px' : '7px 13px',
                  fontSize: '12.5px',
                  borderColor: 'rgba(200, 90, 66, 0.42)',
                  color: 'var(--wax-red)',
                }}
                onClick={handleCancelBreakToStation}
              >
                <LogOut size={13} />
                <span>结束循环 · 回站台</span>
              </button>
            </>
          )}
        </div>
      );
    }

    if (isFocusing && activeTrip) {
      return (
        <div
          className={lockShake ? 'anim-lock-shake' : ''}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
            opacity: controlsDimmed && !isOvertimeReady ? 0.22 : 1,
            transition: 'opacity 0.6s ease',
          }}
        >
          {isOvertimeReady ? (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="storybook-pill-primary"
                style={{ padding: mobile ? '8px 15px' : '7px 15px', fontSize: '13px' }}
                onClick={handleFocusToBreak}
              >
                <Coffee size={14} />
                <span>{nextIsLongBreak ? `站台长休 ${nextBreakMins}m` : `站台休 ${nextBreakMins}m`}</span>
              </button>
              <button
                type="button"
                className="storybook-pill-secondary"
                style={{ padding: mobile ? '8px 12px' : '7px 12px', fontSize: '12.5px' }}
                onClick={handleExtendTenMin}
              >
                <Plus size={13} />
                <span>+10m 延时</span>
              </button>
              <button
                type="button"
                className="storybook-pill-secondary"
                style={{ padding: mobile ? '8px 12px' : '7px 12px', fontSize: '12.5px' }}
                onClick={handleSwitchToCountup}
              >
                <Compass size={13} />
                <span>转正计时</span>
              </button>
              <button
                type="button"
                className="storybook-pill-secondary"
                style={{ padding: mobile ? '8px 12px' : '7px 12px', fontSize: '12.5px' }}
                onClick={() => handleExitAndClaim(true)}
              >
                <TicketCheck size={13.5} />
                <span>领车票</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="storybook-pill-secondary"
                style={{ padding: mobile ? '7px 11px' : '6px 11px', fontSize: '12px' }}
                onClick={() => guardLocked(() => setStandByMode(true))}
              >
                <Monitor size={12.5} />
                <span>StandBy</span>
              </button>

              <button
                type="button"
                className="storybook-pill-secondary"
                style={{
                  padding: mobile ? '7px 11px' : '6px 11px',
                  fontSize: '12px',
                  borderColor: touchLocked ? 'var(--sage-deep)' : undefined,
                }}
                onClick={() => setTouchLocked((v) => !v)}
              >
                {touchLocked ? <Lock size={12.5} /> : <Unlock size={12.5} />}
                <span>{touchLocked ? '已锁定' : '防误触'}</span>
              </button>

              <button
                type="button"
                className="storybook-pill-secondary"
                style={{
                  padding: mobile ? '7px 11px' : '6px 11px',
                  fontSize: '12px',
                  borderColor: settings.librarySilent ? 'var(--sage-deep)' : undefined,
                }}
                onClick={() => guardLocked(() => setShowQuickSound((v) => !v))}
              >
                {settings.librarySilent ? <VolumeX size={12.5} /> : <Volume2 size={12.5} />}
                <span>{settings.librarySilent ? '图书馆静音' : '轻声'}</span>
              </button>

              <button
                type="button"
                className="storybook-pill-secondary"
                style={{ padding: mobile ? '7px 11px' : '6px 11px', fontSize: '12px' }}
                onClick={handleTogglePause}
              >
                {activeTrip.paused ? <Play size={12.5} /> : <Pause size={12.5} />}
                <span>{activeTrip.paused ? '继续' : '小憩'}</span>
              </button>

              <button
                type="button"
                className="storybook-pill-secondary"
                style={{
                  padding: mobile ? '7px 11px' : '6px 11px',
                  fontSize: '12px',
                  borderColor: 'rgba(200, 90, 66, 0.45)',
                  color: 'var(--wax-red)',
                }}
                onClick={() => handleExitAndClaim(isPureCountup)}
              >
                <LogOut size={12.5} />
                <span>下车</span>
              </button>
            </div>
          )}
        </div>
      );
    }

    // Idle Desk Controls: Quick duration whisper chips + Iconic Hand-Painted Sage Capsules
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: mobile ? '10px' : '7px', width: '100%' }}>
        {/* Quick 1-tap duration capsules (syncs scenery immediately!) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap', justifyContent: 'center' }}>
          {[15, 25, 45, 90].map((m) => {
            const active = mode === 'countdown' && minutes === m;
            return (
              <button
                key={m}
                type="button"
                className={`paper-whisper-chip tabular-nums ${active ? 'active' : ''}`}
                style={{ padding: '3px 9px', fontSize: '11.5px' }}
                onClick={() => {
                  onChangeMode('countdown');
                  onChangeMinutes(m);
                }}
              >
                {m}m
              </button>
            );
          })}
          <button
            type="button"
            className={`paper-whisper-chip ${mode === 'micro' ? 'active' : ''}`}
            style={{ padding: '3px 9px', fontSize: '11.5px' }}
            onClick={() => onChangeMode('micro')}
          >
            先坐5m
          </button>
          <button
            type="button"
            className="paper-whisper-chip"
            style={{ padding: '3px 9px', fontSize: '11.5px', color: 'var(--wax-red)' }}
            onClick={() => setShowTicketSheet(true)}
          >
            <Ticket size={11} />
            <span>调时·标签</span>
          </button>
        </div>

        {/* Iconic Sage-Green & Paper Hand-Painted Pills (AC-01: 1-click immediate start) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: mobile ? '8px' : '7px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            className="storybook-pill-primary"
            style={{ padding: mobile ? '9px 18px' : '8px 18px', fontSize: mobile ? '14px' : '13.5px' }}
            onClick={onDepart}
          >
            <span>开始专注</span>
          </button>

          <button
            type="button"
            className="storybook-pill-secondary"
            style={{ padding: mobile ? '8px 13px' : '8px 13px', fontSize: '12.5px' }}
            onClick={onOpenMarket}
          >
            <Palette size={13.5} style={{ color: 'var(--wax-red)' }} />
            <span>皮肤市场</span>
          </button>

          <button
            type="button"
            className="storybook-pill-secondary"
            style={{ padding: mobile ? '8px 13px' : '8px 13px', fontSize: '12.5px' }}
            onClick={onOpenWorkshop}
          >
            <SlidersHorizontal size={13.5} />
            <span>轻声 · 工坊</span>
          </button>

          <button
            type="button"
            className="storybook-pill-secondary"
            style={{ padding: mobile ? '8px 13px' : '8px 13px', fontSize: '12.5px' }}
            onClick={onOpenAtlas}
          >
            <BookOpen size={13.5} />
            <span>手账足迹</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      key={silentFlashKey > 0 ? `desk-flash-${silentFlashKey}` : 'desk-root'}
      className={`desk-viewport ${silentFlashKey > 0 ? 'anim-silent-flash' : ''}`}
    >
      {/* ================= MOBILE TOP HEADER & CLOCK (< 860px) ================= */}
      <div className="desk-mobile-top">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '6px', flexWrap: 'wrap' }}>
          {renderTopLeftBadge()}
          {renderTopRightChips()}
        </div>
        {renderClockBlock(true)}
      </div>

      {/* ================= SUBTLE DESK TOAST (e.g. silent ticket stamp -> tea break) ================= */}
      {deskToast && (
        <div
          className="paper-sheet-card anim-sheet-up"
          style={{
            position: 'fixed',
            top: '56px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 53,
            padding: '8px 16px',
            borderColor: 'var(--sage-deep)',
            background: 'rgba(252, 248, 238, 0.96)',
            color: 'var(--sage-clock)',
            fontSize: '12.5px',
            fontWeight: 600,
            boxShadow: 'var(--shadow-soft)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <Coffee size={14} style={{ color: 'var(--sage-deep)' }} />
          <span>{deskToast}</span>
        </div>
      )}

      {/* ================= WEB PREVIEW NON-BLOCKING PIN HINT ================= */}
      {webPinHint && (
        <div
          className="paper-sheet-card anim-sheet-up"
          style={{
            position: 'fixed',
            top: '54px',
            right: '18px',
            zIndex: 53,
            padding: '7px 13px',
            borderColor: 'var(--wax-red)',
            background: 'rgba(252, 248, 238, 0.96)',
            color: 'var(--ink-primary)',
            fontSize: '12px',
            fontWeight: 600,
            boxShadow: 'var(--shadow-soft)',
            pointerEvents: 'none',
          }}
        >
          {webPinHint}
        </div>
      )}

      {/* ================= AWAY 30s GRACE RECOVERY BANNER (AC-06) ================= */}
      {awayBanner && (
        <div
          className="paper-sheet-card anim-sheet-up"
          style={{
            position: 'fixed',
            top: '14px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 52,
            width: 'min(92vw, 560px)',
            padding: '10px 14px',
            borderColor: awayBanner.type === 'over30' ? 'var(--wax-red)' : 'var(--sage-deep)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
            boxShadow: 'var(--shadow-paper)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12.5px' }}>
            <ShieldAlert size={15} style={{ color: awayBanner.type === 'over30' ? 'var(--wax-red)' : 'var(--sage-deep)', flexShrink: 0 }} />
            <span>
              {awayBanner.type === 'grace'
                ? `30s 切出无责缓冲生效（离开 ${awayBanner.awaySec}s），心流未中断。`
                : `检测到离开车厢 ${awayBanner.awaySec}s（已留存 ${currentKm} km，绝不清零）。`}
            </span>
          </div>
          {awayBanner.type === 'over30' && (
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className="paper-whisper-chip active"
                onClick={() => {
                  setAwayBanner(null);
                  showCatBubble('好嘞，重新回到桌边节奏！', false, 3500);
                }}
              >
                继续续航
              </button>
              <button
                type="button"
                className="paper-whisper-chip"
                style={{ color: 'var(--wax-red)', borderColor: 'var(--wax-red)' }}
                onClick={() => handleExitAndClaim(false)}
              >
                就地领票
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================= CORE 16:9 FULL-BLEED STORYBOOK DESK STAGE ================= */}
      <div className="desk-stage-frame">
        {/* Hand-Drawn Watercolor Skin Layer (Dynamic 4-Scene Train OR Dedicated / Custom Skin) */}
        <div className="desk-art-layer">
          {activeSkinMeta.isAutoDynamic ? (
            SCENE_IDS.map((id) => (
              <img
                key={id}
                src={LANDSCAPE_META[id].sceneImage}
                alt={LANDSCAPE_META[id].label}
                draggable={false}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  opacity: activeLandscape === id ? 1 : 0,
                  transition: 'opacity 0.7s ease',
                  pointerEvents: 'none',
                  userSelect: 'none',
                }}
              />
            ))
          ) : (
            <img
              key={activeSkinMeta.id}
              src={activeSkinMeta.imageUrl}
              alt={activeSkinMeta.name}
              draggable={false}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                pointerEvents: 'none',
                userSelect: 'none',
              }}
            />
          )}

          {/* Gentle Atmospheric Window Glass Overlay per Skin Particle Mode */}
          <div
            style={{
              position: 'absolute',
              left: resolvedParticleMode === 'stars' ? '12%' : '21%',
              top: '24%',
              width: resolvedParticleMode === 'stars' ? '76%' : '58%',
              height: '46%',
              borderRadius: '48% 48% 4% 4% / 26% 26% 2% 2%',
              overflow: 'hidden',
              pointerEvents: 'none',
            }}
          >
            {/* Golden fireflies */}
            {resolvedParticleMode === 'fireflies' &&
              [
                { x: 14, y: 66, d: 5.4, dl: 0 },
                { x: 28, y: 74, d: 6.2, dl: -1.6 },
                { x: 43, y: 62, d: 5.8, dl: -3.1 },
                { x: 64, y: 70, d: 6.6, dl: -0.9 },
                { x: 82, y: 58, d: 5.1, dl: -2.4 },
              ].map((f, idx) => (
                <span
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: `${f.x}%`,
                    top: `${f.y}%`,
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: '#FFE49E',
                    boxShadow: '0 0 10px 3px rgba(255, 224, 140, 0.72)',
                    animation: `fireflyGlow ${f.d}s ease-in-out infinite`,
                    animationDelay: `${f.dl}s`,
                  }}
                />
              ))}

            {/* Gentle drifting snowflakes */}
            {resolvedParticleMode === 'snow' &&
              [10, 22, 34, 48, 60, 73, 86].map((sx, idx) => (
                <span
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: `${sx}%`,
                    top: `${(idx % 3) * 14}%`,
                    width: idx % 2 === 0 ? '4px' : '3px',
                    height: idx % 2 === 0 ? '4px' : '3px',
                    borderRadius: '50%',
                    background: 'rgba(255, 252, 246, 0.88)',
                    animation: `gentleSnow ${6.8 + (idx % 3) * 1.6}s linear infinite`,
                    animationDelay: `${-idx * 1.1}s`,
                    animationPlayState: activeTrip?.paused ? 'paused' : 'running',
                  }}
                />
              ))}

            {/* Sunlit afternoon floating warm dust motes (sunny-cat / custom) */}
            {resolvedParticleMode === 'sunbeam' &&
              [
                { x: 18, y: 36, s: 5, dl: 0 },
                { x: 35, y: 52, s: 4, dl: -1.8 },
                { x: 52, y: 30, s: 6, dl: -3.2 },
                { x: 66, y: 48, s: 4, dl: -0.9 },
                { x: 78, y: 34, s: 5, dl: -2.5 },
              ].map((m, idx) => (
                <span
                  key={idx}
                  className="anim-sun-mote"
                  style={{
                    position: 'absolute',
                    left: `${m.x}%`,
                    top: `${m.y}%`,
                    width: `${m.s}px`,
                    height: `${m.s}px`,
                    borderRadius: '50%',
                    background: 'rgba(255, 244, 206, 0.85)',
                    boxShadow: '0 0 8px 2px rgba(248, 212, 134, 0.5)',
                    animationDelay: `${m.dl}s`,
                  }}
                />
              ))}

            {/* Twinkling warm pixel stars (pixel-space observatory dome) */}
            {resolvedParticleMode === 'stars' &&
              [
                { x: 14, y: 34, s: 4, dl: 0 },
                { x: 26, y: 22, s: 3, dl: -1.2 },
                { x: 42, y: 18, s: 4, dl: -2.4 },
                { x: 55, y: 28, s: 3, dl: -0.6 },
                { x: 72, y: 22, s: 4, dl: -1.9 },
                { x: 84, y: 44, s: 3, dl: -2.8 },
              ].map((st, idx) => (
                <span
                  key={idx}
                  className="anim-pixel-star"
                  style={{
                    position: 'absolute',
                    left: `${st.x}%`,
                    top: `${st.y}%`,
                    width: `${st.s}px`,
                    height: `${st.s}px`,
                    borderRadius: '1px',
                    background: '#FFF7D6',
                    boxShadow: '0 0 6px 2px rgba(255, 232, 178, 0.72)',
                    animationDelay: `${st.dl}s`,
                  }}
                />
              ))}

            {/* Rain streaks on glass when rain white noise is active */}
            {isRaining &&
              [12, 24, 38, 52, 66, 78, 90].map((rx, idx) => (
                <span
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: `${rx}%`,
                    top: '-10%',
                    width: '1.5px',
                    height: '24px',
                    background: 'rgba(244, 248, 255, 0.55)',
                    transform: 'rotate(12deg)',
                    animation: `softRain ${1.5 + (idx % 3) * 0.35}s linear infinite`,
                    animationDelay: `${-idx * 0.28}s`,
                  }}
                />
              ))}

            {/* Companion seat subtle warm amber bokeh */}
            {isFocusing && settings.showCompanionLamps && (
              <div
                style={{
                  position: 'absolute',
                  left: '4%',
                  bottom: '6%',
                  padding: '3px 9px',
                  borderRadius: '999px',
                  background: 'rgba(250, 244, 232, 0.72)',
                  color: '#5C432C',
                  fontSize: '10.5px',
                  fontWeight: 600,
                }}
              >
                · 同车厢邻座暖灯微光亮着
              </div>
            )}
          </div>

          {/* Clay Pot Steam Overlay (midnight-kitchen skin — gently simmering always, richer while focusing) */}
          {resolvedParticleMode === 'pot-steam' && !activeTrip?.paused && (
            <svg
              viewBox="0 0 100 110"
              style={{
                position: 'absolute',
                left: '44.5%',
                top: '41%',
                width: '11%',
                height: '22%',
                pointerEvents: 'none',
                overflow: 'visible',
              }}
              aria-hidden="true"
            >
              <path
                className="anim-pot-steam"
                d="M30 96 Q18 70 32 48 Q44 28 28 8"
                stroke="#FFFBF2"
                strokeWidth="4.2"
                strokeLinecap="round"
                fill="none"
              />
              <path
                className="anim-pot-steam"
                style={{ animationDelay: '-1.6s' }}
                d="M54 98 Q66 72 52 46 Q40 24 58 6"
                stroke="#FFFBF2"
                strokeWidth="3.6"
                strokeLinecap="round"
                fill="none"
              />
              <path
                className="anim-pot-steam"
                style={{ animationDelay: '-3.1s' }}
                d="M72 94 Q80 68 68 48 Q58 32 72 14"
                stroke="#FFFBF2"
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          )}

          {/* Train Teacup Soft Watercolor Steam (train scenes during active focus or station tea break) */}
          {activeSkinMeta.isTrainScene &&
            ((isFocusing && !activeTrip?.paused) || (isBreaking && !activeBreak?.paused)) && (
            <svg
              viewBox="0 0 60 80"
              style={{
                position: 'absolute',
                left: '50.8%',
                top: '51.5%',
                width: '5.6%',
                height: '15%',
                pointerEvents: 'none',
                overflow: 'visible',
              }}
              aria-hidden="true"
            >
              <path
                className="anim-steam"
                d="M22 72 Q14 50 24 34 Q32 20 22 6"
                stroke="#FFFBF2"
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
              />
              <path
                className="anim-steam"
                style={{ animationDelay: '-2.1s' }}
                d="M36 74 Q44 54 34 36 Q26 22 38 10"
                stroke="#FFFBF2"
                strokeWidth="2.6"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          )}
        </div>

        {/* Desktop Top Paper Whisper Bar & Center Handwritten Clock (>= 860px) */}
        <div className="desk-desktop-top">
          {renderTopLeftBadge()}
          {renderTopRightChips()}
        </div>

        <div className="desk-desktop-clock">{renderClockBlock(false)}</div>

        {/* ================= DIEGETIC OBJECT HOTSPOTS ON THE ILLUSTRATION ================= */}

        {/* 1. Open Sketchbook -> Atlas & Insights */}
        <button
          type="button"
          className={`diegetic-hotspot ${activeSkinMeta.isTrainScene ? '' : 'hover-only-tag'}`}
          style={{ left: '29.5%', top: '69%', width: '17.8%', height: '12%' }}
          onClick={() => {
            if (isFocusing) {
              showCatBubble('专心赶路中，下车后就能翻开手账本盖章复盘哦。', false, 4000);
            } else if (isBreaking) {
              showCatBubble('正在站台茶歇中，休息结束或回站台就能翻看手账啦。', false, 4000);
            } else {
              onOpenAtlas();
            }
          }}
          aria-label="翻开手账足迹与复盘簿"
        >
          <span className="hotspot-tag">手账足迹</span>
        </button>

        {/* 2. Steaming Teacup / Center Prop -> Quick Soundscape / Ambience */}
        <button
          type="button"
          className={`diegetic-hotspot ${activeSkinMeta.isTrainScene ? '' : 'hover-only-tag'}`}
          style={{ left: '48.5%', top: '66.5%', width: '10%', height: '13%' }}
          onClick={() =>
            guardLocked(() => {
              if (isFocusing) {
                setShowQuickSound((v) => !v);
              } else if (isBreaking) {
                showCatBubble('热茶正温着呢，站起来喝两口水、远眺放松一下眼睛吧。', false, 4800);
              } else {
                onOpenWorkshop();
              }
            })
          }
          aria-label="轻声与白噪音混音"
        >
          <span className="hotspot-tag">
            {isBreaking ? '热茶歇息' : settings.librarySilent ? '静音中' : '轻声茶歇'}
          </span>
        </button>

        {/* 3. Companion Cat -> Pet & Personality Bubble (hidden on cat-free pure scenery & custom skins) */}
        {activeSkinMeta.hasCat && (
          <button
            type="button"
            className="diegetic-hotspot"
            style={{ left: '57.5%', top: '54%', width: '18.2%', height: '25.5%' }}
            onClick={handlePetCat}
            aria-label="撸一撸伴学猫猫"
          >
            <span className="hotspot-tag">
              {settings.catPersonality === 'spicy' ? '毒舌猫长' : '治愈猫长'}
            </span>
          </button>
        )}

        {/* Hand-drawn Paper Speech Bubble above the Calico Cat (hidden on cat-free skins) */}
        {activeSkinMeta.hasCat && catBubble && (
          <div
            className="paper-sheet-card anim-sheet-up"
            style={{
              position: 'absolute',
              right: '6%',
              top: '23%',
              zIndex: 25,
              width: 'min(84vw, 290px)',
              padding: '10px 12px',
              background: 'rgba(252, 248, 238, 0.96)',
              borderColor: catBubble.spicyAlert ? 'var(--wax-red)' : 'var(--paper-border-strong)',
              boxShadow: 'var(--shadow-paper)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <img
              src={catPortraitSrc}
              alt="三花列车长"
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                objectFit: 'cover',
                border: '1.2px solid var(--paper-border)',
                flexShrink: 0,
              }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '12.5px', color: 'var(--ink-primary)', lineHeight: 1.45 }}>
                {catBubble.text}
              </div>
              <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="paper-whisper-chip"
                  style={{ padding: '2px 8px', fontSize: '10.5px' }}
                  onClick={() => {
                    const next = settings.catPersonality === 'calm' ? 'spicy' : 'calm';
                    onUpdateSettings((prev) => ({ ...prev, catPersonality: next }));
                    showCatBubble(
                      next === 'spicy'
                        ? '切换成功！本毒舌列车长上线，别想偷偷摸鱼！'
                        : '已切换安静治愈系，我会静静在窗台陪你。',
                      false,
                      4800
                    );
                  }}
                >
                  切为{settings.catPersonality === 'calm' ? '毒舌系' : '治愈系'}
                </button>
                {isFocusing && settings.catPersonality === 'spicy' && (
                  <button
                    type="button"
                    className="paper-whisper-chip"
                    style={{ padding: '2px 8px', fontSize: '10.5px', color: 'var(--wax-red)' }}
                    onClick={handleSimulateAway}
                  >
                    模拟摸鱼
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 4. Red Wax-Sealed Ticket on Left Wooden Desk (shown on train scenes) */}
        {activeSkinMeta.isTrainScene && (
          <button
            type="button"
            className="diegetic-hotspot"
            style={{ left: '28%', top: '86%', width: '12%', height: '11.5%' }}
            onClick={() => {
              if (isFocusing) {
                showCatBubble(
                  `本趟车票：驶向「${effectiveStationName}」${activeTrip?.microGoal ? ` · 目标：${activeTrip.microGoal}` : ''}`,
                  false,
                  5000
                );
              } else if (isBreaking && activeBreak) {
                showCatBubble(
                  `今日第 ${breakCyclePos}/4 轮站台茶歇中，下一班计划：${activeBreak.nextFocusMinutes} 分钟专注。`,
                  false,
                  5000
                );
              } else {
                setShowTicketSheet(true);
              }
            }}
            aria-label="点击红火漆车票调节专注时长与目标"
          >
            <span className="hotspot-tag">
              {isBreaking ? '茶歇待发' : isFocusing ? '当前车票' : '调时车票'}
            </span>
          </button>
        )}

        {/* Desktop Wooden Desk Action Capsules (>= 860px) */}
        <div
          className={`desk-desktop-actions ${
            !activeSkinMeta.isTrainScene
              ? 'centered-desk'
              : isFocusing || isBreaking
                ? 'focus-offset'
                : ''
          }`}
        >
          {renderActionBar(false)}
        </div>
      </div>

      {/* ================= MOBILE BOTTOM WOODEN DESK ACTION TRAY (< 860px) ================= */}
      <div className="desk-mobile-bottom">
        {!isFocusing && !isBreaking && microGoal.trim() && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: 'var(--ink-secondary)' }}>
            <Sparkles size={12} style={{ color: 'var(--amber-warm)' }} />
            <span>微目标：{microGoal}</span>
          </div>
        )}
        {renderActionBar(true)}
      </div>

      {/* ================= QUICK FOCUS SOUNDSCAPE POPOVER (during focus) ================= */}
      {showQuickSound && isFocusing && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 54,
            background: 'rgba(54, 42, 30, 0.2)',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowQuickSound(false);
          }}
        >
          <div
            className="paper-sheet-card anim-sheet-up"
            style={{ width: '100%', maxWidth: '460px', padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span className="font-storybook-serif" style={{ fontSize: '15.5px', fontWeight: 700 }}>
                车厢白噪音与防社死静音
              </span>
              <button
                type="button"
                className={`paper-whisper-chip ${settings.librarySilent ? 'active' : ''}`}
                onClick={() =>
                  onUpdateSettings((prev) => ({ ...prev, librarySilent: !prev.librarySilent }))
                }
              >
                {settings.librarySilent ? '图书馆绝对静音：开' : '开启图书馆静音'}
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gap: '10px',
                opacity: settings.librarySilent ? 0.42 : 1,
                pointerEvents: settings.librarySilent ? 'none' : 'auto',
              }}
            >
              {[
                { key: 'rails' as const, label: '铁轨节奏' },
                { key: 'rain' as const, label: '雨打车窗' },
                { key: 'fireplace' as const, label: '温暖壁炉' },
              ].map((ch) => (
                <div key={ch.key} style={{ display: 'grid', gridTemplateColumns: '68px 1fr 38px', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                  <span style={{ color: 'var(--ink-secondary)' }}>{ch.label}</span>
                  <input
                    type="range"
                    className="paper-slider"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.soundMix[ch.key]}
                    onChange={(e) => handleMixChange(ch.key, parseFloat(e.target.value))}
                  />
                  <span className="tabular-nums" style={{ fontSize: '12px', color: 'var(--ink-muted)', textAlign: 'right' }}>
                    {Math.round(settings.soundMix[ch.key] * 100)}%
                  </span>
                </div>
              ))}
            </div>

            {settings.librarySilent && (
              <div style={{ fontSize: '12px', color: 'var(--sage-deep)' }}>
                防社死静音已开启：彻底关闭白噪音与提示音，到点改用屏幕柔和暖光呼吸提醒。
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TICKET TIME & GOAL PAPER SHEET (Idle) ================= */}
      {showTicketSheet && !isFocusing && !isBreaking && (
        <TicketTimePopover
          mode={mode}
          minutes={minutes}
          selectedTagId={selectedTagId}
          microGoal={microGoal}
          tags={settings.tags}
          activeSkinName={activeSkinMeta.name}
          activeSkinStation={activeSkinMeta.stationName}
          isAutoDynamicSkin={activeSkinMeta.isAutoDynamic}
          pomodoroAutoCycle={settings.pomodoroAutoCycle}
          shortBreakMinutes={settings.shortBreakMinutes}
          longBreakMinutes={settings.longBreakMinutes}
          todayCompletedPomodoroCount={todayCompletedPomodoroCount}
          onTogglePomodoroAutoCycle={() =>
            onUpdateSettings((prev) => ({ ...prev, pomodoroAutoCycle: !prev.pomodoroAutoCycle }))
          }
          onChangeMode={onChangeMode}
          onChangeMinutes={onChangeMinutes}
          onSelectTag={onSelectTag}
          onChangeMicroGoal={onChangeMicroGoal}
          onClose={() => setShowTicketSheet(false)}
          onDepartNow={onDepart}
        />
      )}
    </div>
  );
};
