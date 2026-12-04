export type Vec3 = [number, number, number];

export type CameraMode =
  | 'cinematic'
  | 'first-person'
  | 'third-person'
  | 'drone'
  | 'orbit'
  | 'seated';

export type TimeOfDay =
  | 'morning'
  | 'afternoon'
  | 'golden-hour'
  | 'sunset'
  | 'night';

export type ActivityMode =
  | 'quiet-morning'
  | 'busy-afternoon'
  | 'special-event';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type LocationId =
  | 'entrance'
  | 'plaza'
  | 'store'
  | 'cafe'
  | 'huddle'
  | 'popup'
  | 'gardens'
  | 'art-walk';

export interface ColliderBox {
  id: string;
  min: Vec3;
  max: Vec3;
  tag?: string;
}

export interface SeatPoint {
  id: string;
  position: Vec3;
  lookAt: Vec3;
  label: string;
  zone: LocationId;
}

export type InteractiveCategory =
  | 'artwork'
  | 'product'
  | 'cafe-menu'
  | 'huddle-screen'
  | 'architecture'
  | 'discovery'
  | 'easter-egg'
  | 'popup-item'
  | 'seat';

export interface CafeMenuItem {
  name: string;
  price: string;
  description: string;
  tag?: string;
}

export interface InteractiveTarget {
  id: string;
  category: InteractiveCategory;
  title: string;
  subtitle?: string;
  description: string;
  zone: LocationId;
  position: Vec3;
  artist?: string;
  year?: string;
  price?: string;
  specs?: Record<string, string>;
  facts?: string[];
  menuItems?: CafeMenuItem[];
  accentColor?: string;
  cameraOffset?: Vec3;
}

export type AvatarAccessory = 'none' | 'glasses' | 'cap' | 'backpack' | 'lanyard';

export interface AvatarConfig {
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  skinTone: string;
  accessory: AvatarAccessory;
}

export interface ZoneFootprint {
  id: LocationId;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
  ceilingY: number;
  description: string;
}

export interface TeleportDestination {
  id: LocationId;
  name: string;
  shortName: string;
  position: Vec3;
  lookAt: Vec3;
  description: string;
  color: string;
}

export interface DiscoveryProgress {
  visitedLocations: LocationId[];
  inspectedArt: string[];
  inspectedProducts: string[];
  collectedEggs: string[];
  discoveredHotspots: string[];
}

export interface TeleportRequest {
  position: Vec3;
  lookAt: Vec3;
  locationId?: LocationId;
  timestamp: number;
}
