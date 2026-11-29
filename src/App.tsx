import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveTab,
  ActiveTripState,
  AppSettings,
  BreakSessionState,
  FocusSessionRecord,
  TimerMode,
} from './types';
import {
  DEFAULT_FREE_SKIN_IDS,
  DEFAULT_SETTINGS,
  createNextTicketNo,
  generateSeedRecords,
  getTodayCompletedPomodoroCount,
  getTodayFocusSeconds,
  isSameLocalDay,
  loadActiveBreak,
  loadActiveTrip,
  loadRecords,
  loadSettings,
  saveActiveBreak,
  saveActiveTrip,
  saveRecords,
  saveSettings,
} from './utils/storage';
import { estimateDistanceKm, getStationById, getStationByMinutes } from './data/stations';
import { resolveSkinMeta } from './data/skins';
import { StorybookDeskStage } from './views/StorybookDeskStage';
import { SkinMarketView } from './views/SkinMarketView';
import { ArrivalStampSheet } from './views/ArrivalStampSheet';
import { AtlasInsightsView } from './views/AtlasInsightsView';
import { WorkshopSettingsView } from './views/WorkshopSettingsView';

export const App: React.FC = () => {
  // 'station' = unified Storybook Desk Stage (Idle, Active Focus & Station Tea Break)
  // 'market' = Full-page Watercolor Skin & Station Market
  // 'atlas' = Full-page Watercolor Sketchbook Journal
  // 'workshop' = Full-page Warm Paper Workshop & Settings
  const [activeSurface, setActiveSurface] = useState<ActiveTab>('station');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [records, setRecords] = useState<FocusSessionRecord[]>(() => loadRecords());
  const [activeTrip, setActiveTrip] = useState<ActiveTripState | null>(() => loadActiveTrip());
  const [activeBreak, setActiveBreak] = useState<BreakSessionState | null>(() => loadActiveBreak());
  const [pendingArrivalRecord, setPendingArrivalRecord] = useState<FocusSessionRecord | null>(null);
  const [deskToast, setDeskToast] = useState<string | null>(null);

  // Departure draft state (persists while browsing Market/Atlas/Workshop)
  const [timerMode, setTimerMode] = useState<TimerMode>('countdown');
  const [selectedMinutes, setSelectedMinutes] = useState<number>(25);
  const [selectedTagId, setSelectedTagId] = useState<string | null>(null);
  const [microGoal, setMicroGoal] = useState<string>('');
  const [onlineCount, setOnlineCount] = useState<number>(128);

  const activeTripRef = useRef<ActiveTripState | null>(activeTrip);
  const activeBreakRef = useRef<BreakSessionState | null>(activeBreak);
  const recordsRef = useRef<FocusSessionRecord[]>(records);
  const settingsRef = useRef<AppSettings>(settings);
  const timerModeRef = useRef<TimerMode>(timerMode);
  const selectedMinutesRef = useRef<number>(selectedMinutes);
  const selectedTagIdRef = useRef<string | null>(selectedTagId);
  const microGoalRef = useRef<string>(microGoal);
  const deskToastTimerRef = useRef<number | null>(null);

  activeTripRef.current = activeTrip;
  activeBreakRef.current = activeBreak;
  recordsRef.current = records;
  settingsRef.current = settings;
  timerModeRef.current = timerMode;
  selectedMinutesRef.current = selectedMinutes;
  selectedTagIdRef.current = selectedTagId;
  microGoalRef.current = microGoal;

  // Sync theme token to root & browser chrome
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'night' ? '#E6DDCC' : '#FAF4E8');
    }
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveRecords(records);
  }, [records]);

  useEffect(() => {
    saveActiveTrip(activeTrip);
  }, [activeTrip]);

  useEffect(() => {
    saveActiveBreak(activeBreak);
  }, [activeBreak]);

  useEffect(() => {
    return () => {
      if (deskToastTimerRef.current !== null) {
        window.clearTimeout(deskToastTimerRef.current);
      }
    };
  }, []);

  // Subtle realistic passenger count fluctuation
  useEffect(() => {
    const t = window.setInterval(() => {
      setOnlineCount((prev) => {
        const delta = Math.random() > 0.5 ? 1 : -1;
        return Math.max(96, Math.min(186, prev + delta));
      });
    }, 18000);
    return () => window.clearInterval(t);
  }, []);

  const showDeskToast = useCallback((message: string, durationMs = 4400) => {
    setDeskToast(message);
    if (deskToastTimerRef.current !== null) {
      window.clearTimeout(deskToastTimerRef.current);
    }
    deskToastTimerRef.current = window.setTimeout(() => {
      setDeskToast(null);
      deskToastTimerRef.current = null;
    }, durationMs);
  }, []);

  const todaySeconds = useMemo(() => getTodayFocusSeconds(records), [records]);
  const todayTripsCount = useMemo(() => {
    const now = new Date();
    return records.filter((r) => isSameLocalDay(r.endedAt, now)).length;
  }, [records]);
  const todayCompletedPomodoroCount = useMemo(
    () => getTodayCompletedPomodoroCount(records),
    [records]
  );

  // AC-01: Single click direct departure right on the same storybook desk
  const launchTrip = useCallback(
    (
      overrideMode?: TimerMode,
      overrideMins?: number,
      overrideTagId?: string | null,
      overrideMicroGoal?: string
    ) => {
      const modeToUse = overrideMode ?? timerModeRef.current;
      const minsToUse =
        modeToUse === 'micro'
          ? 5
          : modeToUse === 'countup'
            ? 35
            : (overrideMins ?? selectedMinutesRef.current);
      const tagToUse = overrideTagId !== undefined ? overrideTagId : selectedTagIdRef.current;
      const goalToUse = (overrideMicroGoal !== undefined ? overrideMicroGoal : microGoalRef.current).trim();
      const station = getStationByMinutes(minsToUse);

      const trip: ActiveTripState = {
        id: `trip-${Date.now()}`,
        mode: modeToUse,
        plannedSec: modeToUse === 'countup' ? 0 : minsToUse * 60,
        stationId: station.id,
        landscape: station.landscape,
        tagId: tagToUse,
        microGoal: goalToUse,
        startedAtMs: Date.now(),
        accumulatedSec: 0,
        lastResumedAtMs: Date.now(),
        paused: false,
        overtimePrompted: false,
        switchedToCountup: false,
        extendedCount: 0,
        skinId: settingsRef.current.activeSkinId,
      };
      setActiveBreak(null);
      setPendingArrivalRecord(null);
      setActiveSurface('station');
      setActiveTrip(trip);
    },
    []
  );

  const handleUpdateTrip = useCallback(
    (updater: (prev: ActiveTripState) => ActiveTripState) => {
      setActiveTrip((prev) => (prev ? updater(prev) : null));
    },
    []
  );

  const handleUpdateBreak = useCallback(
    (updater: (prev: BreakSessionState) => BreakSessionState) => {
      setActiveBreak((prev) => (prev ? updater(prev) : null));
    },
    []
  );

  const buildRecordFromTrip = useCallback(
    (trip: ActiveTripState, finalElapsedSec: number, completedFull: boolean): FocusSessionRecord => {
      const isCountup = trip.mode === 'countup' || trip.switchedToCountup;
      const elapsedMins = Math.max(5, Math.round(finalElapsedSec / 60));
      const finalStation = isCountup
        ? getStationByMinutes(elapsedMins)
        : completedFull
          ? getStationById(trip.stationId)
          : getStationByMinutes(elapsedMins);

      const skinMeta = resolveSkinMeta(
        trip.skinId ?? settingsRef.current.activeSkinId,
        settingsRef.current.customSkins
      );

      const nowIso = new Date().toISOString();
      const startIso = new Date(trip.startedAtMs).toISOString();

      return {
        id: `rec-${Date.now()}`,
        ticketNo: createNextTicketNo(recordsRef.current),
        startedAt: startIso,
        endedAt: nowIso,
        durationSec: finalElapsedSec,
        plannedSec: isCountup ? null : trip.plannedSec,
        mode: trip.mode,
        stationId: finalStation.id,
        stationName: skinMeta.isAutoDynamic ? finalStation.name : skinMeta.stationName,
        landscape: finalStation.landscape,
        distanceKm: estimateDistanceKm(finalElapsedSec, finalStation),
        tagId: trip.tagId,
        microGoal: trip.microGoal,
        note: '',
        completedFull,
        skinId: skinMeta.id,
      };
    },
    []
  );

  const startStationBreak = useCallback(
    (record?: FocusSessionRecord, overrideNextMins?: number, explicitCompletedCount?: number) => {
      const existingCompleted = getTodayCompletedPomodoroCount(recordsRef.current);
      const alreadyStored = record ? recordsRef.current.some((r) => r.id === record.id) : false;
      const completedCount =
        explicitCompletedCount !== undefined
          ? explicitCompletedCount
          : existingCompleted + (record && !alreadyStored && record.completedFull ? 1 : 0);
      const completedCycleIndex = Math.max(1, completedCount);
      const isLong = completedCycleIndex > 0 && completedCycleIndex % 4 === 0;
      const breakMins = isLong
        ? settingsRef.current.longBreakMinutes
        : settingsRef.current.shortBreakMinutes;

      const nextFocusMode: TimerMode = record ? record.mode : timerModeRef.current;
      const nextFocusMinutes =
        overrideNextMins !== undefined
          ? overrideNextMins
          : nextFocusMode === 'micro'
            ? 5
            : selectedMinutesRef.current;
      const nextTagId = record ? record.tagId : selectedTagIdRef.current;
      const nextMicroGoal = record ? record.microGoal : microGoalRef.current;

      const breakSession: BreakSessionState = {
        id: `break-${Date.now()}`,
        kind: isLong ? 'long' : 'short',
        plannedSec: breakMins * 60,
        startedAtMs: Date.now(),
        accumulatedSec: 0,
        lastResumedAtMs: Date.now(),
        paused: false,
        completedCycleIndex,
        nextFocusMode,
        nextFocusMinutes,
        nextTagId,
        nextMicroGoal,
        completedNotified: false,
      };

      setActiveSurface('station');
      setActiveBreak(breakSession);
    },
    []
  );

  // Transition from Focus -> Single-Layer Arrival & Stamp Sheet
  const handleFinishTrip = useCallback(
    (finalElapsedSec: number, completedFull: boolean) => {
      const trip = activeTripRef.current;
      if (!trip) return;
      const draft = buildRecordFromTrip(trip, finalElapsedSec, completedFull);
      setActiveTrip(null);
      setPendingArrivalRecord(draft);
    },
    [buildRecordFromTrip]
  );

  // Seamless Focus Overtime -> Stamp & Save silently -> Station Tea Break
  const completeTripAndStartBreak = useCallback(
    (finalElapsedSec: number, completedFull: boolean) => {
      const trip = activeTripRef.current;
      if (!trip) return;
      const draft = buildRecordFromTrip(trip, finalElapsedSec, completedFull);
      const completedAfter =
        getTodayCompletedPomodoroCount(recordsRef.current) + (completedFull ? 1 : 0);

      setRecords((prev) => [draft, ...prev]);
      setActiveTrip(null);
      showDeskToast('车票已盖章收存，先在站台喝口茶吧');
      startStationBreak(draft, undefined, completedAfter);
    },
    [buildRecordFromTrip, showDeskToast, startStationBreak]
  );

  const handleCompleteBreakStartNext = useCallback(() => {
    const brk = activeBreakRef.current;
    setActiveBreak(null);
    if (brk) {
      setTimerMode(brk.nextFocusMode);
      if (brk.nextFocusMode === 'countdown') {
        setSelectedMinutes(brk.nextFocusMinutes);
      }
      setSelectedTagId(brk.nextTagId);
      setMicroGoal(brk.nextMicroGoal);
      launchTrip(brk.nextFocusMode, brk.nextFocusMinutes, brk.nextTagId, brk.nextMicroGoal);
    } else {
      launchTrip();
    }
  }, [launchTrip]);

  const handleCancelBreak = useCallback(() => {
    setActiveBreak(null);
    setActiveSurface('station');
  }, []);

  // AC-02: Single click saves ticket & returns directly to the desk
  const handleSaveArrivalAndReturn = (finalRecord: FocusSessionRecord) => {
    setRecords((prev) => [finalRecord, ...prev]);
    setPendingArrivalRecord(null);
    setMicroGoal('');
    setActiveSurface('station');
  };

  const handleSaveArrivalAndStartBreak = (finalRecord: FocusSessionRecord) => {
    const completedAfter =
      getTodayCompletedPomodoroCount(recordsRef.current) + (finalRecord.completedFull ? 1 : 0);
    setRecords((prev) => [finalRecord, ...prev]);
    setPendingArrivalRecord(null);
    startStationBreak(finalRecord, undefined, completedAfter);
  };

  const handleSaveArrivalAndRideAgain = (finalRecord: FocusSessionRecord) => {
    setRecords((prev) => [finalRecord, ...prev]);
    setPendingArrivalRecord(null);
    launchTrip();
  };

  // AC-08: Post-edit tag/note & delete dirty records
  const handleUpdateRecord = (
    id: string,
    patch: Partial<Pick<FocusSessionRecord, 'tagId' | 'note'>>
  ) => {
    setRecords((prev) => prev.map((rec) => (rec.id === id ? { ...rec, ...patch } : rec)));
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((rec) => rec.id !== id));
  };

  const handleImportData = (
    importedRecords: FocusSessionRecord[],
    importedSettings?: Partial<AppSettings>
  ) => {
    setRecords(importedRecords);
    if (importedSettings) {
      setSettings((prev) => ({
        ...prev,
        ...importedSettings,
        soundMix: {
          ...prev.soundMix,
          ...(importedSettings.soundMix ?? {}),
        },
        unlockedSkinIds: Array.isArray(importedSettings.unlockedSkinIds)
          ? Array.from(new Set([...DEFAULT_FREE_SKIN_IDS, ...importedSettings.unlockedSkinIds]))
          : Array.from(new Set([...DEFAULT_FREE_SKIN_IDS, ...prev.unlockedSkinIds])),
        customSkins: Array.isArray(importedSettings.customSkins)
          ? importedSettings.customSkins
          : prev.customSkins,
        pomodoroAutoCycle:
          typeof importedSettings.pomodoroAutoCycle === 'boolean'
            ? importedSettings.pomodoroAutoCycle
            : prev.pomodoroAutoCycle,
        shortBreakMinutes:
          typeof importedSettings.shortBreakMinutes === 'number' &&
          Number.isFinite(importedSettings.shortBreakMinutes)
            ? Math.max(1, Math.min(30, Math.round(importedSettings.shortBreakMinutes)))
            : prev.shortBreakMinutes,
        longBreakMinutes:
          typeof importedSettings.longBreakMinutes === 'number' &&
          Number.isFinite(importedSettings.longBreakMinutes)
            ? Math.max(5, Math.min(60, Math.round(importedSettings.longBreakMinutes)))
            : prev.longBreakMinutes,
      }));
    }
  };

  const handleResetSampleData = () => {
    setRecords(generateSeedRecords());
    setSettings(DEFAULT_SETTINGS);
  };

  const handleClearAllRecords = () => {
    setRecords([]);
  };

  const isInSession = activeTrip !== null || activeBreak !== null;
  const showDesk = isInSession || activeSurface === 'station';

  const pendingCompletedCount = pendingArrivalRecord
    ? todayCompletedPomodoroCount + (pendingArrivalRecord.completedFull ? 1 : 0)
    : todayCompletedPomodoroCount;
  const arrivalNextIsLongBreak = pendingCompletedCount > 0 && pendingCompletedCount % 4 === 0;
  const arrivalNextBreakMinutes = arrivalNextIsLongBreak
    ? settings.longBreakMinutes
    : settings.shortBreakMinutes;

  return (
    <>
      {showDesk && (
        <StorybookDeskStage
          todaySeconds={todaySeconds}
          todayTripsCount={todayTripsCount}
          todayCompletedPomodoroCount={todayCompletedPomodoroCount}
          onlineCount={onlineCount}
          settings={settings}
          mode={timerMode}
          minutes={selectedMinutes}
          selectedTagId={selectedTagId}
          microGoal={microGoal}
          activeTrip={activeTrip}
          activeBreak={activeBreak}
          deskToast={deskToast}
          onChangeMode={setTimerMode}
          onChangeMinutes={setSelectedMinutes}
          onSelectTag={setSelectedTagId}
          onChangeMicroGoal={setMicroGoal}
          onUpdateSettings={setSettings}
          onDepart={() => launchTrip()}
          onUpdateTrip={handleUpdateTrip}
          onFinishTrip={handleFinishTrip}
          onUpdateBreak={handleUpdateBreak}
          onFinishFocusToBreak={completeTripAndStartBreak}
          onCompleteBreakStartNext={handleCompleteBreakStartNext}
          onCancelBreak={handleCancelBreak}
          onOpenMarket={() => setActiveSurface('market')}
          onOpenAtlas={() => setActiveSurface('atlas')}
          onOpenWorkshop={() => setActiveSurface('workshop')}
        />
      )}

      {!isInSession && activeSurface === 'market' && (
        <SkinMarketView
          settings={settings}
          records={records}
          onBackToDesk={() => setActiveSurface('station')}
          onUpdateSettings={setSettings}
          onNotifyDesk={(msg) => showDeskToast(msg, 2500)}
        />
      )}

      {!isInSession && activeSurface === 'atlas' && (
        <AtlasInsightsView
          records={records}
          tags={settings.tags}
          activeSkinId={settings.activeSkinId}
          customSkins={settings.customSkins}
          onBackToDesk={() => setActiveSurface('station')}
          onUpdateRecord={handleUpdateRecord}
          onDeleteRecord={handleDeleteRecord}
        />
      )}

      {!isInSession && activeSurface === 'workshop' && (
        <WorkshopSettingsView
          settings={settings}
          records={records}
          onBackToDesk={() => setActiveSurface('station')}
          onUpdateSettings={setSettings}
          onImportData={handleImportData}
          onResetSampleData={handleResetSampleData}
          onClearAllRecords={handleClearAllRecords}
        />
      )}

      {pendingArrivalRecord && (
        <ArrivalStampSheet
          draftRecord={pendingArrivalRecord}
          tags={settings.tags}
          customSkins={settings.customSkins}
          nextBreakMinutes={arrivalNextBreakMinutes}
          nextIsLongBreak={arrivalNextIsLongBreak}
          onSaveAndReturn={handleSaveArrivalAndReturn}
          onSaveAndStartBreak={handleSaveArrivalAndStartBreak}
          onSaveAndRideAgain={handleSaveArrivalAndRideAgain}
        />
      )}
    </>
  );
};

export default App;
