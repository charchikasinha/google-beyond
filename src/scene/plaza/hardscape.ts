import * as THREE from 'three';
import type {
  Collider,
  GraphicsQuality,
  Interactable,
  LocationId,
  SceneModuleContext,
  SeatSpot,
  TimeOfDay,
  Vec3Tuple,
} from '../../types/world';
import {
  BUILDING_BOUNDS,
  OFFICE_VESTIBULE_BOUNDS,
  ROOMS,
  SITE_ANCHORS,
  STAIR_RAMPS,
  STREET_BOUNDS,
  STREET_CROSSWALKS,
  TERRACE_BOUNDS,
  TERRACE_Y,
  splitWallSegments,
  type DoorwayOpening,
  type StairRampSpec,
} from '../siteLayout';
import { useWorldStore } from '../../state/useWorldStore';
import type { PlazaTextureFactory } from './textures';
import { bakeGroupByMaterial } from './merge';

export interface HardscapeBuildResult {
  group: THREE.Group;
  colliders: Collider[];
  interactables: Interactable[];
  seats: SeatSpot[];
  update: (dt: number, elapsed: number, timeOfDay: TimeOfDay) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  dispose: () => void;
}

/** Creates a flat rounded-rectangle THREE.Shape centered at (0, 0) */
function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * Builds a BoxGeometry with world-meter tiled UVs so architectural concrete slabs,
 * board-formed retaining walls, and stairs show uniform texture density everywhere.
 */
function createWorldUVBoxGeometry(
  w: number,
  h: number,
  d: number,
  tileU = 3.2,
  tileV = 3.2,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const norm = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    let spanU = w;
    let spanV = h;
    if (nx > 0.5) {
      spanU = d;
      spanV = h;
    } else if (ny > 0.5) {
      spanU = w;
      spanV = d;
    }
    uv.setXY(i, (uv.getX(i) * spanU) / tileU, (uv.getY(i) * spanV) / tileV);
  }
  return geo;
}

/** Builds a smooth sweeping pedestrian ribbon geometry along 2D (x, z) waypoints */
function createRibbonPathGeometry(
  pointsXZ: Array<[number, number]>,
  width: number,
  segments = 36,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    pointsXZ.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'catmullrom',
    0.5,
  );
  const pts = curve.getPoints(segments);
  const halfW = width * 0.5;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let accumLen = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i > 0) {
      accumLen += p.distanceTo(pts[i - 1]);
    }
    const tangent = curve.getTangent(i / segments).normalize();
    const nx = -tangent.z;
    const nz = tangent.x;

    positions.push(p.x - nx * halfW, 0, p.z - nz * halfW);
    positions.push(p.x + nx * halfW, 0, p.z + nz * halfW);

    const vCoord = accumLen / width;
    uvs.push(0, vCoord);
    uvs.push(1, vCoord);

    if (i < pts.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a smooth sweeping pedestrian ribbon geometry along 2D (x, z) waypoints
 * with true world-space planar UVs `(x / tileMeters, z / tileMeters)` so patterned
 * precast pavers (e.g. hexagonal concrete pavers) stay geometrically regular with zero
 * stretching along curves, and also returns exact left/right border polylines.
 */
function createWorldUVRibbonPathGeometry(
  pointsXZ: Array<[number, number]>,
  width: number,
  tileMeters: number,
  segments = 48,
): {
  ribbon: THREE.BufferGeometry;
  leftEdge: Array<[number, number]>;
  rightEdge: Array<[number, number]>;
} {
  const curve = new THREE.CatmullRomCurve3(
    pointsXZ.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'catmullrom',
    0.5,
  );
  const pts = curve.getPoints(segments);
  const halfW = width * 0.5;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const leftEdge: Array<[number, number]> = [];
  const rightEdge: Array<[number, number]> = [];

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const tangent = curve.getTangent(i / segments).normalize();
    const nx = -tangent.z;
    const nz = tangent.x;

    const lx = p.x - nx * halfW;
    const lz = p.z - nz * halfW;
    const rx = p.x + nx * halfW;
    const rz = p.z + nz * halfW;

    leftEdge.push([lx, lz]);
    rightEdge.push([rx, rz]);

    positions.push(lx, 0, lz);
    positions.push(rx, 0, rz);

    uvs.push(lx / tileMeters, lz / tileMeters);
    uvs.push(rx / tileMeters, rz / tileMeters);

    if (i < pts.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const ribbon = new THREE.BufferGeometry();
  ribbon.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  ribbon.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  ribbon.setIndex(indices);
  ribbon.computeVertexNormals();
  return { ribbon, leftEdge, rightEdge };
}

/** Helper to append a straight tubular cylinder between two 3D points */
function addCylinderBetween(
  parent: THREE.Object3D,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  mat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  radialSegments = 10,
): void {
  const dist = p1.distanceTo(p2);
  if (dist < 1e-4) return;
  const geo = trackGeo(new THREE.CylinderGeometry(radius, radius, dist, radialSegments));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    p2.clone().sub(p1).normalize(),
  );
  mesh.castShadow = true;
  parent.add(mesh);
}

/**
 * Builds a charming, recognizable Mountain View Google Campus GBike
 * (classic step-through single-speed cruiser with red front basket & Google 4-color accents).
 */
function buildSingleGBike(
  frameHex: string,
  accentHex: string,
  basketHex: string,
  wheelRimHex: string,
  geometriesToTrack: THREE.BufferGeometry[],
  getMat: (hex: string, metalness: number, roughness: number) => THREE.MeshStandardMaterial,
): THREE.Group {
  const bike = new THREE.Group();

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToTrack.push(g);
    return g;
  };

  const frameMat = getMat(frameHex, 0.42, 0.32);
  const accentMat = getMat(accentHex, 0.35, 0.36);
  const basketMat = getMat(basketHex, 0.3, 0.42);
  const rimMat = getMat(wheelRimHex, 0.6, 0.28);
  const tireMat = getMat('#232528', 0.04, 0.86);
  const chromeMat = getMat('#d9dfe6', 0.88, 0.2);
  const saddleMat = getMat('#2b2623', 0.05, 0.72);

  const tireGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.036, 10, 24));
  const rimGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.016, 8, 22));
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 10));
  hubGeo.rotateX(Math.PI / 2);
  const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.54, 4));
  const fenderGeo = trackGeo(new THREE.TorusGeometry(0.355, 0.024, 6, 16, Math.PI * 0.85));

  for (const wx of [-0.54, 0.54]) {
    const wheel = new THREE.Group();
    wheel.position.set(wx, 0.35, 0);

    wheel.add(new THREE.Mesh(tireGeo, tireMat));
    wheel.add(new THREE.Mesh(rimGeo, rimMat));
    wheel.add(new THREE.Mesh(hubGeo, chromeMat));

    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(spokeGeo, chromeMat);
      spoke.rotation.z = (s / 5) * Math.PI;
      wheel.add(spoke);
    }

    const fender = new THREE.Mesh(fenderGeo, accentMat);
    fender.rotation.z = Math.PI * 0.08;
    wheel.add(fender);

    bike.add(wheel);
  }

  const addTube = (p1: THREE.Vector3, p2: THREE.Vector3, r: number, mat: THREE.Material) => {
    const dist = p1.distanceTo(p2);
    const geo = trackGeo(new THREE.CylinderGeometry(r, r, dist, 8));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      p2.clone().sub(p1).normalize(),
    );
    bike.add(mesh);
  };

  const rearAxle = new THREE.Vector3(-0.54, 0.35, 0);
  const frontAxle = new THREE.Vector3(0.54, 0.35, 0);
  const bb = new THREE.Vector3(-0.08, 0.32, 0);
  const seatCluster = new THREE.Vector3(-0.22, 0.74, 0);
  const headBottom = new THREE.Vector3(0.38, 0.68, 0);
  const headTop = new THREE.Vector3(0.34, 0.84, 0);
  const midStep = new THREE.Vector3(0.06, 0.50, 0);

  addTube(rearAxle, bb, 0.015, frameMat);
  addTube(rearAxle, seatCluster, 0.014, frameMat);
  addTube(bb, seatCluster, 0.019, frameMat);
  addTube(bb, midStep, 0.02, frameMat);
  addTube(midStep, headBottom, 0.02, frameMat);
  addTube(seatCluster, new THREE.Vector3(0.06, 0.62, 0), 0.016, frameMat);
  addTube(new THREE.Vector3(0.06, 0.62, 0), headTop, 0.016, frameMat);
  addTube(headBottom, headTop, 0.022, frameMat);
  addTube(headBottom, new THREE.Vector3(frontAxle.x, frontAxle.y, 0.045), 0.014, frameMat);
  addTube(headBottom, new THREE.Vector3(frontAxle.x, frontAxle.y, -0.045), 0.014, frameMat);

  const saddleTop = new THREE.Vector3(-0.25, 0.89, 0);
  addTube(seatCluster, saddleTop, 0.013, chromeMat);
  const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.065, 0.16)), saddleMat);
  saddle.position.set(-0.26, 0.91, 0);
  bike.add(saddle);

  const stemTop = new THREE.Vector3(0.30, 1.03, 0);
  addTube(headTop, stemTop, 0.013, chromeMat);
  addTube(stemTop, new THREE.Vector3(0.27, 1.06, 0.24), 0.012, chromeMat);
  addTube(stemTop, new THREE.Vector3(0.27, 1.06, -0.24), 0.012, chromeMat);
  addTube(
    new THREE.Vector3(0.27, 1.06, 0.24),
    new THREE.Vector3(0.17, 1.04, 0.28),
    0.016,
    saddleMat,
  );
  addTube(
    new THREE.Vector3(0.27, 1.06, -0.24),
    new THREE.Vector3(0.17, 1.04, -0.28),
    0.016,
    saddleMat,
  );

  // Iconic Google Red front basket (merged single mesh)
  const basketParts: THREE.BufferGeometry[] = [];
  const pushBasketBox = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.translate(x, y, z);
    basketParts.push(g);
  };
  pushBasketBox(0.25, 0.02, 0.30, 0, -0.10, 0);
  pushBasketBox(0.018, 0.20, 0.30, 0.12, 0, 0);
  pushBasketBox(0.018, 0.20, 0.30, -0.12, 0, 0);
  pushBasketBox(0.25, 0.20, 0.018, 0, 0, 0.145);
  pushBasketBox(0.25, 0.20, 0.018, 0, 0, -0.145);
  let basketVertCount = 0;
  for (const g of basketParts) basketVertCount += g.attributes.position.count;
  const bPosArr = new Float32Array(basketVertCount * 3);
  const bNormArr = new Float32Array(basketVertCount * 3);
  let bOff = 0;
  for (const g of basketParts) {
    bPosArr.set(g.attributes.position.array as Float32Array, bOff * 3);
    bNormArr.set(g.attributes.normal.array as Float32Array, bOff * 3);
    bOff += g.attributes.position.count;
    g.dispose();
  }
  const basketGeo = trackGeo(new THREE.BufferGeometry());
  basketGeo.setAttribute('position', new THREE.BufferAttribute(bPosArr, 3));
  basketGeo.setAttribute('normal', new THREE.BufferAttribute(bNormArr, 3));
  const basketMesh = new THREE.Mesh(basketGeo, basketMat);
  basketMesh.position.set(0.49, 0.84, 0);
  basketMesh.castShadow = true;
  bike.add(basketMesh);

  const guard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.12, 0.03)), accentMat);
  guard.position.set(-0.30, 0.34, 0.045);
  bike.add(guard);

  return bike;
}

/**
 * Generates a high-resolution seamless tileable hexagonal concrete paver PBR texture set
 * (12 × 14 pointy-top hex grid, aspect 0.99 -> ~0.30m real-world precast pavers) matching
 * the Mountain View plaza pavers beneath *Go* and around *The Orb* (Photos 5, 6, 7).
 */
function createHexConcretePaverTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const makeCvs = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('Unable to create 2D context for hexagonal paver textures');
    return [c, ctx];
  };

  const [cDiff, ctxD] = makeCvs();
  const [cRough, ctxR] = makeCvs();
  const [cBump, ctxB] = makeCvs();

  // Recessed darker mortar joint bed
  ctxD.fillStyle = '#8b9196';
  ctxD.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#ebebeb';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#222222';
  ctxB.fillRect(0, 0, size, size);

  const cols = 12;
  const rows = 14; // Even row count guarantees 100% seamless vertical & horizontal tiling!
  const dx = size / cols;
  const dy = size / rows;
  const rx = (dx / Math.sqrt(3)) * 0.945;
  const ry = (dy / 1.5) * 0.945;

  const hashCell = (c: number, r: number, salt: number): number => {
    const wc = ((c % cols) + cols) % cols;
    const wr = ((r % rows) + rows) % rows;
    const n = Math.sin(wc * 127.1 + wr * 311.7 + salt * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  };

  const traceHex = (ctx: CanvasRenderingContext2D, cx: number, cy: number, sx: number, sy: number) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      // Pointy-top hexagon angles (-90° + i*60°)
      const ang = -Math.PI * 0.5 + (i * Math.PI) / 3;
      const px = cx + Math.cos(ang) * sx;
      const py = cy + Math.sin(ang) * sy;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  // Pale sunlit architectural precast concrete paver palette (Photos 5, 6, 7)
  const paverTones = ['#e5e7e6', '#dcdfe0', '#eaebe8', '#d6dad9', '#e2e4e2', '#cfd4d6'];

  for (let r = -1; r <= rows; r++) {
    const rowShift = (((r % 2) + 2) % 2) * 0.5;
    for (let c = -1; c <= cols; c++) {
      const cx = (c + rowShift) * dx;
      const cy = r * dy;
      const h1 = hashCell(c, r, 1);
      const h2 = hashCell(c, r, 2);
      const h3 = hashCell(c, r, 3);

      // Subtle bevel rim shadow + crisp precast top face
      const baseTone = paverTones[Math.floor(h1 * paverTones.length)];
      traceHex(ctxD, cx, cy, rx, ry);
      ctxD.fillStyle = '#c2c7ca';
      ctxD.fill();

      traceHex(ctxD, cx, cy, rx * 0.91, ry * 0.91);
      ctxD.fillStyle = baseTone;
      ctxD.fill();

      // Delicate directional sunlit top-left chamfer glint
      ctxD.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      ctxD.lineWidth = 1.6;
      traceHex(ctxD, cx - 1, cy - 1, rx * 0.89, ry * 0.89);
      ctxD.stroke();

      // Fine precast concrete aggregate micro-speckle inside each paver
      for (let sp = 0; sp < 14; sp++) {
        const a = hashCell(c, r, 10 + sp) * Math.PI * 2;
        const dist = Math.sqrt(hashCell(c, r, 40 + sp)) * rx * 0.72;
        const sx = cx + Math.cos(a) * dist;
        const sy = cy + Math.sin(a) * dist;
        ctxD.fillStyle =
          sp % 2 === 0 ? 'rgba(128, 134, 140, 0.14)' : 'rgba(255, 255, 255, 0.18)';
        ctxD.fillRect(sx, sy, 2.2, 2.2);
      }

      // Roughness per paver (matte concrete ~0.78..0.88)
      const rv = Math.floor(194 + h2 * 26);
      traceHex(ctxR, cx, cy, rx * 0.93, ry * 0.93);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fill();

      // Crisp bevelled height map for realistic raking sunlight across hex joints
      traceHex(ctxB, cx, cy, rx, ry);
      ctxB.fillStyle = '#8e8e8e';
      ctxB.fill();
      const bv = Math.floor(204 + h3 * 22);
      traceHex(ctxB, cx, cy, rx * 0.89, ry * 0.89);
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fill();
    }
  }

  const wrap = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: wrap(cDiff, true),
    roughnessMap: wrap(cRough, false),
    bumpMap: wrap(cBump, false),
  };
}

/**
 * Circular brushed architectural concrete medallion texture with radial expansion joints
 * matching the wide circular pedestal pad directly beneath *The Orb* (Photo 7).
 */
function createOrbConcretePadTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const cD = document.createElement('canvas');
  cD.width = size;
  cD.height = size;
  const ctxD = cD.getContext('2d');
  const cB = document.createElement('canvas');
  cB.width = size;
  cB.height = size;
  const ctxB = cB.getContext('2d');
  if (!ctxD || !ctxB) throw new Error('Unable to create 2D context for Orb concrete pad texture');

  const cx = size * 0.5;
  const cy = size * 0.5;

  // Smooth pale cool-grey troweled concrete radial gradient
  const grad = ctxD.createRadialGradient(cx, cy, 12, cx, cy, size * 0.5);
  grad.addColorStop(0.0, '#d7dbde');
  grad.addColorStop(0.7, '#d0d5d9');
  grad.addColorStop(0.95, '#c8ced2');
  grad.addColorStop(1.0, '#bec4c9');
  ctxD.fillStyle = grad;
  ctxD.fillRect(0, 0, size, size);

  ctxB.fillStyle = '#c4c4c4';
  ctxB.fillRect(0, 0, size, size);

  // Subtle fine brushed-concrete grain
  let s = 3602023 >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctxD.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(90,98,108,0.07)';
    ctxD.fillRect(x, y, 2, 2);
    const b = 176 + Math.floor(rand() * 34);
    ctxB.fillStyle = `rgb(${b},${b},${b})`;
    ctxB.fillRect(x, y, 2, 2);
  }

  // Crisp radial saw-cut expansion joints (12 sectors) + subtle inner & outer control circles
  ctxD.strokeStyle = 'rgba(116, 122, 130, 0.36)';
  ctxD.lineWidth = 2.0;
  ctxB.strokeStyle = '#4e4e4e';
  ctxB.lineWidth = 2.6;
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    ctxD.beginPath();
    ctxD.moveTo(cx + Math.cos(ang) * 58, cy + Math.sin(ang) * 58);
    ctxD.lineTo(cx + Math.cos(ang) * (size * 0.49), cy + Math.sin(ang) * (size * 0.49));
    ctxD.stroke();

    ctxB.beginPath();
    ctxB.moveTo(cx + Math.cos(ang) * 58, cy + Math.sin(ang) * 58);
    ctxB.lineTo(cx + Math.cos(ang) * (size * 0.49), cy + Math.sin(ang) * (size * 0.49));
    ctxB.stroke();
  }

  for (const ringR of [58, size * 0.486]) {
    ctxD.beginPath();
    ctxD.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctxD.stroke();

    ctxB.beginPath();
    ctxB.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctxB.stroke();
  }

  const map = new THREE.CanvasTexture(cD);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(cB);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 8;
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

/** Creates a CircleGeometry with world-meter tiled UVs so hex pavers stay uniform size across medallions */
function createWorldUVCircleGeometry(radius: number, segments: number, tileMeters: number): THREE.CircleGeometry {
  const geo = new THREE.CircleGeometry(radius, segments);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / tileMeters, pos.getY(i) / tileMeters);
  }
  return geo;
}

export function buildHardscape(
  ctx: SceneModuleContext,
  texFactory: PlazaTextureFactory,
): HardscapeBuildResult {
  const group = new THREE.Group();
  group.name = 'plaza-hardscape';

  const colliders: Collider[] = [];
  const interactables: Interactable[] = [];
  const seats: SeatSpot[] = [];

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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // ============================================================================
  // SHARED ARCHITECTURAL MATERIALS
  // ============================================================================
  const nativeTex = ctx.textures.getNativeGround();
  const concreteTex = ctx.textures.getPlazaConcrete();
  const deckTex = ctx.textures.getWoodDecking();
  const boardConcreteTex = texFactory.createBoardFormedConcreteTexture();
  const streetAsphaltTex = texFactory.createVisitorDriveAsphaltTexture();

  const earthMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: nativeTex.map,
      roughnessMap: nativeTex.roughnessMap,
      bumpMap: nativeTex.bumpMap,
      bumpScale: 0.04,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );

  // Crisp light-grey cast architectural concrete for elevated terrace promenade & stairs
  const terracePaverMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: concreteTex.map,
      roughnessMap: concreteTex.roughnessMap,
      bumpMap: concreteTex.bumpMap,
      bumpScale: 0.015,
      color: '#cfd1d3',
      roughness: 0.84,
      metalness: 0.03,
    }),
  );

  // Recessed concrete structural sub-slab beneath interior & dark-wood Café Deck (zero Z-fighting!)
  const subSlabConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#aeb2b6',
      roughness: 0.9,
      metalness: 0.02,
    }),
  );

  // Board-formed light-grey architectural concrete for terrace retaining wall & low parapet (Photo 1)
  const boardConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: boardConcreteTex.map,
      roughnessMap: boardConcreteTex.roughnessMap,
      bumpMap: boardConcreteTex.bumpMap,
      bumpScale: 0.024,
      color: '#c9cbcd',
      roughness: 0.85,
      metalness: 0.03,
    }),
  );

  // Slightly crisper smooth precast coping cap & concrete stair treads
  const copingConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: boardConcreteTex.map,
      roughnessMap: boardConcreteTex.roughnessMap,
      bumpMap: boardConcreteTex.bumpMap,
      bumpScale: 0.012,
      color: '#d4d6d8',
      roughness: 0.78,
      metalness: 0.04,
    }),
  );

  // Brushed aluminum anti-slip stair nosing strips (Photo 2!)
  const antiSlipMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6b727a',
      metalness: 0.78,
      roughness: 0.36,
    }),
  );

  // Gleaming satin stainless steel for double-bar stair/ramp handrails & curb bollards (Photos 1, 2, 3!)
  const stainlessSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e6ecf2',
      metalness: 0.92,
      roughness: 0.16,
      envMapIntensity: 1.4,
    }),
  );

  // Warm travertine / sunlit concrete pavers for South Outdoor Art Plaza (y = 0)
  const plazaMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: concreteTex.map,
      roughnessMap: concreteTex.roughnessMap,
      bumpMap: concreteTex.bumpMap,
      bumpScale: 0.018,
      color: '#d2cbc0',
      roughness: 0.84,
      metalness: 0.03,
    }),
  );

  const slateTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6b6f75',
      roughness: 0.72,
      metalness: 0.08,
    }),
  );

  // High-res hexagonal concrete plaza pavers beneath *Go* and surrounding *The Orb* (Photos 5, 6, 7)
  const hexPaverTex = createHexConcretePaverTextures();
  trackTex(hexPaverTex.map);
  trackTex(hexPaverTex.roughnessMap);
  trackTex(hexPaverTex.bumpMap);
  const hexPaverMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: hexPaverTex.map,
      roughnessMap: hexPaverTex.roughnessMap,
      bumpMap: hexPaverTex.bumpMap,
      bumpScale: 0.022,
      color: '#ecefed',
      roughness: 0.84,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  // Smooth circular brushed-concrete pedestal pad directly beneath *The Orb* (Photo 7)
  const orbPadTex = createOrbConcretePadTextures();
  trackTex(orbPadTex.map);
  trackTex(orbPadTex.bumpMap);
  const orbConcretePadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: orbPadTex.map,
      bumpMap: orbPadTex.bumpMap,
      bumpScale: 0.014,
      color: '#dce0e3',
      roughness: 0.76,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const orbPadSeamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8f969d',
      roughness: 0.78,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );

  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cfd0cc',
      roughness: 0.84,
    }),
  );
  const stripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f4f6f8',
      roughness: 0.72,
    }),
  );
  const yellowStripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f0c43c',
      roughness: 0.68,
    }),
  );
  const tactileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f2c12e',
      roughness: 0.64,
    }),
  );

  const precastMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ddd7cc',
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const benchTeakMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: deckTex.map,
      roughnessMap: deckTex.roughnessMap,
      color: '#c99363',
      roughness: 0.66,
      metalness: 0.05,
    }),
  );
  // Warm golden-cedar slatted finish for Photo 3's curved outdoor terrace benches
  const curvedBenchCedarMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: deckTex.map,
      roughnessMap: deckTex.roughnessMap,
      color: '#c88248',
      roughness: 0.58,
      metalness: 0.04,
    }),
  );
  const benchFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#32353b',
      metalness: 0.74,
      roughness: 0.34,
    }),
  );
  // Matte dark-bronze / espresso metal cylinders for Photos 2 & 3 planters
  const darkBronzePlanterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2b221e',
      metalness: 0.42,
      roughness: 0.60,
    }),
  );
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#463425',
      roughness: 0.96,
    }),
  );
  const shrubMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5a7844',
      roughness: 0.86,
    }),
  );
  const oliveDeepMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2c4124',
      roughness: 0.88,
      flatShading: true,
    }),
  );
  const oliveFoliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3e5732',
      roughness: 0.85,
      flatShading: true,
    }),
  );
  const oliveHighlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5a7249',
      roughness: 0.83,
      flatShading: true,
    }),
  );
  const woodyStemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4a3a2b',
      roughness: 0.92,
    }),
  );

  // ============================================================================
  // 1. BASELINE CALIFORNIA EARTH / NATIVE MEADOW PLANE
  // ============================================================================
  const earthPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(300, 280)), earthMat);
  earthPlane.rotation.x = -Math.PI / 2;
  earthPlane.position.set(0, -0.025, 4);
  earthPlane.receiveShadow = true;
  group.add(earthPlane);

  // ============================================================================
  // 2. ELEVATED BOARD-FORMED CONCRETE TERRACE PLINTH, RETAINING WALL & PLANTER BEDS
  //    Spanning TERRACE_BOUNDS (X:[-52,46], Z:[-22,16.0], top y = TERRACE_Y = 0.96m)
  //    - Recessed structural sub-slab (y = 0.94m) beneath Building & Café Wooden Deck
  //    - Exact cutouts around ALL 4 concrete stairways + West ADA ramp
  // ============================================================================
  const terraceBakedGroup = new THREE.Group();
  terraceBakedGroup.name = 'elevated-concrete-terrace-baked';

  const addSlabBox = (
    parent: THREE.Object3D,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    minY: number,
    maxY: number,
    mat: THREE.Material,
    tile = 6.0,
    castShadow = true,
  ) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const h = maxY - minY;
    if (w < 0.02 || d < 0.02 || h < 0.01) return;
    const mesh = new THREE.Mesh(trackGeo(createWorldUVBoxGeometry(w, h, d, tile, tile)), mat);
    mesh.position.set((minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
  };

  const patioSpec = ROOMS['cafe-patio']; // X:[-8,22], Z:[4.0,15.6]
  const stairCutouts: DoorwayOpening[] = STAIR_RAMPS.map((sr) => ({
    id: `terrace-cut-${sr.id}`,
    label: sr.label,
    minSpan: sr.minX,
    maxSpan: sr.maxX,
    height: 1.45,
  }));

  // 2A. North terrace apron & East/West terrace walks (top y = TERRACE_Y = 0.96m)
  addSlabBox(
    terraceBakedGroup,
    TERRACE_BOUNDS.minX,
    TERRACE_BOUNDS.maxX,
    TERRACE_BOUNDS.minZ,
    BUILDING_BOUNDS.minZ,
    0,
    TERRACE_Y,
    terracePaverMat,
    6.4,
  );
  // West terrace walk & ADA top landing (X:[-52,-48], Z:[-20, 6.0]) — stops cleanly at ADA ramp topZ=6.0!
  addSlabBox(
    terraceBakedGroup,
    TERRACE_BOUNDS.minX,
    BUILDING_BOUNDS.minX,
    BUILDING_BOUNDS.minZ,
    6.0,
    0,
    TERRACE_Y,
    terracePaverMat,
    6.4,
  );
  // East terrace walk outside The Huddle & Discovery Gallery (X:[42,46], Z:[-20, 4.0])
  addSlabBox(
    terraceBakedGroup,
    BUILDING_BOUNDS.maxX,
    TERRACE_BOUNDS.maxX,
    BUILDING_BOUNDS.minZ,
    BUILDING_BOUNDS.maxZ,
    0,
    TERRACE_Y,
    terracePaverMat,
    6.4,
  );

  // 2B. Building concrete structural sub-slab (top y = 0.94m -> 4cm cleanly beneath INTERIOR_FLOOR_Y = 0.98m)
  addSlabBox(
    terraceBakedGroup,
    BUILDING_BOUNDS.minX,
    BUILDING_BOUNDS.maxX,
    BUILDING_BOUNDS.minZ,
    BUILDING_BOUNDS.maxZ,
    0,
    0.94,
    subSlabConcreteMat,
    8.0,
    false,
  );

  // 2C. South Elevated Promenade (Z:[4.0, 14.2]) split cleanly around Café Wooden Deck footprint
  // West Promenade outside Office Entrance & Google Store (X:[-48,-8], Z:[4.0, 14.2], top y = 0.96m)
  addSlabBox(
    terraceBakedGroup,
    -48.0,
    patioSpec.minX,
    4.0,
    14.2,
    0,
    TERRACE_Y,
    terracePaverMat,
    6.4,
  );
  // Recessed Café Deck Concrete Structural Sub-Slab (X:[-8,22], top y = 0.94m -> ZERO Z-fighting with @interiors-v5's 0.98m wood deck!)
  addSlabBox(
    terraceBakedGroup,
    patioSpec.minX,
    patioSpec.maxX,
    patioSpec.minZ,
    14.2,
    0,
    0.94,
    subSlabConcreteMat,
    6.4,
    false,
  );
  // Café Deck recessed front sub-slab dynamically split around stairs-cafe-deck (X:[-8,-2.0] and X:[5.5,22], Z:[14.2,15.6])
  const patioFrontSubSegments = splitWallSegments(patioSpec.minX, patioSpec.maxX, stairCutouts);
  for (const seg of patioFrontSubSegments) {
    addSlabBox(
      terraceBakedGroup,
      seg.start,
      seg.end,
      14.2,
      patioSpec.maxZ,
      0,
      0.94,
      subSlabConcreteMat,
      6.4,
      false,
    );
  }

  // East Promenade outside The Huddle (X:[22,46], Z:[4.0, 14.2], top y = 0.96m)
  addSlabBox(
    terraceBakedGroup,
    patioSpec.maxX,
    TERRACE_BOUNDS.maxX,
    4.0,
    14.2,
    0,
    TERRACE_Y,
    terracePaverMat,
    6.4,
  );

  // 2D. South Forecourt Terrace Fingers along Z:[14.2, 15.6] (cleanly split around all 4 stairs & Café Deck!)
  // Supports the 3 Giant Pinwheels at [-26.5, 0.96, 14.2], [-22.0, 0.96, 14.2], [-17.5, 0.96, 14.2]!
  const nonStairFrontSegments = splitWallSegments(-48.0, TERRACE_BOUNDS.maxX, stairCutouts);
  for (const seg of nonStairFrontSegments) {
    // West of Café Deck
    const wStart = Math.max(seg.start, -48.0);
    const wEnd = Math.min(seg.end, patioSpec.minX);
    if (wEnd > wStart + 0.05) {
      addSlabBox(terraceBakedGroup, wStart, wEnd, 14.2, 15.6, 0, TERRACE_Y, terracePaverMat, 6.4);
    }
    // East of Café Deck
    const eStart = Math.max(seg.start, patioSpec.maxX);
    const eEnd = Math.min(seg.end, TERRACE_BOUNDS.maxX);
    if (eEnd > eStart + 0.05) {
      addSlabBox(terraceBakedGroup, eStart, eEnd, 14.2, 15.6, 0, TERRACE_Y, terracePaverMat, 6.4);
    }
  }

  // Subtle architectural concrete expansion score lines on the elevated promenade (Photo 3 detail)
  for (let gx = -45; gx <= 45; gx += 5.0) {
    if (gx >= patioSpec.minX - 0.1 && gx <= patioSpec.maxX + 0.1) continue;
    const isUnderVestibule =
      gx >= OFFICE_VESTIBULE_BOUNDS.minX && gx <= OFFICE_VESTIBULE_BOUNDS.maxX;
    const zStart = isUnderVestibule ? OFFICE_VESTIBULE_BOUNDS.maxZ + 0.1 : 4.1;
    const zEnd = 14.1;
    const lenZ = zEnd - zStart;
    if (lenZ < 0.5) continue;
    const seam = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.03, lenZ)),
      slateTrimMat,
    );
    seam.rotation.x = -Math.PI / 2;
    seam.position.set(gx, TERRACE_Y + 0.002, (zStart + zEnd) * 0.5);
    seam.receiveShadow = true;
    terraceBakedGroup.add(seam);
  }

  // 2E. Board-Formed Light-Grey Concrete Retaining Wall / Low Parapet (Z: 15.6..16.04, y: 0..1.35m, Photo 1!)
  const southWallSegments = splitWallSegments(
    TERRACE_BOUNDS.minX,
    TERRACE_BOUNDS.maxX,
    stairCutouts,
  );
  const parapetBodyTopY = 1.34;
  const copingTopY = 1.40;

  for (const seg of southWallSegments) {
    // Primary cast board-formed retaining wall body
    addSlabBox(
      terraceBakedGroup,
      seg.start,
      seg.end,
      15.60,
      16.04,
      0.0,
      parapetBodyTopY,
      boardConcreteMat,
      3.2,
    );
    // Clean overhanging cast-concrete beveled coping cap (y: 1.34..1.40)
    addSlabBox(
      terraceBakedGroup,
      seg.start - 0.02,
      seg.end + 0.02,
      15.58,
      16.06,
      parapetBodyTopY,
      copingTopY,
      copingConcreteMat,
      3.2,
    );
    // Crisp dark architectural drip reveal line under coping on the street-facing side
    addSlabBox(
      terraceBakedGroup,
      seg.start,
      seg.end,
      16.02,
      16.05,
      parapetBodyTopY - 0.03,
      parapetBodyTopY,
      slateTrimMat,
      3.2,
      false,
    );
  }

  // West perimeter retaining wall (X: -52.28..-51.96, Z: [-22.0, 14.5], matches terrace-west-retaining collider)
  addSlabBox(terraceBakedGroup, -52.28, -51.96, -22.0, 14.5, 0, parapetBodyTopY, boardConcreteMat, 3.2);
  addSlabBox(terraceBakedGroup, -52.30, -51.94, -22.0, 14.52, parapetBodyTopY, copingTopY, copingConcreteMat, 3.2);

  // Sloped West outer wing cheek descending smoothly beside the bottom of ramp-ada-west (Z: 14.5..16.9)
  const westCheekShape = new THREE.Shape();
  westCheekShape.moveTo(14.5, 0);
  westCheekShape.lineTo(16.9, 0);
  westCheekShape.lineTo(16.9, 0.18);
  westCheekShape.lineTo(14.5, copingTopY);
  westCheekShape.closePath();
  const westCheekGeo = trackGeo(
    new THREE.ExtrudeGeometry(westCheekShape, { depth: 0.30, bevelEnabled: false }),
  );
  // ExtrudeGeometry puts shapeX -> +X, shapeY -> +Y, depth -> +Z. RotateY(-PI/2) maps shapeX (+Z) and depth (-X)!
  westCheekGeo.rotateY(-Math.PI / 2);
  const westCheekMesh = new THREE.Mesh(westCheekGeo, boardConcreteMat);
  westCheekMesh.position.set(-51.98, 0, 0);
  westCheekMesh.castShadow = true;
  westCheekMesh.receiveShadow = true;
  terraceBakedGroup.add(westCheekMesh);

  // Inner cheek retaining wall separating ramp-ada-west (X:[-52,-48]) from elevated terrace (Z: [7.0, 15.82])
  // Leaves Z:[4.0, 7.0] completely open so wheelchair/foot traffic turns effortlessly onto the terrace!
  addSlabBox(terraceBakedGroup, -48.14, -47.88, 7.0, 15.82, 0, parapetBodyTopY, boardConcreteMat, 3.2);
  addSlabBox(terraceBakedGroup, -48.16, -47.86, 6.98, 15.84, parapetBodyTopY, copingTopY, copingConcreteMat, 3.2);

  // East perimeter retaining wall (X: 45.96..46.28, Z: [-22.0, 16.04], matches terrace-east-retaining collider)
  addSlabBox(terraceBakedGroup, 45.96, 46.28, -22.0, 16.04, 0, parapetBodyTopY, boardConcreteMat, 3.2);
  addSlabBox(terraceBakedGroup, 45.94, 46.30, -22.0, 16.06, parapetBodyTopY, copingTopY, copingConcreteMat, 3.2);

  // Slim board-formed concrete cheek walls framing every concrete stair recess (matches stair-cheek colliders)
  for (const sr of STAIR_RAMPS) {
    if (sr.kind !== 'stairs') continue;
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(14.5, 0);
    cheekShape.lineTo(16.4, 0);
    cheekShape.lineTo(16.4, 0.36);
    cheekShape.lineTo(15.6, copingTopY);
    cheekShape.lineTo(14.5, copingTopY);
    cheekShape.closePath();

    for (const sideX of [sr.minX, sr.maxX + 0.14]) {
      const cGeo = trackGeo(
        new THREE.ExtrudeGeometry(cheekShape, { depth: 0.14, bevelEnabled: false }),
      );
      cGeo.rotateY(-Math.PI / 2);
      const cMesh = new THREE.Mesh(cGeo, boardConcreteMat);
      cMesh.position.set(sideX, 0, 0);
      cMesh.castShadow = true;
      cMesh.receiveShadow = true;
      terraceBakedGroup.add(cMesh);
    }
  }

  // 2F. Street-Side Planter Bed Curbs & Dark Soil Troughs along Z: 16.04..16.96 (Photo 1!)
  //     (Inset 0.48m from each stair/ramp opening so stainless curb bollards stand cleanly on concrete!)
  //     (Instanced swaying California grasses & native shrubs fill these beds in landscape.ts!)
  for (const seg of southWallSegments) {
    if (seg.end - seg.start < 2.0) continue;
    const pStart = seg.start + 0.48;
    const pEnd = seg.end - 0.48;
    if (pEnd - pStart < 0.8) continue;
    // Low architectural concrete street-side planter curb bordering the sidewalk/street edge
    addSlabBox(terraceBakedGroup, pStart, pEnd, 16.86, 17.00, 0, 0.16, curbMat, 3.2, false);
    // Side return curbs closing each planter bed cleanly beside each stairway
    addSlabBox(terraceBakedGroup, pStart, pStart + 0.14, 16.04, 16.86, 0, 0.16, curbMat, 3.2, false);
    addSlabBox(terraceBakedGroup, pEnd - 0.14, pEnd, 16.04, 16.86, 0, 0.16, curbMat, 3.2, false);
    // Dark organic redwood mulch soil bed
    addSlabBox(terraceBakedGroup, pStart + 0.14, pEnd - 0.14, 16.04, 16.86, 0.0, 0.13, soilMat, 4.0, false);
  }

  // Small blue ADA ramp-direction plaque mounted flush on the concrete retaining wall right beside Office West stairs
  const adaWallPlaqueMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: texFactory.createAdaWallPlaqueTexture(),
      roughness: 0.36,
      metalness: 0.2,
    }),
  );
  const adaWallPlaque = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.24, 0.36)),
    adaWallPlaqueMat,
  );
  adaWallPlaque.position.set(-39.05, 0.86, 16.055);
  group.add(adaWallPlaque);

  bakeGroupByMaterial(terraceBakedGroup, trackGeo);
  group.add(terraceBakedGroup);

  // 2G. Photo-Accurate Sweeping Curved Hexagonal Concrete Paver Walkway Band on Elevated Terrace
  //     Sweeps gracefully in front of the protruding cedar Office Entrance toward Google Store
  //     (X:[-47.5, -29.7], Z:[6.85, 13.86], matching media_1796808359789_519ea077.jpg!)
  const hexWalkwayWaypoints: Array<[number, number]> = [
    [-47.65, 8.05],
    [-44.0, 8.35],
    [-40.2, 9.25],
    [-36.4, 10.65],
    [-33.0, 11.95],
    [-30.0, 12.70],
  ];
  const hexWalkway = createWorldUVRibbonPathGeometry(hexWalkwayWaypoints, 2.40, 3.6, 56);
  trackGeo(hexWalkway.ribbon);
  const terraceHexRibbonMesh = new THREE.Mesh(hexWalkway.ribbon, hexPaverMat);
  terraceHexRibbonMesh.name = 'terrace-office-hex-walkway';
  terraceHexRibbonMesh.position.y = TERRACE_Y + 0.005;
  terraceHexRibbonMesh.receiveShadow = true;
  group.add(terraceHexRibbonMesh);

  // Crisp curved dark-slate architectural paver edging strips along both sides of the hex ribbon
  const hexEdgeTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#73787e',
      roughness: 0.74,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const hexTrimGroup = new THREE.Group();
  hexTrimGroup.name = 'terrace-office-hex-trim';
  for (const edgePts of [hexWalkway.leftEdge, hexWalkway.rightEdge]) {
    const edgeGeo = trackGeo(createRibbonPathGeometry(edgePts, 0.048, 56));
    const edgeMesh = new THREE.Mesh(edgeGeo, hexEdgeTrimMat);
    edgeMesh.position.y = TERRACE_Y + 0.006;
    edgeMesh.receiveShadow = true;
    hexTrimGroup.add(edgeMesh);
  }
  // Two authentic small flush brushed-metal utility access plates in the smooth concrete foreground arc
  const hatchMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4a4f56',
      metalness: 0.64,
      roughness: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  for (const [hx, hz] of [
    [-44.8, 11.4],
    [-43.6, 12.1],
  ] as const) {
    const plate = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.28, 0.22)), hatchMat);
    plate.rotation.x = -Math.PI / 2;
    plate.rotation.z = -0.32;
    plate.position.set(hx, TERRACE_Y + 0.004, hz);
    plate.receiveShadow = true;
    hexTrimGroup.add(plate);
  }
  bakeGroupByMaterial(hexTrimGroup, trackGeo);
  group.add(hexTrimGroup);

  // ============================================================================
  // 3. ALL 4 WIDE CONCRETE STAIRWAYS + WEST ACCESSIBLE ADA RAMP (STAIR_RAMPS)
  //    - 6 crisp concrete steps + 3 brushed-aluminum anti-slip nosings per tread (Photo 2!)
  //    - Gleaming stainless-steel double-bar tubular handrails (sides + center rail!)
  // ============================================================================
  const stairsBakedGroup = new THREE.Group();
  stairsBakedGroup.name = 'terrace-stairs-and-ramp-baked';

  /**
   * Builds one gleaming stainless-steel double-bar tubular handrail assembly along Z
   * (top rail + lower parallel bar + 90-degree curved return bends + stanchions + floor flanges)
   * matching Photos 1 & 2!
   */
  const addDoubleBarHandrail = (
    railX: number,
    zTop: number,
    yTop: number,
    zBot: number,
    yBot: number,
    postCount = 3,
    addExtensions = true,
  ) => {
    const railR = 0.020;
    const midRailR = 0.016;
    const postR = 0.018;
    const upperH = 0.94;
    const lowerH = 0.68;

    const topLandingExt = addExtensions ? 0.16 : 0.0;
    const botLandingExt = addExtensions ? 0.24 : 0.0;

    const pTopSlope = new THREE.Vector3(railX, yTop + upperH, zTop);
    const pBotSlope = new THREE.Vector3(railX, yBot + upperH, zBot);
    const pTopExt = new THREE.Vector3(railX, yTop + upperH, zTop - topLandingExt);
    const pBotExt = new THREE.Vector3(railX, yBot + upperH, zBot + botLandingExt);

    // Main sloped upper rail
    addCylinderBetween(stairsBakedGroup, pTopSlope, pBotSlope, railR, stainlessSteelMat, trackGeo);
    if (addExtensions) {
      addCylinderBetween(stairsBakedGroup, pTopExt, pTopSlope, railR, stainlessSteelMat, trackGeo);
      addCylinderBetween(stairsBakedGroup, pBotSlope, pBotExt, railR, stainlessSteelMat, trackGeo);
    }

    // Smooth spherical elbow joint caps so every rail bend looks seamlessly welded
    const elbowGeo = trackGeo(new THREE.SphereGeometry(railR * 1.06, 10, 8));
    for (const pt of addExtensions ? [pTopExt, pTopSlope, pBotSlope, pBotExt] : [pTopSlope, pBotSlope]) {
      const cap = new THREE.Mesh(elbowGeo, stainlessSteelMat);
      cap.position.copy(pt);
      stairsBakedGroup.add(cap);
    }

    // Parallel lower mid-bar running cleanly between end stanchions (Photo 2!)
    const pMidTop = new THREE.Vector3(railX, yTop + lowerH, zTop - topLandingExt * 0.9);
    const pMidBot = new THREE.Vector3(railX, yBot + lowerH, zBot + botLandingExt * 0.9);
    const pMidTopSlope = new THREE.Vector3(railX, yTop + lowerH, zTop);
    const pMidBotSlope = new THREE.Vector3(railX, yBot + lowerH, zBot);
    addCylinderBetween(stairsBakedGroup, pMidTopSlope, pMidBotSlope, midRailR, stainlessSteelMat, trackGeo);
    if (addExtensions) {
      addCylinderBetween(stairsBakedGroup, pMidTop, pMidTopSlope, midRailR, stainlessSteelMat, trackGeo);
      addCylinderBetween(stairsBakedGroup, pMidBotSlope, pMidBot, midRailR, stainlessSteelMat, trackGeo);
    }

    // Vertical stanchion posts + bolted circular floor flange plates
    const flangeGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.062, 0.016, 14));
    for (let i = 0; i < postCount; i++) {
      const t = postCount === 1 ? 0.5 : i / (postCount - 1);
      let pz: number;
      let pyBase: number;
      if (i === 0 && addExtensions) {
        pz = zTop - topLandingExt * 0.92;
        pyBase = yTop;
      } else if (i === postCount - 1 && addExtensions) {
        pz = zBot + botLandingExt * 0.92;
        pyBase = yBot;
      } else {
        pz = zTop + (zBot - zTop) * t;
        pyBase = yTop + (yBot - yTop) * t;
      }

      addCylinderBetween(
        stairsBakedGroup,
        new THREE.Vector3(railX, pyBase, pz),
        new THREE.Vector3(railX, pyBase + upperH, pz),
        postR,
        stainlessSteelMat,
        trackGeo,
      );

      const flange = new THREE.Mesh(flangeGeo, stainlessSteelMat);
      flange.position.set(railX, pyBase + 0.008, pz);
      flange.receiveShadow = true;
      stairsBakedGroup.add(flange);
    }
  };

  const buildStairway = (sr: StairRampSpec) => {
    const stairW = sr.maxX - sr.minX;
    const cx = (sr.minX + sr.maxX) * 0.5;
    const steps = Math.max(1, sr.steps);
    const runZ = sr.bottomZ - sr.topZ;
    const treadD = runZ / steps;
    const riserH = (sr.highY - sr.lowY) / steps;

    // 6 solid architectural concrete steps (step i=0 top tread at 0.96 -> step i=5 bottom tread at 0.16)
    // Every front riser nosing lies cleanly along getGroundHeight(x, z)'s exact linear slope!
    for (let i = 0; i < steps; i++) {
      const z0 = sr.topZ + i * treadD;
      const z1 = z0 + treadD;
      const topY = sr.highY - i * riserH;

      addSlabBox(
        stairsBakedGroup,
        sr.minX,
        sr.maxX,
        z0,
        z1,
        0.0,
        topY,
        copingConcreteMat,
        4.0,
      );

      // 3 parallel brushed-aluminum anti-slip grooved nosing strips near front edge of EVERY tread (Photo 2!)
      for (let g = 0; g < 3; g++) {
        const stripZ = z1 - 0.042 - g * 0.036;
        const strip = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(stairW - 0.12, 0.005, 0.018)),
          antiSlipMetalMat,
        );
        strip.position.set(cx, topY + 0.0025, stripZ);
        strip.receiveShadow = true;
        stairsBakedGroup.add(strip);
      }
    }

    // Crisp concrete bottom landing apron meeting the Visitor Drive zebra crosswalk flush at y = 0
    const bottomApron = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(stairW + 0.36, 0.55)),
      terracePaverMat,
    );
    bottomApron.rotation.x = -Math.PI / 2;
    bottomApron.position.set(cx, 0.004, sr.bottomZ + 0.12);
    bottomApron.receiveShadow = true;
    stairsBakedGroup.add(bottomApron);

    // Gleaming stainless-steel double-bar handrails (left + right + center divider on wide stairs!)
    if (sr.handrails) {
      const railXs: number[] = [sr.minX + 0.14, sr.maxX - 0.14];
      if (stairW >= 5.5) {
        railXs.push(cx);
      }
      for (const rx of railXs) {
        addDoubleBarHandrail(rx, sr.topZ + 0.16, sr.highY, sr.bottomZ - 0.12, sr.lowY, 3, true);
      }
    }
  };

  const buildAdaRamp = (sr: StairRampSpec) => {
    const rampW = sr.maxX - sr.minX;
    const cx = (sr.minX + sr.maxX) * 0.5;

    // Smooth continuous right-trapezoid concrete ramp matching getGroundHeight(x, z) to the millimeter
    const rampShape = new THREE.Shape();
    rampShape.moveTo(sr.topZ, 0);
    rampShape.lineTo(sr.bottomZ, 0);
    rampShape.lineTo(sr.bottomZ, 0.012);
    rampShape.lineTo(sr.topZ, sr.highY);
    rampShape.closePath();

    const rampGeo = trackGeo(
      new THREE.ExtrudeGeometry(rampShape, { depth: rampW, bevelEnabled: false }),
    );
    // RotateY(-PI/2) maps shapeX -> +Z, shapeY -> +Y, depth -> -X
    rampGeo.rotateY(-Math.PI / 2);
    const rampMesh = new THREE.Mesh(rampGeo, copingConcreteMat);
    rampMesh.position.set(sr.maxX, 0, 0);
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    stairsBakedGroup.add(rampMesh);

    // Yellow ADA tactile truncated-dome warning pad at the bottom landing meeting Visitor Drive
    const rampTactile = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(rampW - 0.36, 0.012, 0.52)),
      tactileMat,
    );
    rampTactile.position.set(cx, 0.012, sr.bottomZ - 0.26);
    rampTactile.receiveShadow = true;
    stairsBakedGroup.add(rampTactile);

    // Continuous gleaming stainless-steel double-bar handrails on both sides of the West ADA ramp
    if (sr.handrails) {
      addDoubleBarHandrail(sr.minX + 0.18, sr.topZ + 0.2, sr.highY, sr.bottomZ - 0.2, sr.lowY, 5, false);
      addDoubleBarHandrail(sr.maxX - 0.18, sr.topZ + 0.2, sr.highY, sr.bottomZ - 0.2, sr.lowY, 5, false);
    }
  };

  for (const sr of STAIR_RAMPS) {
    if (sr.kind === 'stairs') {
      buildStairway(sr);
    } else {
      buildAdaRamp(sr);
    }
  }

  bakeGroupByMaterial(stairsBakedGroup, trackGeo);
  group.add(stairsBakedGroup);

  // ============================================================================
  // 4. REAL STREET — VISITOR DRIVE / JOAQUIN RD (STREET_BOUNDS: X:[-62,56], Z:[17,24], y=0)
  //    Asphalt drop-off drive, concrete curbs, 4 crisp zebra crosswalks,
  //    stainless protective bollards & iconic blue PASSENGER LOADING ZONE ONLY sign!
  // ============================================================================
  const streetBakedGroup = new THREE.Group();
  streetBakedGroup.name = 'visitor-drive-street-baked';

  const streetW = STREET_BOUNDS.maxX - STREET_BOUNDS.minX; // 118m
  const streetD = STREET_BOUNDS.maxZ - STREET_BOUNDS.minZ; // 7.0m
  const streetCX = (STREET_BOUNDS.minX + STREET_BOUNDS.maxX) * 0.5; // -3.0
  const streetCZ = (STREET_BOUNDS.minZ + STREET_BOUNDS.maxZ) * 0.5; // 20.5

  const streetAsphaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: streetAsphaltTex.map,
      roughnessMap: streetAsphaltTex.roughnessMap,
      bumpMap: streetAsphaltTex.bumpMap,
      bumpScale: 0.025,
      color: '#d4d8de',
      roughness: 0.88,
      metalness: 0.04,
    }),
  );

  // Continuous asphalt street roadbed
  const streetRoad = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(streetW, streetD)),
    streetAsphaltMat,
  );
  streetRoad.rotation.x = -Math.PI / 2;
  streetRoad.position.set(streetCX, 0.002, streetCZ);
  streetRoad.receiveShadow = true;
  group.add(streetRoad);

  // Concrete storm gutter aprons framing north & south edges of Visitor Drive
  for (const gz of [STREET_BOUNDS.minZ + 0.19, STREET_BOUNDS.maxZ - 0.19]) {
    const gutter = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(streetW, 0.36)), curbMat);
    gutter.rotation.x = -Math.PI / 2;
    gutter.position.set(streetCX, 0.004, gz);
    gutter.receiveShadow = true;
    streetBakedGroup.add(gutter);
  }

  // California white passenger-loading curb stripe fronting Google Store & 3 Giant Pinwheels (X:[-28.0,-13.0])
  const loadingStripe = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(15.0, 0.14)),
    stripeMat,
  );
  loadingStripe.rotation.x = -Math.PI / 2;
  loadingStripe.position.set(-20.5, 0.006, STREET_BOUNDS.minZ + 0.08);
  streetBakedGroup.add(loadingStripe);

  // Concrete south street curb (Z = 24.08) cleanly split around all 4 STREET_CROSSWALKS!
  const crosswalkCutouts: DoorwayOpening[] = STREET_CROSSWALKS.map((cw) => ({
    id: `curb-cut-${cw.id}`,
    label: cw.label,
    minSpan: cw.minX - 0.2,
    maxSpan: cw.maxX + 0.2,
    height: 0.2,
  }));
  const southStreetCurbSegs = splitWallSegments(-58.2, 54.0, crosswalkCutouts);
  for (const seg of southStreetCurbSegs) {
    const len = seg.end - seg.start;
    if (len < 0.2) continue;
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.13, 0.22)), curbMat);
    curb.position.set((seg.start + seg.end) * 0.5, 0.065, STREET_BOUNDS.maxZ + 0.11);
    curb.receiveShadow = true;
    streetBakedGroup.add(curb);
  }

  // Subtle dashed centerline along Visitor Drive (Z = 20.5, cleanly skipping all 4 zebra crosswalks!)
  for (let x = -56.5; x <= 53.0; x += 6.0) {
    const inCrosswalk = STREET_CROSSWALKS.some(
      (cw) => x + 1.4 >= cw.minX - 1.1 && x - 1.4 <= cw.maxX + 1.1,
    );
    if (inCrosswalk) continue;
    const dash = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.5, 0.14)), yellowStripeMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.006, streetCZ);
    streetBakedGroup.add(dash);
  }

  // 4 Crisp Painted White Continental Zebra Pedestrian Crosswalks (1:1 aligned to STREET_CROSSWALKS!)
  for (const cw of STREET_CROSSWALKS) {
    const cwW = cw.maxX - cw.minX;
    const stripeCount = Math.max(4, Math.floor((cwW - 0.4) / 0.96));
    const stepX = (cwW - 0.6) / Math.max(1, stripeCount - 1);
    for (let s = 0; s < stripeCount; s++) {
      const sx = cw.minX + 0.3 + s * stepX;
      const bar = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.48, 5.4)), stripeMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(sx, 0.007, streetCZ);
      bar.receiveShadow = true;
      streetBakedGroup.add(bar);
    }

    // Subtle white driver stop-bar lines flanking each crosswalk
    for (const [stopX, stopZ] of [
      [cw.minX - 1.05, streetCZ + 1.65],
      [cw.maxX + 1.05, streetCZ - 1.65],
    ] as const) {
      const stopBar = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.28, 2.7)), stripeMat);
      stopBar.rotation.x = -Math.PI / 2;
      stopBar.position.set(stopX, 0.007, stopZ);
      streetBakedGroup.add(stopBar);
    }

    // Accessible yellow truncated-dome tactile ramp apron on the South Art Plaza threshold
    const southPad = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(cwW - 0.4, 0.44)),
      tactileMat,
    );
    southPad.rotation.x = -Math.PI / 2;
    southPad.position.set((cw.minX + cw.maxX) * 0.5, 0.008, STREET_BOUNDS.maxZ + 0.24);
    southPad.receiveShadow = true;
    streetBakedGroup.add(southPad);
  }

  bakeGroupByMaterial(streetBakedGroup, trackGeo);
  group.add(streetBakedGroup);

  // 4B. Brushed Stainless-Steel Protective Street Bollards flanking every STAIR_RAMPS curb drop (1:1 synced!)
  const steelBollardCoords: Array<[number, number]> = STAIR_RAMPS.flatMap((sr): Array<[number, number]> => [
    [sr.minX - 0.28, 16.92],
    [sr.maxX + 0.28, 16.92],
  ]);

  const ssBollardBodyGeo = trackGeo(new THREE.CylinderGeometry(0.105, 0.11, 0.94, 16));
  const ssBollardCapGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.105, 0.035, 16));
  const ssBollardCollarGeo = trackGeo(new THREE.CylinderGeometry(0.125, 0.132, 0.04, 16));

  const ssBodyInst = new THREE.InstancedMesh(
    ssBollardBodyGeo,
    stainlessSteelMat,
    steelBollardCoords.length,
  );
  const ssCapInst = new THREE.InstancedMesh(
    ssBollardCapGeo,
    stainlessSteelMat,
    steelBollardCoords.length,
  );
  const ssCollarInst = new THREE.InstancedMesh(
    ssBollardCollarGeo,
    benchFrameMat,
    steelBollardCoords.length,
  );
  ssBodyInst.castShadow = true;
  ssBodyInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  steelBollardCoords.forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0.47, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ssBodyInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, 0.957, bz);
    dummy.updateMatrix();
    ssCapInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, 0.02, bz);
    dummy.updateMatrix();
    ssCollarInst.setMatrixAt(i, dummy.matrix);

    colliders.push({
      type: 'cylinder',
      id: `curb-steel-bollard-${i}`,
      x: bx,
      z: bz,
      radius: 0.14,
      minY: 0,
      maxY: 1.0,
      tag: 'curb-bollard',
    });
  });
  ssBodyInst.instanceMatrix.needsUpdate = true;
  ssCapInst.instanceMatrix.needsUpdate = true;
  ssCollarInst.instanceMatrix.needsUpdate = true;
  group.add(ssBodyInst, ssCapInst, ssCollarInst);

  // 4C. Iconic Blue "PASSENGER LOADING ZONE ONLY" ADA Street Sign right beside stairs-store-center & Pinwheels
  const loadingSignPos: Vec3Tuple = [-26.8, 0, 16.92];
  const loadingSignGroup = new THREE.Group();
  loadingSignGroup.name = 'passenger-loading-zone-sign';
  loadingSignGroup.position.set(loadingSignPos[0], loadingSignPos[1], loadingSignPos[2]);

  const galvanizedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#a3acb5',
      metalness: 0.78,
      roughness: 0.34,
    }),
  );
  const signPost = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 2.58, 0.055)),
    galvanizedMat,
  );
  signPost.position.y = 1.29;
  signPost.castShadow = true;
  loadingSignGroup.add(signPost);

  const signPlateBacking = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.50, 0.74, 0.016)),
    galvanizedMat,
  );
  signPlateBacking.position.set(0, 2.22, 0.036);
  signPlateBacking.castShadow = true;
  loadingSignGroup.add(signPlateBacking);

  const loadingSignFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: texFactory.createPassengerLoadingSignTexture(),
      roughness: 0.34,
      metalness: 0.18,
    }),
  );
  const signFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.48, 0.72)),
    loadingSignFaceMat,
  );
  signFace.position.set(0, 2.22, 0.046);
  loadingSignGroup.add(signFace);

  group.add(loadingSignGroup);

  colliders.push({
    type: 'cylinder',
    id: 'passenger-loading-sign-col',
    x: loadingSignPos[0],
    z: loadingSignPos[2],
    radius: 0.14,
    minY: 0,
    maxY: 2.6,
    tag: 'street-sign',
  });

  interactables.push({
    id: 'sign-passenger-loading-zone',
    kind: 'info-kiosk',
    label: 'Passenger Loading Zone',
    subtitle: 'Visitor Drive Drop-Off · Accessible Ramp West',
    promptText: 'Inspect Passenger Loading Zone Sign',
    zone: 'entrance',
    position: [loadingSignPos[0], 1.85, loadingSignPos[2]],
    mesh: loadingSignGroup,
    radius: 9.0,
    onInteract: () => {
      useWorldStore
        .getState()
        .showToast(
          'Passenger Loading Zone Only',
          'Accessible Visitor Drive curb drop-off right outside Google Store. Wide stairs lead up to the 3 Pinwheels; step-free ADA ramp is just west!',
        );
    },
  });

  // ============================================================================
  // 5. SOUTH OUTDOOR ART PLAZA PAVERS (ROOMS.plaza: X:[-48,48], Z:[24.5,56.5], y=0)
  //    + Lower West Arrival Forecourt & East Garden Apron (strictly outside terrace & street!)
  // ============================================================================
  const southPlazaShape = createRoundedRectShape(98.0, 32.2, 4.5);
  const southPlazaGeo = trackGeo(new THREE.ShapeGeometry(southPlazaShape, 16));
  const spAttr = southPlazaGeo.attributes.position;
  const spUv = southPlazaGeo.attributes.uv;
  for (let i = 0; i < spAttr.count; i++) {
    spUv.setXY(i, spAttr.getX(i) / 48, spAttr.getY(i) / 48);
  }
  southPlazaGeo.rotateX(-Math.PI / 2);
  const mainPlaza = new THREE.Mesh(southPlazaGeo, plazaMat);
  mainPlaza.position.set(0.0, 0.0, 40.6); // spans X:[-49,49], Z:[24.5, 56.7] cleanly south of Visitor Drive!
  mainPlaza.receiveShadow = true;
  group.add(mainPlaza);

  // Lower West Arrival Forecourt (X:[-58.5,-52.2], Z:[-20, 16.8], y=0) — connects Shoreline Bikeway, ADA Bay, GBike Dock & ADA Ramp!
  const westCourtGeo = trackGeo(new THREE.PlaneGeometry(6.6, 36.8));
  const wUv = westCourtGeo.attributes.uv;
  for (let i = 0; i < wUv.count; i++) {
    wUv.setXY(i, wUv.getX(i) * (6.6 / 48), wUv.getY(i) * (36.8 / 48));
  }
  westCourtGeo.rotateX(-Math.PI / 2);
  const westCourt = new THREE.Mesh(westCourtGeo, plazaMat);
  westCourt.position.set(-55.4, 0.0, -1.6);
  westCourt.receiveShadow = true;
  group.add(westCourt);

  // Lower East Garden Apron (X:[46.2, 51.6], Z:[-20, 16.8], y=0) — cleanly east of elevated East Terrace wall
  const eastCourtGeo = trackGeo(new THREE.PlaneGeometry(5.6, 36.8));
  const eUv = eastCourtGeo.attributes.uv;
  for (let i = 0; i < eUv.count; i++) {
    eUv.setXY(i, eUv.getX(i) * (5.6 / 48), eUv.getY(i) * (36.8 / 48));
  }
  eastCourtGeo.rotateX(-Math.PI / 2);
  const eastCourt = new THREE.Mesh(eastCourtGeo, plazaMat);
  eastCourt.position.set(48.9, 0.0, -1.6);
  eastCourt.receiveShadow = true;
  group.add(eastCourt);

  // Photo-accurate Hexagonal Concrete Paver Medallion + Circular Brushed-Concrete Pad beneath *The Orb* ([2, 0, 36])
  const orbHexMedallion = new THREE.Mesh(
    trackGeo(createWorldUVCircleGeometry(10.1, 64, 3.6)),
    hexPaverMat,
  );
  orbHexMedallion.rotation.x = -Math.PI / 2;
  orbHexMedallion.position.set(
    SITE_ANCHORS.artOrb.position[0],
    0.004,
    SITE_ANCHORS.artOrb.position[2],
  );
  orbHexMedallion.receiveShadow = true;
  group.add(orbHexMedallion);

  const orbHexBorder = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(10.06, 10.22, 64)),
    slateTrimMat,
  );
  orbHexBorder.rotation.x = -Math.PI / 2;
  orbHexBorder.position.set(
    SITE_ANCHORS.artOrb.position[0],
    0.0045,
    SITE_ANCHORS.artOrb.position[2],
  );
  orbHexBorder.receiveShadow = true;
  group.add(orbHexBorder);

  // Flush circular brushed-concrete pedestal pad (r = 6.2m) directly beneath *The Orb* (Photo 7!)
  const orbPadInner = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(6.2, 64)),
    orbConcretePadMat,
  );
  orbPadInner.rotation.x = -Math.PI / 2;
  orbPadInner.position.set(
    SITE_ANCHORS.artOrb.position[0],
    0.006,
    SITE_ANCHORS.artOrb.position[2],
  );
  orbPadInner.receiveShadow = true;
  group.add(orbPadInner);

  const orbPadOuter = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(6.16, 6.27, 64)),
    orbPadSeamMat,
  );
  orbPadOuter.rotation.x = -Math.PI / 2;
  orbPadOuter.position.set(
    SITE_ANCHORS.artOrb.position[0],
    0.007,
    SITE_ANCHORS.artOrb.position[2],
  );
  orbPadOuter.receiveShadow = true;
  group.add(orbPadOuter);

  // Photo-accurate Hexagonal Concrete Paver Medallion beneath *Go* ([34, 0, 29.5], Photos 5 & 6!)
  // Sized at r = 4.65m so it generously frames Go's curved concrete curb & walk-in polka-dot shadows
  // while staying cleanly clear of Visitor Drive's south curb (Z = 24.08)!
  const goHexMedallion = new THREE.Mesh(
    trackGeo(createWorldUVCircleGeometry(4.65, 64, 3.6)),
    hexPaverMat,
  );
  goHexMedallion.rotation.x = -Math.PI / 2;
  goHexMedallion.position.set(
    SITE_ANCHORS.artGo.position[0],
    0.004,
    SITE_ANCHORS.artGo.position[2],
  );
  goHexMedallion.receiveShadow = true;
  group.add(goHexMedallion);

  const goHexBorder = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(4.61, 4.74, 64)),
    slateTrimMat,
  );
  goHexBorder.rotation.x = -Math.PI / 2;
  goHexBorder.position.set(
    SITE_ANCHORS.artGo.position[0],
    0.0045,
    SITE_ANCHORS.artGo.position[2],
  );
  goHexBorder.receiveShadow = true;
  group.add(goHexBorder);

  // Medallion rings under Halo, Curious, Rockspinner, and Quantum Meditation II (updated v3 SITE_ANCHORS!)
  const artMedallions: Array<{ pos: Vec3Tuple; r: number }> = [
    { pos: SITE_ANCHORS.artHalo.position, r: 4.5 },
    { pos: SITE_ANCHORS.artCurious.position, r: 3.4 },
    { pos: SITE_ANCHORS.artRockspinner.position, r: 3.1 },
    { pos: SITE_ANCHORS.artQuantum.position, r: 3.0 },
  ];
  for (const med of artMedallions) {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(med.r - 0.18, med.r, 48)),
      slateTrimMat,
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(med.pos[0], 0.005, med.pos[2]);
    ring.receiveShadow = true;
    group.add(ring);
  }

  // Optical vanishing-axis brushed steel inlaid line leading straight to Quantum Meditation II ([16, 0, 48])
  const axisLine = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.14, 9.6)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#9aa4b0',
        metalness: 0.72,
        roughness: 0.35,
      }),
    ),
  );
  axisLine.rotation.x = -Math.PI / 2;
  axisLine.position.set(
    SITE_ANCHORS.artQuantum.position[0],
    0.006,
    SITE_ANCHORS.artQuantum.position[2] - 6.0,
  );
  axisLine.receiveShadow = true;
  group.add(axisLine);

  // ============================================================================
  // 6. SWEEPING CURVILINEAR PEDESTRIAN PATHWAYS (CLEANLY CLEAR OF STREET & TERRACE)
  // ============================================================================
  const dgTex = texFactory.createDecomposedGraniteTexture();
  const dgPathMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: dgTex,
      color: '#e5dac7',
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const concretePathMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: concreteTex.map,
      color: '#d5cec3',
      roughness: 0.86,
    }),
  );

  const pathSpecs: Array<{
    points: Array<[number, number]>;
    width: number;
    material: THREE.Material;
    y: number;
  }> = [
    // Shoreline Blvd -> Southwest Art Plaza past Curious & Rockspinner (strictly south of Visitor Drive!)
    {
      points: [
        [-58.5, 29.0],
        [-49.5, 29.5],
        [-40.0, 32.0],
        [-31.0, 36.0],
        [-18.0, 37.5],
      ],
      width: 3.8,
      material: concretePathMat,
      y: 0.005,
    },
    // Shoreline Blvd -> West Arrival Forecourt, GBike Corral & West ADA Ramp bottom
    {
      points: [
        [-58.5, 11.5],
        [-55.5, 12.2],
        [-53.2, 14.5],
        [-50.2, 16.9],
      ],
      width: 3.8,
      material: concretePathMat,
      y: 0.005,
    },
    // Charleston Rd Central Gateway (Z=57.8) -> South Art Plaza & The Orb
    {
      points: [
        [2, 57.8],
        [2, 52.0],
        [2, 46.5],
        [2, 42.5],
      ],
      width: 4.4,
      material: concretePathMat,
      y: 0.005,
    },
    // Charleston Rd West Park Path -> Rockspinner
    {
      points: [
        [-35, 57.8],
        [-36, 51.5],
        [-36, 46.2],
      ],
      width: 3.4,
      material: dgPathMat,
      y: 0.006,
    },
    // Charleston Rd Southeast Oak Garden Path -> Halo & South-East Loop (stops south of Visitor Drive!)
    {
      points: [
        [36, 57.8],
        [40, 53.5],
        [47, 48.0],
        [52, 38.0],
        [52, 27.5],
        [48.5, 25.4],
      ],
      width: 3.4,
      material: dgPathMat,
      y: 0.006,
    },
    // North-East Oak Garden Stroll north of Visitor Drive along East Terrace
    {
      points: [
        [49.2, 16.5],
        [50.2, 8.0],
        [49.5, -4.0],
      ],
      width: 3.0,
      material: dgPathMat,
      y: 0.006,
    },
    // Charleston Park South Stroll Loop (Z ≈ 65.5, cleanly south of Charleston Bikeway!)
    {
      points: [
        [-52, 65.5],
        [-24, 66.0],
        [4, 65.4],
        [32, 66.0],
        [56, 65.2],
      ],
      width: 2.8,
      material: dgPathMat,
      y: 0.004,
    },
  ];

  for (const ps of pathSpecs) {
    const geo = trackGeo(createRibbonPathGeometry(ps.points, ps.width, 32));
    const mesh = new THREE.Mesh(geo, ps.material);
    mesh.position.y = ps.y;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // ============================================================================
  // 7. SHORELINE BLVD (X≈-62) & CHARLESTON RD (Z≈60.5) BIKEWAYS + ADA BAY
  // ============================================================================
  const shorelineTex = texFactory.createBikewayTexture(1, 18);
  const shorelineMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: shorelineTex,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );
  const shorelineBikeway = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.8, 130)),
    shorelineMat,
  );
  shorelineBikeway.rotation.x = -Math.PI / 2;
  shorelineBikeway.position.set(-62, 0.003, 2);
  shorelineBikeway.receiveShadow = true;
  group.add(shorelineBikeway);

  // Charleston Rd Bikeway aligned to SITE_ANCHORS.charlestonBikePath (Z = 60.5, Z:[57.8, 63.2])
  // Keeps ROOMS.plaza (maxZ=56.5), gbikeDockSouth (Z=56.5) & sign-south-charleston (Z=55.2) 100% clear!
  const charlestonZ = 60.5;
  const charlestonTex = texFactory.createBikewayTexture(1, 20);
  const charlestonMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: charlestonTex,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );
  const charlestonBikeway = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.4, 150)),
    charlestonMat,
  );
  charlestonBikeway.rotation.x = -Math.PI / 2;
  charlestonBikeway.rotation.z = Math.PI / 2;
  charlestonBikeway.position.set(0, 0.004, charlestonZ);
  charlestonBikeway.receiveShadow = true;
  group.add(charlestonBikeway);

  // Green bikeway conflict boxes at Shoreline × Visitor Drive (-62, 20.5) & Shoreline × Charleston (-62, 60.5)
  const greenBoxMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2b9e5b',
      roughness: 0.82,
    }),
  );
  for (const [bx, bz, bw, bd] of [
    [-62, streetCZ, 7.0, 7.0],
    [-62, charlestonZ, 7.0, 5.8],
  ] as const) {
    const bikeBox = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(bw, bd)), greenBoxMat);
    bikeBox.rotation.x = -Math.PI / 2;
    bikeBox.position.set(bx, 0.006, bz);
    bikeBox.receiveShadow = true;
    group.add(bikeBox);
  }

  // Crosswalks across Charleston Rd at Central Gateway (X=2) & Shoreline (X=-56.2)
  for (const cx of [-56.2, 2.0]) {
    for (let s = -2; s <= 2; s++) {
      const bar = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.55, 4.2)), stripeMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(cx + s * 1.0, 0.008, charlestonZ);
      bar.receiveShadow = true;
      group.add(bar);
    }
  }

  // Concrete road curbs (with clean gaps at Visitor Drive Z:[16.8,24.2], ADA bay, crosswalks & pathways!)
  const roadCurbsGroup = new THREE.Group();
  const addCurbSegment = (x: number, z: number, lenX: number, lenZ: number) => {
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lenX, 0.13, lenZ)), curbMat);
    curb.position.set(x, 0.065, z);
    curb.receiveShadow = true;
    roadCurbsGroup.add(curb);
  };

  // Shoreline Blvd east edge curb (X = -58.5, open at ADA bay Z:[-10,2], West path Z:[9,14], Visitor Drive Z:[16.8,24.2], SW path Z:[26.5,31.5])
  addCurbSegment(-58.5, -34, 0.24, 46);
  addCurbSegment(-58.5, 5.5, 0.24, 6.5);
  addCurbSegment(-58.5, 15.4, 0.24, 2.6);
  addCurbSegment(-58.5, 25.3, 0.24, 2.2);
  addCurbSegment(-58.5, 44.5, 0.24, 26.0);
  // Shoreline Blvd west outer curb (open at Visitor Drive west connection Z:[16.8,24.2] & Charleston Z:[57.5,63.5])
  addCurbSegment(-65.5, -22, 0.24, 77);
  addCurbSegment(-65.5, 40.8, 0.24, 33.2);
  // Charleston Rd north edge curb (Z = 57.7, gaps at X=-35, X=2, X=36)
  addCurbSegment(-47.5, 57.7, 20, 0.24);
  addCurbSegment(-16.5, 57.7, 31, 0.24);
  addCurbSegment(19, 57.7, 28, 0.24);
  addCurbSegment(55, 57.7, 32, 0.24);
  // Charleston Rd south edge curb (Z = 63.3)
  addCurbSegment(5, 63.3, 126, 0.24);
  bakeGroupByMaterial(roadCurbsGroup, trackGeo);
  group.add(roadCurbsGroup);

  // ADA Passenger Drop-Off Bay right off Shoreline Blvd facing West Arrival Forecourt
  const adaTex = texFactory.createAdaBayTexture();
  const adaBay = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.6, 11.4)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: adaTex,
        roughness: 0.84,
      }),
    ),
  );
  adaBay.rotation.x = -Math.PI / 2;
  adaBay.position.set(-56.1, 0.006, -4.0);
  adaBay.receiveShadow = true;
  group.add(adaBay);

  const tactileStrip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.50, 10.6)), tactileMat);
  tactileStrip.rotation.x = -Math.PI / 2;
  tactileStrip.position.set(-53.55, 0.008, -4.0);
  tactileStrip.receiveShadow = true;
  group.add(tactileStrip);

  // ============================================================================
  // 8. SLEEK GBIKE DOCKING RACKS & PARKED COLORFUL GOOGLE BICYCLES
  // ============================================================================
  const rackSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#34383e',
      metalness: 0.72,
      roughness: 0.34,
    }),
  );

  const bikeMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const getSharedBikeMat = (hex: string, metalness: number, roughness: number) => {
    const key = `${hex}_${metalness}_${roughness}`;
    let m = bikeMatCache.get(key);
    if (!m) {
      m = trackMat(new THREE.MeshStandardMaterial({ color: hex, metalness, roughness }));
      bikeMatCache.set(key, m);
    }
    return m;
  };

  const buildBikeCorral = (
    corralId: string,
    label: string,
    origin: Vec3Tuple,
    rotationY: number,
    bikeCount: number,
    zone: LocationId,
  ) => {
    const corral = new THREE.Group();
    corral.position.set(origin[0], origin[1], origin[2]);
    corral.rotation.y = rotationY;

    const rackCount = bikeCount + 1;
    const spacing = 1.15;
    const totalLen = (rackCount - 1) * spacing + 1.4;

    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(totalLen, 0.04, 0.14)),
      rackSteelMat,
    );
    rail.position.set(0, 0.02, 0);
    rail.receiveShadow = true;
    corral.add(rail);

    const legGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.74, 10));
    const archGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.024, 8, 16, Math.PI));

    for (let i = 0; i < rackCount; i++) {
      const rx = -((rackCount - 1) * spacing) * 0.5 + i * spacing;
      const loopGroup = new THREE.Group();
      loopGroup.position.set(rx, 0, 0);
      loopGroup.rotation.y = Math.PI / 2;

      const legL = new THREE.Mesh(legGeo, rackSteelMat);
      legL.position.set(-0.28, 0.37, 0);
      loopGroup.add(legL);

      const legR = new THREE.Mesh(legGeo, rackSteelMat);
      legR.position.set(0.28, 0.37, 0);
      loopGroup.add(legR);

      const arch = new THREE.Mesh(archGeo, rackSteelMat);
      arch.position.set(0, 0.74, 0);
      loopGroup.add(arch);

      corral.add(loopGroup);
    }

    const gbikePalettes: Array<[string, string, string, string]> = [
      ['#FBBC05', '#4285F4', '#EA4335', '#34A853'],
      ['#4285F4', '#34A853', '#EA4335', '#FBBC05'],
      ['#FBBC05', '#34A853', '#EA4335', '#4285F4'],
      ['#34A853', '#FBBC05', '#EA4335', '#4285F4'],
      ['#EA4335', '#FBBC05', '#4285F4', '#34A853'],
    ];

    for (let i = 0; i < bikeCount; i++) {
      const [frameC, accentC, basketC, rimC] = gbikePalettes[i % gbikePalettes.length];
      const bike = buildSingleGBike(frameC, accentC, basketC, rimC, geometries, getSharedBikeMat);
      const bx = -((rackCount - 1) * spacing) * 0.5 + (i + 0.5) * spacing;
      bike.position.set(bx, 0, 0.14);
      bike.rotation.y = Math.PI * 0.5 + (i % 2 === 0 ? 0.08 : -0.07);
      corral.add(bike);
    }

    bakeGroupByMaterial(corral, trackGeo);
    group.add(corral);

    const halfX =
      Math.abs(Math.cos(rotationY)) * (totalLen * 0.52) + Math.abs(Math.sin(rotationY)) * 0.95;
    const halfZ =
      Math.abs(Math.sin(rotationY)) * (totalLen * 0.52) + Math.abs(Math.cos(rotationY)) * 0.95;
    colliders.push({
      type: 'aabb',
      id: `${corralId}-col`,
      minX: origin[0] - halfX,
      maxX: origin[0] + halfX,
      minY: origin[1],
      maxY: origin[1] + 1.2,
      minZ: origin[2] - halfZ,
      maxZ: origin[2] + halfZ,
      tag: 'gbike-rack',
    });

    interactables.push({
      id: corralId,
      kind: 'gbike',
      label,
      subtitle: 'Iconic four-color Mountain View campus bicycles',
      promptText: `Ring GBike Bell · ${label}`,
      zone,
      position: [origin[0], origin[1] + 0.85, origin[2]],
      mesh: corral,
      radius: 9,
      onInteract: () => {
        useWorldStore
          .getState()
          .showToast(
            'Bring-bring! Campus GBike',
            'Single-speed cruiser bikes connect Gradient Canopy, Shoreline Park & Googleplex.',
          );
      },
    });
  };

  buildBikeCorral(
    'gbike-dock-west',
    'Shoreline Blvd GBike Corral',
    SITE_ANCHORS.gbikeDockWest.position,
    Math.PI * 0.5,
    5,
    'entrance',
  );
  buildBikeCorral(
    'gbike-dock-south',
    'Charleston Park GBike Rack',
    SITE_ANCHORS.gbikeDockSouth.position,
    0,
    4,
    'gardens',
  );

  // ============================================================================
  // 9. PHOTO-ACCURATE ELEVATED TERRACE CURVED WOODEN BENCHES, STOREFRONT UMBRELLA
  //    BISTRO SET, SLATTED CEDAR PLANTER-BENCH & DARK-BRONZE PLANTERS
  //    (All verified clear of Office Vestibule, Google Store door, Pinwheels, mast-s2 & Café Deck!)
  // ============================================================================
  const addCurvedTerraceBench = (cfg: {
    id: string;
    label: string;
    zone: LocationId;
    pos: Vec3Tuple;
    rotY: number;
    lookAt: Vec3Tuple;
  }) => {
    const benchGroup = new THREE.Group();
    benchGroup.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    benchGroup.rotation.y = cfg.rotY;

    const arcRadius = 4.1;
    const arcSpan = 0.72; // ~3.0m graceful curved arc
    const slatCount = 22;
    const seatY = 0.45;

    // 22 radial warm cedar/teak wood slats along the curved arc (Photo 3!)
    const slatGeo = trackGeo(new THREE.BoxGeometry(0.088, 0.044, 0.58));
    for (let i = 0; i < slatCount; i++) {
      const u = i / (slatCount - 1) - 0.5;
      const ang = u * arcSpan;
      const sx = Math.sin(ang) * arcRadius;
      const sz = Math.cos(ang) * arcRadius - arcRadius;

      const slat = new THREE.Mesh(slatGeo, curvedBenchCedarMat);
      slat.position.set(sx, seatY - 0.022, sz);
      slat.rotation.y = ang;
      slat.castShadow = true;
      slat.receiveShadow = true;
      benchGroup.add(slat);
    }

    // Recessed dark-steel curved structural under-frame connecting slats to blade legs
    const spineSegs = 10;
    for (let i = 0; i < spineSegs; i++) {
      const a0 = (i / spineSegs - 0.5) * (arcSpan * 0.92);
      const a1 = ((i + 1) / spineSegs - 0.5) * (arcSpan * 0.92);
      const am = (a0 + a1) * 0.5;
      const chord = 2 * arcRadius * Math.sin((a1 - a0) * 0.5) + 0.02;
      const bar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(chord, 0.055, 0.32)),
        benchFrameMat,
      );
      bar.position.set(Math.sin(am) * arcRadius, seatY - 0.072, Math.cos(am) * arcRadius - arcRadius);
      bar.rotation.y = am;
      benchGroup.add(bar);
    }

    // 2 sculpted angled brushed-stainless-steel pedestal blade legs bolted to concrete (Photo 3!)
    for (const endFrac of [-0.34, 0.34]) {
      const ang = endFrac * arcSpan;
      const lx = Math.sin(ang) * arcRadius;
      const lz = Math.cos(ang) * arcRadius - arcRadius;

      const legHolder = new THREE.Group();
      legHolder.position.set(lx, 0, lz);
      legHolder.rotation.y = ang;

      const blade = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.055, 0.42, 0.44)),
        stainlessSteelMat,
      );
      blade.position.set(0, 0.21, 0);
      blade.rotation.z = endFrac > 0 ? 0.14 : -0.14;
      blade.castShadow = true;
      legHolder.add(blade);

      const footPlate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.16, 0.022, 0.48)),
        stainlessSteelMat,
      );
      footPlate.position.set(endFrac > 0 ? 0.03 : -0.03, 0.011, 0);
      legHolder.add(footPlate);

      benchGroup.add(legHolder);
    }

    bakeGroupByMaterial(benchGroup, trackGeo);
    group.add(benchGroup);

    const forwardX = Math.sin(cfg.rotY);
    const forwardZ = Math.cos(cfg.rotY);
    const seatPos: Vec3Tuple = [
      cfg.pos[0] + forwardX * 0.05,
      cfg.pos[1],
      cfg.pos[2] + forwardZ * 0.05,
    ];
    const standPos: Vec3Tuple = [
      cfg.pos[0] + forwardX * 1.15,
      cfg.pos[1],
      cfg.pos[2] + forwardZ * 1.15,
    ];

    const halfX = Math.abs(Math.cos(cfg.rotY)) * 1.52 + Math.abs(Math.sin(cfg.rotY)) * 0.48;
    const halfZ = Math.abs(Math.sin(cfg.rotY)) * 1.52 + Math.abs(Math.cos(cfg.rotY)) * 0.48;
    colliders.push({
      type: 'aabb',
      id: `${cfg.id}-col`,
      minX: cfg.pos[0] - halfX,
      maxX: cfg.pos[0] + halfX,
      minY: cfg.pos[1],
      maxY: cfg.pos[1] + 0.56,
      minZ: cfg.pos[2] - halfZ,
      maxZ: cfg.pos[2] + halfZ,
      tag: 'bench',
    });

    seats.push({
      id: cfg.id,
      label: cfg.label,
      zone: cfg.zone,
      position: seatPos,
      lookAt: cfg.lookAt,
      standPosition: standPos,
      seatHeight: 0.45,
    });

    interactables.push({
      id: `interact-${cfg.id}`,
      kind: 'seat',
      label: cfg.label,
      promptText: `Sit at ${cfg.label}`,
      zone: cfg.zone,
      position: [seatPos[0], cfg.pos[1] + 0.45, seatPos[2]],
      mesh: benchGroup,
      radius: 8.5,
      seatId: cfg.id,
    });
  };

  // 4 Photo-Accurate Curved Warm-Slatted Wooden Benches along the Elevated Concrete Promenade (y = TERRACE_Y = 0.96)
  addCurvedTerraceBench({
    id: 'seat-arrival-court',
    label: 'Google Store West Promenade Bench',
    zone: 'entrance',
    pos: [-30.4, TERRACE_Y, 8.0],
    rotY: 0.14,
    lookAt: [-22, 4.2, 14.2],
  });
  addCurvedTerraceBench({
    id: 'seat-terrace-store-east',
    label: 'Google Store & Café Overlook Bench',
    zone: 'entrance',
    pos: [-13.0, TERRACE_Y, 12.6],
    rotY: 0.08,
    lookAt: [2, 4.0, 36],
  });
  addCurvedTerraceBench({
    id: 'seat-terrace-cafe-east',
    label: 'Café East Promenade Curved Bench',
    zone: 'huddle',
    pos: [24.8, TERRACE_Y, 7.2],
    rotY: -0.22,
    lookAt: [34, 2.2, 29.5],
  });
  addCurvedTerraceBench({
    id: 'seat-terrace-huddle-east',
    label: 'The Huddle Overlook Curved Bench',
    zone: 'huddle',
    pos: [38.5, TERRACE_Y, 9.4],
    rotY: -0.35,
    lookAt: [38, 3.0, 47],
  });

  // 9B. Photo-Accurate Google Storefront Outdoor Umbrella Bistro Set & Low Slatted Cedar Grass-Trough Bench
  //     (Matches bottom-right foreground of media_1796808359789_519ea077.jpg; cleanly clear of
  //      door-store-south X:[-25.5,-19.5], mast-s2 (-9.8,11), egg-noogler-beanie (-10.2,7.6) & Café Deck X>=-8!)
  const storefrontVignetteGroup = new THREE.Group();
  storefrontVignetteGroup.name = 'google-storefront-terrace-vignette';

  const umbrellaCanvasMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f2efe7',
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );
  const bistroTableTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d8dcdf',
      roughness: 0.62,
      metalness: 0.06,
    }),
  );
  const terracottaCushionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#c88b76',
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
  const darkCedarSlatMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: deckTex.map,
      roughnessMap: deckTex.roughnessMap,
      color: '#734729',
      roughness: 0.62,
      metalness: 0.04,
    }),
  );

  // Cream Wooden-Ribbed Market Umbrella + Round Light-Grey Bistro Table + 2 Terracotta Outdoor Chairs at [-14.2, TERRACE_Y, 7.8]
  const bistroOrigin: Vec3Tuple = [-14.2, TERRACE_Y, 7.8];
  const bistroGroup = new THREE.Group();
  bistroGroup.position.set(bistroOrigin[0], bistroOrigin[1], bistroOrigin[2]);

  // Weighted charcoal base & slender pedestal + pale-grey round bistro tabletop
  const basePlate = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.30, 0.32, 0.045, 22)),
    benchFrameMat,
  );
  basePlate.position.y = 0.0225;
  basePlate.receiveShadow = true;
  bistroGroup.add(basePlate);

  const tableStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.052, 0.71, 14)),
    benchFrameMat,
  );
  tableStem.position.y = 0.375;
  tableStem.castShadow = true;
  bistroGroup.add(tableStem);

  const tableTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 0.036, 28)),
    bistroTableTopMat,
  );
  tableTop.position.y = 0.74;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  bistroGroup.add(tableTop);

  // Warm cedar umbrella pole + visible timber ribs underneath the octagonal cream market canopy
  const umbrellaPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.026, 0.028, 1.96, 12)),
    curvedBenchCedarMat,
  );
  umbrellaPole.position.y = 1.72;
  umbrellaPole.castShadow = true;
  bistroGroup.add(umbrellaPole);

  const ribHub = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.065, 14)),
    stainlessSteelMat,
  );
  ribHub.position.y = 2.18;
  bistroGroup.add(ribHub);

  const canopyR = 1.62;
  const canopyBaseY = 2.38;
  const canopyPeakY = 2.74;
  const umbrellaCanopy = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(canopyR, canopyPeakY - canopyBaseY, 8, 1, true)),
    umbrellaCanvasMat,
  );
  umbrellaCanopy.position.y = (canopyBaseY + canopyPeakY) * 0.5;
  umbrellaCanopy.castShadow = true;
  umbrellaCanopy.receiveShadow = true;
  bistroGroup.add(umbrellaCanopy);

  const umbrellaVentCap = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.42, 0.14, 8)),
    umbrellaCanvasMat,
  );
  umbrellaVentCap.position.y = canopyPeakY + 0.03;
  umbrellaVentCap.castShadow = true;
  bistroGroup.add(umbrellaVentCap);

  // 8 exposed warm-cedar radial umbrella ribs & lower diagonal struts aligned 1:1 to ConeGeometry's 8 seams!
  for (let r = 0; r < 8; r++) {
    const ang = (r / 8) * Math.PI * 2;
    const tip = new THREE.Vector3(
      Math.sin(ang) * (canopyR - 0.03),
      canopyBaseY - 0.015,
      Math.cos(ang) * (canopyR - 0.03),
    );
    const apex = new THREE.Vector3(0, canopyPeakY - 0.03, 0);
    const midRib = apex.clone().lerp(tip, 0.52);
    const runner = new THREE.Vector3(0, 2.18, 0);
    addCylinderBetween(bistroGroup, apex, tip, 0.015, curvedBenchCedarMat, trackGeo, 6);
    addCylinderBetween(bistroGroup, runner, midRib, 0.013, curvedBenchCedarMat, trackGeo, 6);
  }

  // 2 Modern Terracotta-Cushioned Outdoor Chairs flanking the bistro table
  for (const side of [-1, 1] as const) {
    const chair = new THREE.Group();
    chair.position.set(side * 0.88, 0, 0);
    chair.rotation.y = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;

    // Slim matte-charcoal tubular legs & frame
    for (const [lx, lz] of [
      [-0.22, -0.22],
      [0.22, -0.22],
      [-0.22, 0.22],
      [0.22, 0.22],
    ] as const) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 8)), benchFrameMat);
      leg.position.set(lx, 0.22, lz);
      leg.castShadow = true;
      chair.add(leg);
    }
    for (const sx of [-0.22, 0.22]) {
      const backPost = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.38, 8)),
        benchFrameMat,
      );
      backPost.position.set(sx, 0.62, -0.23);
      backPost.rotation.x = -0.14;
      chair.add(backPost);
    }
    const seatFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.03, 0.46)), benchFrameMat);
    seatFrame.position.set(0, 0.43, 0);
    chair.add(seatFrame);

    // Tailored terracotta-blush seat cushion + signature cylindrical bolster backrest!
    const seatCushion = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.45, 0.07, 0.43)),
      terracottaCushionMat,
    );
    seatCushion.position.set(0, 0.48, 0.01);
    seatCushion.castShadow = true;
    seatCushion.receiveShadow = true;
    chair.add(seatCushion);

    const bolster = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.46, 14)),
      terracottaCushionMat,
    );
    bolster.rotation.z = Math.PI * 0.5;
    bolster.position.set(0, 0.72, -0.23);
    bolster.castShadow = true;
    chair.add(bolster);

    bistroGroup.add(chair);
  }

  storefrontVignetteGroup.add(bistroGroup);

  colliders.push({
    type: 'cylinder',
    id: 'storefront-bistro-table-col',
    x: bistroOrigin[0],
    z: bistroOrigin[2],
    radius: 0.92,
    minY: TERRACE_Y,
    maxY: TERRACE_Y + 2.8,
    tag: 'table',
  });
  seats.push({
    id: 'seat-storefront-bistro',
    label: 'Google Storefront Umbrella Table',
    zone: 'entrance',
    position: [bistroOrigin[0] - 0.88, TERRACE_Y, bistroOrigin[2]],
    lookAt: [-22, TERRACE_Y + 1.6, 8.0],
    standPosition: [bistroOrigin[0] - 1.55, TERRACE_Y, bistroOrigin[2] + 0.6],
    seatHeight: 0.48,
  });
  const bistroHitPad = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 0.85, 12)),
    trackMat(new THREE.MeshBasicMaterial({ visible: false })),
  );
  bistroHitPad.position.set(bistroOrigin[0], TERRACE_Y + 0.45, bistroOrigin[2]);
  group.add(bistroHitPad);
  interactables.push({
    id: 'interact-seat-storefront-bistro',
    kind: 'seat',
    label: 'Google Storefront Umbrella Table',
    promptText: 'Sit at Google Storefront Umbrella Table',
    zone: 'entrance',
    position: [bistroOrigin[0] - 0.88, TERRACE_Y + 0.52, bistroOrigin[2]],
    mesh: bistroHitPad,
    radius: 8.5,
    seatId: 'seat-storefront-bistro',
  });

  // Low Slatted Dark-Cedar Planter-Screen Bench with Ornamental Green Grasses at [-15.4, TERRACE_Y, 10.5]
  const cedarScreenPos: Vec3Tuple = [-15.4, TERRACE_Y, 10.5];
  const cedarScreenRotY = 0.08;
  const cedarScreen = new THREE.Group();
  cedarScreen.position.set(cedarScreenPos[0], cedarScreenPos[1], cedarScreenPos[2]);
  cedarScreen.rotation.y = cedarScreenRotY;

  const screenW = 2.8;
  // Recessed dark steel plinth & bench sub-structure
  const screenPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(screenW, 0.36, 0.48)),
    benchFrameMat,
  );
  screenPlinth.position.set(0, 0.18, 0);
  screenPlinth.castShadow = true;
  screenPlinth.receiveShadow = true;
  cedarScreen.add(screenPlinth);

  // Horizontal slatted cedar seating ledge facing north (-Z toward Google Store & umbrella table)
  for (let s = 0; s < 4; s++) {
    const slat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(screenW - 0.08, 0.04, 0.095)),
      darkCedarSlatMat,
    );
    slat.position.set(0, 0.43, -0.24 + s * 0.11);
    slat.castShadow = true;
    slat.receiveShadow = true;
    cedarScreen.add(slat);
  }

  // Signature low vertical dark-cedar wood slat screen backing (+Z edge, matching photo foreground!)
  const vertSlatCount = 26;
  const vertSlatGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.72, 0.045));
  for (let i = 0; i < vertSlatCount; i++) {
    const sx = -screenW * 0.48 + (i / (vertSlatCount - 1)) * (screenW * 0.96);
    const vSlat = new THREE.Mesh(vertSlatGeo, darkCedarSlatMat);
    vSlat.position.set(sx, 0.38, 0.24);
    vSlat.castShadow = true;
    vSlat.receiveShadow = true;
    cedarScreen.add(vSlat);
  }
  const topCapRail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(screenW + 0.04, 0.045, 0.09)),
    darkCedarSlatMat,
  );
  topCapRail.position.set(0, 0.74, 0.24);
  topCapRail.castShadow = true;
  cedarScreen.add(topCapRail);

  // Narrow integrated front planting strip with dark mulch & fine arching green ornamental grass tufts
  const grassStripBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(screenW - 0.08, 0.18, 0.24)),
    darkBronzePlanterMat,
  );
  grassStripBox.position.set(0, 0.09, 0.38);
  cedarScreen.add(grassStripBox);
  const grassSoil = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(screenW - 0.14, 0.04, 0.18)),
    soilMat,
  );
  grassSoil.position.set(0, 0.18, 0.38);
  cedarScreen.add(grassSoil);

  const grassBladeGeo = trackGeo(new THREE.ConeGeometry(0.024, 0.44, 3));
  for (let g = 0; g < 28; g++) {
    const gx = -screenW * 0.44 + (g / 27) * (screenW * 0.88);
    const blade = new THREE.Mesh(
      grassBladeGeo,
      g % 3 === 0 ? oliveHighlightMat : g % 2 === 0 ? oliveFoliageMat : oliveDeepMat,
    );
    blade.position.set(gx, 0.34 + (g % 3) * 0.03, 0.38 + ((g % 3) - 1) * 0.04);
    blade.rotation.set(0.22 + (g % 4) * 0.09, (g * 0.7) % Math.PI, ((g % 5) - 2) * 0.14);
    cedarScreen.add(blade);
  }

  storefrontVignetteGroup.add(cedarScreen);

  bakeGroupByMaterial(storefrontVignetteGroup, trackGeo);
  group.add(storefrontVignetteGroup);

  colliders.push({
    type: 'aabb',
    id: 'seat-storefront-cedar-bench-col',
    minX: cedarScreenPos[0] - 1.46,
    maxX: cedarScreenPos[0] + 1.46,
    minY: TERRACE_Y,
    maxY: TERRACE_Y + 0.82,
    minZ: cedarScreenPos[2] - 0.38,
    maxZ: cedarScreenPos[2] + 0.56,
    tag: 'bench',
  });
  seats.push({
    id: 'seat-storefront-cedar-bench',
    label: 'Google Store Slatted Cedar Bench',
    zone: 'entrance',
    position: [cedarScreenPos[0], TERRACE_Y, cedarScreenPos[2] - 0.14],
    lookAt: [-22, TERRACE_Y + 1.8, 4.0],
    standPosition: [cedarScreenPos[0], TERRACE_Y, cedarScreenPos[2] - 1.05],
    seatHeight: 0.45,
  });
  const cedarBenchHit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(screenW, 0.76, 0.86)),
    trackMat(new THREE.MeshBasicMaterial({ visible: false })),
  );
  cedarBenchHit.position.set(cedarScreenPos[0], TERRACE_Y + 0.38, cedarScreenPos[2] + 0.05);
  cedarBenchHit.rotation.y = cedarScreenRotY;
  group.add(cedarBenchHit);
  interactables.push({
    id: 'interact-seat-storefront-cedar-bench',
    kind: 'seat',
    label: 'Google Store Slatted Cedar Bench',
    promptText: 'Sit at Google Store Slatted Cedar Bench',
    zone: 'entrance',
    position: [cedarScreenPos[0], TERRACE_Y + 0.46, cedarScreenPos[2] - 0.14],
    mesh: cedarBenchHit,
    radius: 8.5,
    seatId: 'seat-storefront-cedar-bench',
  });

  // Tall Matte Dark-Bronze Cylindrical Planters on the Elevated Terrace (Photos 2 & 3!)
  // Verified 100% clear of OFFICE_VESTIBULE_BOUNDS, Café Deck (X>=-8), PINWHEEL_ANCHORS, mast-s2,
  // door-store-south, STAIR_RAMPS, Easter eggs, security guards & curved hex paver walkway!
  const bronzePlantersGroup = new THREE.Group();
  bronzePlantersGroup.name = 'terrace-dark-bronze-planters';

  const bronzePlanterCoords: Array<{ x: number; z: number; h: number; r: number }> = [
    // South parapet framing Office Entrance & Google Store stairs (south of curved hex walkway)
    { x: -46.8, z: 13.3, h: 0.96, r: 0.42 },
    { x: -38.4, z: 13.4, h: 0.96, r: 0.42 },
    { x: -35.6, z: 13.4, h: 0.94, r: 0.41 },
    // Flanking Google Store glass facade & door-store-south (X:[-25.5,-19.5]) cleanly outside vestibule
    { x: -33.2, z: 6.2, h: 0.94, r: 0.42 },
    { x: -27.2, z: 5.8, h: 0.92, r: 0.40 },
    { x: -18.2, z: 5.8, h: 0.92, r: 0.40 },
    // Flanking Google Store / Café Deck west transition (clear of egg-noogler-beanie & mast-s2)
    { x: -9.4, z: 5.6, h: 0.95, r: 0.41 },
    { x: -9.8, z: 13.5, h: 0.98, r: 0.43 },
    // Outside Café East & The Huddle promenade (Photos 2 & 3!)
    { x: 22.8, z: 5.6, h: 0.95, r: 0.41 },
    { x: 24.4, z: 13.4, h: 0.98, r: 0.43 },
    { x: 35.2, z: 13.4, h: 0.98, r: 0.43 },
    { x: 41.2, z: 6.2, h: 0.92, r: 0.40 },
  ];

  bronzePlanterCoords.forEach((p, idx) => {
    const pHolder = new THREE.Group();
    pHolder.position.set(p.x, TERRACE_Y, p.z);

    // Recessed shadow toe-kick base
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(p.r * 0.92, p.r * 0.92, 0.04, 22)),
      benchFrameMat,
    );
    base.position.y = 0.02;
    pHolder.add(base);

    // Tall matte dark-bronze metal cylinder body
    const pot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(p.r, p.r * 0.96, p.h, 24)),
      darkBronzePlanterMat,
    );
    pot.position.y = 0.04 + p.h * 0.5;
    pot.castShadow = true;
    pot.receiveShadow = true;
    pHolder.add(pot);

    // Crisp rolled dark-bronze upper rim
    const rim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(p.r, 0.022, 8, 24)),
      darkBronzePlanterMat,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.04 + p.h;
    pHolder.add(rim);

    // Dark soil bed near top
    const soilDisc = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(p.r * 0.95, 18)),
      soilMat,
    );
    soilDisc.rotation.x = -Math.PI / 2;
    soilDisc.position.y = 0.04 + p.h - 0.03;
    pHolder.add(soilDisc);

    // Dense, compact, multi-layered Mediterranean rosemary & California olive foliage clusters (Photos 2 & 3!)
    const rimTopY = 0.04 + p.h;
    const foliageMats = [oliveDeepMat, oliveFoliageMat, oliveHighlightMat];

    // Inner shaded woody core & dark-olive basal bed tucked inside the bronze rim
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2 + idx * 0.61;
      const stem = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.012, 0.020, 0.19, 5)),
        woodyStemMat,
      );
      stem.position.set(Math.cos(a) * p.r * 0.28, rimTopY + 0.06, Math.sin(a) * p.r * 0.28);
      stem.rotation.z = -Math.cos(a) * 0.32;
      stem.rotation.x = Math.sin(a) * 0.32;
      pHolder.add(stem);
    }

    // 22 varied, compact foliage clusters hugging and gently spilling over the dark-bronze rim
    const sprigGeo = trackGeo(new THREE.DodecahedronGeometry(1.0, 0));
    const shootGeo = trackGeo(new THREE.ConeGeometry(0.036, 0.16, 4));
    for (let k = 0; k < 22; k++) {
      const seed = idx * 31 + k * 13;
      const fracA = ((k * 0.618034) % 1) * Math.PI * 2 + idx * 0.45;
      const ringT = k < 6 ? 0.18 + (k % 3) * 0.09 : k < 15 ? 0.48 + (k % 4) * 0.08 : 0.78 + (k % 3) * 0.07;
      const radDist = p.r * ringT;
      const liftY =
        k < 6
          ? 0.14 + (k % 3) * 0.045
          : k < 15
            ? 0.09 + (k % 4) * 0.035
            : 0.02 + (k % 3) * 0.028;
      const clusterR = p.r * (k < 6 ? 0.24 : k < 15 ? 0.22 : 0.19) * (0.85 + ((seed % 7) / 20));
      const mat = foliageMats[(k + idx) % foliageMats.length];

      const tuft = new THREE.Mesh(sprigGeo, mat);
      tuft.scale.set(
        clusterR * (0.95 + ((seed % 5) * 0.08)),
        clusterR * (0.68 + ((seed % 3) * 0.12)),
        clusterR * (0.90 + (((seed + 2) % 5) * 0.08)),
      );
      tuft.position.set(
        Math.cos(fracA) * radDist,
        rimTopY + liftY,
        Math.sin(fracA) * radDist,
      );
      tuft.rotation.set(
        ((seed % 9) - 4) * 0.12,
        fracA,
        (((seed + 3) % 9) - 4) * 0.12,
      );
      tuft.castShadow = k < 10;
      pHolder.add(tuft);

      // Subtle rosemary/olive upright leafy shoots breaking up the silhouette naturally
      if (k % 2 === 0) {
        const shoot = new THREE.Mesh(shootGeo, k % 4 === 0 ? oliveHighlightMat : oliveFoliageMat);
        shoot.position.set(
          Math.cos(fracA + 0.15) * radDist * 0.92,
          rimTopY + liftY + clusterR * 0.72,
          Math.sin(fracA + 0.15) * radDist * 0.92,
        );
        shoot.rotation.set(
          Math.sin(fracA) * 0.42,
          fracA,
          -Math.cos(fracA) * 0.42,
        );
        pHolder.add(shoot);
      }
    }

    bronzePlantersGroup.add(pHolder);

    colliders.push({
      type: 'cylinder',
      id: `terrace-bronze-planter-${idx}`,
      x: p.x,
      z: p.z,
      radius: p.r + 0.06,
      minY: TERRACE_Y,
      maxY: TERRACE_Y + p.h + 0.45,
      tag: 'planter',
    });
  });

  bakeGroupByMaterial(bronzePlantersGroup, trackGeo);
  group.add(bronzePlantersGroup);

  // ============================================================================
  // 10. SOUTH ART PLAZA PLANTER BENCHES, LOUNGE BENCHES & AMPHITHEATER STEPS
  //     (All cleanly repositioned south of Visitor Drive at Z >= 29, y = 0!)
  // ============================================================================
  const addPlanterBench = (cfg: {
    id: string;
    label: string;
    zone: LocationId;
    pos: Vec3Tuple;
    rotY: number;
    lookAt: Vec3Tuple;
    width?: number;
  }) => {
    const w = cfg.width ?? 3.6;
    const benchGroup = new THREE.Group();
    benchGroup.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    benchGroup.rotation.y = cfg.rotY;

    const baseShape = createRoundedRectShape(w, 1.38, 0.38);
    const baseGeo = trackGeo(
      new THREE.ExtrudeGeometry(baseShape, {
        depth: 0.42,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
      }),
    );
    baseGeo.rotateX(-Math.PI / 2);
    const baseMesh = new THREE.Mesh(baseGeo, precastMat);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    benchGroup.add(baseMesh);

    for (let s = 0; s < 5; s++) {
      const slat = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.28, 0.045, 0.11)),
        benchTeakMat,
      );
      slat.position.set(0, 0.47, 0.10 + s * 0.13);
      slat.castShadow = true;
      slat.receiveShadow = true;
      benchGroup.add(slat);
    }

    const planterRim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w - 0.24, 0.26, 0.56)),
      precastMat,
    );
    planterRim.position.set(0, 0.56, -0.34);
    planterRim.castShadow = true;
    planterRim.receiveShadow = true;
    benchGroup.add(planterRim);

    const soil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.38, 0.06, 0.42)), soilMat);
    soil.position.set(0, 0.67, -0.34);
    benchGroup.add(soil);

    const tufts = Math.max(3, Math.floor(w * 1.1));
    for (let t = 0; t < tufts; t++) {
      const tx = -w * 0.34 + (t / Math.max(1, tufts - 1)) * (w * 0.68);
      const bush = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.24 + (t % 2) * 0.06, 1)),
        shrubMat,
      );
      bush.scale.set(1.1, 0.72, 0.9);
      bush.position.set(tx, 0.80, -0.34 + ((t % 3) - 1) * 0.05);
      bush.castShadow = true;
      benchGroup.add(bush);
    }

    bakeGroupByMaterial(benchGroup, trackGeo);
    group.add(benchGroup);

    const forwardX = Math.sin(cfg.rotY);
    const forwardZ = Math.cos(cfg.rotY);
    const seatPos: Vec3Tuple = [
      cfg.pos[0] + forwardX * 0.36,
      cfg.pos[1],
      cfg.pos[2] + forwardZ * 0.36,
    ];
    const standPos: Vec3Tuple = [
      cfg.pos[0] + forwardX * 1.35,
      cfg.pos[1],
      cfg.pos[2] + forwardZ * 1.35,
    ];

    const halfX = Math.abs(Math.cos(cfg.rotY)) * (w * 0.5) + Math.abs(Math.sin(cfg.rotY)) * 0.72;
    const halfZ = Math.abs(Math.sin(cfg.rotY)) * (w * 0.5) + Math.abs(Math.cos(cfg.rotY)) * 0.72;
    colliders.push({
      type: 'aabb',
      id: `${cfg.id}-col`,
      minX: cfg.pos[0] - halfX,
      maxX: cfg.pos[0] + halfX,
      minY: cfg.pos[1],
      maxY: cfg.pos[1] + 1.0,
      minZ: cfg.pos[2] - halfZ,
      maxZ: cfg.pos[2] + halfZ,
      tag: 'bench',
    });

    seats.push({
      id: cfg.id,
      label: cfg.label,
      zone: cfg.zone,
      position: seatPos,
      lookAt: cfg.lookAt,
      standPosition: standPos,
      seatHeight: 0.52,
    });

    interactables.push({
      id: `interact-${cfg.id}`,
      kind: 'seat',
      label: cfg.label,
      promptText: `Sit at ${cfg.label}`,
      zone: cfg.zone,
      position: [seatPos[0], cfg.pos[1] + 0.52, seatPos[2]],
      mesh: benchGroup,
      radius: 8.5,
      seatId: cfg.id,
    });
  };

  const addLoungeBench = (cfg: {
    id: string;
    label: string;
    zone: LocationId;
    pos: Vec3Tuple;
    rotY: number;
    lookAt: Vec3Tuple;
    width?: number;
  }) => {
    const w = cfg.width ?? 2.6;
    const bench = new THREE.Group();
    bench.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    bench.rotation.y = cfg.rotY;

    for (const lx of [-w * 0.38, w * 0.38]) {
      const leg = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 0.44, 0.64)),
        benchFrameMat,
      );
      leg.position.set(lx, 0.22, 0);
      leg.castShadow = true;
      bench.add(leg);

      const post = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 0.46, 0.06)),
        benchFrameMat,
      );
      post.position.set(lx, 0.62, -0.32);
      post.rotation.x = -0.22;
      post.castShadow = true;
      bench.add(post);
    }

    for (let s = 0; s < 4; s++) {
      const slat = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w, 0.045, 0.13)),
        benchTeakMat,
      );
      slat.position.set(0, 0.46, -0.22 + s * 0.15);
      slat.castShadow = true;
      slat.receiveShadow = true;
      bench.add(slat);
    }

    for (let b = 0; b < 3; b++) {
      const slat = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w, 0.095, 0.038)),
        benchTeakMat,
      );
      slat.position.set(0, 0.64 + b * 0.115, -0.31 - b * 0.025);
      slat.rotation.x = -0.22;
      slat.castShadow = true;
      bench.add(slat);
    }

    bakeGroupByMaterial(bench, trackGeo);
    group.add(bench);

    const forwardX = Math.sin(cfg.rotY);
    const forwardZ = Math.cos(cfg.rotY);
    const seatPos: Vec3Tuple = [
      cfg.pos[0] + forwardX * 0.08,
      cfg.pos[1],
      cfg.pos[2] + forwardZ * 0.08,
    ];
    const standPos: Vec3Tuple = [
      cfg.pos[0] + forwardX * 1.15,
      cfg.pos[1],
      cfg.pos[2] + forwardZ * 1.15,
    ];

    const halfX = Math.abs(Math.cos(cfg.rotY)) * (w * 0.5) + Math.abs(Math.sin(cfg.rotY)) * 0.42;
    const halfZ = Math.abs(Math.sin(cfg.rotY)) * (w * 0.5) + Math.abs(Math.cos(cfg.rotY)) * 0.42;
    colliders.push({
      type: 'aabb',
      id: `${cfg.id}-col`,
      minX: cfg.pos[0] - halfX,
      maxX: cfg.pos[0] + halfX,
      minY: cfg.pos[1],
      maxY: cfg.pos[1] + 0.9,
      minZ: cfg.pos[2] - halfZ,
      maxZ: cfg.pos[2] + halfZ,
      tag: 'bench',
    });

    seats.push({
      id: cfg.id,
      label: cfg.label,
      zone: cfg.zone,
      position: seatPos,
      lookAt: cfg.lookAt,
      standPosition: standPos,
      seatHeight: 0.50,
    });

    interactables.push({
      id: `interact-${cfg.id}`,
      kind: 'seat',
      label: cfg.label,
      promptText: `Sit at ${cfg.label}`,
      zone: cfg.zone,
      position: [seatPos[0], cfg.pos[1] + 0.5, seatPos[2]],
      mesh: bench,
      radius: 8.5,
      seatId: cfg.id,
    });
  };

  // 5 Sculpted Organic Planter Benches framing The Orb, Curious & Rockspinner (all Z >= 31, cleanly south of Visitor Drive!)
  addPlanterBench({
    id: 'seat-plaza-orb-west',
    label: 'The Orb West Planter Bench',
    zone: 'plaza',
    pos: [-9.2, 0, 36.0],
    rotY: Math.PI * 0.5,
    lookAt: [2, 4.5, 36],
    width: 4.0,
  });
  addPlanterBench({
    id: 'seat-plaza-orb-east',
    label: 'The Orb East Planter Bench',
    zone: 'plaza',
    pos: [13.8, 0, 35.8],
    rotY: -Math.PI * 0.5,
    lookAt: [2, 4.5, 36],
    width: 4.0,
  });
  addPlanterBench({
    id: 'seat-plaza-orb-south',
    label: 'Central Plaza Canopy Bench',
    zone: 'plaza',
    pos: [2.0, 0, 46.8],
    rotY: Math.PI,
    lookAt: [2, 7.5, 14],
    width: 4.2,
  });
  addPlanterBench({
    id: 'seat-plaza-curious',
    label: 'Curious Grizzly Overlook Bench',
    zone: 'art-walk',
    pos: [-21.8, 0, 31.2],
    rotY: -Math.PI * 0.44,
    lookAt: [-30, 1.8, 29.5],
    width: 3.4,
  });
  addPlanterBench({
    id: 'seat-plaza-rockspinner',
    label: 'Rockspinner Plaza Bench',
    zone: 'art-walk',
    pos: [-28.5, 0, 43.2],
    rotY: -Math.PI * 0.5,
    lookAt: [-36, 1.6, 43],
    width: 3.4,
  });

  // 3 Architectural Lounge Benches overlooking Quantum Meditation II, Go & Halo (all Z >= 30.8!)
  addLoungeBench({
    id: 'seat-plaza-quantum',
    label: 'Quantum Meditation Axis Bench',
    zone: 'art-walk',
    pos: [16.0, 0, 40.0],
    rotY: 0, // faces +Z straight down Quantum Meditation II's vanishing axis!
    lookAt: [16, 1.8, 48],
    width: 2.8,
  });
  addLoungeBench({
    id: 'seat-plaza-go',
    label: 'Go Art Wall Bench',
    zone: 'art-walk',
    pos: [25.8, 0, 30.8],
    rotY: Math.PI * 0.45,
    lookAt: [34, 1.8, 29.5],
    width: 2.8,
  });
  addLoungeBench({
    id: 'seat-garden-halo',
    label: 'Halo Oak Grove Bench',
    zone: 'art-walk',
    pos: [29.8, 0, 49.5],
    rotY: Math.PI * 0.62,
    lookAt: [38, 2.8, 47],
    width: 2.8,
  });

  // Low Architectural Amphitheater Seating Steps overlooking The Orb & Gradient Canopy (X:[-15.2,-4.8], Z:[49.0,52.6])
  const amphiGroup = new THREE.Group();
  amphiGroup.position.set(-10.0, 0, 50.8);
  amphiGroup.rotation.y = 0.22;

  const tierWidths = [9.2, 9.8, 10.4];
  for (let t = 0; t < 3; t++) {
    const h = 0.36 * (t + 1);
    const zOff = -1.1 + t * 1.05;
    const concreteStep = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(tierWidths[t], h, 1.02)),
      precastMat,
    );
    concreteStep.position.set(0, h * 0.5, zOff);
    concreteStep.castShadow = true;
    concreteStep.receiveShadow = true;
    amphiGroup.add(concreteStep);

    const teakCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(tierWidths[t] - 0.16, 0.055, 0.78)),
      benchTeakMat,
    );
    teakCap.position.set(0, h + 0.025, zOff - 0.06);
    teakCap.castShadow = true;
    teakCap.receiveShadow = true;
    amphiGroup.add(teakCap);
  }
  bakeGroupByMaterial(amphiGroup, trackGeo);
  group.add(amphiGroup);

  colliders.push({
    type: 'aabb',
    id: 'amphitheater-steps-col',
    minX: -15.2,
    maxX: -4.8,
    minY: 0,
    maxY: 1.2,
    minZ: 49.0,
    maxZ: 52.6,
    tag: 'amphitheater',
  });

  const amphiSeats: Array<{
    id: string;
    label: string;
    pos: Vec3Tuple;
    stand: Vec3Tuple;
    seatHeight: number;
  }> = [
    {
      id: 'seat-amphitheater-lower',
      label: 'Plaza Amphitheater Lower Step',
      pos: [-11.8, 0, 49.6],
      stand: [-12.2, 0, 48.0],
      seatHeight: 0.42,
    },
    {
      id: 'seat-amphitheater-upper',
      label: 'Plaza Amphitheater Upper Step',
      pos: [-7.4, 0, 51.4],
      stand: [-7.0, 0, 48.0],
      seatHeight: 0.78,
    },
  ];

  for (const aSeat of amphiSeats) {
    seats.push({
      id: aSeat.id,
      label: aSeat.label,
      zone: 'plaza',
      position: aSeat.pos,
      lookAt: [0, 7.2, 14],
      standPosition: aSeat.stand,
      seatHeight: aSeat.seatHeight,
    });

    const hitPad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 0.18, 0.85)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false })),
    );
    hitPad.position.set(aSeat.pos[0], aSeat.seatHeight, aSeat.pos[2]);
    group.add(hitPad);

    interactables.push({
      id: `interact-${aSeat.id}`,
      kind: 'seat',
      label: aSeat.label,
      promptText: `Sit at ${aSeat.label}`,
      zone: 'plaza',
      position: [aSeat.pos[0], aSeat.seatHeight, aSeat.pos[2]],
      mesh: hitPad,
      radius: 9,
      seatId: aSeat.id,
    });
  }

  // ============================================================================
  // 11. ARCHITECTURAL BOLLARD PATH LIGHTS + STREET SITE LAMP POLES (ZERO IN STREET!)
  // ============================================================================
  const bollardCoords: Array<[number, number, number]> = [
    // Elevated Concrete Terrace Promenade bollards (y = TERRACE_Y = 0.96m, clear of guards, stairs, pinwheels & Café Deck)
    [-46.6, TERRACE_Y, 10.6],
    [-37.0, TERRACE_Y, 13.6],
    [-27.8, TERRACE_Y, 13.6],
    [-15.4, TERRACE_Y, 13.6],
    [23.8, TERRACE_Y, 11.2],
    [36.2, TERRACE_Y, 13.6],
    [44.6, TERRACE_Y, 8.0],
    // Lower West Forecourt & ADA Bay perimeter safety bollards (y = 0)
    [-53.2, 0, -8.5],
    [-53.2, 0, -5.5],
    [-53.2, 0, -2.5],
    [-53.2, 0, 0.5],
    [-53.2, 0, 14.5],
    // South Art Plaza north edge framing all 4 v5 STREET_CROSSWALKS cleanly (Z = 25.2, strictly outside crosswalk spans!)
    [-46.2, 0, 25.2],
    [-38.8, 0, 25.2],
    [-35.2, 0, 25.2],
    [-27.8, 0, 25.2],
    [-18.0, 0, 25.2],
    [-2.7, 0, 25.2],
    [6.2, 0, 25.2],
    [25.3, 0, 25.2],
    [33.7, 0, 25.2],
    // South Art Plaza & Sculpture Walk path bollards (Z >= 32, y = 0)
    [-44.0, 0, 35.0],
    [-44.0, 0, 47.0],
    [-16.5, 0, 36.5],
    [-16.5, 0, 47.5],
    [16.0, 0, 32.0],
    [44.5, 0, 35.0],
    [46.5, 0, 46.0],
    // South Charleston Park transition (Z = 54.8, cleanly north of Charleston Bikeway!)
    [-39.0, 0, 54.8],
    [-29.0, 0, 54.8],
    [-2.0, 0, 54.8],
    [6.0, 0, 54.8],
    [20.0, 0, 54.8],
    [32.0, 0, 54.8],
    [43.0, 0, 54.8],
  ];

  const bollardBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2c3036',
      metalness: 0.76,
      roughness: 0.34,
    }),
  );
  const bollardLensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff4dc',
      emissive: new THREE.Color('#ffbe66'),
      emissiveIntensity: 0.08,
      roughness: 0.25,
      metalness: 0.05,
    }),
  );

  const bBodyGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.65, 12));
  const bLensGeo = trackGeo(new THREE.CylinderGeometry(0.084, 0.084, 0.14, 12));
  const bCapGeo = trackGeo(new THREE.CylinderGeometry(0.092, 0.092, 0.05, 12));

  const bodyInst = new THREE.InstancedMesh(bBodyGeo, bollardBodyMat, bollardCoords.length);
  const lensInst = new THREE.InstancedMesh(bLensGeo, bollardLensMat, bollardCoords.length);
  const capInst = new THREE.InstancedMesh(bCapGeo, bollardBodyMat, bollardCoords.length);
  bodyInst.castShadow = true;
  bodyInst.receiveShadow = true;

  bollardCoords.forEach(([x, y, z], i) => {
    dummy.position.set(x, y + 0.325, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bodyInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 0.72, z);
    dummy.updateMatrix();
    lensInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 0.815, z);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);
  });
  bodyInst.instanceMatrix.needsUpdate = true;
  lensInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  group.add(bodyInst, lensInst, capInst);

  // 6 Slim Dark-Charcoal Architectural Street Lamp Poles with Saucer-Cap LED Heads (Photo 2!)
  // Positioned strictly along the south curb edge of Visitor Drive (Z = 24.75, >= 2.5m clear of all 4 v5 crosswalks
  // and keeping the hero arrival camera sightline [-19.5, 28.8] -> [-20.5, 4.0] completely open!)
  const lampPoleCoords: Array<[number, number]> = [
    [-48.5, 24.75],
    [-37.0, 24.75],
    [-25.5, 24.75],
    [-5.5, 24.75],
    [15.5, 24.75],
    [39.5, 24.75],
  ];
  const lampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.095, 5.2, 12));
  const lampHeadGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.20, 0.16, 16));
  const lampGlowGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14));

  const poleInst = new THREE.InstancedMesh(lampPoleGeo, bollardBodyMat, lampPoleCoords.length);
  const headInst = new THREE.InstancedMesh(lampHeadGeo, bollardBodyMat, lampPoleCoords.length);
  const headGlowInst = new THREE.InstancedMesh(lampGlowGeo, bollardLensMat, lampPoleCoords.length);
  poleInst.castShadow = true;

  lampPoleCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 2.6, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, 5.26, lz);
    dummy.updateMatrix();
    headInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, 5.16, lz);
    dummy.updateMatrix();
    headGlowInst.setMatrixAt(i, dummy.matrix);

    colliders.push({
      type: 'cylinder',
      id: `street-lamp-pole-${i}`,
      x: lx,
      z: lz,
      radius: 0.15,
      minY: 0,
      maxY: 5.3,
      tag: 'lamp-pole',
    });
  });
  poleInst.instanceMatrix.needsUpdate = true;
  headInst.instanceMatrix.needsUpdate = true;
  headGlowInst.instanceMatrix.needsUpdate = true;
  group.add(poleInst, headInst, headGlowInst);

  // Bollards glow warmly via emissive lenses at dusk/night (consolidated PointLights live in lighting rig)
  let currentGlow = 0;

  const targetGlowForTime = (t: TimeOfDay): number => {
    switch (t) {
      case 'morning':
        return 0.12;
      case 'afternoon':
        return 0.0;
      case 'golden-hour':
        return 0.42;
      case 'sunset':
        return 0.78;
      case 'night':
        return 1.0;
    }
  };

  const update = (dt: number, _elapsed: number, timeOfDay: TimeOfDay) => {
    const target = targetGlowForTime(timeOfDay);
    if (Math.abs(target - currentGlow) < 0.001) return;
    currentGlow += (target - currentGlow) * Math.min(1, dt * 3.5);
    bollardLensMat.emissiveIntensity = 0.08 + currentGlow * 3.8;
  };

  const setGraphicsQuality = (_quality: GraphicsQuality) => {
    // Kept for interface compatibility
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
    group.clear();
  };

  return {
    group,
    colliders,
    interactables,
    seats,
    update,
    setGraphicsQuality,
    dispose,
  };
}
