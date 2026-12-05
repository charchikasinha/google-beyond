import { LocationId, SeatPoint, TeleportDestination, Vec3, ZoneFootprint } from '../types/world';

/**
 * Master 3D Coordinate System (meters, Y-up, street/plaza ground at Y = 0)
 * Aligned to real-world Google Visitor Experience at Gradient Canopy (Mountain View, CA):
 *
 * Orientation:
 *   -Z = North (Gradient Canopy elevated podium, Store / Pop-Up / Huddle / Café)
 *   +Z = South (Stairs & Ramps → Joaquin Road → Outdoor Art Plaza & Charleston Park)
 *   -X = West  (Google Store, West Ramp/Stairs, Go, The Orb, Curious)
 *   +X = East  (Café @ Mountain View, Elevated Patio, East Stairs/Ramp, Rockspinner, Halo Knoll)
 */

export const PODIUM_ELEVATION = 1.8;
export const PODIUM_Y = PODIUM_ELEVATION;
export const ROAD_Y = -0.06;

export const WORLD_BOUNDS = {
  minX: -75,
  maxX: 75,
  minZ: -45,
  maxZ: 80,
  groundY: 0,
} as const;

export const CANOPY_BOUNDS = {
  minX: -48,
  maxX: 48,
  minZ: -30,
  maxZ: 5.5,
  eaveHeight: 8.2,
  crownHeight: 18.5,
  floorY: PODIUM_ELEVATION,
} as const;

export const ROAD_BOUNDS = {
  name: 'Joaquin Road',
  minX: -75,
  maxX: 75,
  minZ: 12.0,
  maxZ: 23.0,
  roadY: ROAD_Y,
  centerZ: 17.5,
  westboundBikeLane: { minZ: 12.0, maxZ: 13.5 },
  westboundTrafficLane: { minZ: 13.5, maxZ: 17.5 },
  eastboundTrafficLane: { minZ: 17.5, maxZ: 21.5 },
  eastboundBikeLane: { minZ: 21.5, maxZ: 23.0 },
} as const;

export const SIDEWALK_BOUNDS = {
  north: { minX: -75, maxX: 75, minZ: 9.0, maxZ: 12.0, y: 0 },
  south: { minX: -75, maxX: 75, minZ: 23.0, maxZ: 26.0, y: 0 },
} as const;

export const CROSSWALK_XS = [-23, 0, 23] as const;

export interface CrosswalkZone {
  id: string;
  centerX: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label: string;
}

export const CROSSWALK_ZONES: CrosswalkZone[] = [
  {
    id: 'crosswalk-west',
    centerX: -23,
    minX: -26,
    maxX: -20,
    minZ: ROAD_BOUNDS.minZ,
    maxZ: ROAD_BOUNDS.maxZ,
    label: 'Google Store Crosswalk',
  },
  {
    id: 'crosswalk-center',
    centerX: 0,
    minX: -3.5,
    maxX: 3.5,
    minZ: ROAD_BOUNDS.minZ,
    maxZ: ROAD_BOUNDS.maxZ,
    label: 'Central Plaza Crosswalk',
  },
  {
    id: 'crosswalk-east',
    centerX: 23,
    minX: 20,
    maxX: 26,
    minZ: ROAD_BOUNDS.minZ,
    maxZ: ROAD_BOUNDS.maxZ,
    label: 'Café Terrace Crosswalk',
  },
];

export interface StairZone {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  steps: number;
  hasSteppedSeating?: boolean;
}

export const STAIR_ZONES: StairZone[] = [
  {
    id: 'stairs-store',
    label: 'Google Store Grand Staircase',
    minX: -29,
    maxX: -17,
    minZ: 4.0,
    maxZ: 9.0,
    steps: 12,
  },
  {
    id: 'stairs-central',
    label: 'Central Grand Stairs & Stepped Seating',
    minX: -6,
    maxX: 6,
    minZ: 4.0,
    maxZ: 9.0,
    steps: 12,
    hasSteppedSeating: true,
  },
  {
    id: 'stairs-cafe',
    label: 'Café Terrace Grand Staircase',
    minX: 17,
    maxX: 29,
    minZ: 4.0,
    maxZ: 9.0,
    steps: 12,
  },
];

export interface RampZone {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  riseDirection: 'east' | 'west';
}

export const RAMP_ZONES: RampZone[] = [
  {
    id: 'ramp-west',
    label: 'West ADA Accessible Ramp',
    minX: -46,
    maxX: -29,
    minZ: 4.0,
    maxZ: 7.5,
    riseDirection: 'east',
  },
  {
    id: 'ramp-east',
    label: 'East ADA Accessible Ramp',
    minX: 29,
    maxX: 46,
    minZ: 4.0,
    maxZ: 7.5,
    riseDirection: 'west',
  },
];

export interface EntranceDoor {
  id: 'store' | 'popup' | 'huddle' | 'cafe';
  label: string;
  x: number;
  y: number;
  z: number;
  width: number;
}

export const ENTRANCE_DOORS: Record<'store' | 'popup' | 'huddle' | 'cafe', EntranceDoor> = {
  store: {
    id: 'store',
    label: 'Google Store',
    x: -23,
    y: PODIUM_ELEVATION,
    z: -4,
    width: 4.2,
  },
  popup: {
    id: 'popup',
    label: 'Pop-Up Shop',
    x: -8,
    y: PODIUM_ELEVATION,
    z: -4,
    width: 3.2,
  },
  huddle: {
    id: 'huddle',
    label: 'The Huddle',
    x: 6,
    y: PODIUM_ELEVATION,
    z: -4,
    width: 3.6,
  },
  cafe: {
    id: 'cafe',
    label: 'Café @ Mountain View',
    x: 24,
    y: PODIUM_ELEVATION,
    z: -4,
    width: 4.2,
  },
};

export const HALO_KNOLL = {
  centerX: 30,
  centerZ: 52,
  radius: 11.0,
  height: 0.8,
} as const;

export const ART_POSITIONS: Record<
  'the-orb' | 'go' | 'curious' | 'rockspinner' | 'quantum-meditation' | 'halo',
  Vec3
> = {
  'the-orb': [-10, 0, 38],
  go: [-28, 0, 36],
  curious: [-34, 0, 50],
  rockspinner: [8, 0, 42],
  'quantum-meditation': [-14, 0, 56],
  halo: [30, 0.8, 52],
};

export const ZONE_FOOTPRINTS: Record<LocationId, ZoneFootprint> = {
  entrance: {
    id: 'entrance',
    name: 'Elevated Promenade & Terrace',
    minX: -46,
    maxX: 46,
    minZ: -4,
    maxZ: 9,
    floorY: PODIUM_ELEVATION,
    ceilingY: 10.0,
    description:
      'Elevated covered terrace connecting the separate entrances to the Store, Pop-Up, Huddle, and Café, with grand stairs and ADA ramps down to Joaquin Road.',
  },
  store: {
    id: 'store',
    name: 'Google Store',
    minX: -38,
    maxX: -14,
    minZ: -24,
    maxZ: -4,
    floorY: PODIUM_ELEVATION,
    ceilingY: 11.5,
    description:
      'Dedicated west-wing storefront showcasing Pixel, Nest, Fitbit, and exclusive Google merch.',
  },
  popup: {
    id: 'popup',
    name: 'Pop-Up Shop',
    minX: -14,
    maxX: -2,
    minZ: -24,
    maxZ: -4,
    floorY: PODIUM_ELEVATION,
    ceilingY: 11.5,
    description:
      'Rotating storefront celebrating local Bay Area makers, small businesses, and artisans.',
  },
  huddle: {
    id: 'huddle',
    name: 'The Huddle',
    minX: -2,
    maxX: 14,
    minZ: -24,
    maxZ: -4,
    floorY: PODIUM_ELEVATION,
    ceilingY: 11.5,
    description:
      'Community gathering space with flexible seating and panoramic display for talks and workshops.',
  },
  cafe: {
    id: 'cafe',
    name: 'Café @ Mountain View',
    minX: 14,
    maxX: 38,
    minZ: -24,
    maxZ: -4,
    floorY: PODIUM_ELEVATION,
    ceilingY: 11.5,
    description:
      'Dedicated east-wing café serving craft espresso, seasonal California fare, and an elevated outdoor patio.',
  },
  plaza: {
    id: 'plaza',
    name: 'Outdoor Art Plaza',
    minX: -44,
    maxX: 44,
    minZ: 26,
    maxZ: 66,
    floorY: 0,
    ceilingY: 30,
    description:
      'Public art plaza across Joaquin Road featuring monumental Burning Man Project sculptures.',
  },
  'art-walk': {
    id: 'art-walk',
    name: 'Public Art Walk',
    minX: -44,
    maxX: -16,
    minZ: 30,
    maxZ: 62,
    floorY: 0,
    ceilingY: 30,
    description:
      'Western sculpture promenade linking Go, The Orb, Curious, and Quantum Meditation II.',
  },
  gardens: {
    id: 'gardens',
    name: 'Charleston Park & Native Gardens',
    minX: -75,
    maxX: 75,
    minZ: -45,
    maxZ: 80,
    floorY: 0,
    ceilingY: 30,
    description:
      'Native California Coast Live Oaks, pollinator meadows, Green Loop path, and Halo knoll.',
  },
};

export const CAFE_PATIO_BOUNDS = {
  minX: 14,
  maxX: 46,
  minZ: -16,
  maxZ: 4,
  floorY: PODIUM_ELEVATION,
} as const;

/**
 * Smooth walkable ground elevation at any (x, z) world coordinate.
 * Handles the +1.80m Gradient Canopy podium, 3 grand staircases, 2 ADA ramps,
 * Joaquin Road (-0.06m) with flush raised crosswalks (0.0m), and Halo's +0.80m knoll.
 */
export function getGroundHeightAt(x: number, z: number): number {
  // 1. Elevated Gradient Canopy podium, interiors, covered promenade & Café patio
  if (z <= 4.0 && x >= -48 && x <= 48) {
    return PODIUM_ELEVATION;
  }

  // 2. Grade transition zone: 3 grand staircases & 2 flanking ADA ramps (z = 4.0 .. 9.0)
  if (z > 4.0 && z < 9.0) {
    const stairT = 1 - (z - 4.0) / 5.0; // 1.0 at z=4 (top), 0.0 at z=9 (bottom)

    // West Google Store Grand Stairs
    if (x >= -29 && x <= -17) return stairT * PODIUM_ELEVATION;

    // Central Grand Stairs & Stepped Seating
    if (x >= -6 && x <= 6) return stairT * PODIUM_ELEVATION;

    // East Café Terrace Stairs
    if (x >= 17 && x <= 29) return stairT * PODIUM_ELEVATION;

    // West ADA Ramp (rises eastbound from x=-46 @ Y=0 to x=-29 @ Y=1.80)
    if (x >= -46 && x < -29 && z <= 7.5) {
      const rampT = (x - -46) / 17.0;
      return Math.max(0, Math.min(1, rampT)) * PODIUM_ELEVATION;
    }

    // East ADA Ramp (rises westbound from x=+46 @ Y=0 to x=+29 @ Y=1.80)
    if (x > 29 && x <= 46 && z <= 7.5) {
      const rampT = (46 - x) / 17.0;
      return Math.max(0, Math.min(1, rampT)) * PODIUM_ELEVATION;
    }

    // Retaining wall / planter sections snap to street level
    return 0;
  }

  // 3. Joaquin Roadway (z = 12.0 .. 23.0), with flush raised crosswalks at Y = 0
  if (z > ROAD_BOUNDS.minZ && z < ROAD_BOUNDS.maxZ) {
    const onCrosswalk =
      (x >= -26 && x <= -20) ||
      (x >= -3.5 && x <= 3.5) ||
      (x >= 20 && x <= 26);
    return onCrosswalk ? 0 : ROAD_Y;
  }

  // 4. Halo's landscaped grassy knoll in Southeast Plaza (center: +30, +52; radius: 11m; height: +0.80m)
  const dx = x - HALO_KNOLL.centerX;
  const dz = z - HALO_KNOLL.centerZ;
  const dist = Math.hypot(dx, dz);
  if (dist < HALO_KNOLL.radius) {
    return (
      HALO_KNOLL.height *
      (0.5 + 0.5 * Math.cos((Math.PI * dist) / HALO_KNOLL.radius))
    );
  }

  // 5. Default sidewalks, Outdoor Art Plaza & Charleston Park ground level
  return 0;
}

export const INITIAL_SPAWN: { position: Vec3; lookAt: Vec3 } = {
  position: [0, 1.65, 28.5],
  lookAt: [0, 4.5, 0],
};

export const DESTINATIONS: TeleportDestination[] = [
  {
    id: 'plaza',
    name: 'Outdoor Art Plaza',
    shortName: 'Plaza',
    position: [0, 1.65, 31],
    lookAt: [-10, 4.0, 38],
    description:
      'Panoramic arrival across Joaquin Road from Gradient Canopy, framed by The Orb.',
    color: '#4285F4',
  },
  {
    id: 'entrance',
    name: 'Elevated Promenade',
    shortName: 'Promenade',
    position: [0, PODIUM_ELEVATION + 1.65, 2.0],
    lookAt: [0, 2.5, 28],
    description:
      'Elevated covered terrace overlooking Joaquin Road, the grand stairs, and Art Plaza.',
    color: '#34A853',
  },
  {
    id: 'store',
    name: 'Google Store',
    shortName: 'Store',
    position: [-23, PODIUM_ELEVATION + 1.65, 1.0],
    lookAt: [-23, PODIUM_ELEVATION + 1.4, -14],
    description:
      'Dedicated Google Store entrance with hands-on Pixel, Nest, and Pixel Watch displays.',
    color: '#EA4335',
  },
  {
    id: 'cafe',
    name: 'Café @ Mountain View',
    shortName: 'Café',
    position: [24, PODIUM_ELEVATION + 1.65, 1.0],
    lookAt: [24, PODIUM_ELEVATION + 1.4, -14],
    description:
      'Dedicated Café entrance with craft espresso bar and elevated outdoor patio.',
    color: '#FBBC05',
  },
  {
    id: 'huddle',
    name: 'The Huddle',
    shortName: 'Huddle',
    position: [6, PODIUM_ELEVATION + 1.65, -8],
    lookAt: [6, PODIUM_ELEVATION + 1.8, -22],
    description:
      'Community event hub with flexible tiered seating and panoramic digital display.',
    color: '#4285F4',
  },
  {
    id: 'popup',
    name: 'Pop-Up Shop',
    shortName: 'Pop-Up',
    position: [-8, PODIUM_ELEVATION + 1.65, -8],
    lookAt: [-8, PODIUM_ELEVATION + 1.4, -18],
    description: 'Discover handcrafted goods from local Bay Area makers.',
    color: '#EA4335',
  },
  {
    id: 'art-walk',
    name: 'Public Art Walk',
    shortName: 'Art Walk',
    position: [-22, 1.65, 44],
    lookAt: [-10, 4.0, 38],
    description:
      'Walk among The Orb, Go, Curious, and Quantum Meditation II across Joaquin Road.',
    color: '#FBBC05',
  },
  {
    id: 'gardens',
    name: 'Native Gardens & Halo',
    shortName: 'Gardens',
    position: [18, 1.65, 52],
    lookAt: [30, 4.2, 52],
    description:
      'California oak groves, pollinator meadows, and Halo perched on its grassy knoll.',
    color: '#34A853',
  },
];

export const SEAT_POINTS: SeatPoint[] = [
  {
    id: 'seat-stepped-central',
    position: [0, 0.9 + 0.9, 6.5],
    lookAt: [0, 2.2, 34],
    label: 'Central Stepped Amphitheater Seating',
    zone: 'entrance',
  },
  {
    id: 'seat-plaza-west',
    position: [-18, 0.9, 31],
    lookAt: [-10, 4.0, 38],
    label: 'Plaza Timber Bench (West)',
    zone: 'plaza',
  },
  {
    id: 'seat-plaza-east',
    position: [14, 0.9, 32],
    lookAt: [0, 5.5, 0],
    label: 'Plaza Timber Bench (East)',
    zone: 'plaza',
  },
  {
    id: 'seat-cafe-patio-1',
    position: [34, PODIUM_ELEVATION + 0.9, 1.0],
    lookAt: [30, 3.2, 48],
    label: 'Elevated Café Patio Table',
    zone: 'cafe',
  },
  {
    id: 'seat-cafe-patio-2',
    position: [41, PODIUM_ELEVATION + 0.9, -6.0],
    lookAt: [30, 3.0, 40],
    label: 'Café Sun Umbrella Seat',
    zone: 'cafe',
  },
  {
    id: 'seat-cafe-indoor',
    position: [20, PODIUM_ELEVATION + 0.9, -15],
    lookAt: [28, PODIUM_ELEVATION + 1.5, -18],
    label: 'Café Lounge Booth',
    zone: 'cafe',
  },
  {
    id: 'seat-huddle-front',
    position: [6, PODIUM_ELEVATION + 0.95, -14],
    lookAt: [6, PODIUM_ELEVATION + 2.6, -23.5],
    label: 'The Huddle Front Row',
    zone: 'huddle',
  },
  {
    id: 'seat-huddle-tiered',
    position: [9, PODIUM_ELEVATION + 1.35, -11.5],
    lookAt: [6, PODIUM_ELEVATION + 2.4, -23.5],
    label: 'The Huddle Tiered Bench',
    zone: 'huddle',
  },
  {
    id: 'seat-garden-oak',
    position: [-38, 0.9, 44],
    lookAt: [-34, 2.2, 50],
    label: 'Art Walk Garden Bench',
    zone: 'art-walk',
  },
];

/**
 * Determine which LocationId contains a given (x, z) coordinate.
 */
export function getLocationAtPosition(x: number, z: number): LocationId {
  const orderedZones: LocationId[] = [
    'store',
    'popup',
    'huddle',
    'cafe',
    'entrance',
    'art-walk',
    'plaza',
    'gardens',
  ];
  for (const id of orderedZones) {
    const f = ZONE_FOOTPRINTS[id];
    if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ) {
      return id;
    }
  }
  return 'gardens';
}
