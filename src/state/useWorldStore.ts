import { create } from 'zustand';
import type {
  ActiveModalState,
  ActivityMode,
  AudioSettings,
  AvatarConfig,
  CameraMode,
  CoffeeOrderItem,
  CoffeeOrderState,
  GraphicsQuality,
  InteractableSummary,
  LocationId,
  ModalExperienceType,
  TeleportRequest,
  TimeOfDay,
  Vec3Tuple,
} from '../types/world';

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  skinTone: '#d9a47c',
  hairStyle: 'wavy',
  hairColor: '#2d2420',
  outfitStyle: 'smart-jacket',
  outfitColor: '#2c5da9',
  pantsColor: '#2c3542',
  accessory: 'google-tote',
};

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  masterVolume: 0.72,
  ambienceVolume: 0.75,
  cafeVolume: 0.65,
  footstepsVolume: 0.55,
  uiVolume: 0.6,
};

export interface ToastNotice {
  id: number;
  title: string;
  subtitle?: string;
}

export interface WorldStoreState {
  // Navigation & camera
  cameraMode: CameraMode;
  previousWalkMode: 'first-person' | 'third-person';
  activeSeatId: string | null;
  cinematicDone: boolean;
  pointerLocked: boolean;
  currentZone: LocationId;
  playerPosition: Vec3Tuple;
  playerYaw: number;
  teleportRequest: TeleportRequest | null;

  // World atmosphere & settings
  timeOfDay: TimeOfDay;
  activityMode: ActivityMode;
  graphicsQuality: GraphicsQuality;
  audio: AudioSettings;
  audioUnlocked: boolean;

  // Avatar
  avatarConfig: AvatarConfig;

  // Interaction & modals
  hoveredInteractable: InteractableSummary | null;
  selectedInteractable: InteractableSummary | null;
  activeModal: ActiveModalState | null;

  // Discovery, guided tour & photo mode
  discoveryMode: boolean;
  guidedTourActive: boolean;
  guidedTourStopIndex: number;
  guidedTourPaused: boolean;
  photoMode: boolean;
  capturedPhotoUrl: string | null;
  isFullscreen: boolean;
  uiVisible: boolean;

  // Café order experience
  coffeeOrder: CoffeeOrderState;

  // Cross-module 3D sync (Huddle LED wall & interactive art triggers)
  activeHuddleEventId: string | null;
  artActionNonce: Record<string, number>;

  // Progress & collectibles
  visitedZones: LocationId[];
  discoveredHotspots: string[];
  collectedEggs: string[];
  inspectedArtIds: string[];
  toast: ToastNotice | null;

  // Telemetry
  fps: number;

  // Actions
  setCameraMode: (mode: CameraMode) => void;
  setActiveSeatId: (seatId: string | null) => void;
  setCinematicDone: (done: boolean) => void;
  setPointerLocked: (locked: boolean) => void;
  setCurrentZone: (zone: LocationId) => void;
  setPlayerTelemetry: (position: Vec3Tuple, yaw: number, zone?: LocationId) => void;
  requestTeleport: (req: Omit<TeleportRequest, 'nonce'>) => void;
  clearTeleportRequest: () => void;

  setTimeOfDay: (time: TimeOfDay) => void;
  setActivityMode: (mode: ActivityMode) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setAudioSettings: (patch: Partial<AudioSettings>) => void;
  toggleMute: () => void;
  setAudioUnlocked: (unlocked: boolean) => void;

  setAvatarConfig: (patch: Partial<AvatarConfig>) => void;
  resetAvatarConfig: () => void;

  setHoveredInteractable: (item: InteractableSummary | null) => void;
  setSelectedInteractable: (item: InteractableSummary | null) => void;
  openModal: (type: ModalExperienceType, payloadId?: string) => void;
  closeModal: () => void;

  setDiscoveryMode: (enabled: boolean) => void;
  toggleDiscoveryMode: () => void;
  startGuidedTour: (startIndex?: number) => void;
  stopGuidedTour: () => void;
  setGuidedTourStopIndex: (index: number) => void;
  setGuidedTourPaused: (paused: boolean) => void;

  setPhotoMode: (enabled: boolean) => void;
  setCapturedPhotoUrl: (dataUrl: string | null) => void;
  setIsFullscreen: (fs: boolean) => void;
  setUiVisible: (visible: boolean) => void;
  toggleUiVisible: () => void;

  addCoffeeItem: (item: CoffeeOrderItem) => void;
  removeCoffeeItem: (index: number) => void;
  placeCoffeeOrder: () => void;
  markCoffeeReady: () => void;
  pickupCoffeeOrder: () => void;
  clearCoffeeOrder: () => void;

  setActiveHuddleEventId: (id: string | null) => void;
  triggerArtAction: (artId: string) => void;

  markZoneVisited: (zone: LocationId) => void;
  markHotspotDiscovered: (id: string, title?: string) => void;
  collectEasterEgg: (id: string, title?: string) => void;
  markArtInspected: (id: string) => void;
  showToast: (title: string, subtitle?: string) => void;
  clearToast: () => void;
  setFps: (fps: number) => void;
}

let nonceCounter = 1;
let toastCounter = 1;
let orderCounter = 104;

export const useWorldStore = create<WorldStoreState>((set, get) => ({
  cameraMode: 'cinematic',
  previousWalkMode: 'first-person',
  activeSeatId: null,
  cinematicDone: false,
  pointerLocked: false,
  currentZone: 'entrance',
  playerPosition: [-14, 0, 18],
  playerYaw: 0,
  teleportRequest: null,

  timeOfDay: 'afternoon',
  activityMode: 'lively',
  graphicsQuality: 'medium',
  audio: { ...DEFAULT_AUDIO_SETTINGS },
  audioUnlocked: false,

  avatarConfig: { ...DEFAULT_AVATAR_CONFIG },

  hoveredInteractable: null,
  selectedInteractable: null,
  activeModal: null,

  discoveryMode: false,
  guidedTourActive: false,
  guidedTourStopIndex: 0,
  guidedTourPaused: false,
  photoMode: false,
  capturedPhotoUrl: null,
  isFullscreen: false,
  uiVisible: true,

  coffeeOrder: {
    items: [],
    status: 'idle',
    orderNumber: null,
    holdingCup: false,
  },

  activeHuddleEventId: null,
  artActionNonce: {},

  visitedZones: ['entrance'],
  discoveredHotspots: [],
  collectedEggs: [],
  inspectedArtIds: [],
  toast: null,

  fps: 60,

  setCameraMode: (mode) =>
    set((state) => {
      const nextPrev =
        mode === 'first-person' || mode === 'third-person'
          ? mode
          : state.previousWalkMode;
      return {
        cameraMode: mode,
        previousWalkMode: nextPrev,
        activeSeatId: mode === 'seated' ? state.activeSeatId : null,
        guidedTourActive: mode === 'guided-tour',
      };
    }),

  setActiveSeatId: (seatId) => set({ activeSeatId: seatId }),
  setCinematicDone: (done) => set({ cinematicDone: done }),
  setPointerLocked: (locked) => set({ pointerLocked: locked }),

  setCurrentZone: (zone) =>
    set((state) => {
      if (state.currentZone === zone) return state;
      const visitedZones = state.visitedZones.includes(zone)
        ? state.visitedZones
        : [...state.visitedZones, zone];
      return { currentZone: zone, visitedZones };
    }),

  setPlayerTelemetry: (position, yaw, zone) =>
    set((state) => {
      const nextZone = zone ?? state.currentZone;
      const visitedZones = state.visitedZones.includes(nextZone)
        ? state.visitedZones
        : [...state.visitedZones, nextZone];
      return {
        playerPosition: position,
        playerYaw: yaw,
        currentZone: nextZone,
        visitedZones,
      };
    }),

  requestTeleport: (req) =>
    set({
      teleportRequest: {
        ...req,
        nonce: nonceCounter++,
      },
    }),

  clearTeleportRequest: () => set({ teleportRequest: null }),

  setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
  setActivityMode: (activityMode) => set({ activityMode }),
  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),

  setAudioSettings: (patch) =>
    set((state) => ({
      audio: { ...state.audio, ...patch },
    })),

  toggleMute: () =>
    set((state) => ({
      audio: { ...state.audio, muted: !state.audio.muted },
    })),

  setAudioUnlocked: (audioUnlocked) => set({ audioUnlocked }),

  setAvatarConfig: (patch) =>
    set((state) => ({
      avatarConfig: { ...state.avatarConfig, ...patch },
    })),

  resetAvatarConfig: () => set({ avatarConfig: { ...DEFAULT_AVATAR_CONFIG } }),

  setHoveredInteractable: (hoveredInteractable) => set({ hoveredInteractable }),
  setSelectedInteractable: (selectedInteractable) => set({ selectedInteractable }),

  openModal: (type, payloadId) =>
    set({
      activeModal: { type, payloadId },
    }),

  closeModal: () => set({ activeModal: null }),

  setDiscoveryMode: (discoveryMode) => set({ discoveryMode }),
  toggleDiscoveryMode: () => set((state) => ({ discoveryMode: !state.discoveryMode })),

  startGuidedTour: (startIndex = 0) =>
    set({
      guidedTourActive: true,
      guidedTourStopIndex: startIndex,
      guidedTourPaused: false,
      cameraMode: 'guided-tour',
      cinematicDone: true,
      activeSeatId: null,
    }),

  stopGuidedTour: () =>
    set((state) => ({
      guidedTourActive: false,
      guidedTourPaused: false,
      cameraMode: state.previousWalkMode,
    })),

  setGuidedTourStopIndex: (guidedTourStopIndex) => set({ guidedTourStopIndex }),
  setGuidedTourPaused: (guidedTourPaused) => set({ guidedTourPaused }),

  setPhotoMode: (photoMode) => set({ photoMode }),
  setCapturedPhotoUrl: (capturedPhotoUrl) => set({ capturedPhotoUrl }),
  setIsFullscreen: (isFullscreen) => set({ isFullscreen }),
  setUiVisible: (uiVisible) => set({ uiVisible }),
  toggleUiVisible: () => set((state) => ({ uiVisible: !state.uiVisible })),

  addCoffeeItem: (item) =>
    set((state) => ({
      coffeeOrder: {
        ...state.coffeeOrder,
        items: [...state.coffeeOrder.items, item],
      },
    })),

  removeCoffeeItem: (index) =>
    set((state) => ({
      coffeeOrder: {
        ...state.coffeeOrder,
        items: state.coffeeOrder.items.filter((_, idx) => idx !== index),
      },
    })),

  placeCoffeeOrder: () => {
    const orderNumber = orderCounter++;
    set((state) => ({
      coffeeOrder: {
        ...state.coffeeOrder,
        status: 'preparing',
        orderNumber,
      },
      toast: {
        id: toastCounter++,
        title: `Order #${orderNumber} placed at Café @ Mountain View`,
        subtitle: 'Barista is preparing your drink...',
      },
    }));
  },

  markCoffeeReady: () =>
    set((state) => ({
      coffeeOrder: {
        ...state.coffeeOrder,
        status: 'ready',
      },
      toast: {
        id: toastCounter++,
        title: `Order #${state.coffeeOrder.orderNumber ?? ''} is ready!`,
        subtitle: 'Pick up your drink at the Café counter.',
      },
    })),

  pickupCoffeeOrder: () =>
    set((state) => {
      const nextAccessory =
        state.avatarConfig.accessory === 'google-tote' ||
        state.avatarConfig.accessory === 'both'
          ? 'both'
          : 'coffee-cup';
      return {
        coffeeOrder: {
          items: [],
          status: 'idle',
          orderNumber: null,
          holdingCup: true,
        },
        avatarConfig: {
          ...state.avatarConfig,
          accessory: nextAccessory,
        },
        toast: {
          id: toastCounter++,
          title: 'Enjoy your coffee!',
          subtitle: 'You are now carrying a Café @ Mountain View cup.',
        },
      };
    }),

  clearCoffeeOrder: () =>
    set((state) => ({
      coffeeOrder: {
        ...state.coffeeOrder,
        items: [],
        status: 'idle',
        orderNumber: null,
      },
    })),

  setActiveHuddleEventId: (activeHuddleEventId) => set({ activeHuddleEventId }),

  triggerArtAction: (artId) =>
    set((state) => ({
      artActionNonce: {
        ...state.artActionNonce,
        [artId]: (state.artActionNonce[artId] ?? 0) + 1,
      },
    })),

  markZoneVisited: (zone) =>
    set((state) => {
      if (state.visitedZones.includes(zone)) return state;
      return { visitedZones: [...state.visitedZones, zone] };
    }),

  markHotspotDiscovered: (id, title) => {
    const existing = get().discoveredHotspots;
    if (existing.includes(id)) return;
    set({
      discoveredHotspots: [...existing, id],
      toast: title
        ? {
            id: toastCounter++,
            title: `Architecture Discovery Unlocked`,
            subtitle: title,
          }
        : get().toast,
    });
  },

  collectEasterEgg: (id, title) => {
    const existing = get().collectedEggs;
    if (existing.includes(id)) return;
    set({
      collectedEggs: [...existing, id],
      toast: {
        id: toastCounter++,
        title: `Campus Easter Egg Found! (${existing.length + 1})`,
        subtitle: title ?? id,
      },
    });
  },

  markArtInspected: (id) =>
    set((state) => {
      if (state.inspectedArtIds.includes(id)) return state;
      return { inspectedArtIds: [...state.inspectedArtIds, id] };
    }),

  showToast: (title, subtitle) =>
    set({
      toast: { id: toastCounter++, title, subtitle },
    }),

  clearToast: () => set({ toast: null }),

  setFps: (fps) => set({ fps }),
}));
