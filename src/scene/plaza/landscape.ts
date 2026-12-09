import * as THREE from 'three';
import type {
  Collider,
  GraphicsQuality,
  SceneModuleContext,
} from '../../types/world';
import {
  ROOMS,
  SITE_ANCHORS,
  STAIR_RAMPS,
  STREET_BOUNDS,
  STRUCTURAL_COLUMNS,
  TERRACE_BOUNDS,
  splitWallSegments,
  type DoorwayOpening,
} from '../siteLayout';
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

/**
 * Builds a fine, densely tufted California rosemary / coastal sage / native shrub cluster
 * (varied deeper olive, rosemary green, and silvery coastal sage sprigs) for the street-side
 * concrete retaining-wall planting beds (Photo 4 / 02cc91e7.jpg).
 */
function buildNativeShrubMoundGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const palette = ['#2a3e22', '#344c2b', '#415b36', '#4f6841', '#5c7451', '#485f47'];

  // 14 compact irregular tufted foliage sub-clusters (no oversized uniform sphere domes!)
  const tufts: Array<{ x: number; y: number; z: number; rx: number; ry: number; rz: number; rot: number; ci: number }> = [
    { x: 0.0, y: 0.14, z: 0.0, rx: 0.21, ry: 0.15, rz: 0.19, rot: 0.2, ci: 0 },
    { x: 0.16, y: 0.13, z: 0.07, rx: 0.16, ry: 0.13, rz: 0.15, rot: 0.9, ci: 1 },
    { x: -0.17, y: 0.12, z: -0.06, rx: 0.17, ry: 0.12, rz: 0.15, rot: 1.7, ci: 2 },
    { x: 0.08, y: 0.11, z: -0.14, rx: 0.15, ry: 0.11, rz: 0.14, rot: 2.3, ci: 0 },
    { x: -0.09, y: 0.12, z: 0.14, rx: 0.16, ry: 0.12, rz: 0.14, rot: 0.5, ci: 3 },
    { x: 0.24, y: 0.09, z: -0.05, rx: 0.14, ry: 0.10, rz: 0.13, rot: 1.2, ci: 4 },
    { x: -0.25, y: 0.09, z: 0.06, rx: 0.14, ry: 0.10, rz: 0.13, rot: 2.8, ci: 5 },
    { x: 0.04, y: 0.23, z: 0.03, rx: 0.14, ry: 0.12, rz: 0.13, rot: 0.7, ci: 2 },
    { x: -0.09, y: 0.21, z: -0.03, rx: 0.13, ry: 0.11, rz: 0.12, rot: 1.9, ci: 3 },
    { x: 0.13, y: 0.20, z: -0.05, rx: 0.12, ry: 0.11, rz: 0.12, rot: 2.5, ci: 4 },
    { x: -0.02, y: 0.19, z: 0.11, rx: 0.12, ry: 0.10, rz: 0.11, rot: 1.1, ci: 5 },
    { x: 0.02, y: 0.29, z: -0.02, rx: 0.11, ry: 0.09, rz: 0.10, rot: 0.4, ci: 4 },
    { x: -0.15, y: 0.16, z: 0.08, rx: 0.11, ry: 0.10, rz: 0.11, rot: 2.1, ci: 1 },
    { x: 0.19, y: 0.16, z: 0.10, rx: 0.11, ry: 0.09, rz: 0.10, rot: 1.5, ci: 3 },
  ];

  for (const t of tufts) {
    const g = new THREE.DodecahedronGeometry(1.0, 0);
    g.scale(t.rx, t.ry, t.rz);
    g.rotateY(t.rot);
    g.rotateX((t.ci - 2.5) * 0.14);
    g.translate(t.x, t.y, t.z);
    parts.push(tintGeometry(g, palette[t.ci % palette.length]));
  }

  // 8 slender outward-arching rosemary / coastal sage leafy shoots for natural feathery edges
  for (let s = 0; s < 8; s++) {
    const ang = (s / 8) * Math.PI * 2 + 0.3;
    const h = 0.22 + (s % 3) * 0.07;
    const shoot = new THREE.ConeGeometry(0.032, h, 3);
    shoot.translate(0, h * 0.5, 0);
    shoot.rotateZ(0.32 + (s % 2) * 0.16);
    shoot.rotateY(ang);
    shoot.translate(Math.cos(ang) * 0.14, 0.12 + (s % 2) * 0.05, Math.sin(ang) * 0.14);
    parts.push(tintGeometry(shoot, palette[(s + 2) % palette.length]));
  }

  return mergeGeometries(parts);
}

/** Checks if a candidate (x, z) point avoids buildings, terrace, Visitor Drive street, plaza, bikeways, artworks & columns */
function isClearForTree(x: number, z: number): boolean {
  // North Office Wing + Elevated Concrete Terrace + South Outdoor Art Plaza core
  if (x >= TERRACE_BOUNDS.minX - 2.5 && x <= TERRACE_BOUNDS.maxX + 3.0 && z >= -57 && z <= 16.8) {
    return false;
  }
  if (x >= ROOMS.plaza.minX - 2.0 && x <= ROOMS.plaza.maxX + 2.0 && z >= 24.0 && z <= ROOMS.plaza.maxZ + 1.2) {
    return false;
  }
  // Visitor Drive street & Shoreline/Alta road extensions (ZERO trees on street!)
  if (z >= STREET_BOUNDS.minZ - 1.5 && z <= STREET_BOUNDS.maxZ + 1.8) return false;
  // Shoreline Blvd & Charleston Rd (Z=60.5) bikeways
  if (x >= -66.8 && x <= -57.2) return false;
  if (z >= 56.8 && z <= 64.2) return false;
  // West lower forecourt & GBike corral (X:[-58.5,-52], Z:[-20,17])
  if (x >= -58.5 && x <= -51.5 && z >= -20 && z <= 17.0) return false;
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
  if (Math.abs(x - 2) < 4.5 && z > 48 && z < 66) return false;
  if (Math.abs(x + 35) < 4.0 && z > 46 && z < 66) return false;
  if (Math.abs(x - 36) < 4.2 && z > 50 && z < 66) return false;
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
    // All 5 sculpted planter islands cleanly south of Visitor Drive & clear of crosswalks & artworks!
    { x: -45.2, z: 35.5, rx: 2.8, rz: 2.0, rot: 0.35, hasOak: true },
    { x: -11.5, z: 28.5, rx: 2.4, rz: 1.7, rot: -0.18, hasOak: false },
    { x: 18.5, z: 28.8, rx: 2.5, rz: 1.7, rot: 0.22, hasOak: false },
    { x: 23.6, z: 52.0, rx: 2.6, rz: 1.8, rot: -0.32, hasOak: true },
    { x: -21.5, z: 48.2, rx: 2.8, rz: 2.0, rot: 0.25, hasOak: true },
  ];

  // Street-side retaining wall planter beds along Z:[16.18, 16.78] between stairs (Photo 1!)
  // Inset 0.66m from each stair/ramp opening to sit strictly inside hardscape.ts's dark mulch troughs!
  const stairCutouts: DoorwayOpening[] = STAIR_RAMPS.map((sr) => ({
    id: `plant-cut-${sr.id}`,
    label: sr.label,
    minSpan: sr.minX,
    maxSpan: sr.maxX,
    height: 1.4,
  }));
  const retainingPlanterBeds: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> =
    splitWallSegments(TERRACE_BOUNDS.minX, TERRACE_BOUNDS.maxX, stairCutouts)
      .filter((seg) => seg.end - seg.start >= 2.0)
      .map((seg) => ({
        minX: seg.start + 0.66,
        maxX: seg.end - 0.66,
        minZ: 16.18,
        maxZ: 16.78,
      }));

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
    // West Bioswale bordering Shoreline arrival & rock gardens (strictly south of Visitor Drive!)
    {
      pts: [
        [-54.5, 26.0],
        [-53.2, 34.0],
        [-54.4, 42.5],
        [-52.0, 50.8],
      ],
      width: 3.2,
    },
    // South-West Bioswale along Charleston Rd border (clear of south GBike rack at X=-22 & bikeway Z=60.5)
    {
      pts: [
        [-48.0, 56.6],
        [-41.5, 56.4],
        [-34.5, 56.6],
        [-28.2, 56.5],
      ],
      width: 2.0,
    },
    // East Oak Grove Bioswale framing Halo & Go (starts cleanly south of Visitor Drive!)
    {
      pts: [
        [53.0, 26.2],
        [54.2, 35.0],
        [52.8, 44.5],
        [50.0, 53.5],
      ],
      width: 3.4,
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

  // Curated perimeter & Charleston Park native oak / sycamore groves (ZERO trees inside Visitor Drive!)
  const curatedOaks: Array<[number, number, number]> = [
    // South Charleston Park lush border (Z: 66..68, cleanly south of Charleston Bikeway Z=60.5!)
    [-54, 66.2, 1.15],
    [-42, 66.8, 1.25],
    [-28, 67.0, 1.12],
    [-14, 67.2, 1.28],
    [8, 66.8, 1.18],
    [24, 67.0, 1.24],
    [42, 66.5, 1.16],
    [58, 66.0, 1.22],
    // East Coast Live Oak Woodland framing Halo, Go & East Terrace (clear of Visitor Drive Z:[15.5,25.8]!)
    [54, 48, 1.15],
    [60, 52, 1.26],
    [58, 37, 1.18],
    [66, 41, 1.28],
    [60, 29, 1.14],
    [68, 29, 1.25],
    [57, 11, 1.16],
    [66, 12, 1.22],
    [58, -8, 1.20],
    [66, -16, 1.15],
    [60, -32, 1.25],
    // West Shoreline Blvd Oak Buffer (X: -72..-67, clear of Visitor Drive Z:[15.5,25.8]!)
    [-70, 48, 1.20],
    [-70, 33, 1.18],
    [-70, 12, 1.22],
    [-70, -2, 1.15],
    [-70, -22, 1.26],
    [-70, -40, 1.20],
    // North campus woodland backdrop
    [-64, -56, 1.22],
    [-36, -60, 1.18],
    [0, -60, 1.25],
    [34, -60, 1.16],
    [62, -52, 1.24],
    // South Charleston Rd outer lawn fringe (Z = 64.8, cleanly south of bikeway!)
    [-48, 64.8, 0.96],
    [-12, 65.0, 0.98],
    [16, 65.0, 0.96],
    [48, 64.8, 0.98],
  ];

  for (const [x, z, sc] of curatedOaks) {
    if (isClearForTree(x, z)) {
      oakSpots.push({ x, z, scale: sc, rot: rand() * Math.PI * 2 });
    }
  }

  const curatedSycamores: Array<[number, number, number]> = [
    // Tall graceful mottled-bark sycamores near bioswales & Charleston Park (clear of Visitor Drive!)
    [-55.0, 38.0, 1.08],
    [-55.5, 29.0, 1.02],
    [-54.5, 50.5, 1.12],
    [-34, 66.8, 1.15],
    [-4, 67.0, 1.18],
    [16, 66.8, 1.12],
    [34, 67.0, 1.15],
    [50, 66.2, 1.10],
    [55.5, 31.5, 1.08],
    [54.5, 12.0, 1.04],
    [56.0, 42.5, 1.14],
    [64.0, 49.0, 1.18],
    [64.0, 10.0, 1.12],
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
  // 4. STREET-SIDE RETAINING WALL SHRUBS + INSTANCED WIND-SWAYING MEADOW FLORA
  // ============================================================================
  // 4.0 Lush California native shrubs planted densely along the base of the concrete retaining wall (Photo 1!)
  const shrubMoundGeo = trackGeo(buildNativeShrubMoundGeo());
  const shrubMoundMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.0,
      flatShading: true,
    }),
  );
  applyWindSway(shrubMoundMat, windUniform, 0.055, 1.9, 0.06, 'retaining-shrub-wind-v1');

  const retainingShrubSpots: Array<{ x: number; z: number; sx: number; sy: number; sz: number; rot: number }> = [];
  for (const bed of retainingPlanterBeds) {
    const span = bed.maxX - bed.minX;
    const count = Math.max(10, Math.floor(span * 2.25));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const sx = bed.minX + t * span + (rand() - 0.5) * 0.32;
      const sz = bed.minZ + 0.08 + rand() * (bed.maxZ - bed.minZ - 0.16);
      const scaleBase = 0.72 + rand() * 0.48;
      retainingShrubSpots.push({
        x: Math.max(bed.minX, Math.min(bed.maxX, sx)),
        z: sz,
        sx: scaleBase * (0.85 + rand() * 0.42),
        sy: scaleBase * (0.68 + rand() * 0.62),
        sz: scaleBase * (0.76 + rand() * 0.30),
        rot: rand() * Math.PI * 2,
      });
    }
  }
  const retainingShrubsInst = new THREE.InstancedMesh(
    shrubMoundGeo,
    shrubMoundMat,
    retainingShrubSpots.length,
  );
  retainingShrubsInst.castShadow = true;
  retainingShrubsInst.receiveShadow = true;
  retainingShrubSpots.forEach((s, i) => {
    dummy.position.set(s.x, 0.10, s.z);
    dummy.rotation.set(0, s.rot, 0);
    dummy.scale.set(s.sx, s.sy, s.sz);
    dummy.updateMatrix();
    retainingShrubsInst.setMatrixAt(i, dummy.matrix);
    // Rich deeper coastal California olive / silvery sage tint variation (prevents pale washout in noon sun!)
    const hue = i % 4 === 0 ? 0.30 + (rand() - 0.5) * 0.03 : 0.24 + (rand() - 0.5) * 0.035;
    const sat = i % 4 === 0 ? 0.18 + rand() * 0.12 : 0.26 + rand() * 0.14;
    const lit = 0.74 + rand() * 0.22;
    colorTmp.setHSL(hue, sat, lit);
    retainingShrubsInst.setColorAt(i, colorTmp);
  });
  retainingShrubsInst.instanceMatrix.needsUpdate = true;
  if (retainingShrubsInst.instanceColor) retainingShrubsInst.instanceColor.needsUpdate = true;
  group.add(retainingShrubsInst);

  const isInsideRetainingBed = (x: number, z: number): boolean => {
    for (const bed of retainingPlanterBeds) {
      if (x >= bed.minX && x <= bed.maxX && z >= bed.minZ && z <= bed.maxZ) return true;
    }
    return false;
  };

  const isClearForMeadow = (x: number, z: number): boolean => {
    // Allow planting inside the 5 South Art Plaza planter islands!
    for (const p of planterIslands) {
      const dx = (x - p.x) / (p.rx * 0.84);
      const dz = (z - p.z) / (p.rz * 0.84);
      if (dx * dx + dz * dz < 1.0) return true;
    }
    // Allow lush grasses & wildflowers inside the 4 street-side retaining wall planter beds!
    if (isInsideRetainingBed(x, z)) return true;

    // Exclude Elevated Terrace, North Office Wing, South Art Plaza, Visitor Drive Street & Bikeways!
    if (x >= TERRACE_BOUNDS.minX - 0.8 && x <= TERRACE_BOUNDS.maxX + 0.8 && z >= -55 && z <= 16.5) {
      return false;
    }
    if (z >= STREET_BOUNDS.minZ - 0.2 && z <= STREET_BOUNDS.maxZ + 0.6) return false; // Visitor Drive street!
    if (x >= ROOMS.plaza.minX - 1.2 && x <= ROOMS.plaza.maxX + 1.2 && z >= 24.2 && z <= ROOMS.plaza.maxZ + 0.3) {
      return false;
    }
    if (x >= -58.5 && x <= -51.8 && z >= -20 && z <= 17.0) return false; // West arrival forecourt
    if (x >= 46.0 && x <= 51.8 && z >= -20 && z <= 17.0) return false; // East garden apron
    if (x >= -65.8 && x <= -58.2) return false; // Shoreline bikeway
    if (z >= 57.4 && z <= 63.6) return false; // Charleston bikeway (Z = 60.5)
    if (Math.abs(x - 2) < 3.4 && z > 52 && z < 65) return false;
    if (Math.abs(x + 35) < 2.8 && z > 52 && z < 65) return false;
    if (Math.abs(x - 36) < 3.0 && z > 52 && z < 65) return false;
    return true;
  };

  const getGroundYForPlant = (x: number, z: number): number => {
    for (const p of planterIslands) {
      const dx = (x - p.x) / (p.rx * 0.88);
      const dz = (z - p.z) / (p.rz * 0.88);
      const d2 = dx * dx + dz * dz;
      if (d2 < 1.0) return 0.42 + (1 - d2) * 0.16;
    }
    if (isInsideRetainingBed(x, z)) return 0.12;
    return 0;
  };

  const sampleRetainingBedPoint = (): [number, number] => {
    const bed = retainingPlanterBeds[Math.floor(rand() * retainingPlanterBeds.length)];
    return [
      bed.minX + rand() * (bed.maxX - bed.minX),
      bed.minZ + rand() * (bed.maxZ - bed.minZ),
    ];
  };

  // Sample clustered native California garden coordinates (belts + planter islands + retaining beds + bioswale edges)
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
        if (zoneRoll < 0.30) {
          // South Charleston Park & south garden belt (cleanly clear of Charleston Bikeway Z:[57.4,63.6])
          x = -56 + rand() * 116;
          z = rand() < 0.25 ? 56.6 + rand() * 0.7 : 63.8 + rand() * 4.8;
        } else if (zoneRoll < 0.58) {
          // East native oak woodland & bioswale
          x = 49.5 + rand() * 23;
          z = rand() < 0.7 ? 25.2 + rand() * 31 : -12 + rand() * 27;
        } else if (zoneRoll < 0.76) {
          // West Shoreline garden strip & bioswale (strictly south of Visitor Drive!)
          x = rand() < 0.55 ? -57.8 + rand() * 7.0 : -73.0 + rand() * 6.8;
          z = 25.2 + rand() * 31;
        } else if (zoneRoll < 0.89) {
          // Plaza planter islands
          const p = planterIslands[Math.floor(rand() * planterIslands.length)];
          const ang = rand() * Math.PI * 2;
          const dist = Math.sqrt(rand()) * 0.80;
          x = p.x + Math.cos(ang) * p.rx * dist;
          z = p.z + Math.sin(ang) * p.rz * dist;
        } else {
          // Street-side retaining wall planter troughs (Photo 1!)
          [x, z] = sampleRetainingBedPoint();
        }
      }
      if (isClearForMeadow(x, z)) return [x, z];
    }
    return null;
  };

  // 4a. Native Meadow & Retaining-Wall Ornamental Grasses (1,620 swaying California deergrass & fountain grass tufts)
  const maxGrass = 1620;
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

  // First guarantee lush ornamental fountain grasses along ALL 5 street-side concrete retaining-wall beds (Photo 4!)
  const retainingGrassPalette = ['#4b6136', '#5a703e', '#6d7c4a', '#8e8959', '#445934', '#637846'];
  for (let i = 0; i < 180 && grassPlaced < maxGrass; i++) {
    const [x, z] = sampleRetainingBedPoint();
    // Taller wispy fountain-grass plume clusters flanking the Pinwheel retaining wall (Photo 4 detail!)
    const isFeaturePlume = (x >= -27.6 && x <= -25.4) || (x >= -15.8 && x <= -13.8);
    const sc = isFeaturePlume ? 1.15 + rand() * 0.55 : 0.62 + rand() * 0.48;
    dummy.position.set(x, 0.11, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc * (isFeaturePlume ? 1.35 + rand() * 0.45 : 0.85 + rand() * 0.42), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(grassPlaced, dummy.matrix);
    colorTmp.set(retainingGrassPalette[Math.floor(rand() * retainingGrassPalette.length)]);
    grassInst.setColorAt(grassPlaced, colorTmp);
    grassPlaced++;
  }
  for (let i = grassPlaced; i < maxGrass; i++) {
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
    [-45.2, 35.5, 2.2],
    [-11.5, 28.5, 1.9],
    [18.5, 28.8, 1.9],
    [23.6, 52.0, 2.1],
    [-21.5, 48.2, 2.2],
    [-38, 56.6, 4.5],
    [51.5, 34, 5.5],
    [52.0, 45, 5.0],
    [-53.5, 36, 4.5],
    [-16, 65.2, 6.0],
    [26, 65.5, 6.0],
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
  for (let i = 0; i < 45; i++) {
    const [x, z] = sampleRetainingBedPoint();
    const sc = 0.80 + rand() * 0.50;
    dummy.position.set(x, 0.12, z);
    dummy.rotation.set((rand() - 0.5) * 0.18, rand() * Math.PI * 2, (rand() - 0.5) * 0.18);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    poppyInst.setMatrixAt(poppyPlaced++, dummy.matrix);
  }
  for (let i = poppyPlaced; i < maxPoppies; i++) {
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

  // 4c. Purple Lavender & Cleveland Sage Spires (400 pollinator tufts — including retaining-wall beds!)
  const lavenderPatches: Array<[number, number, number]> = [
    [-11.5, 28.5, 1.9],
    [18.5, 28.8, 1.9],
    [-45.2, 35.5, 2.2],
    [51.2, 29, 4.5],
    [52.5, 40, 5.0],
    [-53.0, 44, 4.2],
    [-34, 56.6, 4.0],
    [42, 65.2, 5.5],
  ];
  const maxLavender = 400;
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
  for (let i = 0; i < 85; i++) {
    const [x, z] = sampleRetainingBedPoint();
    const sc = 0.85 + rand() * 0.55;
    dummy.position.set(x, 0.12, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    lavenderInst.setMatrixAt(lavenderPlaced++, dummy.matrix);
  }
  for (let i = lavenderPlaced; i < maxLavender; i++) {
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
    [52.0, 35, 5.5],
    [53.0, 29, 4.5],
    [49.5, 49, 5.0],
    [-53.5, 31, 4.5],
    [-42, 56.6, 4.5],
    [23.6, 52.0, 2.2],
    [-21.5, 48.2, 2.2],
    [-6, 65.4, 6.0],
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
