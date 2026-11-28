import { CustomSkin, SoundMix } from '../types';

export type SkinCategory = 'railway' | 'illustrated' | 'pixel';
export type SkinParticleMode =
  | 'auto'
  | 'fireflies'
  | 'steam'
  | 'snow'
  | 'sunbeam'
  | 'pot-steam'
  | 'stars'
  | 'none';

export interface SkinRecommendedMix {
  train: number;
  rain: number;
  clock: number;
  fire: number;
}

export interface BuiltInSkin {
  id: string;
  name: string;
  stationName: string;
  subtitle: string;
  category: SkinCategory;
  tags: string[];
  cost: number;
  imageUrl: string;
  recommendedMix: SkinRecommendedMix;
  particleMode: SkinParticleMode;
  isAutoDynamic?: boolean;
  isTrainScene: boolean;
}

export interface ResolvedSkinMeta {
  id: string;
  name: string;
  stationName: string;
  subtitle: string;
  isAutoDynamic: boolean;
  imageUrl: string;
  particleMode: SkinParticleMode;
  recommendedMix: SkinRecommendedMix;
  isCustom: boolean;
  isTrainScene: boolean;
}

export const BUILT_IN_SKINS: BuiltInSkin[] = [
  {
    id: 'nighttrain-auto',
    name: '夜行慢车·四季专线',
    stationName: '列车动态沿线',
    subtitle: '随专注时长从星夜近郊、月夜麦田、雪山隧道一路驶向破晓海湾',
    category: 'railway',
    tags: ['默认主力', '随专注动态切换'],
    cost: 0,
    imageUrl: '/art/scene_wheatfield.jpg',
    recommendedMix: { train: 0.45, rain: 0.25, clock: 0.15, fire: 0.15 },
    particleMode: 'auto',
    isAutoDynamic: true,
    isTrainScene: true,
  },
  {
    id: 'suburb-night',
    name: '星夜近郊·萤火西站',
    stationName: '萤火西站',
    subtitle: '远山暖灯小屋与夏夜草间微光，适合轻盈开启每晚第一程',
    category: 'railway',
    tags: ['列车站台', '夏夜萤火'],
    cost: 10,
    imageUrl: '/art/scene_suburb.jpg',
    recommendedMix: { train: 0.5, rain: 0.35, clock: 0.1, fire: 0 },
    particleMode: 'fireflies',
    isTrainScene: true,
  },
  {
    id: 'wheatfield-moon',
    name: '月夜麦田·麦浪信号所',
    stationName: '麦浪信号所',
    subtitle: '弯月高悬的金色麦浪旷野，稳定匀速的心流巡航站',
    category: 'railway',
    tags: ['列车站台', '静谧月光'],
    cost: 15,
    imageUrl: '/art/scene_wheatfield.jpg',
    recommendedMix: { train: 0.55, rain: 0, clock: 0.25, fire: 0.2 },
    particleMode: 'steam',
    isTrainScene: true,
  },
  {
    id: 'snow-pine',
    name: '雪山隧道·冰川观星台',
    stationName: '冰川观星台',
    subtitle: '月夜雪松与凛冽雪峰无声飘雪，屏蔽一切外界干扰',
    category: 'railway',
    tags: ['列车站台', '冬夜飘雪'],
    cost: 20,
    imageUrl: '/art/scene_snowtunnel.jpg',
    recommendedMix: { train: 0.35, rain: 0, clock: 0.2, fire: 0.5 },
    particleMode: 'snow',
    isTrainScene: true,
  },
  {
    id: 'sea-sunrise',
    name: '海上日出·破晓海湾',
    stationName: '破晓海湾',
    subtitle: '桃杏橘晨光漫过海面与远方灯塔，把漫长黑夜熬成温柔日出',
    category: 'railway',
    tags: ['列车站台', '晨曦治愈'],
    cost: 25,
    imageUrl: '/art/scene_sunrise.jpg',
    recommendedMix: { train: 0.4, rain: 0.3, clock: 0.1, fire: 0.15 },
    particleMode: 'steam',
    isTrainScene: true,
  },
  {
    id: 'sunny-cat',
    name: '橘猫午后书房·日光花房站',
    stationName: '日光花房站',
    subtitle: '鼠尾草绿天鹅绒椅、黄铜台灯与雏菊花瓶，陪橘猫打个午后专注盹',
    category: 'illustrated',
    tags: ['彩铅绘本', '午后阳光'],
    cost: 20,
    imageUrl: '/art/skin_sunny_cat.jpg',
    recommendedMix: { train: 0, rain: 0.15, clock: 0.45, fire: 0.25 },
    particleMode: 'sunbeam',
    isTrainScene: false,
  },
  {
    id: 'midnight-kitchen',
    name: '小猫深夜食堂·深夜灶台站',
    stationName: '深夜灶台站',
    subtitle: '星空瓷砖夜窗与咕嘟冒热气的陶锅，戴厨师帽小猫陪你熬夜写完',
    category: 'illustrated',
    tags: ['治愈美食', '夜宵伴读'],
    cost: 25,
    imageUrl: '/art/skin_midnight_kitchen.jpg',
    recommendedMix: { train: 0, rain: 0.4, clock: 0.1, fire: 0.55 },
    particleMode: 'pot-steam',
    isTrainScene: false,
  },
  {
    id: 'pixel-space',
    name: '星际像素观测舱·星云观象台',
    stationName: '星云观象台',
    subtitle: '暖复古像素天文窗、土星环与粉色星云，黑猫星铃陪你放空入定',
    category: 'pixel',
    tags: ['复古像素', '宇宙放空'],
    cost: 30,
    imageUrl: '/art/skin_pixel_space.jpg',
    recommendedMix: { train: 0.15, rain: 0, clock: 0.5, fire: 0.1 },
    particleMode: 'stars',
    isTrainScene: false,
  },
];

export function skinMixToSoundMix(rec: SkinRecommendedMix): SoundMix {
  return {
    rails: Math.min(1, Number(rec.train.toFixed(2))),
    rain: Math.min(1, Number(rec.rain.toFixed(2))),
    fireplace: Math.min(1, Number(Math.max(rec.fire, rec.clock * 0.45).toFixed(2))),
  };
}

export function formatRecommendedMixLabel(rec: SkinRecommendedMix): string {
  const parts: string[] = [];
  if (rec.train > 0) parts.push(`铁轨 ${Math.round(rec.train * 100)}%`);
  if (rec.rain > 0) parts.push(`雨声 ${Math.round(rec.rain * 100)}%`);
  if (rec.fire > 0) parts.push(`壁炉 ${Math.round(rec.fire * 100)}%`);
  if (rec.clock > 0) parts.push(`轻钟 ${Math.round(rec.clock * 100)}%`);
  return parts.length > 0 ? parts.join(' · ') : '静谧无声';
}

export function resolveSkinMeta(
  skinId: string,
  customSkins: CustomSkin[]
): ResolvedSkinMeta {
  const builtIn = BUILT_IN_SKINS.find((s) => s.id === skinId);
  if (builtIn) {
    return {
      id: builtIn.id,
      name: builtIn.name,
      stationName: builtIn.stationName,
      subtitle: builtIn.subtitle,
      isAutoDynamic: Boolean(builtIn.isAutoDynamic),
      imageUrl: builtIn.imageUrl,
      particleMode: builtIn.particleMode,
      recommendedMix: builtIn.recommendedMix,
      isCustom: false,
      isTrainScene: builtIn.isTrainScene,
    };
  }

  const custom = customSkins.find((s) => s.id === skinId);
  if (custom) {
    return {
      id: custom.id,
      name: custom.name,
      stationName: custom.stationName || custom.name,
      subtitle: custom.subtitle || '我的本地手账定制窗景',
      isAutoDynamic: false,
      imageUrl: custom.imageDataUrl,
      particleMode: 'sunbeam',
      recommendedMix: { train: 0.3, rain: 0.2, clock: 0.15, fire: 0.15 },
      isCustom: true,
      isTrainScene: false,
    };
  }

  const fallback = BUILT_IN_SKINS[0];
  return {
    id: fallback.id,
    name: fallback.name,
    stationName: fallback.stationName,
    subtitle: fallback.subtitle,
    isAutoDynamic: true,
    imageUrl: fallback.imageUrl,
    particleMode: 'auto',
    recommendedMix: fallback.recommendedMix,
    isCustom: false,
    isTrainScene: true,
  };
}
