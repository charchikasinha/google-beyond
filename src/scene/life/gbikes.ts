import * as THREE from 'three';
import type { ActivityMode, TimeOfDay } from '../../types/world';
import { SITE_ANCHORS, STREET_BOUNDS } from '../siteLayout';

const SHORELINE_X = SITE_ANCHORS.shorelineBikePath.position[0]; // -62
// Matches Charleston Rd bikeway deck center (Z = 60.5, Z:[57.8, 63.2]) anchored to charlestonBikePath
const CHARLESTON_Z = SITE_ANCHORS.charlestonBikePath.position[2] + 0.5; // 60.5
const VISITOR_DRIVE_CENTER_Z = (STREET_BOUNDS.minZ + STREET_BOUNDS.maxZ) * 0.5; // 20.5

interface GBikeColorway {
  frame: string;
  basket: string;
  rims: string;
  fenders: string;
}

const GBIKE_COLORWAYS: GBikeColorway[] = [
  // Authentic classic Google GBike (Yellow frame, Red basket, Blue/Green accents)
  { frame: '#FBBC05', basket: '#EA4335', rims: '#4285F4', fenders: '#34A853' },
  { frame: '#4285F4', basket: '#FBBC05', rims: '#34A853', fenders: '#EA4335' },
  { frame: '#34A853', basket: '#EA4335', rims: '#FBBC05', fenders: '#4285F4' },
  { frame: '#EA4335', basket: '#FBBC05', rims: '#4285F4', fenders: '#34A853' },
];

interface BikeRouteSpec {
  axis: 'z' | 'x';
  laneCoord: number;
  direction: 1 | -1;
  minCoord: number;
  maxCoord: number;
  startFrac: number;
  speed: number;
  colorwayIndex: number;
  minActivity: ActivityMode;
  riderSkin: string;
  riderTop: string;
  riderPants: string;
  helmetColor: string;
  hasBackpack: boolean;
}

const BIKE_ROUTES: BikeRouteSpec[] = [
  // N. Shoreline Blvd Bikeway (X ≈ -62, North-South)
  {
    axis: 'z',
    laneCoord: SHORELINE_X - 1.0,
    direction: 1,
    minCoord: -58,
    maxCoord: 64,
    startFrac: 0.14,
    speed: 4.5,
    colorwayIndex: 0,
    minActivity: 'quiet',
    riderSkin: '#d9a47c',
    riderTop: '#2f5d96',
    riderPants: '#28303b',
    helmetColor: '#f1f4f8',
    hasBackpack: true,
  },
  {
    axis: 'z',
    laneCoord: SHORELINE_X + 2.0,
    direction: -1,
    minCoord: -58,
    maxCoord: 64,
    startFrac: 0.56,
    speed: 4.9,
    colorwayIndex: 1,
    minActivity: 'quiet',
    riderSkin: '#8c5a3c',
    riderTop: '#d87a52',
    riderPants: '#2c3645',
    helmetColor: '#2d3748',
    hasBackpack: true,
  },
  {
    axis: 'z',
    laneCoord: SHORELINE_X - 1.0,
    direction: 1,
    minCoord: -58,
    maxCoord: 64,
    startFrac: 0.66,
    speed: 4.1,
    colorwayIndex: 2,
    minActivity: 'lively',
    riderSkin: '#f1c7a6',
    riderTop: '#3f7a68',
    riderPants: '#383d46',
    helmetColor: '#4a90d9',
    hasBackpack: false,
  },
  {
    axis: 'z',
    laneCoord: SHORELINE_X + 2.0,
    direction: -1,
    minCoord: -58,
    maxCoord: 64,
    startFrac: 0.08,
    speed: 5.2,
    colorwayIndex: 3,
    minActivity: 'event',
    riderSkin: '#c48d67',
    riderTop: '#e6c567',
    riderPants: '#262d38',
    helmetColor: '#e85d52',
    hasBackpack: true,
  },
  // Charleston Rd Bikeway (Z ≈ 60, aligned to SITE_ANCHORS.charlestonBikePath)
  {
    axis: 'x',
    laneCoord: CHARLESTON_Z + 1.4,
    direction: 1,
    minCoord: -68,
    maxCoord: 70,
    startFrac: 0.22,
    speed: 4.6,
    colorwayIndex: 0,
    minActivity: 'quiet',
    riderSkin: '#e6b896',
    riderTop: '#5e6b7c',
    riderPants: '#222833',
    helmetColor: '#3aa675',
    hasBackpack: true,
  },
  {
    axis: 'x',
    laneCoord: CHARLESTON_Z - 1.3,
    direction: -1,
    minCoord: -68,
    maxCoord: 70,
    startFrac: 0.64,
    speed: 5.0,
    colorwayIndex: 1,
    minActivity: 'quiet',
    riderSkin: '#6f4630',
    riderTop: '#c44f5c',
    riderPants: '#2e333d',
    helmetColor: '#f5f6f8',
    hasBackpack: false,
  },
  {
    axis: 'x',
    laneCoord: CHARLESTON_Z + 1.4,
    direction: 1,
    minCoord: -68,
    maxCoord: 70,
    startFrac: 0.75,
    speed: 4.2,
    colorwayIndex: 2,
    minActivity: 'lively',
    riderSkin: '#d29d75',
    riderTop: '#4e6aa8',
    riderPants: '#3c4048',
    helmetColor: '#e6b43c',
    hasBackpack: true,
  },
  {
    axis: 'x',
    laneCoord: CHARLESTON_Z - 1.3,
    direction: -1,
    minCoord: -68,
    maxCoord: 70,
    startFrac: 0.18,
    speed: 5.4,
    colorwayIndex: 3,
    minActivity: 'event',
    riderSkin: '#f2c9ac',
    riderTop: '#36584b',
    riderPants: '#2b313a',
    helmetColor: '#2d3440',
    hasBackpack: true,
  },
  // Visitor Drive Campus Street (Z ≈ 20.5, slow gentle campus cyclists between terrace & South Art Plaza)
  {
    axis: 'x',
    laneCoord: VISITOR_DRIVE_CENTER_Z + 1.5,
    direction: 1,
    minCoord: STREET_BOUNDS.minX + 4,
    maxCoord: STREET_BOUNDS.maxX - 2,
    startFrac: 0.34,
    speed: 3.1,
    colorwayIndex: 1,
    minActivity: 'lively',
    riderSkin: '#ecc2a1',
    riderTop: '#486e66',
    riderPants: '#2c3440',
    helmetColor: '#f5f6f8',
    hasBackpack: true,
  },
  {
    axis: 'x',
    laneCoord: VISITOR_DRIVE_CENTER_Z - 1.5,
    direction: -1,
    minCoord: STREET_BOUNDS.minX + 4,
    maxCoord: STREET_BOUNDS.maxX - 2,
    startFrac: 0.72,
    speed: 2.85,
    colorwayIndex: 0,
    minActivity: 'event',
    riderSkin: '#bd835b',
    riderTop: '#355c8a',
    riderPants: '#3a3f47',
    helmetColor: '#e6b43c',
    hasBackpack: false,
  },
];

interface AnimatedGBike {
  root: THREE.Group;
  route: BikeRouteSpec;
  progress: number;
  wheelAngle: number;
  crankAngle: number;
  frontWheel: THREE.Group;
  rearWheel: THREE.Group;
  crankGroup: THREE.Group;
  leftThighPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightThighPivot: THREE.Group;
  rightKneePivot: THREE.Group;
  riderHead: THREE.Group;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
}

export interface GBikeFleetHandle {
  group: THREE.Group;
  setActivityMode(mode: ActivityMode): void;
  update(dt: number, elapsed: number, timeOfDay: TimeOfDay): void;
  dispose(): void;
}

const WHEEL_RADIUS = 0.34;
const CRANK_Y = 0.31;
const CRANK_Z = -0.05;
const CRANK_RADIUS = 0.145;
const HIP_Y = 0.94;
const HIP_Z = -0.25;
const THIGH_LEN = 0.41;
const SHIN_LEN = 0.41;

function activityRank(mode: ActivityMode): number {
  if (mode === 'quiet') return 0;
  if (mode === 'lively') return 1;
  return 2;
}

/**
 * Solves 2D knee-forward leg IK in local YZ plane (bike faces +Z)
 * with zero heap allocations.
 */
function applyPedalLegIK(
  thighPivot: THREE.Group,
  kneePivot: THREE.Group,
  crankAngle: number,
): void {
  const pedalY = CRANK_Y + Math.sin(crankAngle) * CRANK_RADIUS;
  const pedalZ = CRANK_Z + Math.cos(crankAngle) * CRANK_RADIUS;

  const dy = pedalY - HIP_Y; // negative (downward)
  const dz = pedalZ - HIP_Z; // positive (forward)
  const distSq = dy * dy + dz * dz;
  const maxReach = THIGH_LEN + SHIN_LEN - 0.01;
  const dist = Math.min(maxReach, Math.max(0.18, Math.sqrt(distSq)));

  // Base direction from -Y axis toward +Z (positive angle swings forward)
  const baseAngle = Math.atan2(dz, -dy);

  // Law of cosines for equal-length thigh/shin triangle
  const cosHalf = THREE.MathUtils.clamp(dist / (2 * THIGH_LEN), -0.999, 0.999);
  const spread = Math.acos(cosHalf);

  // Knee bends forward (+Z): thigh swings further forward than baseAngle, shin folds back
  const thighForwardAngle = baseAngle + spread;
  const kneeBackBend = 2 * spread;

  // In Three.js right-handed X-axis rotation, negative rotation.x swings a -Y limb toward +Z
  thighPivot.rotation.x = -thighForwardAngle;
  kneePivot.rotation.x = kneeBackBend;
}

function addTubeBetween(
  parent: THREE.Group,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  unitCyl: THREE.CylinderGeometry,
  mat: THREE.Material,
): void {
  const diff = new THREE.Vector3().subVectors(b, a);
  const len = diff.length();
  const mesh = new THREE.Mesh(unitCyl, mat);
  mesh.scale.set(radius, len, radius);
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
  mesh.castShadow = false;
  parent.add(mesh);
}

/**
 * Builds 10 detailed Google-colored GBikes with spinning spoked wheels,
 * authentic primary color frames/baskets, and pedaling cyclists cruising
 * along N. Shoreline Blvd, Charleston Rd (Z ≈ 60), and Visitor Drive (Z ≈ 20.5).
 */
export function createGBikeFleet(): GBikeFleetHandle {
  const group = new THREE.Group();
  group.name = 'gbike-fleet';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared bike geometries
  const unitCyl = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 8));
  const tireGeo = trackGeo(new THREE.TorusGeometry(0.31, 0.032, 8, 22));
  tireGeo.rotateY(Math.PI / 2);
  const rimGeo = trackGeo(new THREE.TorusGeometry(0.278, 0.015, 6, 20));
  rimGeo.rotateY(Math.PI / 2);
  const fenderGeo = trackGeo(new THREE.TorusGeometry(0.355, 0.022, 6, 14, Math.PI * 0.72));
  fenderGeo.rotateY(Math.PI / 2);
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 10));
  hubGeo.rotateZ(Math.PI / 2);
  const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.54, 4));
  const saddleGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.055, 0.24));
  const gripGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8));
  gripGeo.rotateZ(Math.PI / 2);
  const basketWallXGeo = trackGeo(new THREE.BoxGeometry(0.3, 0.2, 0.018));
  const basketWallZGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.2, 0.22));
  const basketBottomGeo = trackGeo(new THREE.BoxGeometry(0.3, 0.018, 0.22));
  const pedalGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.02, 0.09));
  const lampGeo = trackGeo(new THREE.SphereGeometry(0.028, 8, 8));

  // Shared rider geometries
  const pelvisGeo = trackGeo(new THREE.CylinderGeometry(0.145, 0.14, 0.15, 10));
  const torsoGeo = trackGeo(new THREE.CylinderGeometry(0.175, 0.15, 0.46, 12));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.115, 12, 10));
  const helmetGeo = trackGeo(new THREE.SphereGeometry(0.132, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.066, THIGH_LEN - 0.12, 5, 8));
  const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.054, SHIN_LEN - 0.12, 5, 8));
  const shoeGeo = trackGeo(new THREE.BoxGeometry(0.095, 0.075, 0.21));
  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.046, 0.44, 5, 8));
  const handGeo = trackGeo(new THREE.SphereGeometry(0.044, 8, 8));
  const backpackGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.34, 0.13));

  // Shared neutral bike materials
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1f2226', roughness: 0.88, metalness: 0.05 }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#cfd6de', roughness: 0.25, metalness: 0.85 }));
  const darkMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.55, metalness: 0.5 }));
  const saddleMat = trackMat(new THREE.MeshStandardMaterial({ color: '#24262b', roughness: 0.72 }));
  const shoeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#eef0f3', roughness: 0.6 }));
  const packMat = trackMat(new THREE.MeshStandardMaterial({ color: '#39424f', roughness: 0.82 }));

  // Colorway material cache
  const colorwayMats = GBIKE_COLORWAYS.map((cw) => ({
    frame: trackMat(new THREE.MeshStandardMaterial({ color: cw.frame, roughness: 0.36, metalness: 0.28 })),
    basket: trackMat(new THREE.MeshStandardMaterial({ color: cw.basket, roughness: 0.42, metalness: 0.35 })),
    rims: trackMat(new THREE.MeshStandardMaterial({ color: cw.rims, roughness: 0.38, metalness: 0.45 })),
    fenders: trackMat(new THREE.MeshStandardMaterial({ color: cw.fenders, roughness: 0.4, metalness: 0.25 })),
  }));

  function buildWheel(rimMat: THREE.Material): THREE.Group {
    const wheel = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    wheel.add(tire, rim, hub);

    // 4 crossed spoke diameters = 8 radial spokes visible while spinning
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(spokeGeo, chromeMat);
      spoke.rotation.x = (s / 4) * Math.PI;
      wheel.add(spoke);
    }
    return wheel;
  }

  const fleet: AnimatedGBike[] = [];
  let currentMode: ActivityMode = 'lively';

  for (let i = 0; i < BIKE_ROUTES.length; i++) {
    const route = BIKE_ROUTES[i];
    const cw = colorwayMats[route.colorwayIndex % colorwayMats.length];

    const root = new THREE.Group();
    root.name = `gbike-${i}`;

    // Wheels
    const frontWheel = buildWheel(cw.rims);
    frontWheel.position.set(0, WHEEL_RADIUS, 0.58);
    const rearWheel = buildWheel(cw.rims);
    rearWheel.position.set(0, WHEEL_RADIUS, -0.58);
    root.add(frontWheel, rearWheel);

    // Fenders over wheels
    const frontFender = new THREE.Mesh(fenderGeo, cw.fenders);
    frontFender.position.set(0, WHEEL_RADIUS, 0.58);
    frontFender.rotation.x = -Math.PI * 0.85;
    const rearFender = new THREE.Mesh(fenderGeo, cw.fenders);
    rearFender.position.set(0, WHEEL_RADIUS, -0.58);
    rearFender.rotation.x = -Math.PI * 0.86;
    root.add(frontFender, rearFender);

    // Step-through Google Cruiser Frame
    const headBot = new THREE.Vector3(0, 0.62, 0.45);
    const headTop = new THREE.Vector3(0, 0.88, 0.39);
    const bb = new THREE.Vector3(0, CRANK_Y, CRANK_Z);
    const seatTop = new THREE.Vector3(0, 0.86, -0.24);
    const midStep = new THREE.Vector3(0, 0.48, 0.16);
    const frontAxleL = new THREE.Vector3(-0.055, WHEEL_RADIUS, 0.58);
    const frontAxleR = new THREE.Vector3(0.055, WHEEL_RADIUS, 0.58);
    const rearAxleL = new THREE.Vector3(-0.055, WHEEL_RADIUS, -0.58);
    const rearAxleR = new THREE.Vector3(0.055, WHEEL_RADIUS, -0.58);

    addTubeBetween(root, headBot, headTop, 0.022, unitCyl, cw.frame);
    addTubeBetween(root, headBot, frontAxleL, 0.015, unitCyl, cw.frame);
    addTubeBetween(root, headBot, frontAxleR, 0.015, unitCyl, cw.frame);
    // Step-through double curve tubes
    addTubeBetween(root, headBot, midStep, 0.02, unitCyl, cw.frame);
    addTubeBetween(root, midStep, bb, 0.02, unitCyl, cw.frame);
    addTubeBetween(root, headTop, new THREE.Vector3(0, 0.58, -0.11), 0.016, unitCyl, cw.frame);
    addTubeBetween(root, bb, seatTop, 0.02, unitCyl, cw.frame);
    // Rear triangle
    addTubeBetween(root, bb, rearAxleL, 0.014, unitCyl, cw.frame);
    addTubeBetween(root, bb, rearAxleR, 0.014, unitCyl, cw.frame);
    addTubeBetween(root, new THREE.Vector3(0, 0.76, -0.21), rearAxleL, 0.013, unitCyl, cw.frame);
    addTubeBetween(root, new THREE.Vector3(0, 0.76, -0.21), rearAxleR, 0.013, unitCyl, cw.frame);

    // Stem & upright swept cruiser handlebars
    const stemTop = new THREE.Vector3(0, 0.99, 0.36);
    const barL = new THREE.Vector3(-0.26, 0.97, 0.24);
    const barR = new THREE.Vector3(0.26, 0.97, 0.24);
    addTubeBetween(root, headTop, stemTop, 0.014, unitCyl, chromeMat);
    addTubeBetween(root, stemTop, new THREE.Vector3(-0.18, 0.99, 0.34), 0.012, unitCyl, chromeMat);
    addTubeBetween(root, new THREE.Vector3(-0.18, 0.99, 0.34), barL, 0.012, unitCyl, chromeMat);
    addTubeBetween(root, stemTop, new THREE.Vector3(0.18, 0.99, 0.34), 0.012, unitCyl, chromeMat);
    addTubeBetween(root, new THREE.Vector3(0.18, 0.99, 0.34), barR, 0.012, unitCyl, chromeMat);

    const gripL = new THREE.Mesh(gripGeo, saddleMat);
    gripL.position.copy(barL);
    gripL.rotation.y = 0.4;
    const gripR = new THREE.Mesh(gripGeo, saddleMat);
    gripR.position.copy(barR);
    gripR.rotation.y = -0.4;
    root.add(gripL, gripR);

    // Iconic Google Front Basket
    const basket = new THREE.Group();
    basket.position.set(0, 0.79, 0.56);
    const bBot = new THREE.Mesh(basketBottomGeo, cw.basket);
    bBot.position.y = -0.095;
    const bFront = new THREE.Mesh(basketWallXGeo, cw.basket);
    bFront.position.z = 0.105;
    const bBack = new THREE.Mesh(basketWallXGeo, cw.basket);
    bBack.position.z = -0.105;
    const bLeft = new THREE.Mesh(basketWallZGeo, cw.basket);
    bLeft.position.x = -0.145;
    const bRight = new THREE.Mesh(basketWallZGeo, cw.basket);
    bRight.position.x = 0.145;
    basket.add(bBot, bFront, bBack, bLeft, bRight);
    root.add(basket);

    // Saddle
    const saddle = new THREE.Mesh(saddleGeo, saddleMat);
    saddle.position.set(0, 0.89, -0.25);
    root.add(saddle);

    // LED Headlight & Rear Taillight (brighten at sunset & night!)
    const headlightMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fff8e2',
        emissive: '#ffefc2',
        emissiveIntensity: 0.15,
        roughness: 0.2,
      }),
    );
    const taillightMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#e53935',
        emissive: '#ff2b2b',
        emissiveIntensity: 0.2,
        roughness: 0.25,
      }),
    );
    const headlight = new THREE.Mesh(lampGeo, headlightMat);
    headlight.position.set(0, 0.72, 0.68);
    const taillight = new THREE.Mesh(lampGeo, taillightMat);
    taillight.scale.set(0.8, 0.8, 0.8);
    taillight.position.set(0, 0.66, -0.82);
    root.add(headlight, taillight);

    // Spinning crankset + pedals
    const crankGroup = new THREE.Group();
    crankGroup.position.set(0, CRANK_Y, CRANK_Z);
    const crankL = new THREE.Mesh(unitCyl, darkMetalMat);
    crankL.scale.set(0.011, CRANK_RADIUS, 0.011);
    crankL.position.set(-0.085, 0, CRANK_RADIUS * 0.5);
    crankL.rotation.x = Math.PI / 2;
    const crankR = new THREE.Mesh(unitCyl, darkMetalMat);
    crankR.scale.set(0.011, CRANK_RADIUS, 0.011);
    crankR.position.set(0.085, 0, -CRANK_RADIUS * 0.5);
    crankR.rotation.x = Math.PI / 2;
    const pedalL = new THREE.Mesh(pedalGeo, darkMetalMat);
    pedalL.position.set(-0.115, 0, CRANK_RADIUS);
    const pedalR = new THREE.Mesh(pedalGeo, darkMetalMat);
    pedalR.position.set(0.115, 0, -CRANK_RADIUS);
    crankGroup.add(crankL, crankR, pedalL, pedalR);
    root.add(crankGroup);

    // ---- ARTICULATED PEDALING RIDER ----
    const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: route.riderSkin, roughness: 0.68 }));
    const topMat = trackMat(new THREE.MeshStandardMaterial({ color: route.riderTop, roughness: 0.78 }));
    const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: route.riderPants, roughness: 0.84 }));
    const helmetMat = trackMat(new THREE.MeshStandardMaterial({ color: route.helmetColor, roughness: 0.35, metalness: 0.1 }));

    const riderGroup = new THREE.Group();
    root.add(riderGroup);

    // Pelvis seated on saddle
    const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
    pelvis.position.set(0, HIP_Y, HIP_Z);
    pelvis.castShadow = true;
    riderGroup.add(pelvis);

    // Slightly forward-leaning torso
    const upperBody = new THREE.Group();
    upperBody.position.set(0, HIP_Y + 0.05, HIP_Z);
    upperBody.rotation.x = 0.28; // natural relaxed cruiser lean forward
    riderGroup.add(upperBody);

    const torso = new THREE.Mesh(torsoGeo, topMat);
    torso.position.set(0, 0.24, 0);
    torso.castShadow = true;
    upperBody.add(torso);

    if (route.hasBackpack) {
      const pack = new THREE.Mesh(backpackGeo, packMat);
      pack.position.set(0, 0.25, -0.18);
      pack.castShadow = true;
      upperBody.add(pack);
    }

    // Rider head + bike helmet
    const riderHead = new THREE.Group();
    riderHead.position.set(0, 0.58, 0.01);
    riderHead.rotation.x = -0.22; // keep gaze level forward
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.castShadow = true;
    const helmetMesh = new THREE.Mesh(helmetGeo, helmetMat);
    helmetMesh.position.set(0, 0.025, 0);
    helmetMesh.scale.set(1.04, 0.96, 1.12);
    helmetMesh.castShadow = true;
    riderHead.add(headMesh, helmetMesh);
    upperBody.add(riderHead);

    // Arms reaching cleanly to cruiser handlebar grips
    const shoulderY = 0.42;
    const buildRiderArm = (side: -1 | 1) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.22, shoulderY, 0.02);
      // Angle forward & slightly down to meet grip
      armPivot.rotation.x = -1.16;
      armPivot.rotation.z = side * 0.08;
      const armMesh = new THREE.Mesh(armGeo, topMat);
      armMesh.position.y = -0.23;
      armMesh.castShadow = true;
      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.position.y = -0.46;
      armPivot.add(armMesh, hand);
      upperBody.add(armPivot);
    };
    buildRiderArm(-1);
    buildRiderArm(1);

    // 2-segment IK legs (thigh + knee/shin + shoe)
    const buildPedalLeg = (xOff: number) => {
      const thighPivot = new THREE.Group();
      thighPivot.position.set(xOff, HIP_Y, HIP_Z);
      const thighMesh = new THREE.Mesh(thighGeo, pantsMat);
      thighMesh.position.y = -THIGH_LEN * 0.5;
      thighMesh.castShadow = true;
      thighPivot.add(thighMesh);

      const kneePivot = new THREE.Group();
      kneePivot.position.set(0, -THIGH_LEN, 0);
      const shinMesh = new THREE.Mesh(shinGeo, pantsMat);
      shinMesh.position.y = -SHIN_LEN * 0.5;
      shinMesh.castShadow = true;
      const shoe = new THREE.Mesh(shoeGeo, shoeMat);
      shoe.position.set(0, -SHIN_LEN - 0.01, 0.045);
      kneePivot.add(shinMesh, shoe);

      thighPivot.add(kneePivot);
      riderGroup.add(thighPivot);
      return { thighPivot, kneePivot };
    };

    const leftLeg = buildPedalLeg(-0.11);
    const rightLeg = buildPedalLeg(0.11);

    // Initial heading along lane
    if (route.axis === 'z') {
      root.rotation.y = route.direction === 1 ? 0 : Math.PI;
    } else {
      root.rotation.y = route.direction === 1 ? Math.PI * 0.5 : -Math.PI * 0.5;
    }

    group.add(root);
    fleet.push({
      root,
      route,
      progress: route.startFrac,
      wheelAngle: i * 1.1,
      crankAngle: i * 1.7,
      frontWheel,
      rearWheel,
      crankGroup,
      leftThighPivot: leftLeg.thighPivot,
      leftKneePivot: leftLeg.kneePivot,
      rightThighPivot: rightLeg.thighPivot,
      rightKneePivot: rightLeg.kneePivot,
      riderHead,
      headlightMat,
      taillightMat,
    });
  }

  const applyVisibility = () => {
    const rank = activityRank(currentMode);
    for (let i = 0; i < fleet.length; i++) {
      fleet[i].root.visible = activityRank(fleet[i].route.minActivity) <= rank;
    }
  };

  const update = (dt: number, elapsed: number, timeOfDay: TimeOfDay) => {
    const lampBoost =
      timeOfDay === 'night'
        ? 2.8
        : timeOfDay === 'sunset'
          ? 1.9
          : timeOfDay === 'golden-hour'
            ? 0.85
            : 0.12;

    for (let i = 0; i < fleet.length; i++) {
      const bike = fleet[i];
      if (!bike.root.visible) continue;

      const r = bike.route;
      const span = r.maxCoord - r.minCoord;
      const distStep = r.speed * dt;
      bike.progress = (bike.progress + distStep / span) % 1;

      const coord =
        r.direction === 1
          ? r.minCoord + bike.progress * span
          : r.maxCoord - bike.progress * span;

      // Subtle natural gentle lateral weave (micro balance sway)
      const sway = Math.sin(elapsed * 1.4 + i * 2.3) * 0.08;
      if (r.axis === 'z') {
        bike.root.position.set(r.laneCoord + sway, 0, coord);
      } else {
        bike.root.position.set(coord, 0, r.laneCoord + sway);
      }

      // Spin wheels accurately to road speed & pedals at realistic single-speed cadence
      const wheelDelta = distStep / WHEEL_RADIUS;
      bike.wheelAngle += wheelDelta;
      bike.crankAngle += wheelDelta * 0.56;

      bike.frontWheel.rotation.x = bike.wheelAngle;
      bike.rearWheel.rotation.x = bike.wheelAngle;
      bike.crankGroup.rotation.x = -bike.crankAngle;

      // Exact 2-bone pedal leg IK (left/right 180° apart)
      applyPedalLegIK(bike.leftThighPivot, bike.leftKneePivot, bike.crankAngle);
      applyPedalLegIK(bike.rightThighPivot, bike.rightKneePivot, bike.crankAngle + Math.PI);

      // Gentle rider head glance toward campus architecture
      bike.riderHead.rotation.y = Math.sin(elapsed * 0.65 + i * 1.9) * 0.16;

      // Subtle evening bike headlight & ruby taillight glow
      bike.headlightMat.emissiveIntensity = lampBoost;
      bike.taillightMat.emissiveIntensity = lampBoost * 0.9;
    }
  };

  applyVisibility();
  update(0.016, 0, 'afternoon');

  return {
    group,
    setActivityMode(mode: ActivityMode) {
      currentMode = mode;
      applyVisibility();
    },
    update,
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      group.clear();
    },
  };
}
