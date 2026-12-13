import type { AppDatabase, ThemeColor, Vendor } from '../types/order';

export interface VendorThemeStyles {
  label: string;
  themeHex: string;
  headerBg: string;
  tabActive: string;
  cardSelectedBorder: string;
  cardSelectedBg: string;
  badgeBg: string;
  accentText: string;
  buttonBg: string;
  buttonHover: string;
  softBg: string;
  dotColor: string;
}

/**
 * 靜態 Tailwind class 對照表，避免動態字串拼接在打包時被 Purge
 */
export const VENDOR_THEMES: Record<ThemeColor, VendorThemeStyles> = {
  emerald: {
    label: '翠綠（菜攤）',
    themeHex: '#047857',
    headerBg: 'bg-emerald-700',
    tabActive: 'bg-emerald-700 text-white border-emerald-800 shadow-md',
    cardSelectedBorder: 'border-emerald-600 ring-2 ring-emerald-500',
    cardSelectedBg: 'bg-emerald-50',
    badgeBg: 'bg-emerald-700 text-white',
    accentText: 'text-emerald-800',
    buttonBg: 'bg-emerald-700 text-white',
    buttonHover: 'hover:bg-emerald-800 active:bg-emerald-900',
    softBg: 'bg-emerald-100 text-emerald-900',
    dotColor: 'bg-emerald-600',
  },
  rose: {
    label: '磚紅（肉舖）',
    themeHex: '#be123c',
    headerBg: 'bg-rose-700',
    tabActive: 'bg-rose-700 text-white border-rose-800 shadow-md',
    cardSelectedBorder: 'border-rose-600 ring-2 ring-rose-500',
    cardSelectedBg: 'bg-rose-50',
    badgeBg: 'bg-rose-700 text-white',
    accentText: 'text-rose-800',
    buttonBg: 'bg-rose-700 text-white',
    buttonHover: 'hover:bg-rose-800 active:bg-rose-900',
    softBg: 'bg-rose-100 text-rose-900',
    dotColor: 'bg-rose-600',
  },
  amber: {
    label: '暖橘（乾貨/水果）',
    themeHex: '#b45309',
    headerBg: 'bg-amber-700',
    tabActive: 'bg-amber-700 text-white border-amber-800 shadow-md',
    cardSelectedBorder: 'border-amber-600 ring-2 ring-amber-500',
    cardSelectedBg: 'bg-amber-50',
    badgeBg: 'bg-amber-700 text-white',
    accentText: 'text-amber-900',
    buttonBg: 'bg-amber-700 text-white',
    buttonHover: 'hover:bg-amber-800 active:bg-amber-900',
    softBg: 'bg-amber-100 text-amber-950',
    dotColor: 'bg-amber-600',
  },
  blue: {
    label: '深藍（漁產/水果）',
    themeHex: '#1d4ed8',
    headerBg: 'bg-blue-700',
    tabActive: 'bg-blue-700 text-white border-blue-800 shadow-md',
    cardSelectedBorder: 'border-blue-600 ring-2 ring-blue-500',
    cardSelectedBg: 'bg-blue-50',
    badgeBg: 'bg-blue-700 text-white',
    accentText: 'text-blue-900',
    buttonBg: 'bg-blue-700 text-white',
    buttonHover: 'hover:bg-blue-800 active:bg-blue-900',
    softBg: 'bg-blue-100 text-blue-950',
    dotColor: 'bg-blue-600',
  },
  purple: {
    label: '深紫（雜糧/其他）',
    themeHex: '#7e22ce',
    headerBg: 'bg-purple-700',
    tabActive: 'bg-purple-700 text-white border-purple-800 shadow-md',
    cardSelectedBorder: 'border-purple-600 ring-2 ring-purple-500',
    cardSelectedBg: 'bg-purple-50',
    badgeBg: 'bg-purple-700 text-white',
    accentText: 'text-purple-900',
    buttonBg: 'bg-purple-700 text-white',
    buttonHover: 'hover:bg-purple-800 active:bg-purple-900',
    softBg: 'bg-purple-100 text-purple-950',
    dotColor: 'bg-purple-600',
  },
};

export const COMMON_UNITS: string[] = [
  '斤',
  '兩',
  '把',
  '顆',
  '條',
  '盒',
  '包',
  '支',
  '塊',
  '串',
  '元',
];

export const COMMON_STEPS: number[] = [0.5, 1, 2, 5, 10];

export const VENDOR_EMOJI_OPTIONS: string[] = [
  '🍄',
  '🥬',
  '🥩',
  '🍎',
  '🐟',
  '🥚',
  '🧄',
  '🏪',
];

export const DEFAULT_VENDORS: Vendor[] = [
  {
    id: 'vendor-mushroom',
    name: '山珍香菇行',
    icon: '🍄',
    themeColor: 'amber',
    headerTemplate: '',
    footerTemplate: '',
    items: [
      { id: 'item-wood-ear', name: '木耳', defaultUnit: '斤', step: 1, quickTags: ['乾木耳', '濕木耳'] },
      { id: 'item-shiitake', name: '香菇', defaultUnit: '斤', step: 1, quickTags: ['大朵', '中小朵'] },
      { id: 'item-baby-corn', name: '玉米筍', defaultUnit: '盒', step: 1 },
      { id: 'item-sea-spaghetti', name: '海茸', defaultUnit: '斤', step: 0.5 },
      { id: 'item-daylily', name: '金針', defaultUnit: '斤', step: 0.5 },
      { id: 'item-dried-radish', name: '菜脯', defaultUnit: '斤', step: 1 },
    ],
  },
  {
    id: 'vendor-veggie',
    name: '阿明蔬菜攤',
    icon: '🥬',
    themeColor: 'emerald',
    headerTemplate: '',
    footerTemplate: '',
    items: [
      { id: 'item-cabbage', name: '高麗菜', defaultUnit: '顆', step: 1, quickTags: ['挑脆的', '不要太大顆'] },
      { id: 'item-sweet-potato-leaf', name: '地瓜葉', defaultUnit: '把', step: 1, quickTags: ['要嫩一點'] },
      { id: 'item-water-spinach', name: '空心菜', defaultUnit: '把', step: 1, quickTags: ['要嫩一點'] },
      { id: 'item-tomato', name: '牛番茄', defaultUnit: '斤', step: 0.5 },
      { id: 'item-carrot', name: '紅蘿蔔', defaultUnit: '條', step: 1 },
      { id: 'item-ginger', name: '老薑', defaultUnit: '斤', step: 0.5 },
      { id: 'item-garlic', name: '蒜頭', defaultUnit: '斤', step: 0.5 },
      { id: 'item-scallion', name: '青蔥', defaultUnit: '把', step: 1 },
    ],
  },
  {
    id: 'vendor-meat',
    name: '王記鮮肉舖',
    icon: '🥩',
    themeColor: 'rose',
    headerTemplate: '',
    footerTemplate: '',
    items: [
      { id: 'item-ground-pork', name: '豬絞肉', defaultUnit: '斤', step: 0.5, quickTags: ['絞細一點', '瘦一點'] },
      { id: 'item-pork-shoulder', name: '梅花肉', defaultUnit: '斤', step: 0.5, quickTags: ['切火鍋片', '切塊'] },
      { id: 'item-pork-ribs', name: '排骨', defaultUnit: '斤', step: 1, quickTags: ['剁小塊'] },
      { id: 'item-chicken-leg', name: '去骨雞腿', defaultUnit: '支', step: 1, quickTags: ['切塊', '去皮'] },
    ],
  },
  {
    id: 'vendor-fruit',
    name: '大樹水果行',
    icon: '🍎',
    themeColor: 'blue',
    headerTemplate: '',
    footerTemplate: '',
    items: [
      { id: 'item-apple', name: '蘋果', defaultUnit: '顆', step: 1 },
      { id: 'item-banana', name: '香蕉', defaultUnit: '串', step: 1, quickTags: ['不要太熟'] },
      { id: 'item-guava', name: '芭樂', defaultUnit: '顆', step: 1, quickTags: ['要脆的'] },
      { id: 'item-papaya', name: '木瓜', defaultUnit: '顆', step: 1, quickTags: ['半熟就好'] },
    ],
  },
];

export const DEFAULT_DATABASE: AppDatabase = {
  version: 1,
  vendors: DEFAULT_VENDORS,
};
