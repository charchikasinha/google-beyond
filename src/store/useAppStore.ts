import { create } from 'zustand';
import {
  ActivityMode,
  AvatarConfig,
  CameraMode,
  DiscoveryProgress,
  GraphicsQuality,
  InteractiveTarget,
  LocationId,
  SeatPoint,
  TeleportRequest,
  TimeOfDay,
  Vec3,
} from '../types/world';
import { DESTINATIONS, INITIAL_SPAWN } from '../config/worldLayout';

export interface AppState {
  cameraMode: CameraMode;
  previousCameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  activityMode: ActivityMode;
  graphicsQuality: GraphicsQuality;
  audioEnabled: boolean;
  audioVolume: number;

  selectedInteractive: InteractiveTarget | null;
  hoveredInteractive: InteractiveTarget | null;
  seatedAt: SeatPoint | null;

  avatarConfig: AvatarConfig;
  playerPosition: Vec3;
  currentLocation: LocationId;

  discoveryProgress: DiscoveryProgress;
  architecturalDiscoveryMode: boolean;
  guidedTourActive: boolean;
  photoMode: boolean;

  teleportTarget: TeleportRequest | null;

  // Actions
  setCameraMode: (mode: CameraMode) => void;
  setTimeOfDay: (time: TimeOfDay) => void;
  setActivityMode: (mode: ActivityMode) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setAudioEnabled: (enabled: boolean) => void;
  toggleAudio: () => void;
  setAudioVolume: (volume: number) => void;

  setSelectedInteractive: (target: InteractiveTarget | null) => void;
  setHoveredInteractive: (target: InteractiveTarget | null) => void;
  sitAt: (seat: SeatPoint) => void;
  standUp: () => void;

  setAvatarConfig: (patch: Partial<AvatarConfig>) => void;
  setPlayerPosition: (pos: Vec3) => void;
  setCurrentLocation: (loc: LocationId) => void;

  recordVisitedLocation: (loc: LocationId) => void;
  recordInspectedArt: (id: string) => void;
  recordInspectedProduct: (id: string) => void;
  recordCollectedEgg: (id: string) => void;
  recordDiscoveredHotspot: (id: string) => void;

  setArchitecturalDiscoveryMode: (enabled: boolean) => void;
  toggleArchitecturalDiscoveryMode: () => void;
  setGuidedTourActive: (active: boolean) => void;
  toggleGuidedTour: () => void;
  setPhotoMode: (enabled: boolean) => void;
  togglePhotoMode: () => void;

  teleportTo: (locationId: LocationId) => void;
  teleportToPoint: (position: Vec3, lookAt: Vec3, locationId?: LocationId) => void;
  clearTeleportTarget: () => void;
  triggerLuckyTeleport: () => void;
}

const DEFAULT_AVATAR: AvatarConfig = {
  shirtColor: '#4285F4',
  pantsColor: '#3C4043',
  hairColor: '#2C221E',
  skinTone: '#E0AC69',
  accessory: 'lanyard',
};

function appendUnique<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list : [...list, item];
}

export const useAppStore = create<AppState>((set, get) => ({
  cameraMode: 'cinematic',
  previousCameraMode: 'third-person',
  timeOfDay: 'afternoon',
  activityMode: 'busy-afternoon',
  graphicsQuality: 'high',
  audioEnabled: false,
  audioVolume: 0.45,

  selectedInteractive: null,
  hoveredInteractive: null,
  seatedAt: null,

  avatarConfig: DEFAULT_AVATAR,
  playerPosition: [...INITIAL_SPAWN.position],
  currentLocation: 'plaza',

  discoveryProgress: {
    visitedLocations: ['plaza'],
    inspectedArt: [],
    inspectedProducts: [],
    collectedEggs: [],
    discoveredHotspots: [],
  },
  architecturalDiscoveryMode: false,
  guidedTourActive: false,
  photoMode: false,

  teleportTarget: null,

  setCameraMode: (mode) =>
    set((state) => ({
      cameraMode: mode,
      previousCameraMode:
        mode !== 'seated' ? mode : state.previousCameraMode,
      seatedAt: mode === 'seated' ? state.seatedAt : null,
      guidedTourActive: mode === 'cinematic' ? state.guidedTourActive : false,
    })),

  setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
  setActivityMode: (activityMode) => set({ activityMode }),
  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
  setAudioEnabled: (audioEnabled) => set({ audioEnabled }),
  toggleAudio: () => set((state) => ({ audioEnabled: !state.audioEnabled })),
  setAudioVolume: (audioVolume) =>
    set({ audioVolume: Math.max(0, Math.min(1, audioVolume)) }),

  setSelectedInteractive: (target) => {
    set({ selectedInteractive: target });
    if (!target) return;
    const state = get();
    if (target.category === 'artwork') {
      state.recordInspectedArt(target.id);
    } else if (target.category === 'product' || target.category === 'popup-item') {
      state.recordInspectedProduct(target.id);
    } else if (target.category === 'easter-egg') {
      state.recordCollectedEgg(target.id);
    } else if (target.category === 'architecture' || target.category === 'discovery') {
      state.recordDiscoveredHotspot(target.id);
    }
  },

  setHoveredInteractive: (hoveredInteractive) => set({ hoveredInteractive }),

  sitAt: (seat) =>
    set((state) => ({
      seatedAt: seat,
      previousCameraMode:
        state.cameraMode !== 'seated' ? state.cameraMode : state.previousCameraMode,
      cameraMode: 'seated',
      guidedTourActive: false,
      teleportTarget: {
        position: seat.position,
        lookAt: seat.lookAt,
        locationId: seat.zone,
        timestamp: Date.now(),
      },
    })),

  standUp: () =>
    set((state) => ({
      seatedAt: null,
      cameraMode:
        state.previousCameraMode === 'seated' || state.previousCameraMode === 'cinematic'
          ? 'first-person'
          : state.previousCameraMode,
    })),

  setAvatarConfig: (patch) =>
    set((state) => ({
      avatarConfig: { ...state.avatarConfig, ...patch },
    })),

  setPlayerPosition: (playerPosition) => set({ playerPosition }),

  setCurrentLocation: (loc) =>
    set((state) => ({
      currentLocation: loc,
      discoveryProgress: {
        ...state.discoveryProgress,
        visitedLocations: appendUnique(state.discoveryProgress.visitedLocations, loc),
      },
    })),

  recordVisitedLocation: (loc) =>
    set((state) => ({
      discoveryProgress: {
        ...state.discoveryProgress,
        visitedLocations: appendUnique(state.discoveryProgress.visitedLocations, loc),
      },
    })),

  recordInspectedArt: (id) =>
    set((state) => ({
      discoveryProgress: {
        ...state.discoveryProgress,
        inspectedArt: appendUnique(state.discoveryProgress.inspectedArt, id),
      },
    })),

  recordInspectedProduct: (id) =>
    set((state) => ({
      discoveryProgress: {
        ...state.discoveryProgress,
        inspectedProducts: appendUnique(state.discoveryProgress.inspectedProducts, id),
      },
    })),

  recordCollectedEgg: (id) =>
    set((state) => ({
      discoveryProgress: {
        ...state.discoveryProgress,
        collectedEggs: appendUnique(state.discoveryProgress.collectedEggs, id),
      },
    })),

  recordDiscoveredHotspot: (id) =>
    set((state) => ({
      discoveryProgress: {
        ...state.discoveryProgress,
        discoveredHotspots: appendUnique(state.discoveryProgress.discoveredHotspots, id),
      },
    })),

  setArchitecturalDiscoveryMode: (architecturalDiscoveryMode) =>
    set({ architecturalDiscoveryMode }),
  toggleArchitecturalDiscoveryMode: () =>
    set((state) => ({
      architecturalDiscoveryMode: !state.architecturalDiscoveryMode,
    })),

  setGuidedTourActive: (guidedTourActive) =>
    set((state) => ({
      guidedTourActive,
      cameraMode: guidedTourActive ? 'cinematic' : state.cameraMode,
      seatedAt: guidedTourActive ? null : state.seatedAt,
    })),
  toggleGuidedTour: () => {
    const next = !get().guidedTourActive;
    get().setGuidedTourActive(next);
  },

  setPhotoMode: (photoMode) => set({ photoMode }),
  togglePhotoMode: () => set((state) => ({ photoMode: !state.photoMode })),

  teleportTo: (locationId) => {
    const dest = DESTINATIONS.find((d) => d.id === locationId);
    if (!dest) return;
    set((state) => ({
      seatedAt: null,
      guidedTourActive: false,
      cameraMode:
        state.cameraMode === 'cinematic' || state.cameraMode === 'seated'
          ? 'first-person'
          : state.cameraMode,
      currentLocation: dest.id,
      discoveryProgress: {
        ...state.discoveryProgress,
        visitedLocations: appendUnique(
          state.discoveryProgress.visitedLocations,
          dest.id
        ),
      },
      teleportTarget: {
        position: [...dest.position],
        lookAt: [...dest.lookAt],
        locationId: dest.id,
        timestamp: Date.now(),
      },
    }));
  },

  teleportToPoint: (position, lookAt, locationId) =>
    set((state) => ({
      seatedAt: null,
      guidedTourActive: false,
      teleportTarget: {
        position: [...position],
        lookAt: [...lookAt],
        locationId,
        timestamp: Date.now(),
      },
      currentLocation: locationId ?? state.currentLocation,
    })),

  clearTeleportTarget: () => set({ teleportTarget: null }),

  triggerLuckyTeleport: () => {
    const state = get();
    const candidates = DESTINATIONS.filter((d) => d.id !== state.currentLocation);
    const pool = candidates.length > 0 ? candidates : DESTINATIONS;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    state.teleportTo(pick.id);
  },
}));
