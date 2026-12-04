import { LocationId, SeatPoint, TeleportDestination, Vec3, ZoneFootprint } from '../types/world';

/**
 * Master 3D Coordinate System (meters, Y-up, ground at Y = 0)
 *
 * Orientation:
 *   -Z = North (The Huddle, rear gardens)
 *   +Z = South (Main Visitor Entrance, Outdoor Plaza, approach)
 *   -X = West  (Google Store, Art Walk)
 *   +X = East  (Café @ Mountain View, Outdoor Patio, Pop-Up Shop)
 */

export const WORLD_BOUNDS = {
  minX: -75,
  maxX: 75,
  minZ: -60,
  maxZ: 70,
  groundY: 0,
} as const;

export const CANOPY_BOUNDS = {
  minX: -45,
  maxX: 45,
  minZ: -35,
  maxZ: 25,
  eaveHeight: 9.5,
  crownHeight: 16.8,
  floorY: 0.04,
} as const;

export const ZONE_FOOTPRINTS: Record<LocationId, ZoneFootprint> = {
  entrance: {
    id: 'entrance',
    name: 'Visitor Entrance & Lobby',
    minX: -14,
    maxX: 14,
    minZ: 10,
    maxZ: 22,
    floorY: 0.04,
    ceilingY: 12,
    description: 'Sunlit welcome atrium beneath the soaring dragonscale canopy.',
  },
  store: {
    id: 'store',
    name: 'Google Store',
    minX: -32,
    maxX: -8,
    minZ: -14,
    maxZ: 12,
    floorY: 0.04,
    ceilingY: 11,
    description: 'Interactive hardware showcase featuring Pixel, Nest, Fitbit, and Wearables.',
  },
  cafe: {
    id: 'cafe',
    name: 'Café @ Mountain View',
    minX: 8,
    maxX: 30,
    minZ: -14,
    maxZ: 10,
    floorY: 0.04,
    ceilingY: 11,
    description: 'Artisanal espresso bar, seasonal California fare, and sunny outdoor patio.',
  },
  huddle: {
    id: 'huddle',
    name: 'The Huddle',
    minX: -18,
    maxX: 14,
    minZ: -30,
    maxZ: -14,
    floorY: 0.04,
    ceilingY: 12,
    description: 'Community gathering hub for talks, workshops, and local partnerships.',
  },
  popup: {
    id: 'popup',
    name: 'Pop-Up Shop',
    minX: 14,
    maxX: 30,
    minZ: 10,
    maxZ: 22,
    floorY: 0.04,
    ceilingY: 10.5,
    description: 'Rotating showcase of Bay Area makers, small businesses, and local artisans.',
  },
  plaza: {
    id: 'plaza',
    name: 'Outdoor Plaza',
    minX: -40,
    maxX: 40,
    minZ: 22,
    maxZ: 52,
    floorY: 0,
    ceilingY: 30,
    description: 'Expansive public plaza with iconic sculptures, seating steps, and G-Bikes.',
  },
  'art-walk': {
    id: 'art-walk',
    name: 'Public Art Walk',
    minX: -52,
    maxX: -32,
    minZ: 8,
    maxZ: 46,
    floorY: 0,
    ceilingY: 30,
    description: 'Curated outdoor promenade featuring vibrant large-scale commissions.',
  },
  gardens: {
    id: 'gardens',
    name: 'Native Gardens & Walkways',
    minX: -75,
    maxX: 75,
    minZ: -60,
    maxZ: 70,
    floorY: 0,
    ceilingY: 30,
    description: 'Drought-tolerant California oaks, pollinator meadows, and shaded paths.',
  },
};

export const CAFE_PATIO_BOUNDS = {
  minX: 30,
  maxX: 44,
  minZ: -12,
  maxZ: 14,
  floorY: 0.02,
} as const;

export const INITIAL_SPAWN: { position: Vec3; lookAt: Vec3 } = {
  position: [0, 1.7, 36],
  lookAt: [0, 6, 12],
};

export const DESTINATIONS: TeleportDestination[] = [
  {
    id: 'plaza',
    name: 'Outdoor Plaza',
    shortName: 'Plaza',
    position: [0, 1.7, 38],
    lookAt: [0, 6.5, 10],
    description: 'Panoramic arrival view of Gradient Canopy and the sunlit public plaza.',
    color: '#4285F4',
  },
  {
    id: 'entrance',
    name: 'Visitor Entrance',
    shortName: 'Entrance',
    position: [0, 1.7, 20],
    lookAt: [0, 2.2, 6],
    description: 'Main glass portal into the Gradient Canopy welcome atrium.',
    color: '#34A853',
  },
  {
    id: 'store',
    name: 'Google Store',
    shortName: 'Store',
    position: [-14, 1.7, 2],
    lookAt: [-22, 1.6, -2],
    description: 'Explore hands-on Pixel, Nest, and Pixel Watch display tables.',
    color: '#EA4335',
  },
  {
    id: 'cafe',
    name: 'Café @ Mountain View',
    shortName: 'Café',
    position: [14, 1.7, 1],
    lookAt: [22, 1.8, -5],
    description: 'Grab a craft latte at the oak espresso bar or relax on the east patio.',
    color: '#FBBC05',
  },
  {
    id: 'huddle',
    name: 'The Huddle',
    shortName: 'Huddle',
    position: [-2, 1.7, -16],
    lookAt: [-2, 2.4, -28],
    description: 'Community event amphitheater with panoramic digital display.',
    color: '#4285F4',
  },
  {
    id: 'popup',
    name: 'Pop-Up Shop',
    shortName: 'Pop-Up',
    position: [18, 1.7, 16],
    lookAt: [24, 1.6, 16],
    description: 'Discover handcrafted goods from local Bay Area makers.',
    color: '#EA4335',
  },
  {
    id: 'art-walk',
    name: 'Public Art Walk',
    shortName: 'Art Walk',
    position: [-38, 1.7, 32],
    lookAt: [-42, 3.0, 20],
    description: 'Stroll past kinetic sculptures and vibrant contemporary installations.',
    color: '#FBBC05',
  },
  {
    id: 'gardens',
    name: 'Native Gardens',
    shortName: 'Gardens',
    position: [44, 1.7, 26],
    lookAt: [34, 2.5, 4],
    description: 'Peaceful California oak groves, pollinator beds, and walking loops.',
    color: '#34A853',
  },
];

export const SEAT_POINTS: SeatPoint[] = [
  {
    id: 'seat-plaza-west',
    position: [-12, 0.9, 31],
    lookAt: [0, 4.5, 16],
    label: 'Plaza Timber Bench (West)',
    zone: 'plaza',
  },
  {
    id: 'seat-plaza-east',
    position: [12, 0.9, 31],
    lookAt: [0, 4.5, 16],
    label: 'Plaza Timber Bench (East)',
    zone: 'plaza',
  },
  {
    id: 'seat-cafe-patio-1',
    position: [35, 0.9, 2],
    lookAt: [38, 1.2, -2],
    label: 'Café Patio Table',
    zone: 'cafe',
  },
  {
    id: 'seat-cafe-patio-2',
    position: [38, 0.9, -6],
    lookAt: [34, 1.2, -4],
    label: 'Café Sun Umbrella Seat',
    zone: 'cafe',
  },
  {
    id: 'seat-cafe-indoor',
    position: [15, 0.9, -6],
    lookAt: [22, 1.5, -8],
    label: 'Café Lounge Booth',
    zone: 'cafe',
  },
  {
    id: 'seat-huddle-front',
    position: [-2, 0.95, -21],
    lookAt: [-2, 2.8, -29.5],
    label: 'The Huddle Front Row',
    zone: 'huddle',
  },
  {
    id: 'seat-huddle-tiered',
    position: [4, 1.35, -18.5],
    lookAt: [-2, 2.6, -29.5],
    label: 'The Huddle Tiered Bench',
    zone: 'huddle',
  },
  {
    id: 'seat-garden-oak',
    position: [-46, 0.9, 18],
    lookAt: [-36, 3.0, 22],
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
    'cafe',
    'huddle',
    'popup',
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
