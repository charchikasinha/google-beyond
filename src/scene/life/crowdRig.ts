import * as THREE from 'three';
import type { ActivityMode, TimeOfDay } from '../../types/world';
import { getGroundHeight } from '../siteLayout';

export type NpcHairStyle = 'short' | 'wavy' | 'bun' | 'curly' | 'cap';

export type NpcRole =
  | 'stroll'
  | 'photographer'
  | 'shopper'
  | 'staff'
  | 'security'
  | 'cafe-sipper'
  | 'cafe-laptop'
  | 'huddle-presenter'
  | 'huddle-audience'
  | 'lounge'
  | 'conversing';

export interface NpcSpec {
  id: string;
  role: NpcRole;
  minActivity: ActivityMode;
  skinTone: string;
  hairStyle: NpcHairStyle;
  hairColor: string;
  outfitColor: string;
  pantsColor: string;
  shoeColor: string;
  shortSleeve: boolean;
  heightScale: number;
  shoulderScale: number;
  hasBackpack?: boolean;
  hasLanyard?: boolean;
  /** Optional custom lanyard/badge color override (defaults to Google 4-color palette) */
  lanyardColor?: string;
  hasCoffeeCup?: boolean;
  hasPhone?: boolean;
  hasLaptop?: boolean;
  hasTote?: boolean;
  /** Stationary anchor position [x, z] (Y auto-resolved or overridden via seatHeight) */
  position?: [number, number];
  /** World-space point [x, z] the stationary NPC faces */
  lookAt?: [number, number];
  /** Seat surface height above ground for seated roles (default 0.46) */
  seatHeight?: number;
  /** Optional explicit world [x, y, z] for laptop resting on a real table */
  laptopPos?: [number, number, number];
  /** Closed walking loop waypoints [x, z] for 'stroll' role */
  waypoints?: Array<[number, number]>;
  walkSpeed?: number;
  phaseOffset: number;
}

/**
 * Merges an array of BufferGeometries (positions + normals only) into a single
 * non-indexed BufferGeometry so complex hats/props draw in 1 instanced call.
 */
function mergeSimpleGeometries(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = parts.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
  let totalVerts = 0;
  for (const g of nonIndexed) {
    if (!g.attributes.normal) g.computeVertexNormals();
    totalVerts += g.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let offset = 0;

  for (const g of nonIndexed) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    positions.set(pos.array as Float32Array, offset * 3);
    normals.set(norm.array as Float32Array, offset * 3);
    offset += pos.count;
    g.dispose();
  }
  for (const p of parts) {
    p.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return merged;
}

function buildHairGeometries(): Record<NpcHairStyle, THREE.BufferGeometry> {
  // Short cropped hair
  const shortCap = new THREE.SphereGeometry(0.128, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
  shortCap.translate(0, 0.015, -0.005);

  // Wavy shoulder-length hair
  const wavyTop = new THREE.SphereGeometry(0.132, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.64);
  wavyTop.translate(0, 0.016, -0.006);
  const wavyBack = new THREE.CapsuleGeometry(0.105, 0.14, 5, 10);
  wavyBack.translate(0, -0.055, -0.052);
  const wavyGeo = mergeSimpleGeometries([wavyTop, wavyBack]);

  // Neat bun
  const bunBase = new THREE.SphereGeometry(0.129, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
  bunBase.translate(0, 0.012, -0.004);
  const bunTop = new THREE.SphereGeometry(0.058, 10, 8);
  bunTop.translate(0, 0.105, -0.088);
  const bunGeo = mergeSimpleGeometries([bunBase, bunTop]);

  // Textured curly crown
  const curlyParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const puff = new THREE.SphereGeometry(0.058, 8, 8);
    puff.translate(Math.cos(a) * 0.095, 0.055 + (i % 2) * 0.032, Math.sin(a) * 0.088 - 0.018);
    curlyParts.push(puff);
  }
  const crown = new THREE.SphereGeometry(0.082, 8, 8);
  crown.translate(0, 0.112, -0.012);
  curlyParts.push(crown);
  const curlyGeo = mergeSimpleGeometries(curlyParts);

  // Casual Bay Area / Google cap with brim
  const capDome = new THREE.SphereGeometry(0.132, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
  capDome.translate(0, 0.022, 0);
  const capBrim = new THREE.BoxGeometry(0.2, 0.016, 0.13);
  capBrim.rotateX(0.09);
  capBrim.translate(0, 0.03, 0.11);
  const capGeo = mergeSimpleGeometries([capDome, capBrim]);

  return {
    short: shortCap,
    wavy: wavyGeo,
    bun: bunGeo,
    curly: curlyGeo,
    cap: capGeo,
  };
}

function buildCoffeeCupGeometry(): THREE.BufferGeometry {
  const cup = new THREE.CylinderGeometry(0.038, 0.028, 0.125, 10);
  const lid = new THREE.CylinderGeometry(0.041, 0.04, 0.018, 10);
  lid.translate(0, 0.068, 0);
  return mergeSimpleGeometries([cup, lid]);
}

function buildLanyardGeometry(): THREE.BufferGeometry {
  // Strap V-ribbon + rectangular ID badge hanging on upper chest
  const leftStrap = new THREE.BoxGeometry(0.016, 0.24, 0.008);
  leftStrap.rotateZ(-0.22);
  leftStrap.translate(-0.04, 0.08, 0.168);
  const rightStrap = new THREE.BoxGeometry(0.016, 0.24, 0.008);
  rightStrap.rotateZ(0.22);
  rightStrap.translate(0.04, 0.08, 0.168);
  const badge = new THREE.BoxGeometry(0.072, 0.098, 0.012);
  badge.translate(0, -0.06, 0.175);
  return mergeSimpleGeometries([leftStrap, rightStrap, badge]);
}

function buildToteGeometry(): THREE.BufferGeometry {
  const bag = new THREE.BoxGeometry(0.085, 0.28, 0.25);
  bag.translate(0, -0.15, 0);
  const strap = new THREE.TorusGeometry(0.085, 0.011, 6, 12, Math.PI);
  strap.rotateY(Math.PI / 2);
  strap.translate(0, -0.01, 0);
  return mergeSimpleGeometries([bag, strap]);
}

function createFlashTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.25, 'rgba(255, 250, 232, 0.92)');
    grad.addColorStop(0.55, 'rgba(205, 230, 255, 0.35)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    // Subtle 4-point lens flare cross
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, 32);
    ctx.lineTo(60, 32);
    ctx.moveTo(32, 4);
    ctx.lineTo(32, 60);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface PathPiece {
  kind: 'line' | 'quad';
  ax: number;
  az: number;
  cx: number;
  cz: number;
  bx: number;
  bz: number;
  len: number;
}

interface PathCache {
  pieces: PathPiece[];
  totalLen: number;
}

interface RuntimeNpc {
  spec: NpcSpec;
  index: number;
  visible: boolean;
  path?: PathCache;
  distTraveled: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  walkPhase: number;
  hairSlot: number;
  backpackSlot: number;
  lanyardSlot: number;
  coffeeSlot: number;
  phoneSlot: number;
  flashSlot: number;
  laptopSlot: number;
  toteSlot: number;
}

function activityRank(mode: ActivityMode): number {
  if (mode === 'quiet') return 0;
  if (mode === 'lively') return 1;
  return 2;
}

/**
 * Builds a C1-continuous closed loop with bounded quadratic Bezier corner fillets.
 * Guarantees the convex hull property so strolling NPCs stay dead-center through
 * doorways, stairways, crosswalks, and interior portals with zero spline overshoot.
 */
function buildPathCache(waypoints: Array<[number, number]>): PathCache {
  const n = waypoints.length;
  const entryX = new Float64Array(n);
  const entryZ = new Float64Array(n);
  const exitX = new Float64Array(n);
  const exitZ = new Float64Array(n);
  const radii = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    const pPrev = waypoints[(i - 1 + n) % n];
    const pCurr = waypoints[i];
    const pNext = waypoints[(i + 1) % n];

    const inX = pCurr[0] - pPrev[0];
    const inZ = pCurr[1] - pPrev[1];
    const outX = pNext[0] - pCurr[0];
    const outZ = pNext[1] - pCurr[1];
    const inLen = Math.hypot(inX, inZ);
    const outLen = Math.hypot(outX, outZ);

    let r = 0;
    if (inLen > 1e-4 && outLen > 1e-4) {
      const inUX = inX / inLen;
      const inUZ = inZ / inLen;
      const outUX = outX / outLen;
      const outUZ = outZ / outLen;
      const dot = inUX * outUX + inUZ * outUZ;
      if (dot < 0.995) {
        r = Math.min(0.75, inLen * 0.32, outLen * 0.32);
      }
      entryX[i] = pCurr[0] - inUX * r;
      entryZ[i] = pCurr[1] - inUZ * r;
      exitX[i] = pCurr[0] + outUX * r;
      exitZ[i] = pCurr[1] + outUZ * r;
    } else {
      entryX[i] = pCurr[0];
      entryZ[i] = pCurr[1];
      exitX[i] = pCurr[0];
      exitZ[i] = pCurr[1];
    }
    radii[i] = r;
  }

  const pieces: PathPiece[] = [];
  let totalLen = 0;

  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const lineLen = Math.hypot(entryX[next] - exitX[i], entryZ[next] - exitZ[i]);
    if (lineLen > 1e-4) {
      pieces.push({
        kind: 'line',
        ax: exitX[i],
        az: exitZ[i],
        cx: 0,
        cz: 0,
        bx: entryX[next],
        bz: entryZ[next],
        len: lineLen,
      });
      totalLen += lineLen;
    }

    if (radii[next] > 1e-4) {
      const ax = entryX[next];
      const az = entryZ[next];
      const cx = waypoints[next][0];
      const cz = waypoints[next][1];
      const bx = exitX[next];
      const bz = exitZ[next];
      // 4-chord arc length estimate for uniform walking speed around corners
      let arcLen = 0;
      let px = ax;
      let pz = az;
      for (let s = 1; s <= 4; s++) {
        const t = s * 0.25;
        const u = 1 - t;
        const qx = u * u * ax + 2 * u * t * cx + t * t * bx;
        const qz = u * u * az + 2 * u * t * cz + t * t * bz;
        arcLen += Math.hypot(qx - px, qz - pz);
        px = qx;
        pz = qz;
      }
      if (arcLen > 1e-4) {
        pieces.push({ kind: 'quad', ax, az, cx, cz, bx, bz, len: arcLen });
        totalLen += arcLen;
      }
    }
  }

  return { pieces, totalLen: Math.max(0.01, totalLen) };
}

/**
 * Evaluates a smoothly corner-filleted point and forward tangent along a closed 2D loop
 * with zero per-frame allocations.
 */
function sampleClosedLoop(
  path: PathCache,
  dist: number,
  outPos: THREE.Vector2,
  outDir: THREE.Vector2,
): void {
  const pieces = path.pieces;
  if (pieces.length === 0) {
    outPos.set(0, 0);
    outDir.set(0, 1);
    return;
  }

  const wrapped = ((dist % path.totalLen) + path.totalLen) % path.totalLen;
  let accum = 0;
  let piece = pieces[pieces.length - 1];
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (wrapped <= accum + p.len || i === pieces.length - 1) {
      piece = p;
      break;
    }
    accum += p.len;
  }

  const t = THREE.MathUtils.clamp((wrapped - accum) / Math.max(1e-4, piece.len), 0, 1);
  let x: number;
  let z: number;
  let dx: number;
  let dz: number;

  if (piece.kind === 'line') {
    dx = piece.bx - piece.ax;
    dz = piece.bz - piece.az;
    x = piece.ax + dx * t;
    z = piece.az + dz * t;
  } else {
    const u = 1 - t;
    x = u * u * piece.ax + 2 * u * t * piece.cx + t * t * piece.bx;
    z = u * u * piece.az + 2 * u * t * piece.cz + t * t * piece.bz;
    dx = 2 * u * (piece.cx - piece.ax) + 2 * t * (piece.bx - piece.cx);
    dz = 2 * u * (piece.cz - piece.az) + 2 * t * (piece.bz - piece.cz);
  }

  outPos.set(x, z);
  const dLen = Math.hypot(dx, dz);
  if (dLen > 0.0001) {
    outDir.set(dx / dLen, dz / dLen);
  } else {
    outDir.set(0, 1);
  }
}

export interface CrowdRigHandle {
  group: THREE.Group;
  totalCount: number;
  setActivityMode(mode: ActivityMode): void;
  update(dt: number, elapsed: number, timeOfDay: TimeOfDay): void;
  dispose(): void;
}

/**
 * High-performance articulated instanced humanoid crowd system (~20 draw calls for
 * all 55 animated NPCs with zero per-frame garbage allocations).
 */
export function createCrowdRig(specs: NpcSpec[]): CrowdRigHandle {
  const group = new THREE.Group();
  group.name = 'campus-visitors-crowd';

  const count = specs.length;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Core anatomical geometries (proportioned to avatarBuilder.ts ~1.73m tall)
  const pelvisGeo = trackGeo(new THREE.CylinderGeometry(0.155, 0.15, 0.16, 10));
  const torsoGeo = trackGeo(new THREE.CylinderGeometry(0.188, 0.16, 0.47, 12));
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.054, 0.062, 0.1, 8));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.12, 12, 10));
  headGeo.scale(0.95, 1.07, 0.98);
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.012, 6, 6));

  // Articulated 2-segment limbs (pivoted cleanly at top joint so local origin = joint!)
  const THIGH_LEN = 0.41;
  const SHIN_LEN = 0.41;
  const UPPER_ARM_LEN = 0.26;
  const FOREARM_LEN = 0.25;

  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.068, THIGH_LEN - 0.12, 5, 8));
  thighGeo.translate(0, -THIGH_LEN * 0.5, 0);

  const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.056, SHIN_LEN - 0.12, 5, 8));
  shinGeo.translate(0, -SHIN_LEN * 0.5, 0);

  const shoeGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.082, 0.22));
  shoeGeo.translate(0, 0.041, 0.045);

  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.052, UPPER_ARM_LEN - 0.09, 5, 8));
  upperArmGeo.translate(0, -UPPER_ARM_LEN * 0.5, 0);

  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.044, FOREARM_LEN - 0.08, 5, 8));
  forearmGeo.translate(0, -FOREARM_LEN * 0.5, 0);

  const handGeo = trackGeo(new THREE.SphereGeometry(0.044, 8, 8));

  // Hair geometries
  const hairGeos = buildHairGeometries();
  (Object.values(hairGeos) as THREE.BufferGeometry[]).forEach((g) => trackGeo(g));

  // Prop geometries
  const backpackGeo = trackGeo(new THREE.BoxGeometry(0.25, 0.34, 0.13));
  const lanyardGeo = trackGeo(buildLanyardGeometry());
  const coffeeCupGeo = trackGeo(buildCoffeeCupGeometry());
  const phoneGeo = trackGeo(new THREE.BoxGeometry(0.072, 0.145, 0.012));
  const flashGeo = trackGeo(new THREE.PlaneGeometry(0.42, 0.42));
  const laptopBaseGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.014, 0.22));
  const laptopScreenGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.21, 0.01));
  laptopScreenGeo.translate(0, 0.105, 0);
  const toteGeo = trackGeo(buildToteGeometry());

  // Shared PBR materials (neutral white base so instanceColor tints cleanly!)
  const clothMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, metalness: 0.03 }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.66, metalness: 0.02 }));
  const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72, metalness: 0.04 }));
  const eyeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.25 }));
  const propMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65, metalness: 0.08 }));
  const metalPropMat = trackMat(new THREE.MeshStandardMaterial({ color: '#cfd6de', roughness: 0.28, metalness: 0.78 }));
  const phoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1c2026',
      emissive: '#38629c',
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.5,
    }),
  );
  const laptopScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#dceeff',
      emissive: '#8cc4ff',
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.15,
    }),
  );
  const flashTex = createFlashTexture();
  textures.push(flashTex);
  const flashMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: flashTex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  // Helper to construct shadow-casting InstancedMesh
  const makeInst = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    n: number,
    castShadow = true,
  ): THREE.InstancedMesh => {
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
    mesh.castShadow = castShadow;
    mesh.receiveShadow = castShadow;
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };

  // Core body instanced meshes
  const pelvisMesh = makeInst(pelvisGeo, clothMat, count);
  const torsoMesh = makeInst(torsoGeo, clothMat, count);
  const neckMesh = makeInst(neckGeo, skinMat, count, false);
  const headMesh = makeInst(headGeo, skinMat, count);
  const eyeMesh = makeInst(eyeGeo, eyeMat, count * 2, false);
  const thighMesh = makeInst(thighGeo, clothMat, count * 2);
  const shinMesh = makeInst(shinGeo, clothMat, count * 2);
  const shoeMesh = makeInst(shoeGeo, clothMat, count * 2);
  const upperArmMesh = makeInst(upperArmGeo, clothMat, count * 2);
  const forearmMesh = makeInst(forearmGeo, skinMat, count * 2);
  const handMesh = makeInst(handGeo, skinMat, count * 2, false);

  // Count slot allocations for hairstyles & props
  const hairCounts: Record<NpcHairStyle, number> = { short: 0, wavy: 0, bun: 0, curly: 0, cap: 0 };
  let backpackCount = 0;
  let lanyardCount = 0;
  let coffeeCount = 0;
  let phoneCount = 0;
  let flashCount = 0;
  let laptopCount = 0;
  let toteCount = 0;

  const initPos2 = new THREE.Vector2();
  const initDir2 = new THREE.Vector2();

  const npcs: RuntimeNpc[] = specs.map((spec, index) => {
    const hairSlot = hairCounts[spec.hairStyle]++;
    const backpackSlot = spec.hasBackpack ? backpackCount++ : -1;
    const lanyardSlot = spec.hasLanyard ? lanyardCount++ : -1;
    const coffeeSlot = spec.hasCoffeeCup ? coffeeCount++ : -1;
    const phoneSlot = spec.hasPhone ? phoneCount++ : -1;
    const flashSlot = spec.role === 'photographer' && spec.hasPhone ? flashCount++ : -1;
    const laptopSlot = spec.hasLaptop ? laptopCount++ : -1;
    const toteSlot = spec.hasTote ? toteCount++ : -1;

    const path = spec.waypoints && spec.waypoints.length >= 3 ? buildPathCache(spec.waypoints) : undefined;
    const distTraveled = path ? (spec.phaseOffset / (Math.PI * 2)) * path.totalLen : 0;

    let initX = spec.position ? spec.position[0] : (spec.waypoints?.[0][0] ?? 0);
    let initZ = spec.position ? spec.position[1] : (spec.waypoints?.[0][1] ?? 26);
    let initYaw = 0;
    if (path) {
      sampleClosedLoop(path, distTraveled, initPos2, initDir2);
      initX = initPos2.x;
      initZ = initPos2.y;
      initYaw = Math.atan2(initDir2.x, initDir2.y);
    } else if (spec.position && spec.lookAt) {
      initYaw = Math.atan2(spec.lookAt[0] - spec.position[0], spec.lookAt[1] - spec.position[1]);
    }

    return {
      spec,
      index,
      visible: true,
      path,
      distTraveled,
      x: initX,
      y: getGroundHeight(initX, initZ),
      z: initZ,
      yaw: initYaw,
      walkPhase: spec.phaseOffset * 3.1,
      hairSlot,
      backpackSlot,
      lanyardSlot,
      coffeeSlot,
      phoneSlot,
      flashSlot,
      laptopSlot,
      toteSlot,
    };
  });

  const hairMeshes: Record<NpcHairStyle, THREE.InstancedMesh> = {
    short: makeInst(hairGeos.short, hairMat, hairCounts.short),
    wavy: makeInst(hairGeos.wavy, hairMat, hairCounts.wavy),
    bun: makeInst(hairGeos.bun, hairMat, hairCounts.bun),
    curly: makeInst(hairGeos.curly, hairMat, hairCounts.curly),
    cap: makeInst(hairGeos.cap, hairMat, hairCounts.cap),
  };

  const backpackMesh = backpackCount > 0 ? makeInst(backpackGeo, propMat, backpackCount) : null;
  const lanyardMesh = lanyardCount > 0 ? makeInst(lanyardGeo, propMat, lanyardCount, false) : null;
  const coffeeMesh = coffeeCount > 0 ? makeInst(coffeeCupGeo, propMat, coffeeCount, false) : null;
  const phoneMesh = phoneCount > 0 ? makeInst(phoneGeo, phoneMat, phoneCount, false) : null;
  const flashMesh = flashCount > 0 ? makeInst(flashGeo, flashMat, flashCount, false) : null;
  const laptopBaseMesh = laptopCount > 0 ? makeInst(laptopBaseGeo, metalPropMat, laptopCount, false) : null;
  const laptopScreenMesh = laptopCount > 0 ? makeInst(laptopScreenGeo, laptopScreenMat, laptopCount, false) : null;
  const toteMesh = toteCount > 0 ? makeInst(toteGeo, propMat, toteCount) : null;

  // Assign per-instance colors once at startup
  const tmpColor = new THREE.Color();
  const backpackPalette = ['#374151', '#485b70', '#5a6354', '#7a5443', '#2d3748'];
  const lanyardPalette = ['#4285F4', '#34A853', '#EA4335', '#FBBC04'];
  const capPalette = ['#3b6eb5', '#3e6d56', '#333a44', '#c96b4b', '#5d738c'];

  for (const npc of npcs) {
    const s = npc.spec;
    const i = npc.index;

    tmpColor.set(s.pantsColor);
    pelvisMesh.setColorAt(i, tmpColor);
    thighMesh.setColorAt(i * 2, tmpColor);
    thighMesh.setColorAt(i * 2 + 1, tmpColor);
    shinMesh.setColorAt(i * 2, tmpColor);
    shinMesh.setColorAt(i * 2 + 1, tmpColor);

    tmpColor.set(s.outfitColor);
    torsoMesh.setColorAt(i, tmpColor);
    upperArmMesh.setColorAt(i * 2, tmpColor);
    upperArmMesh.setColorAt(i * 2 + 1, tmpColor);

    // Forearms match skin tone on short-sleeve tees, or outfit color on sweaters/jackets
    tmpColor.set(s.shortSleeve ? s.skinTone : s.outfitColor);
    forearmMesh.setColorAt(i * 2, tmpColor);
    forearmMesh.setColorAt(i * 2 + 1, tmpColor);

    tmpColor.set(s.skinTone);
    neckMesh.setColorAt(i, tmpColor);
    headMesh.setColorAt(i, tmpColor);
    handMesh.setColorAt(i * 2, tmpColor);
    handMesh.setColorAt(i * 2 + 1, tmpColor);

    tmpColor.set(s.shoeColor);
    shoeMesh.setColorAt(i * 2, tmpColor);
    shoeMesh.setColorAt(i * 2 + 1, tmpColor);

    tmpColor.set(s.hairStyle === 'cap' ? capPalette[i % capPalette.length] : s.hairColor);
    hairMeshes[s.hairStyle].setColorAt(npc.hairSlot, tmpColor);

    if (backpackMesh && npc.backpackSlot >= 0) {
      tmpColor.set(backpackPalette[i % backpackPalette.length]);
      backpackMesh.setColorAt(npc.backpackSlot, tmpColor);
    }
    if (lanyardMesh && npc.lanyardSlot >= 0) {
      tmpColor.set(s.lanyardColor ?? lanyardPalette[i % lanyardPalette.length]);
      lanyardMesh.setColorAt(npc.lanyardSlot, tmpColor);
    }
    if (coffeeMesh && npc.coffeeSlot >= 0) {
      tmpColor.set('#f5efe4');
      coffeeMesh.setColorAt(npc.coffeeSlot, tmpColor);
    }
    if (toteMesh && npc.toteSlot >= 0) {
      tmpColor.set('#efeae0');
      toteMesh.setColorAt(npc.toteSlot, tmpColor);
    }
  }

  const markInstanceColors = (m: THREE.InstancedMesh | null) => {
    if (m && m.instanceColor) m.instanceColor.needsUpdate = true;
  };
  markInstanceColors(pelvisMesh);
  markInstanceColors(torsoMesh);
  markInstanceColors(neckMesh);
  markInstanceColors(headMesh);
  markInstanceColors(thighMesh);
  markInstanceColors(shinMesh);
  markInstanceColors(shoeMesh);
  markInstanceColors(upperArmMesh);
  markInstanceColors(forearmMesh);
  markInstanceColors(handMesh);
  (Object.values(hairMeshes) as THREE.InstancedMesh[]).forEach((m) => markInstanceColors(m));
  markInstanceColors(backpackMesh);
  markInstanceColors(lanyardMesh);
  markInstanceColors(coffeeMesh);
  markInstanceColors(toteMesh);

  // Pre-allocated scratch math objects (ZERO per-frame heap allocations!)
  const ZERO_MAT = new THREE.Matrix4().makeScale(0, 0, 0);
  const _rootMat = new THREE.Matrix4();
  const _torsoMat = new THREE.Matrix4();
  const _headMat = new THREE.Matrix4();
  const _localMat = new THREE.Matrix4();
  const _worldMat = new THREE.Matrix4();
  const _jointMat = new THREE.Matrix4();
  const _subMat = new THREE.Matrix4();
  const _handWorldMat = new THREE.Matrix4();

  const _pos = new THREE.Vector3();
  const _scale = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _p2 = new THREE.Vector2();
  const _d2 = new THREE.Vector2();

  function setLocalTransform(
    px: number,
    py: number,
    pz: number,
    rx: number,
    ry: number,
    rz: number,
    sx = 1,
    sy = 1,
    sz = 1,
  ): THREE.Matrix4 {
    _pos.set(px, py, pz);
    _euler.set(rx, ry, rz, 'YXZ');
    _quat.setFromEuler(_euler);
    _scale.set(sx, sy, sz);
    return _localMat.compose(_pos, _quat, _scale);
  }

  function hideNpc(npc: RuntimeNpc): void {
    const i = npc.index;
    pelvisMesh.setMatrixAt(i, ZERO_MAT);
    torsoMesh.setMatrixAt(i, ZERO_MAT);
    neckMesh.setMatrixAt(i, ZERO_MAT);
    headMesh.setMatrixAt(i, ZERO_MAT);
    eyeMesh.setMatrixAt(i * 2, ZERO_MAT);
    eyeMesh.setMatrixAt(i * 2 + 1, ZERO_MAT);
    thighMesh.setMatrixAt(i * 2, ZERO_MAT);
    thighMesh.setMatrixAt(i * 2 + 1, ZERO_MAT);
    shinMesh.setMatrixAt(i * 2, ZERO_MAT);
    shinMesh.setMatrixAt(i * 2 + 1, ZERO_MAT);
    shoeMesh.setMatrixAt(i * 2, ZERO_MAT);
    shoeMesh.setMatrixAt(i * 2 + 1, ZERO_MAT);
    upperArmMesh.setMatrixAt(i * 2, ZERO_MAT);
    upperArmMesh.setMatrixAt(i * 2 + 1, ZERO_MAT);
    forearmMesh.setMatrixAt(i * 2, ZERO_MAT);
    forearmMesh.setMatrixAt(i * 2 + 1, ZERO_MAT);
    handMesh.setMatrixAt(i * 2, ZERO_MAT);
    handMesh.setMatrixAt(i * 2 + 1, ZERO_MAT);
    hairMeshes[npc.spec.hairStyle].setMatrixAt(npc.hairSlot, ZERO_MAT);
    if (backpackMesh && npc.backpackSlot >= 0) backpackMesh.setMatrixAt(npc.backpackSlot, ZERO_MAT);
    if (lanyardMesh && npc.lanyardSlot >= 0) lanyardMesh.setMatrixAt(npc.lanyardSlot, ZERO_MAT);
    if (coffeeMesh && npc.coffeeSlot >= 0) coffeeMesh.setMatrixAt(npc.coffeeSlot, ZERO_MAT);
    if (phoneMesh && npc.phoneSlot >= 0) phoneMesh.setMatrixAt(npc.phoneSlot, ZERO_MAT);
    if (flashMesh && npc.flashSlot >= 0) flashMesh.setMatrixAt(npc.flashSlot, ZERO_MAT);
    if (laptopBaseMesh && npc.laptopSlot >= 0) laptopBaseMesh.setMatrixAt(npc.laptopSlot, ZERO_MAT);
    if (laptopScreenMesh && npc.laptopSlot >= 0) laptopScreenMesh.setMatrixAt(npc.laptopSlot, ZERO_MAT);
    if (toteMesh && npc.toteSlot >= 0) toteMesh.setMatrixAt(npc.toteSlot, ZERO_MAT);
  }

  let currentActivity: ActivityMode = 'lively';

  const setActivityMode = (mode: ActivityMode) => {
    currentActivity = mode;
    const rank = activityRank(mode);
    for (let k = 0; k < npcs.length; k++) {
      const npc = npcs[k];
      npc.visible = activityRank(npc.spec.minActivity) <= rank;
      if (!npc.visible) {
        hideNpc(npc);
      }
    }
  };

  const update = (dt: number, elapsed: number, timeOfDay: TimeOfDay) => {
    // Glowing laptops read crisply brighter in golden-hour / sunset / night
    laptopScreenMat.emissiveIntensity =
      timeOfDay === 'night' ? 1.45 : timeOfDay === 'sunset' ? 1.15 : timeOfDay === 'golden-hour' ? 0.95 : 0.7;

    for (let k = 0; k < npcs.length; k++) {
      const npc = npcs[k];
      if (!npc.visible) continue;

      const s = npc.spec;
      const i = npc.index;
      const ph = s.phaseOffset;

      // Pose parameters solved per role (in radians)
      let rootLiftY = 0;
      let hipY = 0.84;
      let torsoPitch = 0;
      let torsoYaw = 0;
      let headYaw = 0;
      let headPitch = 0;

      let lThighX = 0;
      let rThighX = 0;
      let lKneeX = 0;
      let rKneeX = 0;

      let lShoulderX = 0.04;
      let lShoulderZ = 0.08;
      let lElbowX = -0.12;

      let rShoulderX = 0.04;
      let rShoulderZ = -0.08;
      let rElbowX = -0.12;

      let flashIntensity = 0;
      let phoneInHand = false;

      if (s.role === 'stroll' && npc.path) {
        const speed = s.walkSpeed ?? 1.25;
        const stepDist = speed * dt;
        npc.distTraveled = (npc.distTraveled + stepDist) % npc.path.totalLen;
        sampleClosedLoop(npc.path, npc.distTraveled, _p2, _d2);
        npc.x = _p2.x;
        npc.z = _p2.y;
        const prevY = npc.y;
        npc.y = getGroundHeight(npc.x, npc.z);

        // Detect concrete stair / ADA ramp incline for authentic climbing & descending gait
        const slope = stepDist > 0.0005 ? (npc.y - prevY) / stepDist : 0;
        const climbUp = slope > 0.1 ? Math.min(1, (slope - 0.1) * 3.5) : 0;
        const climbDown = slope < -0.1 ? Math.min(1, (-slope - 0.1) * 3.5) : 0;

        const targetYaw = Math.atan2(_d2.x, _d2.y);
        // Shortest angular wrap
        let diff = targetYaw - npc.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        npc.yaw += diff * Math.min(1, dt * 9.5);

        npc.walkPhase += dt * (4.8 + speed * 2.1);
        const w = npc.walkPhase;
        const strideAmp = 0.48 - climbUp * 0.07 - climbDown * 0.1;
        const stride = Math.sin(w) * strideAmp;
        const bob = Math.abs(Math.cos(w)) * (0.036 + climbUp * 0.014);
        hipY = 0.84 + bob - climbUp * 0.02;
        torsoPitch = 0.04 + climbUp * 0.09 - climbDown * 0.05;
        torsoYaw = -stride * 0.12;

        lThighX = stride - climbUp * 0.16;
        rThighX = -stride - climbUp * 0.16;
        // Natural trailing-leg knee flex + extra lift on stairs
        lKneeX = Math.max(0, Math.sin(w - 0.85)) * (0.52 + climbUp * 0.32) + climbUp * 0.12;
        rKneeX = Math.max(0, Math.sin(w + Math.PI - 0.85)) * (0.52 + climbUp * 0.32) + climbUp * 0.12;

        lShoulderX = -stride * 0.62;
        lElbowX = -0.18 - Math.max(0, -stride) * 0.25;

        if (s.hasCoffeeCup) {
          rShoulderX = -0.32 + stride * 0.14;
          rElbowX = -0.95;
        } else {
          rShoulderX = stride * 0.62;
          rElbowX = -0.18 - Math.max(0, stride) * 0.25;
        }
        headYaw = Math.sin(elapsed * 0.55 + ph) * 0.22;
        headPitch = Math.sin(elapsed * 0.38 + ph * 1.7) * 0.06 + climbDown * 0.16 - climbUp * 0.06;
      } else if (s.role === 'photographer') {
        // Cycle: raise Pixel phone -> frame -> snap with subtle flash -> lower & review
        const cycle = (elapsed * 0.14 + ph) % 1;
        const raise =
          cycle < 0.15
            ? cycle / 0.15
            : cycle < 0.62
              ? 1
              : cycle < 0.78
                ? 1 - (cycle - 0.62) / 0.16
                : 0;
        const smoothRaise = raise * raise * (3 - 2 * raise);

        hipY = 0.84 + Math.sin(elapsed * 1.6 + ph) * 0.006;
        torsoPitch = -0.05 * smoothRaise;
        torsoYaw = Math.sin(elapsed * 0.5 + ph) * 0.08;
        headPitch = -0.14 * smoothRaise + 0.16 * (1 - smoothRaise);
        headYaw = Math.sin(elapsed * 0.7 + ph) * 0.12;

        // Subtle contrapposto natural stance
        lThighX = -0.06;
        rThighX = 0.06;
        lKneeX = 0.06;

        rShoulderX = THREE.MathUtils.lerp(-0.45, -1.18, smoothRaise);
        rShoulderZ = THREE.MathUtils.lerp(-0.14, 0.26, smoothRaise);
        rElbowX = THREE.MathUtils.lerp(-1.05, -0.88, smoothRaise);

        lShoulderX = THREE.MathUtils.lerp(-0.28, -1.08, smoothRaise);
        lShoulderZ = THREE.MathUtils.lerp(0.12, -0.24, smoothRaise);
        lElbowX = THREE.MathUtils.lerp(-0.72, -0.92, smoothRaise);

        phoneInHand = true;
        // Brief crisp camera flash glint right around cycle = 0.44
        const flashDist = Math.abs(cycle - 0.44);
        if (flashDist < 0.018) {
          flashIntensity = 1 - flashDist / 0.018;
        }
      } else if (s.role === 'cafe-sipper') {
        const seatH = s.seatHeight ?? 0.46;
        rootLiftY = Math.max(0, seatH - 0.46);
        hipY = Math.min(seatH, 0.46) + 0.06;
        lThighX = -1.48;
        rThighX = -1.48;
        lKneeX = 1.48;
        rKneeX = 1.48;

        // Smooth periodic coffee sip cycle
        const sipCycle = (elapsed * 0.16 + ph) % 1;
        const sipAmt =
          sipCycle < 0.14
            ? sipCycle / 0.14
            : sipCycle < 0.28
              ? 1
              : sipCycle < 0.42
                ? 1 - (sipCycle - 0.28) / 0.14
                : 0;
        const sip = sipAmt * sipAmt * (3 - 2 * sipAmt);

        torsoPitch = 0.08 + sip * 0.04;
        headYaw = Math.sin(elapsed * 0.7 + ph) * 0.22 * (1 - sip * 0.8);
        headPitch = -0.08 * sip + Math.sin(elapsed * 1.1 + ph) * 0.04;

        rShoulderX = THREE.MathUtils.lerp(-0.42, -0.92, sip);
        rShoulderZ = THREE.MathUtils.lerp(-0.08, 0.22, sip);
        rElbowX = THREE.MathUtils.lerp(-0.92, -1.55, sip);

        lShoulderX = -0.35 + Math.sin(elapsed * 1.5 + ph) * 0.08;
        lElbowX = -0.78 + Math.sin(elapsed * 1.8 + ph) * 0.12;
      } else if (s.role === 'cafe-laptop') {
        const seatH = s.seatHeight ?? 0.46;
        rootLiftY = Math.max(0, seatH - 0.46);
        hipY = Math.min(seatH, 0.46) + 0.06;
        lThighX = -1.48;
        rThighX = -1.48;
        lKneeX = 1.48;
        rKneeX = 1.48;

        // Typing rhythm alternating with brief thoughtful pauses
        const pauseGate = Math.sin(elapsed * 0.42 + ph) > -0.35 ? 1 : 0.15;
        const typeL = Math.sin(elapsed * 11.5 + ph) * 0.055 * pauseGate;
        const typeR = Math.sin(elapsed * 11.5 + ph + 2.4) * 0.055 * pauseGate;

        torsoPitch = 0.16;
        headPitch = 0.24 + Math.sin(elapsed * 0.6 + ph) * 0.05;
        headYaw = Math.sin(elapsed * 0.45 + ph) * 0.1;

        lShoulderX = -0.58 + typeL * 0.4;
        lShoulderZ = -0.14;
        lElbowX = -0.98 + typeL;

        rShoulderX = -0.58 + typeR * 0.4;
        rShoulderZ = 0.14;
        rElbowX = -0.98 + typeR;
      } else if (s.role === 'huddle-presenter') {
        // Subtle pacing & animated expressive speaker gestures beside The Huddle podium
        const pace = Math.sin(elapsed * 0.48 + ph) * 0.24;
        if (s.position) {
          npc.x = s.position[0] + pace * 0.7;
          npc.z = s.position[1] + pace * 0.7;
          npc.y = getGroundHeight(npc.x, npc.z);
        }
        hipY = 0.84 + Math.abs(Math.cos(elapsed * 2.0)) * 0.012;
        torsoYaw = Math.sin(elapsed * 0.62 + ph) * 0.18;
        torsoPitch = 0.04;
        headYaw = Math.sin(elapsed * 0.85 + ph) * 0.34;
        headPitch = Math.sin(elapsed * 1.4 + ph) * 0.06;

        lThighX = Math.sin(elapsed * 1.1) * 0.08;
        rThighX = -lThighX;

        const gestA = Math.sin(elapsed * 2.3 + ph);
        const gestB = Math.cos(elapsed * 1.7 + ph * 1.4);
        lShoulderX = -0.52 + gestA * 0.35;
        lShoulderZ = 0.22 + gestB * 0.12;
        lElbowX = -0.88 + gestB * 0.28;

        rShoulderX = -0.58 - gestB * 0.38;
        rShoulderZ = -0.22 - gestA * 0.14;
        rElbowX = -0.82 - gestA * 0.3;
      } else if (s.role === 'huddle-audience') {
        const seatH = s.seatHeight ?? 0.46;
        rootLiftY = Math.max(0, seatH - 0.46);
        hipY = Math.min(seatH, 0.46) + 0.06;
        lThighX = -1.48;
        rThighX = -1.48;
        lKneeX = 1.48;
        rKneeX = 1.48;

        torsoPitch = 0.05 + Math.sin(elapsed * 0.7 + ph) * 0.03;
        headYaw = Math.sin(elapsed * 0.55 + ph) * 0.11;
        // Attentive slight head nodding
        headPitch = Math.sin(elapsed * 1.9 + ph * 2.3) * 0.06 - 0.04;

        // Occasional audience member raises hand or gestures during Special Event
        const raiseWindow = currentActivity === 'event' && i % 5 === 0 ? Math.sin(elapsed * 0.32 + ph) : -1;
        const handUp = raiseWindow > 0.86 ? THREE.MathUtils.smoothstep(raiseWindow, 0.86, 0.96) : 0;

        lShoulderX = -0.34;
        lElbowX = -0.78;
        rShoulderX = THREE.MathUtils.lerp(-0.34, -2.35, handUp);
        rShoulderZ = THREE.MathUtils.lerp(-0.08, -0.12, handUp);
        rElbowX = THREE.MathUtils.lerp(-0.78, -0.32, handUp);
      } else if (s.role === 'lounge') {
        // Relaxed seated posture for Google Store Big G Lounge low charcoal couches & terrace benches
        const seatH = s.seatHeight ?? 0.42;
        rootLiftY = Math.max(0, seatH - 0.46);
        hipY = Math.min(seatH, 0.46) + 0.06;
        lThighX = -1.36;
        rThighX = -1.32;
        lKneeX = 1.26;
        rKneeX = 1.22;

        torsoPitch = -0.07 + Math.sin(elapsed * 0.55 + ph) * 0.025;
        torsoYaw = Math.sin(elapsed * 0.4 + ph) * 0.09;
        headYaw = Math.sin(elapsed * 0.65 + ph) * 0.24;
        headPitch = s.hasPhone
          ? 0.22 + Math.sin(elapsed * 0.8 + ph) * 0.05
          : Math.sin(elapsed * 0.9 + ph) * 0.06;

        if (s.hasPhone) {
          rShoulderX = -0.62 + Math.sin(elapsed * 0.9 + ph) * 0.04;
          rShoulderZ = 0.14;
          rElbowX = -1.08;
          lShoulderX = -0.32;
          lShoulderZ = 0.08;
          lElbowX = -0.78;
          phoneInHand = true;
        } else {
          lShoulderX = -0.26 + Math.sin(elapsed * 0.8 + ph) * 0.06;
          lShoulderZ = 0.12;
          lElbowX = -0.64;
          rShoulderX = -0.28 + Math.cos(elapsed * 0.75 + ph) * 0.07;
          rShoulderZ = -0.12;
          rElbowX = -0.68;
        }
      } else if (s.role === 'security') {
        // Calm, alert campus security posture: poised hands-at-ease stance with
        // periodic gentle welcoming/conversational gestures & observant plaza scan
        hipY = 0.84 + Math.sin(elapsed * 1.35 + ph) * 0.005;
        torsoPitch = 0.015;
        torsoYaw = Math.sin(elapsed * 0.35 + ph) * 0.06;
        headYaw = Math.sin(elapsed * 0.42 + ph) * 0.26;
        headPitch = Math.sin(elapsed * 0.72 + ph) * 0.03;

        lThighX = -0.045;
        rThighX = 0.045;
        lKneeX = 0.045;

        const chatWave = Math.sin(elapsed * 0.48 + ph);
        const chatting = chatWave > 0.25 ? THREE.MathUtils.smoothstep(chatWave, 0.25, 0.58) : 0;

        // Left arm (side = -1): +Z moves inward toward waist; Right arm (side = +1): -Z moves inward
        lShoulderX = THREE.MathUtils.lerp(-0.22, -0.34 + Math.cos(elapsed * 1.8 + ph) * 0.07, chatting);
        lShoulderZ = THREE.MathUtils.lerp(0.16, 0.02, chatting);
        lElbowX = THREE.MathUtils.lerp(-0.66, -0.78 + Math.sin(elapsed * 1.7 + ph) * 0.08, chatting);

        rShoulderX = THREE.MathUtils.lerp(-0.22, -0.46 + Math.sin(elapsed * 2.1 + ph) * 0.09, chatting);
        rShoulderZ = THREE.MathUtils.lerp(-0.16, 0.04, chatting);
        rElbowX = THREE.MathUtils.lerp(-0.66, -0.92 + Math.cos(elapsed * 1.9 + ph) * 0.1, chatting);
      } else {
        // 'shopper', 'staff', 'conversing' — natural standing interactions & gestures
        hipY = 0.84 + Math.sin(elapsed * 1.65 + ph) * 0.007;
        const talkWave = Math.sin(elapsed * 0.65 + ph);
        const speaking = talkWave > 0.05 ? THREE.MathUtils.smoothstep(talkWave, 0.05, 0.35) : 0;

        torsoPitch = s.role === 'shopper' ? 0.11 : 0.03;
        torsoYaw = Math.sin(elapsed * 0.52 + ph) * 0.09;
        headYaw = Math.sin(elapsed * 0.85 + ph) * 0.18;
        headPitch = (s.role === 'shopper' ? 0.18 : 0.02) + Math.sin(elapsed * 1.8 + ph) * 0.05;

        lThighX = -0.05;
        rThighX = 0.05;
        lKneeX = 0.05;

        if (s.role === 'shopper') {
          // Leaning slightly to inspect Pixel / Nest / artisan display
          rShoulderX = -0.62 + Math.sin(elapsed * 1.4 + ph) * 0.14;
          rElbowX = -0.75 + Math.cos(elapsed * 1.8 + ph) * 0.15;
          lShoulderX = -0.22;
          lElbowX = -0.45;
        } else {
          // Friendly Google staff / conversing visitor hand gestures
          rShoulderX = -0.18 - speaking * (0.42 + Math.sin(elapsed * 3.1 + ph) * 0.18);
          rShoulderZ = -0.1 - speaking * 0.12;
          rElbowX = -0.32 - speaking * (0.68 + Math.cos(elapsed * 2.8 + ph) * 0.2);

          lShoulderX = -0.12 - speaking * (0.28 + Math.cos(elapsed * 2.5 + ph) * 0.14);
          lShoulderZ = 0.1 + speaking * 0.1;
          lElbowX = -0.28 - speaking * 0.55;
        }

        if (s.hasCoffeeCup) {
          rShoulderX = -0.45;
          rElbowX = -0.96;
        }
      }

      // ---- COMPOSE HIERARCHICAL MATRICES ----
      const hs = s.heightScale;
      const ws = s.shoulderScale;

      _pos.set(npc.x, npc.y + rootLiftY, npc.z);
      _euler.set(0, npc.yaw, 0, 'YXZ');
      _quat.setFromEuler(_euler);
      _scale.set(ws, hs, ws);
      _rootMat.compose(_pos, _quat, _scale);

      // 1. Pelvis
      setLocalTransform(0, hipY + 0.04, 0, 0, 0, 0);
      _worldMat.multiplyMatrices(_rootMat, _localMat);
      pelvisMesh.setMatrixAt(i, _worldMat);

      // 2. Torso (pivoted from waist/hip)
      setLocalTransform(0, hipY + 0.11, 0, torsoPitch, torsoYaw, 0);
      _torsoMat.multiplyMatrices(_rootMat, _localMat);
      setLocalTransform(0, 0.235, 0, 0, 0, 0);
      _worldMat.multiplyMatrices(_torsoMat, _localMat);
      torsoMesh.setMatrixAt(i, _worldMat);

      // 3. Neck, Head, Eyes & Hair
      setLocalTransform(0, 0.50, 0, 0, 0, 0);
      _worldMat.multiplyMatrices(_torsoMat, _localMat);
      neckMesh.setMatrixAt(i, _worldMat);

      setLocalTransform(0, 0.635, 0.008, headPitch, headYaw, 0);
      _headMat.multiplyMatrices(_torsoMat, _localMat);
      headMesh.setMatrixAt(i, _headMat);

      setLocalTransform(-0.04, 0.012, 0.112, 0, 0, 0);
      _worldMat.multiplyMatrices(_headMat, _localMat);
      eyeMesh.setMatrixAt(i * 2, _worldMat);

      setLocalTransform(0.04, 0.012, 0.112, 0, 0, 0);
      _worldMat.multiplyMatrices(_headMat, _localMat);
      eyeMesh.setMatrixAt(i * 2 + 1, _worldMat);

      hairMeshes[s.hairStyle].setMatrixAt(npc.hairSlot, _headMat);

      // 4. Torso-mounted props (Backpack & Google Staff Lanyard)
      if (backpackMesh && npc.backpackSlot >= 0) {
        setLocalTransform(0, 0.26, -0.195, 0.04, 0, 0);
        _worldMat.multiplyMatrices(_torsoMat, _localMat);
        backpackMesh.setMatrixAt(npc.backpackSlot, _worldMat);
      }
      if (lanyardMesh && npc.lanyardSlot >= 0) {
        setLocalTransform(0, 0.25, 0.008, 0, 0, 0);
        _worldMat.multiplyMatrices(_torsoMat, _localMat);
        lanyardMesh.setMatrixAt(npc.lanyardSlot, _worldMat);
      }

      // 5. Legs (Left & Right 2-segment Thigh -> Knee -> Shin -> Shoe)
      const writeLeg = (side: -1 | 1, slot: number, thighRotX: number, kneeRotX: number) => {
        setLocalTransform(side * 0.102, hipY, 0, thighRotX, 0, 0);
        _jointMat.multiplyMatrices(_rootMat, _localMat);
        thighMesh.setMatrixAt(slot, _jointMat);

        setLocalTransform(0, -THIGH_LEN, 0, kneeRotX, 0, 0);
        _subMat.multiplyMatrices(_jointMat, _localMat);
        shinMesh.setMatrixAt(slot, _subMat);

        // Keep shoe sole nearly level on ground when standing/seated
        setLocalTransform(0, -SHIN_LEN - 0.015, 0, -(thighRotX + kneeRotX) * 0.65, 0, 0);
        _worldMat.multiplyMatrices(_subMat, _localMat);
        shoeMesh.setMatrixAt(slot, _worldMat);
      };

      writeLeg(-1, i * 2, lThighX, lKneeX);
      writeLeg(1, i * 2 + 1, rThighX, rKneeX);

      // 6. Arms (Left & Right 2-segment Shoulder -> UpperArm -> Elbow -> Forearm -> Hand)
      const writeArm = (
        side: -1 | 1,
        slot: number,
        shX: number,
        shZ: number,
        elX: number,
        storeHandOut: boolean,
      ) => {
        setLocalTransform(side * 0.235, 0.43, 0, shX, 0, shZ);
        _jointMat.multiplyMatrices(_torsoMat, _localMat);
        upperArmMesh.setMatrixAt(slot, _jointMat);

        setLocalTransform(0, -UPPER_ARM_LEN, 0, elX, 0, 0);
        _subMat.multiplyMatrices(_jointMat, _localMat);
        forearmMesh.setMatrixAt(slot, _subMat);

        setLocalTransform(0, -FOREARM_LEN, 0, 0, 0, 0);
        _worldMat.multiplyMatrices(_subMat, _localMat);
        handMesh.setMatrixAt(slot, _worldMat);

        if (storeHandOut) {
          _handWorldMat.copy(_worldMat);
        }
      };

      // Left arm + optional Google Canvas Tote
      writeArm(-1, i * 2, lShoulderX, lShoulderZ, lElbowX, npc.toteSlot >= 0);
      if (toteMesh && npc.toteSlot >= 0) {
        toteMesh.setMatrixAt(npc.toteSlot, _handWorldMat);
      }

      // Right arm + optional Coffee Cup or Smartphone + Camera Flash Glint
      writeArm(
        1,
        i * 2 + 1,
        rShoulderX,
        rShoulderZ,
        rElbowX,
        npc.coffeeSlot >= 0 || npc.phoneSlot >= 0,
      );

      if (coffeeMesh && npc.coffeeSlot >= 0) {
        // Keep coffee cup upright relative to hand
        setLocalTransform(0, -0.02, 0.04, 0.9, 0, 0);
        _worldMat.multiplyMatrices(_handWorldMat, _localMat);
        coffeeMesh.setMatrixAt(npc.coffeeSlot, _worldMat);
      }

      if (phoneMesh && npc.phoneSlot >= 0 && phoneInHand) {
        setLocalTransform(-0.04, -0.01, 0.04, 1.35, 0, 0.15);
        _worldMat.multiplyMatrices(_handWorldMat, _localMat);
        phoneMesh.setMatrixAt(npc.phoneSlot, _worldMat);

        if (flashMesh && npc.flashSlot >= 0) {
          if (flashIntensity > 0.02) {
            const fs = 0.55 + flashIntensity * 1.15;
            setLocalTransform(0, 0.02, 0.06, 0, 0, elapsed * 3.0, fs, fs, fs);
            _subMat.multiplyMatrices(_worldMat, _localMat);
            flashMesh.setMatrixAt(npc.flashSlot, _subMat);
          } else {
            flashMesh.setMatrixAt(npc.flashSlot, ZERO_MAT);
          }
        }
      } else if (flashMesh && npc.flashSlot >= 0) {
        flashMesh.setMatrixAt(npc.flashSlot, ZERO_MAT);
      }

      // 7. Open Glowing Laptop on table (or lap) in front of seated laptop workers
      if (laptopBaseMesh && laptopScreenMesh && npc.laptopSlot >= 0) {
        if (s.laptopPos) {
          _pos.set(s.laptopPos[0], s.laptopPos[1], s.laptopPos[2]);
          _euler.set(0, npc.yaw, 0, 'YXZ');
          _quat.setFromEuler(_euler);
          _scale.set(1, 1, 1);
          _worldMat.compose(_pos, _quat, _scale);
        } else {
          // Place neatly in front of seated torso at desk height (~0.75m above ground)
          setLocalTransform(0, 0.76, 0.44, 0, 0, 0);
          _worldMat.multiplyMatrices(_rootMat, _localMat);
        }
        laptopBaseMesh.setMatrixAt(npc.laptopSlot, _worldMat);

        // Hinged open display tilted comfortably back at ~106° toward the worker
        setLocalTransform(0, 0.008, 0.105, 0.28, 0, 0);
        _subMat.multiplyMatrices(_worldMat, _localMat);
        laptopScreenMesh.setMatrixAt(npc.laptopSlot, _subMat);
      }
    }

    // Flush updated instanced matrices cleanly
    pelvisMesh.instanceMatrix.needsUpdate = true;
    torsoMesh.instanceMatrix.needsUpdate = true;
    neckMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
    eyeMesh.instanceMatrix.needsUpdate = true;
    thighMesh.instanceMatrix.needsUpdate = true;
    shinMesh.instanceMatrix.needsUpdate = true;
    shoeMesh.instanceMatrix.needsUpdate = true;
    upperArmMesh.instanceMatrix.needsUpdate = true;
    forearmMesh.instanceMatrix.needsUpdate = true;
    handMesh.instanceMatrix.needsUpdate = true;
    hairMeshes.short.instanceMatrix.needsUpdate = true;
    hairMeshes.wavy.instanceMatrix.needsUpdate = true;
    hairMeshes.bun.instanceMatrix.needsUpdate = true;
    hairMeshes.curly.instanceMatrix.needsUpdate = true;
    hairMeshes.cap.instanceMatrix.needsUpdate = true;
    if (backpackMesh) backpackMesh.instanceMatrix.needsUpdate = true;
    if (lanyardMesh) lanyardMesh.instanceMatrix.needsUpdate = true;
    if (coffeeMesh) coffeeMesh.instanceMatrix.needsUpdate = true;
    if (phoneMesh) phoneMesh.instanceMatrix.needsUpdate = true;
    if (flashMesh) flashMesh.instanceMatrix.needsUpdate = true;
    if (laptopBaseMesh) laptopBaseMesh.instanceMatrix.needsUpdate = true;
    if (laptopScreenMesh) laptopScreenMesh.instanceMatrix.needsUpdate = true;
    if (toteMesh) toteMesh.instanceMatrix.needsUpdate = true;
  };

  setActivityMode('lively');
  update(0.016, 0, 'afternoon');

  return {
    group,
    totalCount: count,
    setActivityMode,
    update,
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
      group.clear();
    },
  };
}
