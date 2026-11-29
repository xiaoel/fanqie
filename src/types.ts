export type ThemeMode = 'night' | 'paper';
export type TimerMode = 'countdown' | 'countup' | 'micro';
export type CatPersonality = 'calm' | 'spicy';
export type LandscapeId = 'suburb' | 'wheatfield' | 'snowtunnel' | 'sea_sunrise';
export type ActiveTab = 'station' | 'market' | 'atlas' | 'workshop';

export interface CustomSkin {
  id: string;
  name: string;
  stationName: string;
  subtitle: string;
  imageDataUrl: string;
  createdAt: number;
}

export interface Station {
  id: string;
  name: string;
  enName: string;
  landscape: LandscapeId;
  landscapeLabel: string;
  minMinutes: number;
  maxMinutes: number;
  kmPerMinute: number;
  ticketGrade: string;
  badgeType: 'lantern' | 'wheat' | 'snowflake' | 'lighthouse' | 'pine' | 'moon' | 'star' | 'wave';
  stampQuote: string;
  /** Position on the 1600x900 watercolor railway atlas */
  mapX: number;
  mapY: number;
  lineOrder: number;
}

export interface FocusTag {
  id: string;
  name: string;
  color: string;
}

export interface FocusSessionRecord {
  id: string;
  ticketNo: string;
  startedAt: string; // ISO string
  endedAt: string;   // ISO string
  durationSec: number;
  plannedSec: number | null;
  mode: TimerMode;
  stationId: string;
  stationName: string;
  landscape: LandscapeId;
  distanceKm: number;
  tagId: string | null;
  microGoal: string;
  note: string;
  completedFull: boolean;
  skinId?: string;
}

export interface SoundMix {
  rails: number;     // 0..1
  rain: number;      // 0..1
  fireplace: number; // 0..1
}

export interface AppSettings {
  theme: ThemeMode;
  catPersonality: CatPersonality;
  librarySilent: boolean;
  soundMix: SoundMix;
  showCompanionLamps: boolean;
  demoSpeed: 1 | 60;
  showOnlineCount: boolean;
  tags: FocusTag[];
  activeSkinId: string;
  unlockedSkinIds: string[];
  unlockAllSkinsPreview: boolean;
  bonusFishCoins: number;
  spentFishCoins: number;
  customSkins: CustomSkin[];
  pomodoroAutoCycle: boolean;
  shortBreakMinutes: number;
  longBreakMinutes: number;
}

export interface ActiveTripState {
  id: string;
  mode: TimerMode;
  plannedSec: number; // 0 for pure countup
  stationId: string;
  landscape: LandscapeId;
  tagId: string | null;
  microGoal: string;
  startedAtMs: number;
  accumulatedSec: number;
  lastResumedAtMs: number | null;
  paused: boolean;
  overtimePrompted: boolean;
  switchedToCountup: boolean;
  extendedCount: number;
  skinId?: string;
}

export interface BreakSessionState {
  id: string;
  kind: 'short' | 'long';
  plannedSec: number;
  startedAtMs: number;
  accumulatedSec: number;
  lastResumedAtMs: number | null;
  paused: boolean;
  completedCycleIndex: number; // 本次完成后的当日番茄轮次 (1, 2, 3, 4...)
  nextFocusMode: TimerMode;
  nextFocusMinutes: number;
  nextTagId: string | null;
  nextMicroGoal: string;
  completedNotified: boolean;
}
