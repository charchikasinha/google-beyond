import * as THREE from 'three';
import type {
  Collider,
  GraphicsQuality,
  SceneModuleContext,
} from '../../types/world';
import { SITE_ANCHORS, STRUCTURAL_COLUMNS } from '../siteLayout';
import { createSeededRng, type PlazaTextureFactory } from './textures';

export interface LandscapeBuildResult {
  group: THREE.Group;
  colliders: Collider[];
  update: (dt: number, elapsed: number) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  dispose: () => void;
}

/**
 * Lightweight pure-Three.js geometry merger supporting position, normal, uv, and color attributes.
 * Keeps instanced multi-branch trees and multi-blade grass tufts to single draw calls!
 */
function mergeGeometries(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = parts.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
  const hasUv = nonIndexed.every((g) => Boolean(g.attributes.uv));
  const hasColor = nonIndexed.every((g) => Boolean(g.attributes.color));

  let totalVerts = 0;
  for (const g of nonIndexed) {
    if (!g.attributes.normal) g.computeVertexNormals();
    totalVerts += g.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;
  const colors = hasColor ? new Float32Array(totalVerts * 3) : null;

  let offset = 0;
  for (const g of nonIndexed) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const col = g.attributes.color;
    const count = pos.count;

    positions.set(pos.array as Float32Array, offset * 3);
    normals.set(norm.array as Float32Array, offset * 3);
    if (uvs && uv) uvs.set(uv.array as Float32Array, offset * 2);
    if (colors && col) colors.set(col.array as Float32Array, offset * 3);

    offset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return merged;
}

/** Stamps uniform vertex color onto a BufferGeometry */
function tintGeometry(geo: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const c = new THREE.Color(hex);
  const count = geo.attributes.position.count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

/**
 * Injects GPU vertex wind-sway into MeshStandardMaterial via onBeforeCompile.
 * Uses instance world coordinates so trees, grasses, and poppies ripple in
 * organic California breeze waves with zero CPU per-frame matrix rebuilds!
 */
function applyWindSway(
  mat: THREE.MeshStandardMaterial,
  windUniform: { value: number },
  amplitude: number,
  speed: number,
  heightStart: number,
  cacheKey: string,
): void {
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uWindTime;`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float windPhase = instanceMatrix[3].x * 0.23 + instanceMatrix[3].z * 0.19;
      #else
        float windPhase = position.x * 0.35 + position.z * 0.25;
      #endif
      float windHeight = max(0.0, position.y - ${heightStart.toFixed(2)});
      float windFactor = min(windHeight * windHeight * 0.45 + windHeight * 0.4, 2.2);
      float gust = sin(uWindTime * ${speed.toFixed(2)} + windPhase) * 0.65
                 + sin(uWindTime * ${(speed * 1.73).toFixed(2)} + windPhase * 1.8 + position.y * 0.6) * 0.35;
      transformed.x += gust * ${amplitude.toFixed(4)} * windFactor;
      transformed.z += cos(uWindTime * ${(speed * 0.88).toFixed(2)} + windPhase * 1.15) * ${(amplitude * 0.65).toFixed(4)} * windFactor;`,
    );
  };
}

/** Builds an organic gnarled multi-branch Coast Live Oak trunk + spreading boughs */
function buildCoastLiveOakTrunkGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Flared rooted lower trunk
  const lower = new THREE.CylinderGeometry(0.32, 0.52, 2.4, 9);
  lower.translate(0, 1.2, 0);
  parts.push(lower);

  // Gently curving upper trunk
  const upper = new THREE.CylinderGeometry(0.24, 0.33, 1.8, 8);
  upper.rotateZ(0.11);
  upper.translate(-0.12, 2.95, 0.05);
  parts.push(upper);

  // 4 organic spreading main boughs
  const branches: Array<{ rx: number; rz: number; tx: number; ty: number; tz: number; len: number; rTop: number; rBot: number }> = [
    { rx: 0.46, rz: -0.58, tx: 0.85, ty: 3.7, tz: 0.65, len: 2.6, rTop: 0.11, rBot: 0.22 },
    { rx: -0.52, rz: 0.48, tx: -0.95, ty: 3.85, tz: -0.72, len: 2.7, rTop: 0.11, rBot: 0.21 },
    { rx: -0.44, rz: -0.45, tx: 0.72, ty: 4.1, tz: -0.75, len: 2.4, rTop: 0.10, rBot: 0.19 },
    { rx: 0.50, rz: 0.42, tx: -0.78, ty: 3.65, tz: 0.78, len: 2.3, rTop: 0.10, rBot: 0.19 },
  ];
  for (const b of branches) {
    const seg = new THREE.CylinderGeometry(b.rTop, b.rBot, b.len, 7);
    seg.rotateX(b.rx);
    seg.rotateZ(b.rz);
    seg.translate(b.tx, b.ty, b.tz);
    parts.push(seg);
  }

  return mergeGeometries(parts);
}

/** Builds lush layered irregular Coast Live Oak evergreen canopy clusters with AO vertex shading */
function buildCoastLiveOakCanopyGeo(): THREE.BufferGeometry {
  const puffs: Array<{ x: number; y: number; z: number; rx: number; ry: number; rz: number; col: string }> = [
    // Deep shaded lower skirts
    { x: 1.55, y: 4.25, z: 1.15, rx: 1.75, ry: 1.15, rz: 1.65, col: '#3e592d' },
    { x: -1.65, y: 4.35, z: -1.15, rx: 1.85, ry: 1.15, rz: 1.70, col: '#3b552a' },
    { x: 1.25, y: 4.55, z: -1.45, rx: 1.65, ry: 1.10, rz: 1.60, col: '#446132' },
    { x: -1.40, y: 4.20, z: 1.40, rx: 1.70, ry: 1.10, rz: 1.55, col: '#425e30' },
    // Mid-crown rich oak canopy
    { x: 0.0, y: 5.15, z: 0.0, rx: 2.45, ry: 1.55, rz: 2.35, col: '#506f39' },
    { x: 1.1, y: 5.35, z: 0.35, rx: 1.75, ry: 1.30, rz: 1.65, col: '#58783e' },
    { x: -1.15, y: 5.45, z: -0.25, rx: 1.80, ry: 1.25, rz: 1.75, col: '#53733b' },
    // Sunlit warm upper crown lobes
    { x: 0.25, y: 6.25, z: 0.20, rx: 1.85, ry: 1.18, rz: 1.75, col: '#698a47' },
    { x: -0.65, y: 6.10, z: 0.85, rx: 1.45, ry: 1.05, rz: 1.40, col: '#6f904c' },
  ];

  const parts = puffs.map((p) => {
    const g = new THREE.IcosahedronGeometry(1.0, 1);
    g.scale(p.rx, p.ry, p.rz);
    g.translate(p.x, p.y, p.z);
    return tintGeometry(g, p.col);
  });

  return mergeGeometries(parts);
}

/** Builds slender, mottled-pale-bark California Sycamore trunk & high spreading limbs */
function buildSycamoreTrunkGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const main = new THREE.CylinderGeometry(0.22, 0.38, 4.6, 8);
  main.rotateZ(-0.07);
  main.translate(0.14, 2.3, 0);
  parts.push(main);

  const upper = new THREE.CylinderGeometry(0.14, 0.22, 2.8, 7);
  upper.rotateZ(0.09);
  upper.translate(0.08, 5.6, -0.05);
  parts.push(upper);

  const limbs = [
    { rx: 0.38, rz: -0.46, tx: 0.88, ty: 5.3, tz: 0.55, len: 2.5 },
    { rx: -0.40, rz: 0.42, tx: -0.78, ty: 5.6, tz: -0.58, len: 2.4 },
    { rx: 0.35, rz: 0.36, tx: -0.55, ty: 6.2, tz: 0.62, len: 2.1 },
  ];
  for (const l of limbs) {
    const b = new THREE.CylinderGeometry(0.08, 0.16, l.len, 6);
    b.rotateX(l.rx);
    b.rotateZ(l.rz);
    b.translate(l.tx, l.ty, l.tz);
    parts.push(b);
  }

  return mergeGeometries(parts);
}

/** Builds airy, brighter sunlit chartreuse-green California Sycamore foliage crown */
function buildSycamoreCanopyGeo(): THREE.BufferGeometry {
  const puffs = [
    { x: 1.45, y: 6.1, z: 0.95, rx: 1.65, ry: 1.15, rz: 1.55, col: '#698a3f' },
    { x: -1.35, y: 6.35, z: -0.95, rx: 1.75, ry: 1.18, rz: 1.65, col: '#6f9143' },
    { x: 0.25, y: 7.0, z: -0.25, rx: 2.15, ry: 1.45, rz: 2.05, col: '#7fa34b' },
    { x: -0.85, y: 7.45, z: 0.95, rx: 1.55, ry: 1.15, rz: 1.45, col: '#8fb455' },
    { x: 0.85, y: 7.75, z: -0.65, rx: 1.50, ry: 1.15, rz: 1.45, col: '#99bd5c' },
    { x: 0.0, y: 8.35, z: 0.15, rx: 1.40, ry: 1.05, rz: 1.35, col: '#a4c764' },
  ];

  const parts = puffs.map((p) => {
    const g = new THREE.IcosahedronGeometry(1.0, 1);
    g.scale(p.rx, p.ry, p.rz);
    g.translate(p.x, p.y, p.z);
    return tintGeometry(g, p.col);
  });

  return mergeGeometries(parts);
}

/** Builds a graceful arching 7-blade native California deergrass / purple needlegrass tuft */
function buildGrassTuftGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const bladeCount = 7;
  for (let i = 0; i < bladeCount; i++) {
    const ang = (i / bladeCount) * Math.PI * 2 + (i % 2) * 0.22;
    const h = 0.46 + (i % 3) * 0.16;
    const lean = 0.28 + (i % 2) * 0.14;

    const blade = new THREE.ConeGeometry(0.036, h, 3, 2);
    blade.translate(0, h * 0.5, 0);
    // Arch the upper half gracefully outward
    const pos = blade.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const py = pos.getY(v);
      const frac = py / h;
      pos.setX(v, pos.getX(v) + frac * frac * lean);
    }
    blade.rotateY(ang);
    parts.push(blade);
  }
  return mergeGeometries(parts);
}

/** Builds a delicate California Golden Poppy stem + cupped 4-petal blossom */
function buildPoppyGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const stem = new THREE.CylinderGeometry(0.008, 0.011, 0.36, 4);
  stem.translate(0, 0.18, 0);
  parts.push(tintGeometry(stem, '#4c7338'));

  // Cupped golden-orange California poppy flower head
  const cup = new THREE.ConeGeometry(0.088, 0.095, 6, 1, true);
  cup.rotateX(Math.PI);
  cup.translate(0, 0.39, 0);
  parts.push(tintGeometry(cup, '#f97316'));

  // Bright yellow pollen stamen center
  const center = new THREE.SphereGeometry(0.028, 5, 4);
  center.translate(0, 0.39, 0);
  parts.push(tintGeometry(center, '#facc15'));

  return mergeGeometries(parts);
}

/** Builds fragrant upright purple Lavender / Cleveland Sage pollinator spire cluster */
function buildLavenderSpireGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const offsets: Array<[number, number, number, number]> = [
    [0, 0, 0.56, 0.06],
    [0.09, 0.06, 0.48, 0.14],
    [-0.08, 0.05, 0.51, -0.12],
    [0.04, -0.09, 0.46, 0.10],
  ];
  for (const [ox, oz, h, tilt] of offsets) {
    const stem = new THREE.CylinderGeometry(0.009, 0.012, h * 0.65, 4);
    stem.translate(0, h * 0.325, 0);
    stem.rotateZ(tilt);
    stem.translate(ox, 0, oz);
    parts.push(tintGeometry(stem, '#567855'));

    const bloom = new THREE.ConeGeometry(0.042, h * 0.44, 5);
    bloom.translate(0, h * 0.78, 0);
    bloom.rotateZ(tilt);
    bloom.translate(ox, 0, oz);
    parts.push(tintGeometry(bloom, '#8b5cf6'));
  }
  return mergeGeometries(parts);
}

/** Builds Narrowleaf Milkweed & Yarrow pollinator cluster (Monarch butterfly host!) */
function buildMilkweedClusterGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const [ox, oz, h] of [
    [0, 0, 0.64],
    [0.10, -0.06, 0.54],
    [-0.09, 0.07, 0.58],
  ]) {
    const stem = new THREE.CylinderGeometry(0.01, 0.013, h, 4);
    stem.translate(ox, h * 0.5, oz);
    parts.push(tintGeometry(stem, '#547d43'));

    // Umbel cluster of soft cream-rose milkweed/yarrow blooms
    const umbel = new THREE.DodecahedronGeometry(0.072, 0);
    umbel.scale(1.25, 0.62, 1.25);
    umbel.translate(ox, h + 0.02, oz);
    parts.push(tintGeometry(umbel, '#fde68a'));

    const accent = new THREE.DodecahedronGeometry(0.048, 0);
    accent.translate(ox + 0.03, h + 0.05, oz - 0.02);
    parts.push(tintGeometry(accent, '#fbcfe8'));
  }
  return mergeGeometries(parts);
}

/** Checks if a candidate (x, z) point avoids buildings, bikeways, artworks, portals & columns */
function isClearForTree(x: number, z: number): boolean {
  // Building + North Office Wing + Café Patio + Main Plaza core
  if (x >= -55 && x <= 49 && z >= -57 && z <= 51.5) return false;
  // Shoreline Blvd & Charleston Rd bikeways
  if (x >= -66.8 && x <= -57.2) return false;
  if (z >= 53.8 && z <= 62.6) return false;
  // Keep clear of all structural columns
  for (const col of STRUCTURAL_COLUMNS) {
    if (Math.hypot(x - col.x, z - col.z) < 4.0) return false;
  }
  // Keep clear of artworks
  const artClear = [
    SITE_ANCHORS.artOrb,
    SITE_ANCHORS.artHalo,
    SITE_ANCHORS.artCurious,
    SITE_ANCHORS.artRockspinner,
    SITE_ANCHORS.artQuantum,
    SITE_ANCHORS.artGo,
  ];
  for (const a of artClear) {
    if (Math.hypot(x - a.position[0], z - a.position[2]) < (a.radius ?? 3) + 4.2) return false;
  }
  // Keep clear of Charleston Park pedestrian entry paths
  if (Math.abs(x - 2) < 4.5 && z > 46 && z < 63) return false;
  if (Math.abs(x + 35) < 4.0 && z > 44 && z < 63) return false;
  if (Math.abs(x - 36) < 4.2 && z > 48 && z < 63) return false;
  return true;
}

export function buildLandscape(
  ctx: SceneModuleContext,
  texFactory: PlazaTextureFactory,
): LandscapeBuildResult {
  const group = new THREE.Group();
  group.name = 'plaza-native-gardens';

  const colliders: Collider[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const rand = createSeededRng(94043);

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared GPU wind-sway uniform updated once per frame!
  const windUniform = { value: 0 };

  // ============================================================================
  // 1. ORGANIC ARCHITECTURAL PLAZA PLANTER ISLANDS (5 SCULPTED BED ISLANDS)
  // ============================================================================
  const planterConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ded8cd',
      roughness: 0.80,
      metalness: 0.04,
    }),
  );
  const mulchMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#523b2a',
      roughness: 0.96,
    }),
  );

  const planterIslands: Array<{ x: number; z: number; rx: number; rz: number; rot: number; hasOak?: boolean }> = [
    { x: -44.5, z: 27.5, rx: 3.1, rz: 2.2, rot: 0.35, hasOak: true },
    { x: -16.8, z: 14.2, rx: 2.7, rz: 1.7, rot: -0.18, hasOak: false },
    { x: 25.5, z: 12.6, rx: 2.5, rz: 1.8, rot: 0.22, hasOak: false },
    { x: 25.4, z: 45.8, rx: 3.0, rz: 2.1, rot: -0.32, hasOak: true },
    { x: -19.8, z: 45.2, rx: 3.2, rz: 2.2, rot: 0.25, hasOak: true },
  ];

  for (let idx = 0; idx < planterIslands.length; idx++) {
    const p = planterIslands[idx];
    const pGroup = new THREE.Group();
    pGroup.position.set(p.x, 0, p.z);
    pGroup.rotation.y = p.rot;

    // Sculpted elliptical precast planter curb
    const rim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.0, 1.06, 0.44, 24)),
      planterConcreteMat,
    );
    rim.scale.set(p.rx, 1, p.rz);
    rim.position.y = 0.22;
    rim.castShadow = true;
    rim.receiveShadow = true;
    pGroup.add(rim);

    // Mound of redwood mulch inside planter
    const mound = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.0, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      mulchMat,
    );
    mound.scale.set(p.rx * 0.91, 0.32, p.rz * 0.91);
    mound.position.y = 0.36;
    mound.receiveShadow = true;
    pGroup.add(mound);

    group.add(pGroup);

    colliders.push({
      type: 'cylinder',
      id: `plaza-planter-${idx}`,
      x: p.x,
      z: p.z,
      radius: Math.max(p.rx, p.rz) * 0.88,
      minY: 0,
      maxY: 1.0,
      tag: 'planter',
    });
  }

  // ============================================================================
  // 2. SMOOTH RIVER-COBBLE RAINWATER BIOSWALES (3 CURVING DRAINAGE CHANNELS)
  // ============================================================================
  const cobbleTex = texFactory.createRiverCobbleTexture();
  const cobbleBedMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: cobbleTex.map,
      roughnessMap: cobbleTex.roughnessMap,
      bumpMap: cobbleTex.bumpMap,
      bumpScale: 0.075,
      color: '#b7b0a5',
      roughness: 0.86,
      metalness: 0.05,
    }),
  );

  const bioswaleCurves: Array<{ pts: Array<[number, number]>; width: number }> = [
    // West Bioswale bordering Shoreline arrival & rock gardens
    {
      pts: [
        [-54.5, 25],
        [-53.2, 33],
        [-54.4, 41],
        [-52.0, 49],
      ],
      width: 3.4,
    },
    // South-West Bioswale along Charleston Rd border (clear of south GBike rack at X=-22)
    {
      pts: [
        [-47, 52.8],
        [-41, 52.3],
        [-34, 52.7],
        [-27.5, 52.4],
      ],
      width: 2.8,
    },
    // East Oak Grove Bioswale framing Halo & Go
    {
      pts: [
        [52.5, 16],
        [54.2, 26],
        [53.0, 36],
        [51.5, 46],
        [47.5, 52.4],
      ],
      width: 3.6,
    },
  ];

  const riverStonePositions: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number }> = [];

  for (const swale of bioswaleCurves) {
    const curve = new THREE.CatmullRomCurve3(
      swale.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    );
    const segs = 28;
    const pts = curve.getPoints(segs);
    const halfW = swale.width * 0.5;

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= segs; i++) {
      const p = pts[i];
      const tan = curve.getTangent(i / segs).normalize();
      const nx = -tan.z;
      const nz = tan.x;

      // Cross-section with 3 vertices (left bank y=0.01, shallow dip center y=-0.012, right bank y=0.01)
      positions.push(p.x - nx * halfW, 0.008, p.z - nz * halfW);
      positions.push(p.x, -0.008, p.z);
      positions.push(p.x + nx * halfW, 0.008, p.z + nz * halfW);

      const v = i / 4;
      uvs.push(0, v, 0.5, v, 1, v);

      if (i < segs) {
        const b = i * 3;
        indices.push(b, b + 1, b + 3, b + 1, b + 4, b + 3);
        indices.push(b + 1, b + 2, b + 4, b + 2, b + 5, b + 4);
      }

      // Scatter smooth river cobble stones & larger granite check-dam boulders along swale
      for (let s = 0; s < 2; s++) {
        const lat = (rand() - 0.5) * swale.width * 0.85;
        const rBase = 0.14 + rand() * 0.24;
        riverStonePositions.push({
          x: p.x + nx * lat + (rand() - 0.5) * 0.35,
          y: rBase * 0.36,
          z: p.z + nz * lat + (rand() - 0.5) * 0.35,
          sx: rBase * (1.0 + rand() * 0.5),
          sy: rBase * (0.55 + rand() * 0.25),
          sz: rBase * (0.9 + rand() * 0.45),
          rot: rand() * Math.PI * 2,
        });
      }
    }

    const swaleGeo = trackGeo(new THREE.BufferGeometry());
    swaleGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    swaleGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    swaleGeo.setIndex(indices);
    swaleGeo.computeVertexNormals();

    const swaleMesh = new THREE.Mesh(swaleGeo, cobbleBedMat);
    swaleMesh.receiveShadow = true;
    group.add(swaleMesh);
  }

  // Instanced smooth river boulders lining bioswales & planter accents
  const riverRockGeo = trackGeo(new THREE.IcosahedronGeometry(1.0, 1));
  const riverRockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9c978f',
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const riverRockInst = new THREE.InstancedMesh(
    riverRockGeo,
    riverRockMat,
    riverStonePositions.length,
  );
  riverRockInst.castShadow = true;
  riverRockInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  const stoneTones = ['#9a968e', '#7e7b76', '#b1a89a', '#8c8882', '#6f7276'];
  riverStonePositions.forEach((st, i) => {
    dummy.position.set(st.x, st.y, st.z);
    dummy.rotation.set((rand() - 0.5) * 0.3, st.rot, (rand() - 0.5) * 0.3);
    dummy.scale.set(st.sx, st.sy, st.sz);
    dummy.updateMatrix();
    riverRockInst.setMatrixAt(i, dummy.matrix);
    colorTmp.set(stoneTones[i % stoneTones.length]);
    riverRockInst.setColorAt(i, colorTmp);
  });
  riverRockInst.instanceMatrix.needsUpdate = true;
  if (riverRockInst.instanceColor) riverRockInst.instanceColor.needsUpdate = true;
  group.add(riverRockInst);

  // ============================================================================
  // 3. INSTANCED COAST LIVE OAKS & CALIFORNIA SYCAMORES (WITH WIND SWAY!)
  // ============================================================================
  const oakSpots: Array<{ x: number; z: number; scale: number; rot: number; inPlanter?: boolean }> = [];
  const sycamoreSpots: Array<{ x: number; z: number; scale: number; rot: number }> = [];

  // Specimen sculptural Coast live oaks inside our 3 larger plaza planter islands
  for (const p of planterIslands) {
    if (p.hasOak) {
      oakSpots.push({ x: p.x, z: p.z, scale: 0.76, rot: rand() * Math.PI * 2, inPlanter: true });
    }
  }

  // Curated perimeter & Charleston Park native oak / sycamore groves
  const curatedOaks: Array<[number, number, number]> = [
    // South Charleston Park lush border (Z: 63..67)
    [-54, 65.0, 1.15],
    [-42, 65.5, 1.25],
    [-28, 65.8, 1.12],
    [-14, 66.0, 1.28],
    [8, 65.5, 1.18],
    [24, 65.8, 1.24],
    [42, 65.2, 1.16],
    [58, 64.5, 1.22],
    // East Coast Live Oak Woodland framing Halo & Go (X: 52..72)
    [54, 46, 1.15],
    [60, 50, 1.26],
    [58, 36, 1.18],
    [66, 40, 1.28],
    [60, 22, 1.14],
    [68, 26, 1.25],
    [58, 8, 1.16],
    [66, 12, 1.22],
    [58, -8, 1.20],
    [66, -16, 1.15],
    [60, -32, 1.25],
    // West Shoreline Blvd Oak Buffer (X: -72..-67)
    [-70, 48, 1.20],
    [-70, 32, 1.18],
    [-70, 16, 1.22],
    [-70, -2, 1.15],
    [-70, -22, 1.26],
    [-70, -40, 1.20],
    // North campus woodland backdrop
    [-64, -56, 1.22],
    [-36, -60, 1.18],
    [0, -60, 1.25],
    [34, -60, 1.16],
    [62, -52, 1.24],
    // Close Charleston Rd south garden fringe (between plaza edge Z=52 and bikeway Z=55)
    [-48, 52.5, 0.92],
    [-12, 52.6, 0.95],
    [16, 52.6, 0.94],
    [46, 52.5, 0.96],
  ];

  for (const [x, z, sc] of curatedOaks) {
    if (isClearForTree(x, z)) {
      oakSpots.push({ x, z, scale: sc, rot: rand() * Math.PI * 2 });
    }
  }

  const curatedSycamores: Array<[number, number, number]> = [
    // Tall graceful mottled-bark sycamores near bioswales & Charleston Park
    [-55.0, 38.0, 1.08],
    [-55.5, 22.0, 1.02],
    [-54.5, 49.5, 1.12],
    [-34, 65.5, 1.15],
    [-4, 65.8, 1.18],
    [16, 65.6, 1.12],
    [34, 65.8, 1.15],
    [50, 64.8, 1.10],
    [55.5, 30.0, 1.08],
    [55.0, 16.0, 1.04],
    [56.0, 41.0, 1.14],
    [64.0, 48.0, 1.18],
    [64.0, 18.0, 1.12],
    [64.0, -4.0, 1.16],
    [-69.0, 40.0, 1.14],
    [-69.0, 6.0, 1.10],
    [-69.0, -12.0, 1.12],
    [54.0, -24.0, 1.16],
  ];

  for (const [x, z, sc] of curatedSycamores) {
    if (isClearForTree(x, z)) {
      sycamoreSpots.push({ x, z, scale: sc, rot: rand() * Math.PI * 2 });
    }
  }

  // Materials for Oaks & Sycamores
  const barkTex = ctx.textures.getTreeBark();
  const oakBarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: barkTex.map,
      bumpMap: barkTex.bumpMap,
      bumpScale: 0.06,
      color: '#5c4f44',
      roughness: 0.94,
    }),
  );
  const sycamoreBarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: barkTex.map,
      bumpMap: barkTex.bumpMap,
      bumpScale: 0.04,
      color: '#c9c1b2', // distinctive pale mottled California sycamore bark!
      roughness: 0.88,
    }),
  );

  const oakCanopyMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  applyWindSway(oakCanopyMat, windUniform, 0.095, 1.35, 3.0, 'oak-canopy-wind-v1');

  const sycamoreCanopyMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  applyWindSway(sycamoreCanopyMat, windUniform, 0.125, 1.55, 4.5, 'sycamore-canopy-wind-v1');

  // Build Coast Live Oak InstancedMeshes (trunk + foliage = 2 draw calls for ALL oaks!)
  const oakTrunkGeo = trackGeo(buildCoastLiveOakTrunkGeo());
  const oakCanopyGeo = trackGeo(buildCoastLiveOakCanopyGeo());
  const oakTrunksInst = new THREE.InstancedMesh(oakTrunkGeo, oakBarkMat, oakSpots.length);
  const oakCanopiesInst = new THREE.InstancedMesh(oakCanopyGeo, oakCanopyMat, oakSpots.length);
  oakTrunksInst.castShadow = true;
  oakTrunksInst.receiveShadow = true;
  oakCanopiesInst.castShadow = true;
  oakCanopiesInst.receiveShadow = true;

  oakSpots.forEach((o, i) => {
    const baseY = o.inPlanter ? 0.35 : 0;
    dummy.position.set(o.x, baseY, o.z);
    dummy.rotation.set((rand() - 0.5) * 0.06, o.rot, (rand() - 0.5) * 0.06);
    dummy.scale.set(o.scale, o.scale * (0.94 + rand() * 0.14), o.scale);
    dummy.updateMatrix();
    oakTrunksInst.setMatrixAt(i, dummy.matrix);
    oakCanopiesInst.setMatrixAt(i, dummy.matrix);

    // Subtle hue variation across individual oaks
    colorTmp.setHSL(0.24 + (rand() - 0.5) * 0.03, 0.34, 0.94 + (rand() - 0.5) * 0.12);
    oakCanopiesInst.setColorAt(i, colorTmp);

    if (!o.inPlanter && o.x > -72 && o.x < 72 && o.z > -60 && o.z < 66) {
      colliders.push({
        type: 'cylinder',
        id: `oak-trunk-${i}`,
        x: o.x,
        z: o.z,
        radius: 0.45 * o.scale,
        minY: 0,
        maxY: 3.5,
        tag: 'tree',
      });
    }
  });
  oakTrunksInst.instanceMatrix.needsUpdate = true;
  oakCanopiesInst.instanceMatrix.needsUpdate = true;
  if (oakCanopiesInst.instanceColor) oakCanopiesInst.instanceColor.needsUpdate = true;
  group.add(oakTrunksInst, oakCanopiesInst);

  // Build California Sycamore InstancedMeshes (trunk + foliage = 2 draw calls!)
  const sycTrunkGeo = trackGeo(buildSycamoreTrunkGeo());
  const sycCanopyGeo = trackGeo(buildSycamoreCanopyGeo());
  const sycTrunksInst = new THREE.InstancedMesh(sycTrunkGeo, sycamoreBarkMat, sycamoreSpots.length);
  const sycCanopiesInst = new THREE.InstancedMesh(
    sycCanopyGeo,
    sycamoreCanopyMat,
    sycamoreSpots.length,
  );
  sycTrunksInst.castShadow = true;
  sycTrunksInst.receiveShadow = true;
  sycCanopiesInst.castShadow = true;
  sycCanopiesInst.receiveShadow = true;

  sycamoreSpots.forEach((s, i) => {
    dummy.position.set(s.x, 0, s.z);
    dummy.rotation.set((rand() - 0.5) * 0.05, s.rot, (rand() - 0.5) * 0.05);
    dummy.scale.set(s.scale, s.scale * (0.95 + rand() * 0.15), s.scale);
    dummy.updateMatrix();
    sycTrunksInst.setMatrixAt(i, dummy.matrix);
    sycCanopiesInst.setMatrixAt(i, dummy.matrix);

    if (s.x > -72 && s.x < 72 && s.z > -60 && s.z < 66) {
      colliders.push({
        type: 'cylinder',
        id: `sycamore-trunk-${i}`,
        x: s.x,
        z: s.z,
        radius: 0.36 * s.scale,
        minY: 0,
        maxY: 4.0,
        tag: 'tree',
      });
    }
  });
  sycTrunksInst.instanceMatrix.needsUpdate = true;
  sycCanopiesInst.instanceMatrix.needsUpdate = true;
  group.add(sycTrunksInst, sycCanopiesInst);

  // ============================================================================
  // 4. INSTANCED WIND-SWAYING NATIVE MEADOW GRASSES & POLLINATOR WILDFLOWERS
  // ============================================================================
  const isClearForMeadow = (x: number, z: number): boolean => {
    // Allow planting inside the 5 plaza planter islands!
    for (const p of planterIslands) {
      const dx = (x - p.x) / (p.rx * 0.84);
      const dz = (z - p.z) / (p.rz * 0.84);
      if (dx * dx + dz * dz < 1.0) return true;
    }
    // Otherwise exclude paved plaza, building, bikeways, and walkways
    if (x >= -50.5 && x <= 47.5 && z >= -55 && z <= 51.0) return false;
    if (x >= -58.5 && x <= -48 && z >= -20 && z <= 16) return false; // West arrival forecourt
    if (x >= -65.8 && x <= -58.2) return false; // Shoreline bikeway
    if (z >= 54.6 && z <= 61.8) return false; // Charleston bikeway
    if (Math.abs(x - 2) < 3.4 && z > 48 && z < 63) return false;
    if (Math.abs(x + 35) < 2.8 && z > 48 && z < 63) return false;
    if (Math.abs(x - 36) < 3.0 && z > 48 && z < 63) return false;
    return true;
  };

  const getGroundYForPlant = (x: number, z: number): number => {
    for (const p of planterIslands) {
      const dx = (x - p.x) / (p.rx * 0.88);
      const dz = (z - p.z) / (p.rz * 0.88);
      const d2 = dx * dx + dz * dz;
      if (d2 < 1.0) return 0.42 + (1 - d2) * 0.16;
    }
    return 0;
  };

  // Sample clustered native California garden coordinates (belts + planter islands + bioswale edges)
  const sampleGardenPoint = (clusterBias?: Array<[number, number, number]>): [number, number] | null => {
    for (let tries = 0; tries < 24; tries++) {
      let x: number;
      let z: number;
      if (clusterBias && rand() < 0.72) {
        const [cx, cz, rad] = clusterBias[Math.floor(rand() * clusterBias.length)];
        const ang = rand() * Math.PI * 2;
        const dist = Math.sqrt(rand()) * rad;
        x = cx + Math.cos(ang) * dist;
        z = cz + Math.sin(ang) * dist;
      } else {
        const zoneRoll = rand();
        if (zoneRoll < 0.34) {
          // South Charleston Park & south garden belt
          x = -56 + rand() * 116;
          z = rand() < 0.45 ? 51.2 + rand() * 3.3 : 62.0 + rand() * 5.8;
        } else if (zoneRoll < 0.66) {
          // East native oak woodland & bioswale
          x = 48.5 + rand() * 24;
          z = -12 + rand() * 64;
        } else if (zoneRoll < 0.86) {
          // West Shoreline garden strip & bioswale
          x = rand() < 0.55 ? -57.8 + rand() * 7.0 : -73.0 + rand() * 6.8;
          z = 18 + rand() * 36;
        } else {
          // Plaza planter islands
          const p = planterIslands[Math.floor(rand() * planterIslands.length)];
          const ang = rand() * Math.PI * 2;
          const dist = Math.sqrt(rand()) * 0.80;
          x = p.x + Math.cos(ang) * p.rx * dist;
          z = p.z + Math.sin(ang) * p.rz * dist;
        }
      }
      if (isClearForMeadow(x, z)) return [x, z];
    }
    return null;
  };

  // 4a. Native Meadow Grasses (1,550 swaying California deergrass & purple needlegrass tufts)
  const maxGrass = 1550;
  const grassGeo = trackGeo(buildGrassTuftGeo());
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
  );
  applyWindSway(grassMat, windUniform, 0.14, 2.35, 0.04, 'meadow-grass-wind-v1');

  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, maxGrass);
  grassInst.receiveShadow = true;
  const grassPalette = ['#728a48', '#83944c', '#617a3f', '#a19b5a', '#7c9152', '#959054'];
  let grassPlaced = 0;
  for (let i = 0; i < maxGrass; i++) {
    const pt = sampleGardenPoint();
    if (!pt) continue;
    const [x, z] = pt;
    const y = getGroundYForPlant(x, z);
    const sc = 0.72 + rand() * 0.88;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc * (0.85 + rand() * 0.45), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(grassPlaced, dummy.matrix);
    colorTmp.set(grassPalette[Math.floor(rand() * grassPalette.length)]);
    grassInst.setColorAt(grassPlaced, colorTmp);
    grassPlaced++;
  }
  grassInst.count = grassPlaced;
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  group.add(grassInst);

  // 4b. California Golden Poppies (420 bright orange-gold wildflower clusters)
  const poppyPatches: Array<[number, number, number]> = [
    [-44.5, 27.5, 2.4],
    [-16.8, 14.2, 2.0],
    [25.5, 12.6, 2.0],
    [25.4, 45.8, 2.4],
    [-19.8, 45.2, 2.4],
    [-38, 52.8, 5.5],
    [12, 52.8, 5.0],
    [51.5, 32, 5.5],
    [52.0, 44, 5.0],
    [-53.5, 34, 4.5],
    [-16, 63.5, 6.0],
    [26, 63.8, 6.0],
  ];
  const maxPoppies = 420;
  const poppyGeo = trackGeo(buildPoppyGeo());
  const poppyMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  applyWindSway(poppyMat, windUniform, 0.16, 2.7, 0.03, 'poppy-wind-v1');

  const poppyInst = new THREE.InstancedMesh(poppyGeo, poppyMat, maxPoppies);
  let poppyPlaced = 0;
  for (let i = 0; i < maxPoppies; i++) {
    const pt = sampleGardenPoint(poppyPatches);
    if (!pt) continue;
    const [x, z] = pt;
    const y = getGroundYForPlant(x, z);
    const sc = 0.85 + rand() * 0.65;
    dummy.position.set(x, y, z);
    dummy.rotation.set((rand() - 0.5) * 0.2, rand() * Math.PI * 2, (rand() - 0.5) * 0.2);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    poppyInst.setMatrixAt(poppyPlaced++, dummy.matrix);
  }
  poppyInst.count = poppyPlaced;
  poppyInst.instanceMatrix.needsUpdate = true;
  group.add(poppyInst);

  // 4c. Purple Lavender & Cleveland Sage Spires (380 pollinator tufts)
  const lavenderPatches: Array<[number, number, number]> = [
    [-16.8, 14.2, 2.1],
    [25.5, 12.6, 2.1],
    [-44.5, 27.5, 2.4],
    [50.8, 22, 5.0],
    [52.5, 38, 5.0],
    [-53.0, 44, 4.2],
    [-26, 52.8, 5.0],
    [28, 52.8, 5.0],
    [42, 63.5, 5.5],
  ];
  const maxLavender = 380;
  const lavenderGeo = trackGeo(buildLavenderSpireGeo());
  const lavenderMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.82,
    }),
  );
  applyWindSway(lavenderMat, windUniform, 0.13, 2.45, 0.05, 'lavender-wind-v1');

  const lavenderInst = new THREE.InstancedMesh(lavenderGeo, lavenderMat, maxLavender);
  let lavenderPlaced = 0;
  for (let i = 0; i < maxLavender; i++) {
    const pt = sampleGardenPoint(lavenderPatches);
    if (!pt) continue;
    const [x, z] = pt;
    const y = getGroundYForPlant(x, z);
    const sc = 0.82 + rand() * 0.65;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    lavenderInst.setMatrixAt(lavenderPlaced++, dummy.matrix);
  }
  lavenderInst.count = lavenderPlaced;
  lavenderInst.instanceMatrix.needsUpdate = true;
  group.add(lavenderInst);

  // 4d. Narrowleaf Milkweed & Yarrow Monarch Pollinator Patches (320 clusters)
  const milkweedPatches: Array<[number, number, number]> = [
    [52.0, 34, 5.5],
    [53.5, 24, 5.0],
    [49.0, 48, 5.0],
    [-53.5, 28, 4.5],
    [-42, 52.8, 5.0],
    [25.4, 45.8, 2.5],
    [-19.8, 45.2, 2.5],
    [-6, 63.8, 6.0],
  ];
  const maxMilkweed = 320;
  const milkweedGeo = trackGeo(buildMilkweedClusterGeo());
  const milkweedMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.82,
    }),
  );
  applyWindSway(milkweedMat, windUniform, 0.13, 2.25, 0.05, 'milkweed-wind-v1');

  const milkweedInst = new THREE.InstancedMesh(milkweedGeo, milkweedMat, maxMilkweed);
  let milkweedPlaced = 0;
  for (let i = 0; i < maxMilkweed; i++) {
    const pt = sampleGardenPoint(milkweedPatches);
    if (!pt) continue;
    const [x, z] = pt;
    const y = getGroundYForPlant(x, z);
    const sc = 0.85 + rand() * 0.62;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    milkweedInst.setMatrixAt(milkweedPlaced++, dummy.matrix);
  }
  milkweedInst.count = milkweedPlaced;
  milkweedInst.instanceMatrix.needsUpdate = true;
  group.add(milkweedInst);

  const setGraphicsQuality = (quality: GraphicsQuality) => {
    const factor = quality === 'high' ? 1.0 : quality === 'medium' ? 0.68 : 0.40;
    grassInst.count = Math.floor(grassPlaced * factor);
    poppyInst.count = Math.floor(poppyPlaced * factor);
    lavenderInst.count = Math.floor(lavenderPlaced * factor);
    milkweedInst.count = Math.floor(milkweedPlaced * factor);
  };
  setGraphicsQuality(ctx.getGraphicsQuality());

  const update = (_dt: number, elapsed: number) => {
    windUniform.value = elapsed;
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    group.clear();
  };

  return {
    group,
    colliders,
    update,
    setGraphicsQuality,
    dispose,
  };
}
