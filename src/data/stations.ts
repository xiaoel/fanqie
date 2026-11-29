import { FocusTag, LandscapeId, Station } from '../types';

export const LANDSCAPE_META: Record<
  LandscapeId,
  {
    label: string;
    subtitle: string;
    rangeLabel: string;
    accent: string;
    sceneImage: string;
  }
> = {
  suburb: {
    label: '星夜近郊',
    subtitle: '远山灯火与草间萤火的温柔起跑',
    rangeLabel: '5 - 25 分钟',
    accent: '#C88442',
    sceneImage: '/art/scene_suburb.jpg',
  },
  wheatfield: {
    label: '月夜麦田',
    subtitle: '弯月铺满金色麦浪，驶入平稳心流',
    rangeLabel: '26 - 55 分钟',
    accent: '#C99846',
    sceneImage: '/art/scene_wheatfield.jpg',
  },
  snowtunnel: {
    label: '雪山隧道',
    subtitle: '穿行松林冷雪，屏蔽尘嚣的深度沉浸',
    rangeLabel: '56 - 85 分钟',
    accent: '#688FA8',
    sceneImage: '/art/scene_snowtunnel.jpg',
  },
  sea_sunrise: {
    label: '海上日出',
    subtitle: '跨夜长途终抵灯塔长堤，迎接海面破晓',
    rangeLabel: '86 - 120 分钟',
    accent: '#C85A42',
    sceneImage: '/art/scene_sunrise.jpg',
  },
};

export const STATIONS: Station[] = [
  {
    id: 'firefly-west',
    name: '萤火西站',
    enName: 'FIREFLY WEST',
    landscape: 'suburb',
    landscapeLabel: '星夜近郊',
    minMinutes: 5,
    maxMinutes: 14,
    kmPerMinute: 1.4,
    ticketGrade: '轻松起跑短途票',
    badgeType: 'lantern',
    stampQuote: '迈出第一步，列车就已经驶离站台。',
    mapX: 165,
    mapY: 748,
    lineOrder: 0,
  },
  {
    id: 'sycamore-viaduct',
    name: '梧桐高架',
    enName: 'SYCAMORE VIADUCT',
    landscape: 'suburb',
    landscapeLabel: '星夜近郊',
    minMinutes: 15,
    maxMinutes: 25,
    kmPerMinute: 1.5,
    ticketGrade: '近郊晚风票',
    badgeType: 'star',
    stampQuote: '山坡小屋灯火缓缓后退，思绪开始清晰。',
    mapX: 375,
    mapY: 698,
    lineOrder: 1,
  },
  {
    id: 'wheat-signal',
    name: '麦浪信号所',
    enName: 'WHEAT SIGNAL',
    landscape: 'wheatfield',
    landscapeLabel: '月夜麦田',
    minMinutes: 26,
    maxMinutes: 40,
    kmPerMinute: 1.65,
    ticketGrade: '月夜慢车票',
    badgeType: 'wheat',
    stampQuote: '晚风穿过整片金色麦田，心流稳稳巡航。',
    mapX: 565,
    mapY: 632,
    lineOrder: 2,
  },
  {
    id: 'silver-moon-valley',
    name: '银月谷驿',
    enName: 'SILVER MOON VALLEY',
    landscape: 'wheatfield',
    landscapeLabel: '月夜麦田',
    minMinutes: 41,
    maxMinutes: 55,
    kmPerMinute: 1.72,
    ticketGrade: '跨夜卧铺票',
    badgeType: 'moon',
    stampQuote: '弯月正好，足够把一件事慢慢做透。',
    mapX: 730,
    mapY: 512,
    lineOrder: 3,
  },
  {
    id: 'pine-snow-portal',
    name: '松雪隧道口',
    enName: 'PINE SNOW PORTAL',
    landscape: 'snowtunnel',
    landscapeLabel: '雪山隧道',
    minMinutes: 56,
    maxMinutes: 70,
    kmPerMinute: 1.8,
    ticketGrade: '雪国特快票',
    badgeType: 'pine',
    stampQuote: '穿过雪松与长隧道的静谧，世界只剩手边这一页。',
    mapX: 912,
    mapY: 556,
    lineOrder: 4,
  },
  {
    id: 'glacier-observatory',
    name: '冰川观星台',
    enName: 'GLACIER OBSERVATORY',
    landscape: 'snowtunnel',
    landscapeLabel: '雪山隧道',
    minMinutes: 71,
    maxMinutes: 85,
    kmPerMinute: 1.88,
    ticketGrade: '深冬观星票',
    badgeType: 'snowflake',
    stampQuote: '窗外落雪无声，桌边热茶刚好。',
    mapX: 1052,
    mapY: 404,
    lineOrder: 5,
  },
  {
    id: 'tidal-causeway',
    name: '潮汐长堤',
    enName: 'TIDAL CAUSEWAY',
    landscape: 'sea_sunrise',
    landscapeLabel: '海上日出',
    minMinutes: 86,
    maxMinutes: 105,
    kmPerMinute: 1.95,
    ticketGrade: '海风黎明票',
    badgeType: 'wave',
    stampQuote: '木栈桥延伸进微亮海面，漫长赶路已有回响。',
    mapX: 1208,
    mapY: 318,
    lineOrder: 6,
  },
  {
    id: 'dawn-harbor',
    name: '破晓海湾',
    enName: 'DAWN HARBOR',
    landscape: 'sea_sunrise',
    landscapeLabel: '海上日出',
    minMinutes: 106,
    maxMinutes: 120,
    kmPerMinute: 2.05,
    ticketGrade: '晨光头等纪念票',
    badgeType: 'lighthouse',
    stampQuote: '你坐完了一整程跨夜慢车，灯塔下已染上桃橘晨光。',
    mapX: 1188,
    mapY: 146,
    lineOrder: 7,
  },
];

export const DEFAULT_TAGS: FocusTag[] = [
  { id: 'tag-english', name: '考研英语', color: '#C88442' },
  { id: 'tag-code', name: '代码开发', color: '#6E9168' },
  { id: 'tag-reading', name: '深度阅读', color: '#688FA8' },
  { id: 'tag-writing', name: '论文写作', color: '#C99846' },
  { id: 'tag-sketch', name: '设计手绘', color: '#C85A42' },
];

export function getStationByMinutes(minutes: number): Station {
  const clamped = Math.max(5, Math.min(120, Math.round(minutes)));
  const found = STATIONS.find(
    (s) => clamped >= s.minMinutes && clamped <= s.maxMinutes
  );
  return found ?? STATIONS[STATIONS.length - 1];
}

export function getStationById(id: string): Station {
  return STATIONS.find((s) => s.id === id) ?? STATIONS[0];
}

export function getLandscapeByMinutes(minutes: number): LandscapeId {
  return getStationByMinutes(minutes).landscape;
}

export function estimateDistanceKm(durationSec: number, station: Station): number {
  const safeSec = Math.max(0, durationSec);
  const mins = safeSec / 60;
  if (mins < 1) {
    return Math.max(0.1, Number((mins * station.kmPerMinute).toFixed(1)));
  }
  return Math.max(1, Math.round(mins * station.kmPerMinute));
}

export function formatMinutesHuman(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  if (safe > 0 && safe < 60) {
    return `${safe}s`;
  }
  const totalMins = Math.floor(safe / 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h <= 0) {
    return `${String(m).padStart(2, '0')}m`;
  }
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
}

export function formatClockMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
