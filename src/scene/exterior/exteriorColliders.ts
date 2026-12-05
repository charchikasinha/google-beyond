import { ColliderBox } from '../../types/world';
import { ENTRANCE_DOORS, PODIUM_ELEVATION } from '../../config/worldLayout';

/**
 * v2 Real-World Exterior AABB Colliders:
 * - Elevated Gradient Canopy storefront walls (Y = 1.8..10.5) leaving all 4
 *   separate ENTRANCE_DOORS wide open (Google Store -23, Pop-Up -8, Huddle +6, Café +24)
 * - Cruciform structural steel columns on the elevated podium (Y = 1.8..12.0)
 * - Retaining wall planters & glass balustrades along z = 4..9 leaving ALL
 *   3 grand staircases, 2 ADA ramps, and 3 Joaquin Road crosswalks 100% open
 * - Street/plaza benches, monument sign, and north-sidewalk GBike rack
 */

const WALL_T = 0.36;
const P = PODIUM_ELEVATION; // 1.8 m
const WALL_TOP = P + 8.6;

function podiumWallX(id: string, minX: number, maxX: number, z: number): ColliderBox {
  return {
    id,
    min: [minX, P, z - WALL_T / 2],
    max: [maxX, WALL_TOP, z + WALL_T / 2],
    tag: 'exterior-wall',
  };
}

function podiumWallZ(id: string, x: number, minZ: number, maxZ: number): ColliderBox {
  return {
    id,
    min: [x - WALL_T / 2, P, minZ],
    max: [x + WALL_T / 2, WALL_TOP, maxZ],
    tag: 'exterior-wall',
  };
}

/**
 * Cruciform steel columns standing on the elevated podium (Y = 1.8 m).
 * Aligned to architectural bays so none obstruct doors, stairs, ramps, or seats.
 */
export const STRUCTURAL_COLUMN_POSITIONS: [number, number][] = [
  // Row 1: North rear bay (z = -24)
  [-44, -24],
  [-14, -24],
  [14, -24],
  [44, -24],
  // Row 2: Mid-interior bay (z = -14)
  [-44, -14],
  [-14, -14],
  [14, -14],
  [44, -14],
  // Row 3: Storefront glass line (z = -4)
  [-44, -4],
  [-14, -4],
  [14, -4],
  [44, -4],
  // Row 4: Front elevated promenade colonnade (z = 3.2)
  [-44, 3.2],
  [-14, 3.2],
  [14, 3.2],
  [44, 3.2],
];

const columnColliders: ColliderBox[] = STRUCTURAL_COLUMN_POSITIONS.map(
  ([x, z], idx) => ({
    id: `ext-col-${idx}`,
    min: [x - 0.42, P, z - 0.42],
    max: [x + 0.42, P + 10.0, z + 0.42],
    tag: 'column',
  })
);

// Door half-widths along z = -4
const storeDoor = ENTRANCE_DOORS.store;
const popupDoor = ENTRANCE_DOORS.popup;
const huddleDoor = ENTRANCE_DOORS.huddle;
const cafeDoor = ENTRANCE_DOORS.cafe;

export const EXTERIOR_COLLIDERS: ColliderBox[] = [
  // === FRONT GLAZED STOREFRONT FACADE AT z = -4 (4 SEPARATE OPEN DOORS) ===
  podiumWallX('ext-front-store-l', -38, storeDoor.x - storeDoor.width / 2, -4),
  podiumWallX(
    'ext-front-store-popup',
    storeDoor.x + storeDoor.width / 2,
    popupDoor.x - popupDoor.width / 2,
    -4
  ),
  podiumWallX(
    'ext-front-popup-huddle',
    popupDoor.x + popupDoor.width / 2,
    huddleDoor.x - huddleDoor.width / 2,
    -4
  ),
  podiumWallX(
    'ext-front-huddle-cafe',
    huddleDoor.x + huddleDoor.width / 2,
    cafeDoor.x - cafeDoor.width / 2,
    -4
  ),
  podiumWallX('ext-front-cafe-r', cafeDoor.x + cafeDoor.width / 2, 38, -4),

  // === BUILDING SIDE & NORTH PERIMETER CURTAIN WALLS (Y = 1.8) ===
  podiumWallZ('ext-west-store', -38, -24, -4),
  podiumWallX('ext-north-perimeter', -38, 38, -24),
  // East Café wall at x = 38: leave z = -14..-6 wide open to the East Café Patio extension
  podiumWallZ('ext-east-cafe-n', 38, -24, -14),
  podiumWallZ('ext-east-cafe-s', 38, -6, -4),

  // === ELEVATED PODIUM RETAINING WALL PLANTERS (z = 4..9, Y = 0..2.9) ===
  // Leaves all 3 staircases (-29..-17, -6..6, 17..29) and 2 ADA ramps (-46..-29, 29..46) open
  {
    id: 'ext-retaining-west-center',
    min: [-17.0, 0, 4.0],
    max: [-6.0, P + 1.1, 9.0],
    tag: 'retaining-wall',
  },
  {
    id: 'ext-retaining-east-center',
    min: [6.0, 0, 4.0],
    max: [17.0, P + 1.1, 9.0],
    tag: 'retaining-wall',
  },
  // Outer podium flank walls beyond ramps
  {
    id: 'ext-retaining-far-west',
    min: [-48.2, 0, -30.0],
    max: [-46.2, P + 1.0, 7.6],
    tag: 'retaining-wall',
  },
  {
    id: 'ext-retaining-far-east',
    min: [46.2, 0, -30.0],
    max: [48.2, P + 1.0, 7.6],
    tag: 'retaining-wall',
  },

  // === GLASS BALUSTRADES SEPARATING ELEVATED PROMENADE FROM RAMP SLOPES ===
  // Leave top ramp entries open at [-31..-29] and [29..31]
  {
    id: 'ext-balustrade-west-ramp',
    min: [-46.0, P, 3.85],
    max: [-31.0, P + 1.15, 4.15],
    tag: 'balustrade',
  },
  {
    id: 'ext-balustrade-east-ramp',
    min: [31.0, P, 3.85],
    max: [46.0, P + 1.15, 4.15],
    tag: 'balustrade',
  },

  // === STRUCTURAL CRUCIFORM COLUMNS ===
  ...columnColliders,

  // === NORTH SIDEWALK GBIKE DOCKING RACK (x = -46..-40, z = 9.2..10.8) ===
  {
    id: 'ext-gbike-rack',
    min: [-46.2, 0, 9.2],
    max: [-39.8, 1.3, 10.8],
    tag: 'gbike-rack',
  },

  // === PLAZA ARCHITECTURAL MONUMENT SIGN (South Sidewalk / Plaza Entry) ===
  {
    id: 'ext-monument-sign',
    min: [-15.2, 0, 26.9],
    max: [-8.8, 2.7, 28.1],
    tag: 'signage',
  },

  // === OUTDOOR ART PLAZA TIMBER BENCHES (matched to v2 SEAT_POINTS) ===
  {
    id: 'ext-bench-plaza-west',
    min: [-20.8, 0, 30.2],
    max: [-15.2, 1.05, 31.8],
    tag: 'bench',
  },
  {
    id: 'ext-bench-plaza-east',
    min: [11.2, 0, 31.2],
    max: [16.8, 1.05, 32.8],
    tag: 'bench',
  },
  {
    id: 'ext-bench-garden-oak',
    min: [-38.8, 0, 41.7],
    max: [-37.2, 1.05, 46.3],
    tag: 'bench',
  },
];

export const EXTERIOR_COLLIDER_IDS = EXTERIOR_COLLIDERS.map((c) => c.id);
