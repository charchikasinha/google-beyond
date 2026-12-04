import { ColliderBox } from '../../types/world';

/**
 * Exterior AABB colliders for solid curtain-wall segments, structural columns,
 * monument signage, plaza benches, GBike rack, and architectural planters.
 *
 * All walk-in entrance portals are intentionally left wide open:
 * - South Main Entrance Portal: x in [-5.5, 5.5] at z = 22
 * - South Pop-Up Shop Portal:   x in [17, 25] at z = 22
 * - Google Store South Portal:  x in [-26, -18] at z = 12
 * - Lobby West Promenade Portal: z in [14, 20] at x = -14
 * - Google Store Art Walk Portal: z in [4, 10] at x = -32
 * - Café to East Patio Portal:  z in [-6, 6] at x = 30
 * - Pop-Up to East Gardens:     z in [13, 19] at x = 30
 */

const WALL_THICKNESS = 0.35;
const WALL_HEIGHT = 9.0;

function wallX(id: string, minX: number, maxX: number, z: number): ColliderBox {
  return {
    id,
    min: [minX, 0, z - WALL_THICKNESS / 2],
    max: [maxX, WALL_HEIGHT, z + WALL_THICKNESS / 2],
    tag: 'exterior-wall',
  };
}

function wallZ(id: string, x: number, minZ: number, maxZ: number): ColliderBox {
  return {
    id,
    min: [x - WALL_THICKNESS / 2, 0, minZ],
    max: [x + WALL_THICKNESS / 2, WALL_HEIGHT, maxZ],
    tag: 'exterior-wall',
  };
}

export const STRUCTURAL_COLUMN_POSITIONS: [number, number][] = [
  // Row 1: North perimeter (z = -32)
  [-40, -32],
  [-14, -32],
  [14, -32],
  [42, -32],
  // Row 2: Mid-north bay line (z = -14)
  [-40, -14],
  [-14, -14],
  [14, -14],
  [42, -14],
  // Row 3: Mid-south bay line (z = 10)
  [-40, 10],
  [-14, 10],
  [14, 10],
  [42, 10],
  // Row 4: South canopy promenade line (z = 23)
  [-40, 23],
  [-14, 23],
  [14, 23],
  [42, 23],
];

const columnColliders: ColliderBox[] = STRUCTURAL_COLUMN_POSITIONS.map(
  ([x, z], idx) => ({
    id: `ext-col-${idx}`,
    min: [x - 0.45, 0, z - 0.45],
    max: [x + 0.45, 10, z + 0.45],
    tag: 'column',
  })
);

export const EXTERIOR_COLLIDERS: ColliderBox[] = [
  // South Main Facade (z = 22), leaving [-5.5..5.5] and [17..25] open
  wallX('ext-wall-south-left', -14, -5.5, 22),
  wallX('ext-wall-south-mid', 5.5, 17, 22),
  wallX('ext-wall-south-right', 25, 30, 22),

  // Google Store South Facade (z = 12), leaving [-26..-18] open
  wallX('ext-wall-store-south-l', -32, -26, 12),
  wallX('ext-wall-store-south-r', -18, -14, 12),

  // Lobby West Facade (x = -14, z = 12..22), leaving [14..20] open
  wallZ('ext-wall-lobby-west-n', -14, 12, 14),
  wallZ('ext-wall-lobby-west-s', -14, 20, 22),

  // Google Store West Facade (x = -32, z = -14..12), leaving [4..10] open
  wallZ('ext-wall-store-west-n', -32, -14, 4),
  wallZ('ext-wall-store-west-s', -32, 10, 12),

  // East Facade of Café & Pop-Up (x = 30, z = -14..22), leaving [-6..6] and [13..19] open
  wallZ('ext-wall-east-n', 30, -14, -6),
  wallZ('ext-wall-east-mid', 30, 6, 13),
  wallZ('ext-wall-east-s', 30, 19, 22),

  // North Perimeter Curtain Walls (Google Store north, Huddle enclosure, Café north)
  wallX('ext-wall-store-north', -32, -18, -14),
  wallZ('ext-wall-huddle-west', -18, -30, -14),
  wallX('ext-wall-huddle-north', -18, 14, -30),
  wallZ('ext-wall-huddle-east', 14, -30, -14),
  wallX('ext-wall-cafe-north', 14, 30, -14),

  // Structural cruciform columns
  ...columnColliders,

  // Plaza Architectural Monument Sign (x = -14, z = 40)
  {
    id: 'ext-monument-sign',
    min: [-17.2, 0, 39.4],
    max: [-10.8, 2.8, 40.6],
    tag: 'signage',
  },

  // Plaza West & East Tiered Timber Benches
  {
    id: 'ext-bench-plaza-west',
    min: [-15.2, 0, 30.2],
    max: [-8.8, 1.1, 31.8],
    tag: 'bench',
  },
  {
    id: 'ext-bench-plaza-east',
    min: [8.8, 0, 30.2],
    max: [15.2, 1.1, 31.8],
    tag: 'bench',
  },

  // Art Walk Garden Bench
  {
    id: 'ext-bench-garden-oak',
    min: [-46.8, 0, 15.6],
    max: [-45.2, 1.1, 20.4],
    tag: 'bench',
  },

  // GBike Docking Station Rack (west plaza promenade edge)
  {
    id: 'ext-gbike-rack',
    min: [-36.2, 0, 23.2],
    max: [-31.8, 1.4, 26.8],
    tag: 'gbike-rack',
  },

  // Raised Architectural Planters framing main approach
  {
    id: 'ext-planter-west',
    min: [-22.5, 0, 24.0],
    max: [-16.5, 0.9, 26.2],
    tag: 'planter',
  },
  {
    id: 'ext-planter-east',
    min: [26.5, 0, 24.0],
    max: [32.5, 0.9, 26.2],
    tag: 'planter',
  },
];

export const EXTERIOR_COLLIDER_IDS = EXTERIOR_COLLIDERS.map((c) => c.id);
