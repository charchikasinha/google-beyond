import type * as THREE from 'three';

export type Vec3Tuple = [number, number, number];

export type CameraMode =
  | 'cinematic'
  | 'first-person'
  | 'third-person'
  | 'drone'
  | 'orbit'
  | 'seated'
  | 'guided-tour';

export type TimeOfDay = 'morning' | 'afternoon' | 'golden-hour' | 'sunset' | 'night';

export type ActivityMode = 'quiet' | 'lively' | 'event';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type LocationId =
  | 'entrance'
  | 'office-entrance'
  | 'plaza'
  | 'google-store'
  | 'cafe'
  | 'cafe-patio'
  | 'huddle'
  /** @deprecated Legacy v4 ID kept temporarily until Wave 2 removes popupShop.ts */
  | 'popup-shop'
  | 'art-walk'
  | 'gardens'
  | 'canopy-overlook';

export type SurfaceType = 'stone' | 'terrazzo' | 'wood' | 'grass' | 'asphalt';

export type AvatarHairStyle = 'short' | 'wavy' | 'bun' | 'curly' | 'cap';
export type AvatarOutfitStyle = 'casual-hoodie' | 'smart-jacket' | 'google-tee' | 'sweater';
export type AvatarAccessory = 'none' | 'coffee-cup' | 'google-tote' | 'both';

export interface AvatarConfig {
  skinTone: string;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  outfitStyle: AvatarOutfitStyle;
  outfitColor: string;
  pantsColor: string;
  accessory: AvatarAccessory;
}

export interface AABBCollider {
  type: 'aabb';
  id?: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

export interface CylinderCollider {
  type: 'cylinder';
  id?: string;
  x: number;
  z: number;
  radius: number;
  minY: number;
  maxY: number;
  tag?: string;
}

export type Collider = AABBCollider | CylinderCollider;

export interface SeatSpot {
  id: string;
  label: string;
  zone: LocationId;
  position: Vec3Tuple;
  lookAt: Vec3Tuple;
  standPosition: Vec3Tuple;
  seatHeight?: number;
}

export type InteractableKind =
  | 'product'
  | 'art'
  | 'cafe-counter'
  | 'huddle-board'
  | 'popup-booth'
  | 'hotspot'
  | 'seat'
  | 'easter-egg'
  | 'history-wall'
  | 'doodle-gallery'
  | 'gbike'
  | 'info-kiosk';

export type ModalExperienceType =
  | 'product-inspector'
  | 'art-detail'
  | 'cafe-menu'
  | 'huddle-events'
  | 'popup-maker'
  | 'architecture-hotspot'
  | 'google-history'
  | 'doodle-gallery'
  | 'chrome-dino'
  | 'gemini-demo'
  | 'android-mascot'
  | 'avatar-customizer'
  | 'help-controls'
  | 'photo-preview'
  | 'discovery-log';

export interface Interactable {
  id: string;
  kind: InteractableKind;
  label: string;
  subtitle?: string;
  promptText?: string;
  zone: LocationId;
  position: Vec3Tuple;
  mesh: THREE.Object3D;
  radius?: number;
  modalType?: ModalExperienceType;
  payloadId?: string;
  seatId?: string;
  onInteract?: () => void;
}

export interface InteractableSummary {
  id: string;
  kind: InteractableKind;
  label: string;
  subtitle?: string;
  promptText: string;
  zone: LocationId;
  position: Vec3Tuple;
  modalType?: ModalExperienceType;
  payloadId?: string;
  seatId?: string;
}

export type HotspotCategory =
  | 'solar'
  | 'structure'
  | 'water'
  | 'ecology'
  | 'community'
  | 'energy';

export interface Hotspot {
  id: string;
  title: string;
  area: LocationId;
  category: HotspotCategory;
  position: Vec3Tuple;
  summary: string;
  stats: Array<{ label: string; value: string }>;
  details?: string;
}

export interface AudioSettings {
  muted: boolean;
  masterVolume: number;
  ambienceVolume: number;
  cafeVolume: number;
  footstepsVolume: number;
  uiVolume: number;
}

export interface CoffeeOrderItem {
  id: string;
  name: string;
  price: number;
  category: string;
  customization?: string;
}

export interface CoffeeOrderState {
  items: CoffeeOrderItem[];
  status: 'idle' | 'preparing' | 'ready';
  orderNumber: number | null;
  holdingCup: boolean;
}

export interface GuidedTourStop {
  id: LocationId;
  title: string;
  subtitle: string;
  narration: string;
  cameraPosition: Vec3Tuple;
  lookAt: Vec3Tuple;
  durationSec: number;
}

export interface TeleportRequest {
  locationId?: LocationId;
  position: Vec3Tuple;
  lookAt: Vec3Tuple;
  targetMode?: CameraMode;
  instant?: boolean;
  nonce: number;
}

export interface ActiveModalState {
  type: ModalExperienceType;
  payloadId?: string;
}

export interface WorldFrameState {
  playerPosition: THREE.Vector3;
  cameraPosition: THREE.Vector3;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  activityMode: ActivityMode;
  graphicsQuality: GraphicsQuality;
  discoveryMode: boolean;
  currentZone: LocationId;
}

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export interface SignageOptions {
  title: string;
  subtitle?: string;
  bgColor?: string;
  textColor?: string;
  accentColor?: string;
  googleDots?: boolean;
  width?: number;
  height?: number;
  align?: 'left' | 'center';
  badge?: string;
}

export interface ProceduralTextureLibrary {
  getDragonscaleRoof(): PBRTextureSet;
  getMassTimberSlats(): PBRTextureSet;
  getTerrazzoFloor(): PBRTextureSet;
  getPlazaConcrete(): PBRTextureSet;
  getAcousticTimber(): PBRTextureSet;
  getWoodDecking(): PBRTextureSet;
  getTreeBark(): PBRTextureSet;
  getNativeGround(): PBRTextureSet;
  getAsphaltPath(): PBRTextureSet;
  createSignageTexture(options: SignageOptions): THREE.CanvasTexture;
  dispose(): void;
}

export interface SceneModuleContext {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  textures: ProceduralTextureLibrary;
  getTimeOfDay: () => TimeOfDay;
  getActivityMode: () => ActivityMode;
  getGraphicsQuality: () => GraphicsQuality;
  getDiscoveryMode: () => boolean;
}

export interface SceneModuleResult {
  name: string;
  group: THREE.Group;
  colliders?: Collider[];
  interactables?: Interactable[];
  seats?: SeatSpot[];
  hotspots?: Hotspot[];
  update?: (dt: number, elapsed: number, state: WorldFrameState) => void;
  onTimeOfDayChange?: (time: TimeOfDay) => void;
  onActivityModeChange?: (mode: ActivityMode) => void;
  onGraphicsQualityChange?: (quality: GraphicsQuality) => void;
  onDiscoveryModeChange?: (enabled: boolean) => void;
  dispose?: () => void;
}

export interface WorldContext {
  app: WorldControllerHandle;
}

export type MoveControlDirection = 'forward' | 'backward' | 'turnLeft' | 'turnRight';

export interface WorldControllerHandle {
  teleportToLocation(locationId: LocationId, instant?: boolean): boolean;
  teleportTo(position: Vec3Tuple, lookAt: Vec3Tuple, targetMode?: CameraMode, instant?: boolean): void;
  walkTo(x: number, z: number): boolean;
  scrollWalk(delta: number, deltaX?: number): void;
  setMoveControl(direction: MoveControlDirection, active: boolean): void;
  clearMoveControls(): void;
  sitAt(seatId: string): boolean;
  standUp(): void;
  capturePhoto(): string;
  skipCinematic(): void;
  triggerInteractable(id: string): boolean;
  unlockAudio(): void;
  playUiChime(kind?: 'click' | 'open' | 'discover' | 'order'): void;
  getPlayerPose(): { position: Vec3Tuple; yaw: number; cameraPosition: Vec3Tuple };
}

export interface WorldDebugStats {
  fps: number;
  drawCalls: number;
  triangles: number;
  cameraMode: CameraMode;
  zone: LocationId;
  playerPosition: Vec3Tuple;
  cameraPosition: Vec3Tuple;
  timeOfDay: TimeOfDay;
  activityMode: ActivityMode;
  graphicsQuality: GraphicsQuality;
  discoveryMode: boolean;
  interactableCount: number;
  colliderCount: number;
  seatCount: number;
  hotspotCount: number;
  discoveredCount: number;
  errors: string[];
}

export interface WorldDebugAPI {
  getStats(): WorldDebugStats;
  teleport(locationId: LocationId, instant?: boolean): boolean;
  teleportTo(pos: Vec3Tuple, lookAt: Vec3Tuple, instant?: boolean): void;
  setCameraMode(mode: CameraMode): void;
  setTimeOfDay(time: TimeOfDay): void;
  setActivityMode(mode: ActivityMode): void;
  setGraphicsQuality(quality: GraphicsQuality): void;
  setDiscoveryMode(enabled: boolean): void;
  startGuidedTour(): void;
  stopGuidedTour(): void;
  sitAt(seatId: string): boolean;
  standUp(): void;
  openModal(type: ModalExperienceType, payloadId?: string): void;
  closeModal(): void;
  interact(id: string): boolean;
  listLocations(): LocationId[];
  listInteractables(): Array<{
    id: string;
    kind: InteractableKind;
    label: string;
    zone: LocationId;
    position: Vec3Tuple;
  }>;
  listSeats(): Array<{ id: string; label: string; zone: LocationId }>;
  capturePhoto(): string;
  skipCinematic(): void;
  /** Smoothly walk the visitor to world coordinates (x, z) with full collision sliding. */
  walkTo(x: number, z: number): boolean;
  /** Apply smooth scroll-to-walk momentum (positive walks forward, negative walks backward). */
  scrollWalk(delta: number): void;
}

declare global {
  interface Window {
    __GVE__?: WorldDebugAPI;
  }
}
