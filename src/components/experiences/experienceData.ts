import {
  ARCHITECTURE_HOTSPOTS,
  CAFE_MENU,
  EASTER_EGGS,
  GOOGLE_DOODLES,
  GOOGLE_HISTORY,
  HUDDLE_EVENTS,
  POPUP_MAKERS,
  PUBLIC_ARTWORKS,
  STORE_PRODUCTS,
  type ArtworkItem,
  type CafeMenuItem,
  type EasterEggItem,
  type GoogleDoodleItem,
  type HistoryMilestone,
  type HuddleEventItem,
  type HuddleEventSlide,
  type PopupMakerItem,
  type ProductItem,
} from '../../data/siteContent';
import type { Hotspot } from '../../types/world';

export type ProductModelKind =
  | 'pixel-pro'
  | 'pixel-fold'
  | 'pixel-watch'
  | 'pixel-buds'
  | 'nest-thermostat'
  | 'nest-hub'
  | 'mv-merch';

export interface ScreenDemoOption {
  id: string;
  label: string;
  subtitle: string;
  mode: 'camera' | 'gemini' | 'fitness' | 'climate' | 'anc' | 'hub' | 'merch';
}

export interface EnrichedProduct extends ProductItem {
  modelKind: ProductModelKind;
  defaultMerchVariant?: number;
  demos: ScreenDemoOption[];
}

function inferModelKind(product: ProductItem): ProductModelKind {
  const hay = `${product.id} ${product.name}`.toLowerCase();
  if (hay.includes('fold')) return 'pixel-fold';
  if (product.category === 'pixel' || hay.includes('pixel 9') || hay.includes('pixel 10')) {
    return 'pixel-pro';
  }
  if (product.category === 'watch' || hay.includes('watch')) return 'pixel-watch';
  if (product.category === 'buds' || hay.includes('buds')) return 'pixel-buds';
  if (hay.includes('hub') || hay.includes('streamer')) return 'nest-hub';
  if (product.category === 'nest' || hay.includes('thermostat')) return 'nest-thermostat';
  return 'mv-merch';
}

function inferMerchVariant(product: ProductItem): number {
  const hay = `${product.id} ${product.name}`.toLowerCase();
  if (hay.includes('mug')) return 2;
  if (hay.includes('tee') || hay.includes('hoodie') || hay.includes('shirt')) return 1;
  return 0;
}

function buildDemosForProduct(product: ProductItem, kind: ProductModelKind): ScreenDemoOption[] {
  const slideDemos: ScreenDemoOption[] = (product.demoSlides ?? []).slice(0, 3).map((s, idx) => {
    const titleLower = `${s.title} ${s.subtitle}`.toLowerCase();
    let mode: ScreenDemoOption['mode'] = 'gemini';
    if (kind === 'pixel-watch' && idx === 0) mode = 'fitness';
    else if (kind === 'pixel-buds' && idx === 0) mode = 'anc';
    else if (kind === 'nest-thermostat' && idx === 0) mode = 'climate';
    else if (kind === 'nest-hub' && idx === 0) mode = 'hub';
    else if (kind === 'mv-merch') mode = idx === 0 ? 'merch' : 'camera';
    else if (titleLower.includes('camera') || titleLower.includes('photo') || titleLower.includes('telephoto') || titleLower.includes('magic')) {
      mode = 'camera';
    } else if (titleLower.includes('fitness') || titleLower.includes('cardio') || titleLower.includes('pulse') || titleLower.includes('run')) {
      mode = 'fitness';
    } else if (titleLower.includes('anc') || titleLower.includes('noise') || titleLower.includes('silent seal') || titleLower.includes('audio')) {
      mode = 'anc';
    } else if (titleLower.includes('farsight') || titleLower.includes('climate') || titleLower.includes('thermostat') || titleLower.includes('eco')) {
      mode = 'climate';
    } else if (titleLower.includes('dashboard') || titleLower.includes('home') || titleLower.includes('matter')) {
      mode = 'hub';
    }
    return {
      id: `${product.id}-demo-${idx}`,
      label: s.title,
      subtitle: s.subtitle,
      mode,
    };
  });

  if (slideDemos.length >= 2) return slideDemos;

  switch (kind) {
    case 'pixel-pro':
      return [
        { id: 'camera', label: 'Camera / Magic Editor', subtitle: 'Pro 5× Telephoto & Reimagine', mode: 'camera' },
        { id: 'gemini', label: 'Gemini Live', subtitle: 'Real-time Gradient Canopy guide', mode: 'gemini' },
      ];
    case 'pixel-fold':
      return [
        { id: 'gemini', label: 'Gemini Live Split View', subtitle: 'Dual-pane AI assistant', mode: 'gemini' },
        { id: 'camera', label: 'Dual Screen Camera', subtitle: 'Tabletop astrophotography', mode: 'camera' },
      ];
    case 'pixel-watch':
      return [
        { id: 'fitness', label: 'Fitness Rings', subtitle: 'Cardio Load & Readiness 92', mode: 'fitness' },
        { id: 'gemini', label: 'Wrist Assistant', subtitle: 'Quick campus directions', mode: 'gemini' },
      ];
    case 'pixel-buds':
      return [
        { id: 'anc', label: 'Active Noise Cancellation', subtitle: 'Silent Seal 2.0 real-time wave cancel', mode: 'anc' },
        { id: 'gemini', label: 'Gemini Live Audio', subtitle: 'Hands-free voice companion', mode: 'gemini' },
      ];
    case 'nest-thermostat':
      return [
        { id: 'climate', label: 'Smart Climate Dial', subtitle: 'Eco Leaf · 70°F · Solar Grid Peak', mode: 'climate' },
        { id: 'gemini', label: 'Energy Insights', subtitle: 'Net-zero home optimization', mode: 'gemini' },
      ];
    case 'nest-hub':
      return [
        { id: 'hub', label: 'Smart Home Dashboard', subtitle: 'Climate, lighting & solar feed', mode: 'hub' },
        { id: 'climate', label: 'Home Climate Overview', subtitle: 'Multi-room Eco sensors', mode: 'climate' },
      ];
    case 'mv-merch':
      return [
        { id: 'merch', label: 'Campus Heritage Print', subtitle: '2000 N. Shoreline · Mountain View', mode: 'merch' },
        { id: 'camera', label: 'Gradient Canopy Crest', subtitle: 'Dragonscale Architecture Edition', mode: 'camera' },
      ];
  }
}

export function getStoreProducts(): EnrichedProduct[] {
  return STORE_PRODUCTS.map((p) => {
    const modelKind = inferModelKind(p);
    return {
      ...p,
      modelKind,
      defaultMerchVariant: modelKind === 'mv-merch' ? inferMerchVariant(p) : undefined,
      demos: buildDemosForProduct(p, modelKind),
    };
  });
}

export function getPublicArtworks(): ArtworkItem[] {
  return PUBLIC_ARTWORKS;
}

export function getArchitectureHotspots(): Hotspot[] {
  return ARCHITECTURE_HOTSPOTS;
}

export function getCafeMenu(): CafeMenuItem[] {
  return CAFE_MENU;
}

export function getHuddleEvents(): HuddleEventItem[] {
  return HUDDLE_EVENTS;
}

export function getPopupMakers(): PopupMakerItem[] {
  return POPUP_MAKERS;
}

export function getGoogleHistory(): HistoryMilestone[] {
  return GOOGLE_HISTORY;
}

export function getGoogleDoodles(): GoogleDoodleItem[] {
  return GOOGLE_DOODLES;
}

export function getEasterEggs(): EasterEggItem[] {
  return EASTER_EGGS;
}

export function getSlidesForHuddleEvent(event: HuddleEventItem): HuddleEventSlide[] {
  if (event.slides && event.slides.length > 0) {
    return event.slides;
  }
  return [
    {
      title: event.title,
      bullets: [
        event.description,
        `Hosted by ${event.host}`,
        `Schedule: ${event.schedule}`,
      ],
      footer: event.isRealProgram
        ? 'Real Public Program · The Huddle @ Mountain View'
        : 'Simulated Demo Event · The Huddle Preview',
    },
  ];
}
