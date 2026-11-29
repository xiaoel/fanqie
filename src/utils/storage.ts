import {
  ActiveTripState,
  AppSettings,
  BreakSessionState,
  CustomSkin,
  FocusSessionRecord,
} from '../types';
import { DEFAULT_TAGS, estimateDistanceKm, getStationByMinutes } from '../data/stations';

const STORAGE_KEYS = {
  RECORDS: 'nighttrain_records_v1',
  SETTINGS: 'nighttrain_settings_v1',
  ACTIVE_TRIP: 'nighttrain_active_trip_v1',
  ACTIVE_BREAK: 'nighttrain_active_break_v1',
  SEEDED: 'nighttrain_seeded_v1',
  CLEANED_LEGACY_SEEDS: 'nighttrain_seed_migrated_v204',
};

export const DEFAULT_FREE_SKIN_IDS = ['nighttrain-auto', 'cloud-flight', 'alpine-camp'];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'paper',
  catPersonality: 'calm',
  librarySilent: false,
  soundMix: {
    rails: 0.45,
    rain: 0.25,
    fireplace: 0.15,
  },
  showCompanionLamps: true,
  demoSpeed: 1,
  showOnlineCount: true,
  tags: DEFAULT_TAGS,
  activeSkinId: 'nighttrain-auto',
  unlockedSkinIds: [...DEFAULT_FREE_SKIN_IDS],
  unlockAllSkinsPreview: false,
  bonusFishCoins: 30,
  spentFishCoins: 0,
  customSkins: [],
  pomodoroAutoCycle: true,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
};

function makeTicketNo(date: Date, seq: number): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `NT-${yy}${mm}${dd}-${String(seq).padStart(2, '0')}`;
}

export function generateSeedRecords(): FocusSessionRecord[] {
  const now = new Date();
  const blueprint: Array<{
    daysAgo: number;
    hour: number;
    mins: number;
    tagId: string | null;
    mode: 'countdown' | 'countup' | 'micro';
    goal: string;
    note: string;
  }> = [
    { daysAgo: 0, hour: 10, mins: 45, tagId: 'tag-code', mode: 'countdown', goal: '整理季度工作汇报', note: '车厢很安静，一口气理清了核心思路。' },
    { daysAgo: 0, hour: 15, mins: 30, tagId: 'tag-english', mode: 'countdown', goal: '英语真题阅读两篇', note: '长难句拆解顺了很多，没怎么看手机。' },
    { daysAgo: 1, hour: 21, mins: 65, tagId: 'tag-writing', mode: 'countdown', goal: '文献综述第三节', note: '雪山隧道风景很治浮躁，不知不觉延时了10分钟。' },
    { daysAgo: 1, hour: 14, mins: 25, tagId: 'tag-reading', mode: 'countdown', goal: '读完设计心理学第4章', note: '做了三页手写批注。' },
    { daysAgo: 2, hour: 20, mins: 90, tagId: 'tag-sketch', mode: 'countup', goal: '临摹水彩风景习作', note: '正计时没有压迫感，居然一路坐到了潮汐长堤！' },
    { daysAgo: 3, hour: 9, mins: 20, tagId: 'tag-english', mode: 'micro', goal: '先坐5分钟背单词', note: '本来不想学，坐下来后顺势多学了15分钟。' },
    { daysAgo: 4, hour: 22, mins: 50, tagId: 'tag-sketch', mode: 'countdown', goal: '绘制旅行手账插图', note: '壁炉声+雨声太催进入心流了。' },
    { daysAgo: 6, hour: 19, mins: 40, tagId: 'tag-writing', mode: 'countdown', goal: '梳理开题提纲', note: '列清了四个章节的推进重点。' },
    { daysAgo: 7, hour: 21, mins: 110, tagId: 'tag-code', mode: 'countdown', goal: '复盘本周读书笔记', note: '第一次抵达破晓海湾，超有成就感。' },
    { daysAgo: 9, hour: 16, mins: 35, tagId: 'tag-reading', mode: 'countdown', goal: '精读产品设计案例', note: '摘录了几条很受启发的好句子。' },
    { daysAgo: 11, hour: 20, mins: 45, tagId: 'tag-english', mode: 'countdown', goal: '整理作文模板', note: '' },
    { daysAgo: 14, hour: 21, mins: 60, tagId: 'tag-writing', mode: 'countdown', goal: '撰写月度复盘总结', note: '把琐碎待办一件件划掉真踏实。' },
    { daysAgo: 18, hour: 15, mins: 25, tagId: 'tag-sketch', mode: 'countdown', goal: '手绘明信片配色练习', note: '暖暖的纸感色系看着很舒心。' },
    { daysAgo: 22, hour: 20, mins: 75, tagId: 'tag-writing', mode: 'countup', goal: '自由探索整理思路', note: '在冰川观星台下车，心静下来了。' },
    { daysAgo: 28, hour: 11, mins: 30, tagId: 'tag-reading', mode: 'countdown', goal: '重读旧笔记', note: '温故知新。' },
    { daysAgo: 35, hour: 19, mins: 45, tagId: 'tag-english', mode: 'countdown', goal: '听力精听训练', note: '图书馆静音模式太稳了。' },
  ];

  return blueprint.map((item, idx) => {
    const start = new Date(now);
    start.setDate(now.getDate() - item.daysAgo);
    start.setHours(item.hour, 10, 0, 0);
    const end = new Date(start.getTime() + item.mins * 60 * 1000);
    const station = getStationByMinutes(item.mins);
    const durationSec = item.mins * 60;
    return {
      id: `seed-${idx + 1}`,
      ticketNo: makeTicketNo(start, blueprint.length - idx),
      startedAt: start.toISOString(),
      endedAt: end.toISOString(),
      durationSec,
      plannedSec: item.mode === 'countup' ? null : durationSec,
      mode: item.mode,
      stationId: station.id,
      stationName: station.name,
      landscape: station.landscape,
      distanceKm: estimateDistanceKm(durationSec, station),
      tagId: item.tagId,
      microGoal: item.goal,
      note: item.note,
      completedFull: true,
    };
  });
}

function sanitizeCustomSkins(raw: unknown): CustomSkin[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is CustomSkin =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as CustomSkin).id === 'string' &&
      typeof (item as CustomSkin).name === 'string' &&
      typeof (item as CustomSkin).imageDataUrl === 'string'
  );
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const unlocked = Array.isArray(parsed.unlockedSkinIds)
      ? Array.from(
          new Set([
            ...DEFAULT_FREE_SKIN_IDS,
            ...parsed.unlockedSkinIds.filter((s) => typeof s === 'string'),
          ])
        )
      : [...DEFAULT_FREE_SKIN_IDS];

    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      soundMix: {
        ...DEFAULT_SETTINGS.soundMix,
        ...(parsed.soundMix ?? {}),
      },
      tags: Array.isArray(parsed.tags) && parsed.tags.length > 0 ? parsed.tags : DEFAULT_TAGS,
      activeSkinId:
        typeof parsed.activeSkinId === 'string' && parsed.activeSkinId.trim().length > 0
          ? parsed.activeSkinId
          : DEFAULT_SETTINGS.activeSkinId,
      unlockedSkinIds: unlocked,
      unlockAllSkinsPreview:
        typeof parsed.unlockAllSkinsPreview === 'boolean'
          ? parsed.unlockAllSkinsPreview
          : DEFAULT_SETTINGS.unlockAllSkinsPreview,
      bonusFishCoins:
        typeof parsed.bonusFishCoins === 'number' && Number.isFinite(parsed.bonusFishCoins)
          ? parsed.bonusFishCoins
          : DEFAULT_SETTINGS.bonusFishCoins,
      spentFishCoins:
        typeof parsed.spentFishCoins === 'number' && Number.isFinite(parsed.spentFishCoins)
          ? parsed.spentFishCoins
          : DEFAULT_SETTINGS.spentFishCoins,
      customSkins: sanitizeCustomSkins(parsed.customSkins),
      pomodoroAutoCycle:
        typeof parsed.pomodoroAutoCycle === 'boolean'
          ? parsed.pomodoroAutoCycle
          : DEFAULT_SETTINGS.pomodoroAutoCycle,
      shortBreakMinutes:
        typeof parsed.shortBreakMinutes === 'number' &&
        Number.isFinite(parsed.shortBreakMinutes) &&
        parsed.shortBreakMinutes >= 1 &&
        parsed.shortBreakMinutes <= 30
          ? Math.round(parsed.shortBreakMinutes)
          : DEFAULT_SETTINGS.shortBreakMinutes,
      longBreakMinutes:
        typeof parsed.longBreakMinutes === 'number' &&
        Number.isFinite(parsed.longBreakMinutes) &&
        parsed.longBreakMinutes >= 5 &&
        parsed.longBreakMinutes <= 60
          ? Math.round(parsed.longBreakMinutes)
          : DEFAULT_SETTINGS.longBreakMinutes,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadRecords(): FocusSessionRecord[] {
  try {
    const seeded = localStorage.getItem(STORAGE_KEYS.SEEDED);
    const raw = localStorage.getItem(STORAGE_KEYS.RECORDS);
    if (!raw && !seeded) {
      localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.SEEDED, '1');
      localStorage.setItem(STORAGE_KEYS.CLEANED_LEGACY_SEEDS, '1');
      return [];
    }
    if (!raw) {
      if (!localStorage.getItem(STORAGE_KEYS.CLEANED_LEGACY_SEEDS)) {
        localStorage.setItem(STORAGE_KEYS.CLEANED_LEGACY_SEEDS, '1');
      }
      return [];
    }
    const parsed = JSON.parse(raw) as FocusSessionRecord[];
    if (!Array.isArray(parsed)) return [];

    if (!localStorage.getItem(STORAGE_KEYS.CLEANED_LEGACY_SEEDS)) {
      const cleaned = parsed.filter(
        (r) => !(typeof r?.id === 'string' && r.id.startsWith('seed-'))
      );
      if (cleaned.length !== parsed.length) {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(cleaned));
      }
      localStorage.setItem(STORAGE_KEYS.CLEANED_LEGACY_SEEDS, '1');
      return cleaned;
    }

    return parsed;
  } catch {
    return [];
  }
}

export function saveRecords(records: FocusSessionRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
    localStorage.setItem(STORAGE_KEYS.SEEDED, '1');
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadActiveTrip(): ActiveTripState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_TRIP);
    if (!raw) return null;
    return JSON.parse(raw) as ActiveTripState;
  } catch {
    return null;
  }
}

export function saveActiveTrip(trip: ActiveTripState | null): void {
  try {
    if (!trip) {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_TRIP);
    } else {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_TRIP, JSON.stringify(trip));
    }
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadActiveBreak(): BreakSessionState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_BREAK);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BreakSessionState>;
    if (
      !parsed ||
      typeof parsed.id !== 'string' ||
      (parsed.kind !== 'short' && parsed.kind !== 'long') ||
      typeof parsed.plannedSec !== 'number' ||
      !Number.isFinite(parsed.plannedSec) ||
      parsed.plannedSec <= 0
    ) {
      return null;
    }
    return {
      id: parsed.id,
      kind: parsed.kind,
      plannedSec: parsed.plannedSec,
      startedAtMs: typeof parsed.startedAtMs === 'number' ? parsed.startedAtMs : Date.now(),
      accumulatedSec: typeof parsed.accumulatedSec === 'number' ? parsed.accumulatedSec : 0,
      lastResumedAtMs: typeof parsed.lastResumedAtMs === 'number' ? parsed.lastResumedAtMs : null,
      paused: Boolean(parsed.paused),
      completedCycleIndex:
        typeof parsed.completedCycleIndex === 'number' && parsed.completedCycleIndex >= 1
          ? Math.round(parsed.completedCycleIndex)
          : 1,
      nextFocusMode:
        parsed.nextFocusMode === 'countdown' ||
        parsed.nextFocusMode === 'countup' ||
        parsed.nextFocusMode === 'micro'
          ? parsed.nextFocusMode
          : 'countdown',
      nextFocusMinutes:
        typeof parsed.nextFocusMinutes === 'number' && parsed.nextFocusMinutes >= 5
          ? Math.round(parsed.nextFocusMinutes)
          : 25,
      nextTagId: typeof parsed.nextTagId === 'string' ? parsed.nextTagId : null,
      nextMicroGoal: typeof parsed.nextMicroGoal === 'string' ? parsed.nextMicroGoal : '',
      completedNotified: Boolean(parsed.completedNotified),
    };
  } catch {
    return null;
  }
}

export function saveActiveBreak(breakState: BreakSessionState | null): void {
  try {
    if (!breakState) {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_BREAK);
    } else {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_BREAK, JSON.stringify(breakState));
    }
  } catch {
    // Ignore quota errors gracefully
  }
}

export function getTodayCompletedPomodoroCount(records: FocusSessionRecord[]): number {
  const now = new Date();
  return records.filter((r) => isSameLocalDay(r.endedAt, now) && r.completedFull === true).length;
}

export function createNextTicketNo(existingRecords: FocusSessionRecord[]): string {
  const now = new Date();
  const todayCount = existingRecords.filter((r) => isSameLocalDay(r.endedAt, now)).length;
  return makeTicketNo(now, todayCount + 1);
}

export function isSameLocalDay(iso: string, ref: Date): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

export function getTodayFocusSeconds(records: FocusSessionRecord[]): number {
  const now = new Date();
  return records.reduce((acc, r) => {
    if (isSameLocalDay(r.endedAt, now)) {
      return acc + r.durationSec;
    }
    return acc;
  }, 0);
}

/**
 * Pure helper for available fish coins:
 * Every 5 minutes (300s) of cumulative focus earns 1 fish coin,
 * plus starter bonusFishCoins, minus spentFishCoins, floored at 0.
 */
export function getFishCoinBalance(
  records: FocusSessionRecord[],
  settings: AppSettings
): number {
  const totalSeconds = records.reduce((sum, r) => sum + Math.max(0, r.durationSec), 0);
  const earned = Math.floor(totalSeconds / 300);
  const bonus = Number.isFinite(settings.bonusFishCoins) ? settings.bonusFishCoins : 30;
  const spent = Number.isFinite(settings.spentFishCoins) ? settings.spentFishCoins : 0;
  return Math.max(0, earned + bonus - spent);
}
