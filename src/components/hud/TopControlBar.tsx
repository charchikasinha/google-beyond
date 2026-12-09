import React, { useRef } from 'react';
import {
  ArrowUpRight,
  Bot,
  Building2,
  Camera,
  Check,
  ChevronDown,
  Coffee,
  Compass,
  Dices,
  DoorOpen,
  EyeOff,
  Gamepad2,
  History,
  Maximize2,
  Minimize2,
  MoonStar,
  Palette,
  SlidersHorizontal,
  Sparkles,
  Store,
  Sun,
  SunMedium,
  Sunrise,
  Sunset,
  Trees,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  ActivityMode,
  GraphicsQuality,
  LocationId,
  TimeOfDay,
  WorldControllerHandle,
} from '../../types/world';
import { useWorldStore } from '../../state/useWorldStore';
import { LOCATION_ORDER, LOCATIONS } from '../../scene/siteLayout';
import {
  ARCHITECTURE_HOTSPOTS,
  EASTER_EGGS,
  PUBLIC_ARTWORKS,
} from '../../data/siteContent';
import {
  getHudTheme,
  GoogleDotsEmblem,
  TIME_OF_DAY_META,
  type HudPopoverId,
} from './hudTheme';

interface TopControlBarProps {
  world: WorldControllerHandle | null;
  activePopover: HudPopoverId;
  onTogglePopover: (id: HudPopoverId) => void;
}

const TIME_OPTIONS: Array<{
  id: TimeOfDay;
  icon: React.ReactNode;
  activeColor: string;
}> = [
  { id: 'morning', icon: <Sunrise className="h-3.5 w-3.5" />, activeColor: 'bg-[#f59e0b] text-white' },
  { id: 'afternoon', icon: <Sun className="h-3.5 w-3.5" />, activeColor: 'bg-[#1a73e8] text-white' },
  {
    id: 'golden-hour',
    icon: <SunMedium className="h-3.5 w-3.5" />,
    activeColor: 'bg-[#ea580c] text-white',
  },
  { id: 'sunset', icon: <Sunset className="h-3.5 w-3.5" />, activeColor: 'bg-[#db2777] text-white' },
  { id: 'night', icon: <MoonStar className="h-3.5 w-3.5" />, activeColor: 'bg-[#4f46e5] text-white' },
];

const ACTIVITY_OPTIONS: Array<{
  id: ActivityMode;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'quiet',
    label: 'Quiet Morning',
    shortLabel: 'Quiet',
    description: 'Peaceful strolls, serene café ambience & gentle birdsong',
  },
  {
    id: 'lively',
    label: 'Busy Afternoon',
    shortLabel: 'Busy',
    description: 'Bustling plaza, shoppers, patio diners & cruising GBikes',
  },
  {
    id: 'event',
    label: 'Special Event',
    shortLabel: 'Event',
    description: 'Packed Huddle workshop, lively art plaza & festival energy',
  },
];

const QUALITY_OPTIONS: Array<{ id: GraphicsQuality; label: string; detail: string }> = [
  { id: 'low', label: 'Low', detail: '1× DPR · Fastest' },
  { id: 'medium', label: 'Medium', detail: '1.5× DPR · Balanced' },
  { id: 'high', label: 'High', detail: '2× DPR · Full Shadows' },
];

const PHYSICAL_DESTINATIONS: Array<{
  id: LocationId;
  label: string;
  sublabel: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'google-store',
    label: 'Google Store',
    sublabel: 'Pixel, Watch, Nest & MV Merch',
    icon: <Store className="h-3.5 w-3.5 text-[#4285F4]" />,
  },
  {
    id: 'cafe',
    label: 'Café @ Mountain View',
    sublabel: 'Sightglass Espresso & Bowls',
    icon: <Coffee className="h-3.5 w-3.5 text-[#D97706]" />,
  },
  {
    id: 'cafe-patio',
    label: 'Café Outdoor Deck',
    sublabel: 'Expanded Dark-Wood Terrace',
    icon: <Sun className="h-3.5 w-3.5 text-[#EA4335]" />,
  },
  {
    id: 'huddle',
    label: 'The Huddle',
    sublabel: 'Workshops & Community Hub',
    icon: <Users className="h-3.5 w-3.5 text-[#34A853]" />,
  },
  {
    id: 'office-entrance',
    label: 'Office Entrance',
    sublabel: 'Cedar Pavilion · Googlers & Guests',
    icon: <DoorOpen className="h-3.5 w-3.5 text-[#9c6b43]" />,
  },
  {
    id: 'art-walk',
    label: 'Public Art Walk',
    sublabel: '6 Burning Man Project Works',
    icon: <Palette className="h-3.5 w-3.5 text-[#A142F4]" />,
  },
  {
    id: 'gardens',
    label: 'Native Gardens',
    sublabel: 'Coast Live Oaks & GBikes',
    icon: <Trees className="h-3.5 w-3.5 text-[#34A853]" />,
  },
  {
    id: 'canopy-overlook',
    label: 'Canopy Overlook',
    sublabel: 'Dragonscale Solar Panorama',
    icon: <Building2 className="h-3.5 w-3.5 text-[#1a73e8]" />,
  },
];

interface LuckyAdventure {
  title: string;
  subtitle: string;
  run: (world: WorldControllerHandle | null) => void;
}

export const TopControlBar: React.FC<TopControlBarProps> = ({
  world,
  activePopover,
  onTogglePopover,
}) => {
  const currentZone = useWorldStore((s) => s.currentZone);
  const timeOfDay = useWorldStore((s) => s.timeOfDay);
  const activityMode = useWorldStore((s) => s.activityMode);
  const graphicsQuality = useWorldStore((s) => s.graphicsQuality);
  const discoveryMode = useWorldStore((s) => s.discoveryMode);
  const audio = useWorldStore((s) => s.audio);
  const isFullscreen = useWorldStore((s) => s.isFullscreen);
  const fps = useWorldStore((s) => s.fps);
  const coffeeOrder = useWorldStore((s) => s.coffeeOrder);

  const visitedZones = useWorldStore((s) => s.visitedZones);
  const inspectedArtIds = useWorldStore((s) => s.inspectedArtIds);
  const discoveredHotspots = useWorldStore((s) => s.discoveredHotspots);
  const collectedEggs = useWorldStore((s) => s.collectedEggs);

  const setTimeOfDay = useWorldStore((s) => s.setTimeOfDay);
  const setActivityMode = useWorldStore((s) => s.setActivityMode);
  const setGraphicsQuality = useWorldStore((s) => s.setGraphicsQuality);
  const toggleDiscoveryMode = useWorldStore((s) => s.toggleDiscoveryMode);
  const setAudioSettings = useWorldStore((s) => s.setAudioSettings);
  const toggleMute = useWorldStore((s) => s.toggleMute);
  const setPhotoMode = useWorldStore((s) => s.setPhotoMode);
  const setUiVisible = useWorldStore((s) => s.setUiVisible);
  const openModal = useWorldStore((s) => s.openModal);
  const pickupCoffeeOrder = useWorldStore((s) => s.pickupCoffeeOrder);
  const showToast = useWorldStore((s) => s.showToast);

  const lastLuckyIndexRef = useRef<number>(-1);
  const theme = getHudTheme(timeOfDay);

  const totalZones = LOCATION_ORDER.length;
  const visitedActiveZonesCount = visitedZones.filter((z) => LOCATION_ORDER.includes(z)).length;
  const totalArt = Math.max(6, PUBLIC_ARTWORKS.length);
  const totalHotspots = Math.max(8, ARCHITECTURE_HOTSPOTS.length);
  const totalEggs = Math.max(10, EASTER_EGGS.length);

  const discoveredTotal =
    visitedActiveZonesCount +
    inspectedArtIds.length +
    discoveredHotspots.length +
    collectedEggs.length;
  const overallTotal = totalZones + totalArt + totalHotspots + totalEggs;
  const overallPct = Math.min(100, Math.round((discoveredTotal / overallTotal) * 100));

  const currentActivity =
    ACTIVITY_OPTIONS.find((a) => a.id === activityMode) ?? ACTIVITY_OPTIONS[1];

  const handleToggleFullscreen = () => {
    world?.unlockAudio();
    world?.playUiChime('click');
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleTeleport = (locId: LocationId) => {
    if (!world) return;
    world.unlockAudio();
    world.teleportToLocation(locId, false);
    onTogglePopover(null);
    const loc = LOCATIONS[locId];
    if (loc) {
      showToast(`Arrived at ${loc.name}`, loc.description.slice(0, 74) + '…');
    }
  };

  const handleFeelingLucky = () => {
    world?.unlockAudio();
    onTogglePopover(null);

    const store = useWorldStore.getState();
    const adventures: LuckyAdventure[] = [
      {
        title: "I'm Feeling Lucky · Inside Halo",
        subtitle: 'Stepped inside SOFTlab’s dichroic acrylic prism pavilion',
        run: (w) => {
          w?.teleportTo([31.5, 0, 44.5], [38, 2.8, 47], 'first-person', false);
        },
      },
      {
        title: "I'm Feeling Lucky · Spin Rockspinner!",
        subtitle: 'Gave Zachary Coffin’s multi-ton granite boulder a spin',
        run: (w) => {
          w?.teleportTo([-31.5, 0, 43.5], [-36, 1.5, 43], 'first-person', false);
          store.triggerArtAction('art-rockspinner');
          window.dispatchEvent(
            new CustomEvent('gve:art-action', {
              detail: { artId: 'art-rockspinner', action: 'spin' },
            }),
          );
        },
      },
      {
        title: "I'm Feeling Lucky · Beneath The Orb",
        subtitle: '6,441 perforated aluminum parts & 217,847 rivets overhead',
        run: (w) => {
          w?.teleportTo([-6.5, 0, 42.5], [2, 4.6, 36], 'first-person', false);
        },
      },
      {
        title: "I'm Feeling Lucky · Quantum Vanish Axis",
        subtitle: 'Step sideways around Quantum Meditation II to watch it appear & vanish',
        run: (w) => {
          w?.teleportTo([16, 0, 53.5], [16, 1.6, 48], 'first-person', false);
        },
      },
      {
        title: "I'm Feeling Lucky · Meet Curious",
        subtitle: '160,000+ hand-set copper pennies sculpted into a California grizzly',
        run: (w) => {
          w?.teleportTo([-25.5, 0, 31.0], [-30, 1.4, 29.5], 'first-person', false);
        },
      },
      {
        title: "I'm Feeling Lucky · Flip Go Discs",
        subtitle: 'Sent a ripple wave across Hou de Sousa’s geodesic Go dome',
        run: (w) => {
          w?.teleportTo([28.5, 0, 30.5], [34, 1.8, 29.5], 'first-person', false);
          store.triggerArtAction('art-go');
          window.dispatchEvent(
            new CustomEvent('gve:art-action', {
              detail: { artId: 'art-go', action: 'flip' },
            }),
          );
        },
      },
      {
        title: "I'm Feeling Lucky · Cedar Office Entrance",
        subtitle: 'Protruding vertical-cedar glass pavilion beside the soaring Google Store',
        run: (w) => {
          w?.teleportToLocation('office-entrance', false);
        },
      },
      {
        title: "I'm Feeling Lucky · Golden Hour Café Deck",
        subtitle: 'Warm California sun over the expanded dark-wood deck & The Orb',
        run: (w) => {
          store.setTimeOfDay('golden-hour');
          w?.teleportToLocation('cafe-patio', false);
        },
      },
      {
        title: "I'm Feeling Lucky · Google Store Pixel Showcase",
        subtitle: 'Inspect flagship Pixel hardware & colorways in 3D',
        run: (w) => {
          w?.teleportToLocation('google-store', false);
          store.openModal('product-inspector', 'pixel');
        },
      },
      {
        title: "I'm Feeling Lucky · Dragonscale Architecture View",
        subtitle: 'Panoramic orbit with sustainability discovery beacons enabled',
        run: (w) => {
          store.setDiscoveryMode(true);
          w?.teleportToLocation('canopy-overlook', false);
        },
      },
      {
        title: "I'm Feeling Lucky · Chrome Dino Arcade",
        subtitle: 'Press Space to jump cacti in the virtual concourse arcade!',
        run: () => {
          store.openModal('chrome-dino');
        },
      },
      {
        title: "I'm Feeling Lucky · Simulated Gemini Live Demo",
        subtitle: 'Ask about Gradient Canopy’s architecture, art & sustainability',
        run: () => {
          store.openModal('gemini-demo');
        },
      },
      {
        title: "I'm Feeling Lucky · Android Mascot Showcase",
        subtitle: 'Customize Bugdroid & browse Android statue history',
        run: () => {
          store.openModal('android-mascot');
        },
      },
    ];

    let idx = Math.floor(Math.random() * adventures.length);
    if (idx === lastLuckyIndexRef.current) {
      idx = (idx + 1) % adventures.length;
    }
    lastLuckyIndexRef.current = idx;

    const chosen = adventures[idx];
    world?.playUiChime('discover');
    chosen.run(world);
    showToast(chosen.title, chosen.subtitle);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2 lg:flex-nowrap">
        {/* ==================== TOP-LEFT CLUSTER ==================== */}
        <div className="relative flex flex-wrap items-center gap-1.5 lg:flex-nowrap">
          {/* Brand & Current Zone Identity Pill */}
          <button
            type="button"
            onClick={() => {
              world?.unlockAudio();
              world?.playUiChime('click');
              onTogglePopover(activePopover === 'explore' ? null : 'explore');
            }}
            className={`pointer-events-auto flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-3 pr-3 text-left ${theme.surface} hover:brightness-105 active:scale-[0.99] transition`}
            title="Open Explore & Discover menu"
          >
            <GoogleDotsEmblem size="sm" />
            <div className="min-w-0 leading-tight">
              <div className={`text-[10px] font-semibold uppercase tracking-[0.12em] ${theme.textMuted}`}>
                Gradient Canopy
              </div>
              <div className={`flex items-center gap-1 text-xs font-semibold ${theme.textPrimary}`}>
                <span className="max-w-[140px] truncate 2xl:max-w-[180px]">
                  {LOCATIONS[currentZone]?.name ?? currentZone}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                    activePopover === 'explore' ? 'rotate-180' : ''
                  } ${theme.textMuted}`}
                />
              </div>
            </div>
          </button>

          {/* Compact Discovery Progress Pill */}
          <button
            type="button"
            onClick={() => {
              world?.unlockAudio();
              world?.playUiChime('click');
              onTogglePopover(activePopover === 'explore' ? null : 'explore');
            }}
            className={`pointer-events-auto hidden shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-medium sm:inline-flex ${
              activePopover === 'explore' ? theme.pillButtonActive : theme.surface
            } transition`}
            title="Discovery Progress & Virtual Experiences"
          >
            <Compass className="h-3.5 w-3.5 text-[#34A853]" />
            <span>Discover</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                activePopover === 'explore'
                  ? 'bg-white/20 text-white'
                  : theme.badge
              }`}
            >
              {overallPct}%
            </span>
            <span className={`text-[10px] ${activePopover === 'explore' ? 'text-white/85' : theme.textMuted}`}>
              🥚 {collectedEggs.length}/{totalEggs}
            </span>
          </button>

          {/* Signature Google "I'm Feeling Lucky" Pill */}
          <button
            type="button"
            onClick={handleFeelingLucky}
            className={`pointer-events-auto group inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-semibold ${theme.surface} hover:ring-2 hover:ring-[#4285F4]/45 active:scale-95 transition`}
            title="Teleport to a surprise campus highlight or experience!"
          >
            <Dices className="h-3.5 w-3.5 text-[#EA4335] transition-transform duration-300 group-hover:rotate-180" />
            <span className="hidden xl:inline">I’m Feeling Lucky</span>
            <span className="xl:hidden">Lucky</span>
          </button>

          {/* Live Coffee Order Badge (when active) */}
          {coffeeOrder.status !== 'idle' && (
            <button
              type="button"
              onClick={() => {
                world?.unlockAudio();
                if (coffeeOrder.status === 'ready') {
                  world?.playUiChime('order');
                  pickupCoffeeOrder();
                } else {
                  world?.playUiChime('open');
                  openModal('cafe-menu');
                }
              }}
              className={`pointer-events-auto inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-semibold shadow-md transition active:scale-95 ${
                coffeeOrder.status === 'ready'
                  ? 'bg-[#34A853] text-white hover:brightness-105'
                  : 'bg-[#f59e0b] text-white hover:brightness-105'
              }`}
            >
              <Coffee className="h-3.5 w-3.5" />
              <span>
                {coffeeOrder.status === 'ready'
                  ? `Order #${coffeeOrder.orderNumber ?? ''} Ready · Pick Up`
                  : `Brewing #${coffeeOrder.orderNumber ?? ''}...`}
              </span>
            </button>
          )}

          {/* ==================== EXPLORE & DISCOVER POPOVER ==================== */}
          {activePopover === 'explore' && (
            <div
              className={`pointer-events-auto absolute left-0 top-[calc(100%+10px)] z-30 w-[min(92vw,420px)] max-h-[calc(100vh-140px)] overflow-y-auto rounded-3xl p-4 ${theme.surfaceElevated}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GoogleDotsEmblem size="sm" />
                  <h2 className={`font-display text-sm font-semibold ${theme.textPrimary}`}>
                    Explore & Discover
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      world?.playUiChime('open');
                      onTogglePopover(null);
                      openModal('discovery-log');
                    }}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${theme.subtleButton}`}
                  >
                    Full Log
                  </button>
                  <button
                    type="button"
                    onClick={() => onTogglePopover(null)}
                    className={`rounded-full p-1 ${theme.pillButton}`}
                    aria-label="Close Explore menu"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Discovery Completion Tracker */}
              <div className="mb-4 grid grid-cols-4 gap-1.5">
                {[
                  { label: 'Zones', count: visitedActiveZonesCount, max: totalZones, color: '#4285F4' },
                  { label: 'Artworks', count: inspectedArtIds.length, max: totalArt, color: '#A142F4' },
                  { label: 'Arch', count: discoveredHotspots.length, max: totalHotspots, color: '#34A853' },
                  { label: 'Eggs', count: collectedEggs.length, max: totalEggs, color: '#FBBC04' },
                ].map((stat) => {
                  const pct = Math.min(100, Math.round((stat.count / stat.max) * 100));
                  return (
                    <div
                      key={stat.label}
                      className={`rounded-2xl p-2 text-center ${
                        theme.isDark ? 'bg-white/[0.06]' : 'bg-[#f8f9fa]'
                      }`}
                    >
                      <div className={`text-xs font-bold ${theme.textPrimary}`}>
                        {stat.count}/{stat.max}
                      </div>
                      <div className={`text-[10px] ${theme.textMuted}`}>{stat.label}</div>
                      <div
                        className={`mt-1.5 h-1 w-full overflow-hidden rounded-full ${
                          theme.isDark ? 'bg-white/10' : 'bg-black/10'
                        }`}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: stat.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Section 1: Physical Destinations */}
              <div className="mb-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className={`text-[10px] font-bold uppercase tracking-[0.12em] ${theme.textMuted}`}>
                    Physical Campus Spaces
                  </span>
                  <span className={`text-[10px] ${theme.textMuted}`}>Click to teleport</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {PHYSICAL_DESTINATIONS.map((dest) => {
                    const visited = visitedZones.includes(dest.id);
                    const active = currentZone === dest.id;
                    return (
                      <button
                        key={dest.id}
                        type="button"
                        onClick={() => handleTeleport(dest.id)}
                        className={`flex items-start gap-2 rounded-2xl p-2.5 text-left transition ${
                          active
                            ? 'bg-[#1a73e8]/15 ring-1 ring-[#1a73e8]'
                            : theme.isDark
                              ? 'bg-white/[0.05] hover:bg-white/[0.11]'
                              : 'bg-[#f8f9fa] hover:bg-[#eef2f6]'
                        }`}
                      >
                        <span className="mt-0.5 shrink-0">{dest.icon}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className={`truncate text-xs font-semibold ${theme.textPrimary}`}>
                              {dest.label}
                            </span>
                            {visited && (
                              <Check className="h-3 w-3 shrink-0 text-[#34A853]" />
                            )}
                          </div>
                          <div className={`truncate text-[10px] ${theme.textMuted}`}>
                            {dest.sublabel}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Virtual Discovery Experiences */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className={`text-[10px] font-bold uppercase tracking-[0.12em] ${theme.textMuted}`}>
                    Virtual Discovery Experiences
                  </span>
                  <span
                    className={`rounded-full bg-[#4285F4]/15 px-2 py-0.5 text-[9px] font-semibold ${
                      theme.isDark ? 'text-[#8ab4f8]' : 'text-[#1a73e8]'
                    }`}
                  >
                    Virtual Discovery
                  </span>
                </div>
                <div className="space-y-1.5">
                  {[
                    {
                      title: 'Google History Timeline',
                      subtitle: '1998 Menlo Park Garage → 2026 Gradient Canopy & AI',
                      icon: <History className="h-4 w-4 text-[#4285F4]" />,
                      onClick: () => openModal('google-history'),
                    },
                    {
                      title: 'Google Doodles Archive',
                      subtitle: '8 iconic real interactive Doodles (1998–2021)',
                      icon: <Palette className="h-4 w-4 text-[#EA4335]" />,
                      onClick: () => openModal('doodle-gallery'),
                    },
                    {
                      title: 'Playable Chrome Dino Arcade',
                      subtitle: '60fps T-Rex runner with day/night cycle & high score',
                      icon: <Gamepad2 className="h-4 w-4 text-[#34A853]" />,
                      onClick: () => openModal('chrome-dino'),
                    },
                    {
                      title: 'Simulated Gemini Live Demo',
                      subtitle: 'Offline guide to architecture, art, store & sustainability',
                      icon: <Sparkles className="h-4 w-4 text-[#A142F4]" />,
                      onClick: () => openModal('gemini-demo'),
                    },
                    {
                      title: 'Android Mascot Showcase',
                      subtitle: 'Customize Bugdroid & explore Android statue history',
                      icon: <Bot className="h-4 w-4 text-[#3DDC84]" />,
                      onClick: () => openModal('android-mascot'),
                    },
                  ].map((exp) => (
                    <button
                      key={exp.title}
                      type="button"
                      onClick={() => {
                        world?.unlockAudio();
                        world?.playUiChime('open');
                        onTogglePopover(null);
                        exp.onClick();
                      }}
                      className={`group flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition ${
                        theme.isDark
                          ? 'bg-white/[0.05] hover:bg-white/[0.11]'
                          : 'bg-[#f8f9fa] hover:bg-[#eef2f6]'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          theme.isDark ? 'bg-white/10' : 'bg-black/[0.05]'
                        }`}
                      >
                        {exp.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className={`text-xs font-semibold ${theme.textPrimary}`}>
                          {exp.title}
                        </div>
                        <div className={`truncate text-[10px] ${theme.textMuted}`}>
                          {exp.subtitle}
                        </div>
                      </div>
                      <ArrowUpRight
                        className={`h-3.5 w-3.5 shrink-0 opacity-40 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 ${theme.textMuted}`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ==================== TOP-RIGHT CLUSTER ==================== */}
        <div className="relative flex flex-wrap items-center justify-end gap-1.5 lg:flex-nowrap">
          {/* Time of Day 5-Mode Switcher */}
          <div
            className={`pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-full p-1 ${theme.surface}`}
            role="group"
            aria-label="Time of day"
          >
            {TIME_OPTIONS.map((opt) => {
              const active = timeOfDay === opt.id;
              const meta = TIME_OF_DAY_META[opt.id];
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    world?.unlockAudio();
                    world?.playUiChime('click');
                    setTimeOfDay(opt.id);
                  }}
                  title={`Time of Day: ${meta.label}`}
                  className={`inline-flex whitespace-nowrap items-center gap-1 rounded-full py-1.5 text-[11px] font-medium transition-all duration-150 ${
                    active ? `${opt.activeColor} px-2.5` : `${theme.pillButton} px-2`
                  }`}
                >
                  {opt.icon}
                  <span className={active ? 'inline' : 'hidden min-[1680px]:inline'}>
                    {meta.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Architectural Discovery Mode Toggle */}
          <button
            type="button"
            onClick={() => {
              world?.unlockAudio();
              world?.playUiChime(discoveryMode ? 'click' : 'discover');
              toggleDiscoveryMode();
              if (!discoveryMode) {
                showToast(
                  'Architecture Discovery Active',
                  'Glowing sustainability & canopy beacons are now visible across campus',
                );
              }
            }}
            className={`pointer-events-auto inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-semibold transition-all ${
              discoveryMode
                ? 'bg-[#1a73e8] text-white shadow-[0_4px_16px_rgba(26,115,232,0.42)]'
                : theme.surface
            }`}
            title="Highlight Gradient Canopy sustainability & architecture hotspots"
          >
            <Building2 className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Architecture</span>
            {discoveryMode && (
              <span className="h-1.5 w-1.5 rounded-full bg-[#a8dab5] animate-pulse" />
            )}
          </button>

          {/* Compact Utility Controls Capsule (Activity, Audio, Photo, Quality, Fullscreen) */}
          <div className={`pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-full p-1 ${theme.surface}`}>
            {/* Activity Mode selector */}
            <button
              type="button"
              onClick={() => {
                world?.unlockAudio();
                world?.playUiChime('click');
                onTogglePopover(activePopover === 'activity' ? null : 'activity');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-medium ${
                activePopover === 'activity' ? theme.pillButtonActive : theme.pillButton
              }`}
              title={`Campus Activity: ${currentActivity.label}`}
            >
              <Users className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">{currentActivity.shortLabel}</span>
            </button>

            {/* Audio Controls */}
            <button
              type="button"
              onClick={() => {
                world?.unlockAudio();
                world?.playUiChime('click');
                onTogglePopover(activePopover === 'audio' ? null : 'audio');
              }}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${
                activePopover === 'audio' ? theme.pillButtonActive : theme.pillButton
              }`}
              title={audio.muted ? 'Audio Muted (Click to adjust)' : 'Audio & Soundscape Controls'}
              aria-label="Audio Controls"
            >
              {audio.muted ? (
                <VolumeX className="h-3.5 w-3.5 text-[#EA4335]" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
            </button>

            {/* Photo Mode */}
            <button
              type="button"
              onClick={() => {
                world?.unlockAudio();
                world?.playUiChime('click');
                onTogglePopover(null);
                setPhotoMode(true);
              }}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${theme.pillButton}`}
              title="Photo Mode Viewfinder (P)"
              aria-label="Photo Mode"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>

            {/* Graphics Quality & Display */}
            <button
              type="button"
              onClick={() => {
                world?.unlockAudio();
                world?.playUiChime('click');
                onTogglePopover(activePopover === 'settings' ? null : 'settings');
              }}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${
                activePopover === 'settings' ? theme.pillButtonActive : theme.pillButton
              }`}
              title={`Graphics Quality: ${graphicsQuality.toUpperCase()}`}
              aria-label="Graphics & Display Settings"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${theme.pillButton}`}
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* ==================== ACTIVITY MODE POPOVER ==================== */}
          {activePopover === 'activity' && (
            <div
              className={`pointer-events-auto absolute right-0 top-[calc(100%+10px)] z-30 w-72 rounded-3xl p-4 ${theme.surfaceElevated}`}
            >
              <div className="mb-2.5 flex items-center justify-between">
                <span className={`text-xs font-semibold ${theme.textPrimary}`}>
                  Campus Activity Mode
                </span>
                <button
                  type="button"
                  onClick={() => onTogglePopover(null)}
                  className={`rounded-full p-1 ${theme.pillButton}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-1.5">
                {ACTIVITY_OPTIONS.map((opt) => {
                  const active = activityMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        world?.playUiChime('click');
                        setActivityMode(opt.id);
                        onTogglePopover(null);
                      }}
                      className={`w-full rounded-2xl p-2.5 text-left transition ${
                        active
                          ? 'bg-[#1a73e8]/15 ring-1 ring-[#1a73e8]'
                          : theme.isDark
                            ? 'bg-white/[0.05] hover:bg-white/[0.1]'
                            : 'bg-[#f8f9fa] hover:bg-[#eef2f6]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-semibold ${theme.textPrimary}`}>
                          {opt.label}
                        </span>
                        {active && <Check className="h-3.5 w-3.5 text-[#1a73e8]" />}
                      </div>
                      <p className={`mt-0.5 text-[11px] ${theme.textMuted}`}>
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== AUDIO MIXER POPOVER ==================== */}
          {activePopover === 'audio' && (
            <div
              className={`pointer-events-auto absolute right-0 top-[calc(100%+10px)] z-30 w-72 rounded-3xl p-4 ${theme.surfaceElevated}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className={`text-xs font-semibold ${theme.textPrimary}`}>
                  Spatial Soundscape
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      world?.unlockAudio();
                      toggleMute();
                    }}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      audio.muted
                        ? 'bg-[#EA4335] text-white'
                        : theme.subtleButton
                    }`}
                  >
                    {audio.muted ? 'Unmute' : 'Mute All'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onTogglePopover(null)}
                    className={`rounded-full p-1 ${theme.pillButton}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className={`space-y-3 text-[11px] ${audio.muted ? 'opacity-50' : ''}`}>
                {[
                  {
                    key: 'masterVolume' as const,
                    label: 'Master Volume',
                    value: audio.masterVolume,
                  },
                  {
                    key: 'ambienceVolume' as const,
                    label: 'Plaza Breeze & Birds',
                    value: audio.ambienceVolume,
                  },
                  {
                    key: 'cafeVolume' as const,
                    label: 'Café Ambience',
                    value: audio.cafeVolume,
                  },
                  {
                    key: 'footstepsVolume' as const,
                    label: 'Footsteps & SFX',
                    value: audio.footstepsVolume,
                  },
                  {
                    key: 'uiVolume' as const,
                    label: 'UI & Discovery Chimes',
                    value: audio.uiVolume,
                  },
                ].map((slider) => (
                  <label key={slider.key} className="block">
                    <div className="mb-1 flex items-center justify-between">
                      <span className={theme.textSecondary}>{slider.label}</span>
                      <span className={`font-mono text-[10px] ${theme.textMuted}`}>
                        {Math.round(slider.value * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={slider.value}
                      onChange={(e) => {
                        world?.unlockAudio();
                        setAudioSettings({
                          [slider.key]: Number(e.target.value),
                          muted: false,
                        });
                      }}
                      className={`h-1.5 w-full cursor-pointer appearance-none rounded-full accent-[#1a73e8] ${
                        theme.isDark ? 'bg-white/20' : 'bg-[#dadce0]'
                      }`}
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* ==================== GRAPHICS & DISPLAY POPOVER ==================== */}
          {activePopover === 'settings' && (
            <div
              className={`pointer-events-auto absolute right-0 top-[calc(100%+10px)] z-30 w-64 rounded-3xl p-4 ${theme.surfaceElevated}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className={`text-xs font-semibold ${theme.textPrimary}`}>
                  Graphics & Display
                </span>
                <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${theme.badge}`}>
                  {fps} FPS
                </span>
              </div>

              <div className="space-y-1.5">
                {QUALITY_OPTIONS.map((q) => {
                  const active = graphicsQuality === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        world?.playUiChime('click');
                        setGraphicsQuality(q.id);
                      }}
                      className={`flex w-full items-center justify-between rounded-2xl px-3 py-2 text-left transition ${
                        active
                          ? 'bg-[#1a73e8]/15 ring-1 ring-[#1a73e8]'
                          : theme.isDark
                            ? 'bg-white/[0.05] hover:bg-white/[0.1]'
                            : 'bg-[#f8f9fa] hover:bg-[#eef2f6]'
                      }`}
                    >
                      <div>
                        <div className={`text-xs font-semibold ${theme.textPrimary}`}>
                          {q.label} Quality
                        </div>
                        <div className={`text-[10px] ${theme.textMuted}`}>{q.detail}</div>
                      </div>
                      {active && <Check className="h-3.5 w-3.5 text-[#1a73e8]" />}
                    </button>
                  );
                })}
              </div>

              <div className={`my-3 h-px w-full ${theme.divider}`} />

              <button
                type="button"
                onClick={() => {
                  onTogglePopover(null);
                  setUiVisible(false);
                }}
                className={`flex w-full items-center justify-between rounded-2xl px-3 py-2 text-xs font-medium ${theme.subtleButton}`}
              >
                <span className="inline-flex items-center gap-2">
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hide HUD Overlay</span>
                </span>
                <kbd className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${theme.kbd}`}>
                  H
                </kbd>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
