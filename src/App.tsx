import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveTab,
  ActiveTripState,
  AppSettings,
  FocusSessionRecord,
  TimerMode,
} from './types';
import {
  DEFAULT_SETTINGS,
  createNextTicketNo,
  generateSeedRecords,
  getTodayFocusSeconds,
  isSameLocalDay,
  loadActiveTrip,
  loadRecords,
  loadSettings,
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
  // 'station' = unified Storybook Desk Stage (both Idle & Active Focus)
  // 'market' = Full-page Watercolor Skin & Station Market
  // 'atlas' = Full-page Watercolor Sketchbook Journal
  // 'workshop' = Full-page Warm Paper Workshop & Settings
  const [activeSurface, setActiveSurface] = useState<ActiveTab>('station');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [records, setRecords] = useState<FocusSessionRecord[]>(() => loadRecords());
  const [activeTrip, setActiveTrip] = useState<ActiveTripState | null>(() => loadActiveTrip());
  const [pendingArrivalRecord, setPendingArrivalRecord] = useState<FocusSessionRecord | null>(null);

  // Departure draft state (persists while browsing Market/Atlas/Workshop)
  const [timerMode, setTimerMode] = useState<TimerMode>('countdown');
  const [selectedMinutes, setSelectedMinutes] = useState<number>(25);
  const [selectedTagId, setSelectedTagId] = useState<string | null>(null);
  const [microGoal, setMicroGoal] = useState<string>('');
  const [onlineCount, setOnlineCount] = useState<number>(128);

  const activeTripRef = useRef<ActiveTripState | null>(activeTrip);
  const recordsRef = useRef<FocusSessionRecord[]>(records);
  const settingsRef = useRef<AppSettings>(settings);
  activeTripRef.current = activeTrip;
  recordsRef.current = records;
  settingsRef.current = settings;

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

  const todaySeconds = useMemo(() => getTodayFocusSeconds(records), [records]);
  const todayTripsCount = useMemo(() => {
    const now = new Date();
    return records.filter((r) => isSameLocalDay(r.endedAt, now)).length;
  }, [records]);

  // AC-01: Single click direct departure right on the same storybook desk
  const launchTrip = useCallback(
    (overrideMode?: TimerMode, overrideMins?: number) => {
      const modeToUse = overrideMode ?? timerMode;
      const minsToUse =
        modeToUse === 'micro' ? 5 : modeToUse === 'countup' ? 35 : (overrideMins ?? selectedMinutes);
      const station = getStationByMinutes(minsToUse);

      const trip: ActiveTripState = {
        id: `trip-${Date.now()}`,
        mode: modeToUse,
        plannedSec: modeToUse === 'countup' ? 0 : minsToUse * 60,
        stationId: station.id,
        landscape: station.landscape,
        tagId: selectedTagId,
        microGoal: microGoal.trim(),
        startedAtMs: Date.now(),
        accumulatedSec: 0,
        lastResumedAtMs: Date.now(),
        paused: false,
        overtimePrompted: false,
        switchedToCountup: false,
        extendedCount: 0,
        skinId: settingsRef.current.activeSkinId,
      };
      setActiveSurface('station');
      setActiveTrip(trip);
    },
    [timerMode, selectedMinutes, selectedTagId, microGoal]
  );

  const handleUpdateTrip = useCallback(
    (updater: (prev: ActiveTripState) => ActiveTripState) => {
      setActiveTrip((prev) => (prev ? updater(prev) : null));
    },
    []
  );

  // Transition from Focus -> Single-Layer Arrival & Stamp Sheet
  const handleFinishTrip = useCallback((finalElapsedSec: number, completedFull: boolean) => {
    const trip = activeTripRef.current;
    if (!trip) return;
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

    const draft: FocusSessionRecord = {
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

    setActiveTrip(null);
    setPendingArrivalRecord(draft);
  }, []);

  // AC-02: Single click saves ticket & returns directly to the desk
  const handleSaveArrivalAndReturn = (finalRecord: FocusSessionRecord) => {
    setRecords((prev) => [finalRecord, ...prev]);
    setPendingArrivalRecord(null);
    setMicroGoal('');
    setActiveSurface('station');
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
          ? Array.from(new Set(['nighttrain-auto', ...importedSettings.unlockedSkinIds]))
          : prev.unlockedSkinIds,
        customSkins: Array.isArray(importedSettings.customSkins)
          ? importedSettings.customSkins
          : prev.customSkins,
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

  const showDesk = activeTrip !== null || activeSurface === 'station';

  return (
    <>
      {showDesk && (
        <StorybookDeskStage
          todaySeconds={todaySeconds}
          todayTripsCount={todayTripsCount}
          onlineCount={onlineCount}
          settings={settings}
          mode={timerMode}
          minutes={selectedMinutes}
          selectedTagId={selectedTagId}
          microGoal={microGoal}
          activeTrip={activeTrip}
          onChangeMode={setTimerMode}
          onChangeMinutes={setSelectedMinutes}
          onSelectTag={setSelectedTagId}
          onChangeMicroGoal={setMicroGoal}
          onUpdateSettings={setSettings}
          onDepart={() => launchTrip()}
          onUpdateTrip={handleUpdateTrip}
          onFinishTrip={handleFinishTrip}
          onOpenMarket={() => setActiveSurface('market')}
          onOpenAtlas={() => setActiveSurface('atlas')}
          onOpenWorkshop={() => setActiveSurface('workshop')}
        />
      )}

      {!activeTrip && activeSurface === 'market' && (
        <SkinMarketView
          settings={settings}
          records={records}
          onBackToDesk={() => setActiveSurface('station')}
          onUpdateSettings={setSettings}
        />
      )}

      {!activeTrip && activeSurface === 'atlas' && (
        <AtlasInsightsView
          records={records}
          tags={settings.tags}
          customSkins={settings.customSkins}
          onBackToDesk={() => setActiveSurface('station')}
          onUpdateRecord={handleUpdateRecord}
          onDeleteRecord={handleDeleteRecord}
        />
      )}

      {!activeTrip && activeSurface === 'workshop' && (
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
          onSaveAndReturn={handleSaveArrivalAndReturn}
          onSaveAndRideAgain={handleSaveArrivalAndRideAgain}
        />
      )}
    </>
  );
};

export default App;
