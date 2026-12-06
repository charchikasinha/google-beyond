import type { NpcHairStyle, NpcSpec } from './crowdRig';
import { INTERIOR_FLOOR_Y } from '../siteLayout';

// Natural Bay Area diverse palette tables (skin tones, hair, casual Silicon Valley wardrobe)
const SKIN_TONES = [
  '#f4cfb4',
  '#e7b996',
  '#d7a178',
  '#bd835b',
  '#9c6544',
  '#754931',
  '#ecc2a1',
  '#c9916a',
];

const HAIR_COLORS = [
  '#1f1b18',
  '#33261d',
  '#4e3828',
  '#73543b',
  '#a67c52',
  '#262426',
  '#5a3b2c',
  '#7c7d82',
];

const OUTFIT_COLORS = [
  '#355c8a', // Slate denim blue
  '#4f6f58', // Bay Area sage green
  '#c86d4f', // California terracotta
  '#3b424c', // Charcoal hoodie
  '#d9cfc0', // Warm oatmeal knit
  '#5e738c', // Chambray blue
  '#8c5a4a', // Rust sweater
  '#2f4858', // Deep Pacific teal
  '#d6a94e', // Golden mustard
  '#7d6b7d', // Muted plum
  '#e6e3dc', // Crisp cream tee
  '#486e66', // Eucalyptus green
  '#a85258', // Muted berry
  '#4285F4', // Subtle Google blue tee
];

const PANTS_COLORS = [
  '#2c3440', // Dark indigo denim
  '#3a3f47', // Charcoal chino
  '#524a42', // Warm taupe chino
  '#252a33', // Black jeans
  '#465466', // Mid-wash denim
  '#6c6256', // Khaki
];

const SHOE_COLORS = ['#f0f1f3', '#2b2e34', '#8b6c52', '#3a4a5e', '#d9d4ca'];

const HAIR_STYLES: NpcHairStyle[] = ['short', 'wavy', 'bun', 'curly', 'cap'];

function styleProps(seed: number, override?: Partial<NpcSpec>): Pick<
  NpcSpec,
  | 'skinTone'
  | 'hairStyle'
  | 'hairColor'
  | 'outfitColor'
  | 'pantsColor'
  | 'shoeColor'
  | 'shortSleeve'
  | 'heightScale'
  | 'shoulderScale'
  | 'phaseOffset'
> {
  const hScale = 0.93 + ((seed * 37) % 15) * 0.01;
  const wScale = 0.94 + ((seed * 53) % 13) * 0.01;
  return {
    skinTone: override?.skinTone ?? SKIN_TONES[seed % SKIN_TONES.length],
    hairStyle: override?.hairStyle ?? HAIR_STYLES[(seed * 3) % HAIR_STYLES.length],
    hairColor: override?.hairColor ?? HAIR_COLORS[(seed * 5) % HAIR_COLORS.length],
    outfitColor: override?.outfitColor ?? OUTFIT_COLORS[(seed * 7) % OUTFIT_COLORS.length],
    pantsColor: override?.pantsColor ?? PANTS_COLORS[(seed * 11) % PANTS_COLORS.length],
    shoeColor: override?.shoeColor ?? SHOE_COLORS[(seed * 13) % SHOE_COLORS.length],
    shortSleeve: override?.shortSleeve ?? seed % 3 === 0,
    heightScale: override?.heightScale ?? hScale,
    shoulderScale: override?.shoulderScale ?? wScale,
    phaseOffset: ((seed * 1.6180339) % 1) * Math.PI * 2,
  };
}

// ============================================================================
// PORTAL-SAFE MULTI-WAYPOINT STROLLING LOOPS (VERIFIED AGAINST siteLayout.ts)
// ============================================================================

/** Loop 1: Google Store <-> Pop-Up Shop <-> Arrival Plaza (via door-store-south & door-popup-south) */
const LOOP_STORE_POPUP_PLAZA: Array<[number, number]> = [
  [-34.0, 13.0],
  [-34.0, 4.0], // door-store-south X:[-37,-31]
  [-34.0, -5.5], // Store open crossroads
  [-20.0, -5.5], // door-store-popup Z:[-8.5,-2.5]
  [-13.0, -5.5], // Pop-Up Shop open crossroads
  [-13.0, 4.0], // door-popup-south X:[-16,-10]
  [-12.5, 17.6], // Clear of planter island (-16.8, 14.2)
  [-25.0, 17.6],
];

/** Loop 2: Café @ Mountain View <-> Pop-Up Shop <-> Outdoor Teak Patio (via door-cafe-patio-east) */
const LOOP_CAFE_PATIO_POPUP: Array<[number, number]> = [
  [14.8, 18.2],
  [15.2, 11.5], // Clear open aisle east of patio planter (12.4, 15.2)
  [13.0, 4.0], // door-cafe-patio-east X:[10,16]
  [13.2, -5.5], // Café open east floor
  [5.5, -5.5], // Café open center floor
  [-6.0, -5.5], // door-popup-cafe Z:[-8.5,-2.5]
  [-13.0, -5.5],
  [-13.0, 4.0], // door-popup-south
  [-10.8, 17.8],
  [6.5, 18.4],
];

/** Loop 3: Grand Outdoor Art Walk Promenade circling all 6 Burning Man Project sculptures */
const LOOP_GRAND_ART_WALK: Array<[number, number]> = [
  [-16.2, 19.6],
  [-20.4, 31.2],
  [-25.5, 43.2], // Clear west of oak planter (-19.8, 45.2)
  [-25.2, 49.6],
  [-14.5, 51.6], // Clear south of amphitheater steps
  [2.0, 51.8],
  [26.5, 51.2], // Clear south of oak planter (25.4, 45.8)
  [45.5, 45.2],
  [47.2, 29.8],
  [42.2, 17.6],
  [23.5, 18.0],
  [5.5, 19.4],
];

/** Loop 4: Central Sunlit Plaza loop orbiting The Orb & Café Terrace */
const LOOP_ORB_INNER: Array<[number, number]> = [
  [-13.6, 24.5],
  [-13.6, 36.8],
  [-1.5, 44.2],
  [10.2, 43.0],
  [20.4, 31.2],
  [19.2, 20.4],
  [4.5, 19.6],
  [-8.0, 20.4],
];

/** Loop 5: Indoor Gradient Canvas Concourse <-> Store <-> Café <-> Huddle Gallery Loop */
const LOOP_CONCOURSE_INDOOR: Array<[number, number]> = [
  [-34.0, -15.3],
  [-13.0, -15.3],
  [7.0, -15.3],
  [31.0, -15.3],
  [31.0, -14.0], // door-spine-huddle X:[28,34]
  [31.0, -5.5], // Huddle open center
  [20.0, -5.5], // door-cafe-huddle Z:[-8.5,-2.5]
  [7.0, -5.5], // Café open center
  [-6.0, -5.5], // door-popup-cafe
  [-20.0, -5.5], // door-store-popup
  [-34.0, -5.5], // Store open center
  [-34.0, -14.0], // door-spine-store X:[-37,-31]
];

/** Loop 6: West Arrival Court, Curious & Rockspinner Southwest Art Pocket */
const LOOP_WEST_ART_POCKET: Array<[number, number]> = [
  [-44.2, 11.5],
  [-40.2, 20.5], // Clear east of oak planter (-44.5, 27.5)
  [-39.6, 29.2],
  [-42.5, 37.5],
  [-42.0, 46.2],
  [-33.5, 49.4],
  [-25.8, 44.0],
  [-24.8, 32.0],
  [-21.8, 18.2],
  [-33.5, 14.2],
];

/** Loop 7: East Native Oak Grove, Halo & The Huddle Garden Terrace */
const LOOP_EAST_OAK_GARDEN: Array<[number, number]> = [
  [46.2, -5.0],
  [42.0, -5.0], // door-huddle-east Z:[-8,-2]
  [31.0, -5.0],
  [31.0, 4.0], // door-huddle-south X:[28,34]
  [31.2, 14.2],
  [43.5, 18.2],
  [47.8, 28.5],
  [46.5, 43.2],
  [49.5, 22.0],
  [47.2, 7.5],
];

/** Loop 8: Native California Gardens, Charleston Rd Crosswalk & Charleston Park Stroll */
const LOOP_CHARLESTON_GARDENS: Array<[number, number]> = [
  [2.0, 50.8],
  [2.0, 58.2], // Central Charleston Rd pedestrian crosswalk
  [2.0, 63.6], // Charleston Park decomposed-granite stroll path
  [20.0, 64.0],
  [36.5, 63.6],
  [36.5, 55.5], // SE Oak Garden entry path
  [34.5, 50.6],
  [22.0, 50.6],
];

/**
 * Complete 55-visitor roster for the Google Visitor Experience at Gradient Canopy.
 * Dynamically scales across ActivityMode:
 *  - 'quiet'  (Quiet Morning):   16 active visitors
 *  - 'lively' (Busy Afternoon):  36 active visitors
 *  - 'event'  (Special Event):   55 active visitors (packed Huddle & bustling art plaza)
 */
export const CAMPUS_NPC_SPECS: NpcSpec[] = [
  // =========================================================================
  // QUIET MORNING BASELINE (16 NPCs)
  // =========================================================================
  {
    id: 'stroll-grand-1',
    role: 'stroll',
    minActivity: 'quiet',
    waypoints: LOOP_STORE_POPUP_PLAZA,
    walkSpeed: 1.18,
    hasBackpack: true,
    ...styleProps(1),
  },
  {
    id: 'stroll-cafe-1',
    role: 'stroll',
    minActivity: 'quiet',
    waypoints: LOOP_CAFE_PATIO_POPUP,
    walkSpeed: 1.12,
    hasCoffeeCup: true,
    ...styleProps(2),
  },
  {
    id: 'stroll-art-1',
    role: 'stroll',
    minActivity: 'quiet',
    waypoints: LOOP_GRAND_ART_WALK,
    walkSpeed: 1.24,
    hasBackpack: true,
    ...styleProps(3, { hairStyle: 'cap' }),
  },
  {
    id: 'stroll-orb-1',
    role: 'stroll',
    minActivity: 'quiet',
    waypoints: LOOP_ORB_INNER,
    walkSpeed: 1.1,
    hasTote: true,
    ...styleProps(4),
  },
  {
    id: 'stroll-concourse-1',
    role: 'stroll',
    minActivity: 'quiet',
    waypoints: LOOP_CONCOURSE_INDOOR,
    walkSpeed: 1.15,
    hasCoffeeCup: true,
    ...styleProps(5),
  },
  {
    id: 'photo-orb-1',
    role: 'photographer',
    minActivity: 'quiet',
    position: [-6.8, 36.8],
    lookAt: [2.0, 30.0],
    hasPhone: true,
    hasBackpack: true,
    ...styleProps(6),
  },
  {
    id: 'photo-curious-1',
    role: 'photographer',
    minActivity: 'quiet',
    position: [-25.6, 25.4],
    lookAt: [-30.0, 22.0],
    hasPhone: true,
    ...styleProps(7),
  },
  {
    id: 'store-staff-1',
    role: 'staff',
    minActivity: 'quiet',
    position: [-41.8, -2.0],
    lookAt: [-43.2, -0.8],
    hasLanyard: true,
    ...styleProps(8, { outfitColor: '#4285F4', shortSleeve: true }),
  },
  {
    id: 'store-shopper-1',
    role: 'shopper',
    minActivity: 'quiet',
    position: [-43.3, -1.95],
    lookAt: [-43.0, -0.6],
    hasTote: true,
    ...styleProps(9),
  },
  {
    id: 'cafe-barista-1',
    role: 'staff',
    minActivity: 'quiet',
    position: [6.7, -11.15],
    lookAt: [7.0, -8.5],
    hasLanyard: true,
    ...styleProps(10, { outfitColor: '#2d3748', shortSleeve: false }),
  },
  {
    id: 'cafe-laptop-indoor-1',
    role: 'cafe-laptop',
    minActivity: 'quiet',
    position: [-4.1, -0.98],
    lookAt: [-4.1, 2.0],
    seatHeight: 0.47,
    hasLaptop: true,
    laptopPos: [-4.1, INTERIOR_FLOOR_Y + 0.77, -0.36],
    ...styleProps(11),
  },
  {
    id: 'patio-laptop-1',
    role: 'cafe-laptop',
    minActivity: 'quiet',
    position: [-4.02, 6.76],
    lookAt: [-4.02, 12.0],
    seatHeight: 0.47,
    hasLaptop: true,
    laptopPos: [-4.02, INTERIOR_FLOOR_Y + 0.77, 7.28],
    ...styleProps(12),
  },
  {
    id: 'patio-sipper-1',
    role: 'cafe-sipper',
    minActivity: 'quiet',
    position: [7.08, 6.86],
    lookAt: [2.0, 30.0],
    seatHeight: 0.47,
    hasCoffeeCup: true,
    ...styleProps(13),
  },
  {
    id: 'huddle-presenter-1',
    role: 'huddle-presenter',
    minActivity: 'quiet',
    position: [34.45, -10.15],
    lookAt: [25.5, -2.5],
    hasLanyard: true,
    ...styleProps(14, { outfitColor: '#2f4858', shortSleeve: false }),
  },
  {
    id: 'huddle-aud-1',
    role: 'huddle-audience',
    minActivity: 'quiet',
    position: [22.3, -9.55],
    lookAt: [36.2, -10.8],
    seatHeight: 0.48,
    ...styleProps(15),
  },
  {
    id: 'huddle-aud-2',
    role: 'huddle-audience',
    minActivity: 'quiet',
    position: [22.8, 2.22],
    lookAt: [36.2, -10.8],
    seatHeight: 0.44,
    ...styleProps(16),
  },

  // =========================================================================
  // BUSY AFTERNOON (+20 NPCs -> 36 TOTAL)
  // =========================================================================
  {
    id: 'stroll-grand-2',
    role: 'stroll',
    minActivity: 'lively',
    waypoints: LOOP_STORE_POPUP_PLAZA,
    walkSpeed: 1.28,
    hasTote: true,
    ...styleProps(17),
    phaseOffset: Math.PI,
  },
  {
    id: 'stroll-cafe-2',
    role: 'stroll',
    minActivity: 'lively',
    waypoints: LOOP_CAFE_PATIO_POPUP,
    walkSpeed: 1.22,
    hasBackpack: true,
    ...styleProps(18),
    phaseOffset: Math.PI * 0.9,
  },
  {
    id: 'stroll-art-2',
    role: 'stroll',
    minActivity: 'lively',
    waypoints: LOOP_GRAND_ART_WALK,
    walkSpeed: 1.32,
    hasCoffeeCup: true,
    ...styleProps(19),
    phaseOffset: Math.PI * 1.05,
  },
  {
    id: 'stroll-west-1',
    role: 'stroll',
    minActivity: 'lively',
    waypoints: LOOP_WEST_ART_POCKET,
    walkSpeed: 1.25,
    hasBackpack: true,
    ...styleProps(20),
  },
  {
    id: 'stroll-east-1',
    role: 'stroll',
    minActivity: 'lively',
    waypoints: LOOP_EAST_OAK_GARDEN,
    walkSpeed: 1.18,
    ...styleProps(21),
  },
  {
    id: 'photo-halo-1',
    role: 'photographer',
    minActivity: 'lively',
    position: [31.2, 38.8],
    lookAt: [38.0, 44.0],
    hasPhone: true,
    hasBackpack: true,
    ...styleProps(22),
  },
  {
    id: 'photo-quantum-1',
    role: 'photographer',
    minActivity: 'lively',
    position: [16.0, 39.2],
    lookAt: [16.0, 44.0],
    hasPhone: true,
    ...styleProps(23),
  },
  {
    id: 'store-shopper-2',
    role: 'shopper',
    minActivity: 'event',
    position: [-39.1, 0.45],
    lookAt: [-39.2, 1.65],
    ...styleProps(24),
  },
  {
    id: 'store-staff-2',
    role: 'staff',
    minActivity: 'lively',
    position: [-26.7, -1.35],
    lookAt: [-28.0, -0.3],
    hasLanyard: true,
    ...styleProps(25, { outfitColor: '#34A853', shortSleeve: true }),
  },
  {
    id: 'store-shopper-3',
    role: 'conversing',
    minActivity: 'lively',
    position: [-28.2, -1.45],
    lookAt: [-26.7, -1.35],
    hasBackpack: true,
    ...styleProps(26),
  },
  {
    id: 'popup-shopper-1',
    role: 'shopper',
    minActivity: 'lively',
    position: [-16.1, -10.8],
    lookAt: [-17.85, -10.8],
    hasTote: true,
    ...styleProps(27),
  },
  {
    id: 'cafe-banq-laptop-1',
    role: 'cafe-laptop',
    minActivity: 'lively',
    position: [-3.5, -12.82],
    lookAt: [-3.5, -10.0],
    seatHeight: 0.47,
    hasLaptop: true,
    laptopPos: [-3.5, INTERIOR_FLOOR_Y + 0.77, -11.98],
    ...styleProps(28),
  },
  {
    id: 'cafe-pair-1',
    role: 'cafe-sipper',
    minActivity: 'lively',
    position: [6.58, 2.05],
    lookAt: [8.22, 2.05],
    seatHeight: 0.47,
    hasCoffeeCup: true,
    ...styleProps(29),
  },
  {
    id: 'cafe-pair-2',
    role: 'cafe-sipper',
    minActivity: 'lively',
    position: [8.22, 2.05],
    lookAt: [6.58, 2.05],
    seatHeight: 0.47,
    hasCoffeeCup: true,
    ...styleProps(30),
  },
  {
    id: 'patio-laptop-2',
    role: 'cafe-laptop',
    minActivity: 'lively',
    position: [17.68, 6.76],
    lookAt: [17.68, 12.0],
    seatHeight: 0.47,
    hasLaptop: true,
    laptopPos: [17.68, INTERIOR_FLOOR_Y + 0.77, 7.28],
    ...styleProps(31),
  },
  {
    id: 'plaza-conv-1',
    role: 'conversing',
    minActivity: 'lively',
    position: [-14.2, 16.5],
    lookAt: [-13.0, 17.2],
    hasCoffeeCup: true,
    ...styleProps(32),
  },
  {
    id: 'huddle-aud-3',
    role: 'huddle-audience',
    minActivity: 'lively',
    position: [24.2, -9.55],
    lookAt: [36.2, -10.8],
    seatHeight: 0.48,
    ...styleProps(33),
  },
  {
    id: 'huddle-aud-4',
    role: 'huddle-audience',
    minActivity: 'lively',
    position: [23.3, -10.48],
    lookAt: [36.2, -10.8],
    seatHeight: 0.9,
    ...styleProps(34),
  },
  {
    id: 'huddle-aud-5',
    role: 'huddle-audience',
    minActivity: 'lively',
    position: [24.7, 2.22],
    lookAt: [36.2, -10.8],
    seatHeight: 0.44,
    ...styleProps(35),
  },
  {
    id: 'huddle-aud-6',
    role: 'huddle-audience',
    minActivity: 'lively',
    position: [25.6, 0.35],
    lookAt: [36.2, -10.8],
    seatHeight: 0.44,
    ...styleProps(36),
  },

  // =========================================================================
  // SPECIAL EVENT CROWD (+19 NPCs -> 55 TOTAL!)
  // =========================================================================
  // Packed Huddle Workshop Audience (+8 attendees -> 15 total in Huddle!)
  {
    id: 'huddle-aud-7',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [21.7, -10.48],
    lookAt: [36.2, -10.8],
    seatHeight: 0.9,
    ...styleProps(37),
  },
  {
    id: 'huddle-aud-8',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [24.8, -10.48],
    lookAt: [36.2, -10.8],
    seatHeight: 0.9,
    ...styleProps(38),
  },
  {
    id: 'huddle-aud-9',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [22.1, -11.4],
    lookAt: [36.2, -10.8],
    seatHeight: 1.32,
    ...styleProps(39),
  },
  {
    id: 'huddle-aud-10',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [23.6, -11.4],
    lookAt: [36.2, -10.8],
    seatHeight: 1.32,
    ...styleProps(40),
  },
  {
    id: 'huddle-aud-11',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [24.9, -11.4],
    lookAt: [36.2, -10.8],
    seatHeight: 1.32,
    ...styleProps(41),
  },
  {
    id: 'huddle-aud-12',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [23.1, -0.2],
    lookAt: [36.2, -10.8],
    seatHeight: 0.44,
    ...styleProps(42),
  },
  {
    id: 'huddle-aud-13',
    role: 'cafe-laptop',
    minActivity: 'event',
    position: [37.3, 2.02],
    lookAt: [36.5, -10.8],
    seatHeight: 0.47,
    hasLaptop: true,
    laptopPos: [37.3, INTERIOR_FLOOR_Y + 0.78, 1.48],
    ...styleProps(43),
  },
  {
    id: 'huddle-aud-14',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [38.7, 2.02],
    lookAt: [36.5, -10.8],
    seatHeight: 0.47,
    ...styleProps(44),
  },

  // Extra Art Plaza Photographers
  {
    id: 'photo-orb-2',
    role: 'photographer',
    minActivity: 'event',
    position: [10.4, 23.2],
    lookAt: [2.0, 30.0],
    hasPhone: true,
    ...styleProps(45),
  },
  {
    id: 'photo-go-1',
    role: 'photographer',
    minActivity: 'event',
    position: [29.8, 24.4],
    lookAt: [34.0, 22.0],
    hasPhone: true,
    hasTote: true,
    ...styleProps(46),
  },

  // Extra Strollers across Plaza, Gardens & East Oak Loop
  {
    id: 'stroll-art-3',
    role: 'stroll',
    minActivity: 'event',
    waypoints: LOOP_GRAND_ART_WALK,
    walkSpeed: 1.34,
    hasBackpack: true,
    ...styleProps(47),
    phaseOffset: Math.PI * 1.6,
  },
  {
    id: 'stroll-gardens-1',
    role: 'stroll',
    minActivity: 'event',
    waypoints: LOOP_CHARLESTON_GARDENS,
    walkSpeed: 1.26,
    hasCoffeeCup: true,
    ...styleProps(48),
  },
  {
    id: 'stroll-orb-2',
    role: 'stroll',
    minActivity: 'event',
    waypoints: LOOP_ORB_INNER,
    walkSpeed: 1.2,
    ...styleProps(49),
    phaseOffset: Math.PI * 1.1,
  },

  // Extra Store Merch Shopper & Pop-Up Shop Maker Host
  {
    id: 'store-shopper-4',
    role: 'shopper',
    minActivity: 'event',
    position: [-25.5, -9.6],
    lookAt: [-25.5, -11.35],
    hasTote: true,
    ...styleProps(50),
  },
  {
    id: 'popup-host-1',
    role: 'staff',
    minActivity: 'event',
    position: [-9.5, 0.95],
    lookAt: [-12.8, 0.4],
    hasLanyard: true,
    ...styleProps(51, { outfitColor: '#c86d4f', shortSleeve: false }),
  },

  // Extra Café Banquette Laptop Worker & Patio Orb-View Sipper
  {
    id: 'cafe-banq-laptop-2',
    role: 'cafe-laptop',
    minActivity: 'event',
    position: [1.1, -12.82],
    lookAt: [1.1, -10.0],
    seatHeight: 0.47,
    hasLaptop: true,
    laptopPos: [1.1, INTERIOR_FLOOR_Y + 0.77, -11.98],
    ...styleProps(52),
  },
  {
    id: 'patio-sipper-2',
    role: 'cafe-sipper',
    minActivity: 'event',
    position: [1.18, 12.66],
    lookAt: [2.0, 30.0],
    seatHeight: 0.47,
    hasCoffeeCup: true,
    ...styleProps(53),
  },

  // Extra Plaza Amphitheater Listener & Conversing Partner
  {
    id: 'plaza-amphi-1',
    role: 'cafe-sipper',
    minActivity: 'event',
    position: [-9.2, 46.3],
    lookAt: [2.0, 30.0],
    seatHeight: 0.42,
    hasCoffeeCup: true,
    ...styleProps(54),
  },
  {
    id: 'plaza-conv-2',
    role: 'conversing',
    minActivity: 'lively',
    position: [-13.0, 17.2],
    lookAt: [-14.2, 16.5],
    hasBackpack: true,
    ...styleProps(55),
  },
];
