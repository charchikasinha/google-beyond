import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {
  AABBCollider,
  Collider,
  CylinderCollider,
  Interactable,
  ProceduralTextureLibrary,
  SeatSpot,
  TimeOfDay,
  WorldFrameState,
} from '../../types/world';
import {
  BUILDING_BOUNDS,
  CONCOURSE_CEILING_Y,
  INTERIOR_FLOOR_Y,
  PATIO_DECK_Y,
  ROOMS,
  STANDARD_CEILING_Y,
  TERRACE_Y,
} from '../siteLayout';

export class DisposableRegistry {
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly materials = new Set<THREE.Material>();
  private readonly textures = new Set<THREE.Texture>();

  trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.add(geo);
    return geo;
  }

  trackMat<T extends THREE.Material>(mat: T): T {
    this.materials.add(mat);
    return mat;
  }

  trackTex<T extends THREE.Texture>(tex: T): T {
    this.textures.add(tex);
    return tex;
  }

  dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.geometries.clear();
    this.materials.clear();
    this.textures.clear();
  }
}

export interface ManagedInteriorLight {
  light: THREE.PointLight;
  baseIntensity: number;
  nightIntensity: number;
}

export interface ManagedEmissive {
  material: THREE.MeshStandardMaterial;
  dayIntensity: number;
  nightIntensity: number;
}

export type InteriorUpdatable = (
  dt: number,
  elapsed: number,
  state: WorldFrameState,
  warmth: number,
) => void;

export interface SharedInteriorMaterials {
  terrazzoFloor: THREE.MeshStandardMaterial;
  blondeOakFloor: THREE.MeshStandardMaterial;
  storeHoneyOakFloor: THREE.MeshStandardMaterial;
  birchFloor: THREE.MeshStandardMaterial;
  huddleOakFloor: THREE.MeshStandardMaterial;
  darkWalnutDeck: THREE.MeshStandardMaterial;
  darkWalnutSlats: THREE.MeshStandardMaterial;
  blondeOak: THREE.MeshStandardMaterial;
  paleWhiteOak: THREE.MeshStandardMaterial;
  paleBirchPanel: THREE.MeshStandardMaterial;
  warmOak: THREE.MeshStandardMaterial;
  drumOak: THREE.MeshStandardMaterial;
  drumOakDark: THREE.MeshStandardMaterial;
  flutedOak: THREE.MeshStandardMaterial;
  douglasFir: THREE.MeshStandardMaterial;
  acousticSlats: THREE.MeshStandardMaterial;
  teakWood: THREE.MeshStandardMaterial;
  birchWood: THREE.MeshStandardMaterial;
  corkWall: THREE.MeshStandardMaterial;
  chalkPlaster: THREE.MeshStandardMaterial;
  storeCeilingWhite: THREE.MeshStandardMaterial;
  venetianPlaster: THREE.MeshStandardMaterial;
  honedMarble: THREE.MeshStandardMaterial;
  whiteSubwayTile: THREE.MeshStandardMaterial;
  travertine: THREE.MeshStandardMaterial;
  acousticFeltDark: THREE.MeshStandardMaterial;
  acousticFeltWarm: THREE.MeshStandardMaterial;
  boucleCream: THREE.MeshStandardMaterial;
  charcoalWovenFabric: THREE.MeshStandardMaterial;
  lightGreyFabric: THREE.MeshStandardMaterial;
  matteBlackMetal: THREE.MeshStandardMaterial;
  matteDarkBronze: THREE.MeshStandardMaterial;
  matteCharcoalShell: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  champagneAluminum: THREE.MeshStandardMaterial;
  warmBrass: THREE.MeshStandardMaterial;
  glassClear: THREE.MeshPhysicalMaterial;
  glassFrosted: THREE.MeshPhysicalMaterial;
  fabricOatmeal: THREE.MeshStandardMaterial;
  fabricTerracotta: THREE.MeshStandardMaterial;
  fabricSage: THREE.MeshStandardMaterial;
  fabricSlate: THREE.MeshStandardMaterial;
  fabricMustard: THREE.MeshStandardMaterial;
  cafeSageShell: THREE.MeshStandardMaterial;
  cafeTerracottaShell: THREE.MeshStandardMaterial;
  cafeCreamShell: THREE.MeshStandardMaterial;
  cafeConcreteFloor: THREE.MeshStandardMaterial;
  cafeGreenSubwayTile: THREE.MeshStandardMaterial;
  cafeEmbossedWhiteTile: THREE.MeshStandardMaterial;
  cafeTerracottaBanquette: THREE.MeshStandardMaterial;
  cafeForestBanquette: THREE.MeshStandardMaterial;
  cafeChairOrange: THREE.MeshStandardMaterial;
  cafeChairBeige: THREE.MeshStandardMaterial;
  cafeChairWhite: THREE.MeshStandardMaterial;
  cafeChairBlue: THREE.MeshStandardMaterial;
  cafeWhiteTable: THREE.MeshStandardMaterial;
  cafePartitionCream: THREE.MeshStandardMaterial;
  cafeTealPlanter: THREE.MeshStandardMaterial;
  cafeHempRope: THREE.MeshStandardMaterial;
  cafeBlondeOakCeiling: THREE.MeshStandardMaterial;
  cafeBlondeOakCofferPanel: THREE.MeshStandardMaterial;
  cafeBlondeOakArch: THREE.MeshStandardMaterial;
  cafeVitrineGlass: THREE.MeshPhysicalMaterial;
  terracottaCeramic: THREE.MeshStandardMaterial;
  creamCeramic: THREE.MeshStandardMaterial;
  oliveFoliage: THREE.MeshStandardMaterial;
  ficusFoliage: THREE.MeshStandardMaterial;
  trailingIvyDark: THREE.MeshStandardMaterial;
  trailingIvyBright: THREE.MeshStandardMaterial;
  pendantGlow: THREE.MeshStandardMaterial;
  coveGlow: THREE.MeshStandardMaterial;
  coolCoolerGlow: THREE.MeshStandardMaterial;
  accentBlueGlow: THREE.MeshStandardMaterial;
}

export interface InteriorBuildContext {
  root: THREE.Group;
  textures: ProceduralTextureLibrary;
  registry: DisposableRegistry;
  materials: SharedInteriorMaterials;
  colliders: Collider[];
  interactables: Interactable[];
  seats: SeatSpot[];
  lights: ManagedInteriorLight[];
  emissives: ManagedEmissive[];
  updatables: InteriorUpdatable[];
}

export function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function makeCanvas2D(
  width: number,
  height: number,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to create 2D canvas context for interior textures');
  }
  return [canvas, ctx];
}

export function getInteriorLightWarmth(time: TimeOfDay): number {
  switch (time) {
    case 'morning':
      return 0.28;
    case 'afternoon':
      return 0.16;
    case 'golden-hour':
      return 0.58;
    case 'sunset':
      return 0.85;
    case 'night':
      return 1.0;
    default:
      return 0.3;
  }
}

function buildOakPlankTexture(
  registry: DisposableRegistry,
  baseRgb: [number, number, number],
  repeatX: number,
  repeatY: number,
  seed: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const rand = createRng(seed);

  ctxD.fillStyle = '#b49a76';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#686868';
  ctxB.fillRect(0, 0, size, size);

  const rows = 10;
  const plankH = size / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * plankH;
    const joint = Math.floor(rand() * size);
    const segments = [
      { x: 0, w: joint },
      { x: joint, w: size - joint },
    ];
    for (const seg of segments) {
      if (seg.w < 4) continue;
      const v = Math.floor((rand() - 0.5) * 18);
      const red = Math.min(255, Math.max(0, baseRgb[0] + v));
      const grn = Math.min(255, Math.max(0, baseRgb[1] + Math.floor(v * 0.85)));
      const blu = Math.min(255, Math.max(0, baseRgb[2] + Math.floor(v * 0.65)));
      ctxD.fillStyle = `rgb(${red},${grn},${blu})`;
      ctxD.fillRect(seg.x + 1, y + 1, seg.w - 2, plankH - 2);

      for (let g = 0; g < 12; g++) {
        const gy = y + 3 + rand() * (plankH - 6);
        ctxD.strokeStyle =
          rand() > 0.48 ? 'rgba(92, 66, 38, 0.11)' : 'rgba(255, 244, 224, 0.14)';
        ctxD.lineWidth = 0.8 + rand() * 1.1;
        ctxD.beginPath();
        ctxD.moveTo(seg.x + 1, gy);
        ctxD.bezierCurveTo(
          seg.x + seg.w * 0.33,
          gy + (rand() - 0.5) * 4,
          seg.x + seg.w * 0.66,
          gy + (rand() - 0.5) * 4,
          seg.x + seg.w - 1,
          gy,
        );
        ctxD.stroke();
      }

      ctxB.fillStyle = '#c8c8c8';
      ctxB.fillRect(seg.x + 1, y + 1, seg.w - 2, plankH - 2);
    }
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  return { map, bumpMap };
}

function buildFineQuarterSawnOakTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const rand = createRng(5209);

  ctxD.fillStyle = '#dfd0b8';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#909090';
  ctxB.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const y = rand() * size;
    const isDark = rand() > 0.45;
    ctxD.strokeStyle = isDark ? 'rgba(148, 118, 82, 0.14)' : 'rgba(255, 248, 236, 0.18)';
    ctxD.lineWidth = 0.7 + rand() * 2.1;
    ctxD.beginPath();
    ctxD.moveTo(0, y);
    ctxD.bezierCurveTo(
      size * 0.3,
      y + (rand() - 0.5) * 3.5,
      size * 0.7,
      y + (rand() - 0.5) * 3.5,
      size,
      y,
    );
    ctxD.stroke();

    ctxB.strokeStyle = isDark ? 'rgba(65, 65, 65, 0.25)' : 'rgba(205, 205, 205, 0.22)';
    ctxB.lineWidth = 1.1;
    ctxB.beginPath();
    ctxB.moveTo(0, y);
    ctxB.lineTo(size, y);
    ctxB.stroke();
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  return { map, bumpMap };
}

function buildVenetianPlasterTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const rand = createRng(6311);

  ctxD.fillStyle = '#ebe4d8';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  const washes = ['#f2ece2', '#e4dbcc', '#ede7dc', '#dfd5c5', '#f5f0e7'];
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 28 + rand() * 88;
    const ry = 14 + rand() * 48;
    ctxD.fillStyle = washes[Math.floor(rand() * washes.length)];
    ctxD.globalAlpha = 0.12 + rand() * 0.14;
    ctxD.beginPath();
    ctxD.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctxD.fill();

    const bv = 112 + Math.floor(rand() * 34);
    ctxB.fillStyle = `rgba(${bv},${bv},${bv},0.16)`;
    ctxB.beginPath();
    ctxB.ellipse(x, y, rx * 0.85, ry * 0.85, rand() * Math.PI, 0, Math.PI * 2);
    ctxB.fill();
  }
  ctxD.globalAlpha = 1;

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  return { map, bumpMap };
}

function buildHonedMarbleTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const rand = createRng(7123);

  ctxD.fillStyle = '#f3efe9';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#888888';
  ctxB.fillRect(0, 0, size, size);

  // Soft cloudy warm quartz patches
  for (let i = 0; i < 48; i++) {
    ctxD.fillStyle = rand() > 0.5 ? 'rgba(222, 214, 202, 0.16)' : 'rgba(255, 253, 249, 0.22)';
    ctxD.beginPath();
    ctxD.ellipse(
      rand() * size,
      rand() * size,
      40 + rand() * 110,
      20 + rand() * 60,
      rand() * Math.PI,
      0,
      Math.PI * 2,
    );
    ctxD.fill();
  }

  // Subtle Calacatta warm grey-taupe veins
  for (let v = 0; v < 18; v++) {
    let x = rand() * size;
    let y = rand() * size;
    ctxD.strokeStyle = v % 3 === 0 ? 'rgba(155, 145, 134, 0.22)' : 'rgba(182, 173, 162, 0.16)';
    ctxD.lineWidth = 0.8 + rand() * 2.4;
    ctxD.beginPath();
    ctxD.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += 36 + rand() * 58;
      y += (rand() - 0.45) * 42;
      ctxD.lineTo(x, y);
    }
    ctxD.stroke();

    ctxB.strokeStyle = 'rgba(110,110,110,0.18)';
    ctxB.lineWidth = 1.2;
    ctxB.stroke();
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 1);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  return { map, bumpMap };
}

function buildWhiteSubwayTileTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const rand = createRng(8241);

  // Subtle warm light-grey grout
  ctxD.fillStyle = '#dcd7ce';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#404040';
  ctxB.fillRect(0, 0, size, size);

  const rows = 12;
  const cols = 4;
  const tileH = size / rows;
  const tileW = size / cols;
  const grout = 3;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : tileW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const tx = c * tileW + offset;
      const ty = r * tileH;
      const shade = 245 + Math.floor((rand() - 0.5) * 7);
      ctxD.fillStyle = `rgb(${shade}, ${shade - 2}, ${shade - 6})`;
      ctxD.fillRect(tx + grout, ty + grout, tileW - grout * 2, tileH - grout * 2);

      // Soft ceramic glaze highlight along top edge of each subway tile
      ctxD.fillStyle = 'rgba(255,255,255,0.45)';
      ctxD.fillRect(tx + grout + 1, ty + grout + 1, tileW - grout * 2 - 2, 4);

      ctxB.fillStyle = '#dcdcdc';
      ctxB.fillRect(tx + grout, ty + grout, tileW - grout * 2, tileH - grout * 2);
    }
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 2.2);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 2.2);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  return { map, bumpMap };
}

function buildBoucleTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const rand = createRng(9317);

  ctxD.fillStyle = '#e9e2d6';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#787878';
  ctxB.fillRect(0, 0, size, size);

  const nubs = ['#f2ece2', '#dfd6c7', '#ece5da', '#d5cbb9'];
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.0 + rand() * 2.2;
    ctxD.fillStyle = nubs[Math.floor(rand() * nubs.length)];
    ctxD.beginPath();
    ctxD.arc(x, y, r, 0, Math.PI * 2);
    ctxD.fill();

    const bv = 90 + Math.floor(rand() * 120);
    ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.beginPath();
    ctxB.arc(x, y, r, 0, Math.PI * 2);
    ctxB.fill();
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 4);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  return { map, bumpMap };
}

function buildCorkTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const rand = createRng(7711);

  ctxD.fillStyle = '#c19b70';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  const tones = ['#cfa97e', '#b1885e', '#a17850', '#d8b790', '#926a45'];
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1.5 + rand() * 5;
    const h = 1 + rand() * 3.5;
    ctxD.fillStyle = tones[Math.floor(rand() * tones.length)];
    ctxD.fillRect(x, y, w, h);
    const bv = 95 + Math.floor(rand() * 90);
    ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  return { map, bumpMap };
}

function buildDarkWalnutDeckTexture(
  registry: DisposableRegistry,
  repeatX: number,
  repeatY: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const [cRough, ctxR] = makeCanvas2D(size, size);
  const rand = createRng(6147);

  // Dark recessed plank groove backdrop
  ctxD.fillStyle = '#1b140f';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#202020';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#dcdcdc';
  ctxR.fillRect(0, 0, size, size);

  const rows = 14;
  const plankH = size / rows;
  const baseRgb: [number, number, number] = [84, 62, 46]; // rich dark espresso/ipe walnut

  for (let r = 0; r < rows; r++) {
    const y = r * plankH;
    const joint = Math.floor(rand() * size);
    const segments = [
      { x: 0, w: joint },
      { x: joint, w: size - joint },
    ];
    for (const seg of segments) {
      if (seg.w < 6) continue;
      const v = Math.floor((rand() - 0.5) * 20);
      const red = Math.min(255, Math.max(20, baseRgb[0] + v));
      const grn = Math.min(255, Math.max(16, baseRgb[1] + Math.floor(v * 0.8)));
      const blu = Math.min(255, Math.max(12, baseRgb[2] + Math.floor(v * 0.65)));
      ctxD.fillStyle = `rgb(${red},${grn},${blu})`;
      ctxD.fillRect(seg.x + 1, y + 1.5, seg.w - 2, plankH - 3);

      // Subtle architectural ipe wood grain lines
      for (let g = 0; g < 10; g++) {
        const gy = y + 3 + rand() * (plankH - 6);
        ctxD.strokeStyle =
          rand() > 0.45 ? 'rgba(30, 18, 10, 0.24)' : 'rgba(138, 104, 78, 0.16)';
        ctxD.lineWidth = 0.8 + rand() * 1.1;
        ctxD.beginPath();
        ctxD.moveTo(seg.x + 1, gy);
        ctxD.bezierCurveTo(
          seg.x + seg.w * 0.35,
          gy + (rand() - 0.5) * 3,
          seg.x + seg.w * 0.68,
          gy + (rand() - 0.5) * 3,
          seg.x + seg.w - 1,
          gy,
        );
        ctxD.stroke();
      }

      ctxB.fillStyle = '#cfcfcf';
      ctxB.fillRect(seg.x + 1, y + 1.5, seg.w - 2, plankH - 3);

      // Subtle weathered outdoor sheen variation across planks (Photo 9 realistic satin luster)
      const rv = 95 + Math.floor(rand() * 52);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fillRect(seg.x + 1, y + 1.5, seg.w - 2, plankH - 3);
    }
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);

  const roughnessMap = new THREE.CanvasTexture(cRough);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  registry.trackTex(roughnessMap);
  return { map, bumpMap, roughnessMap };
}

function buildCharcoalWovenTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const rand = createRng(8842);

  ctxD.fillStyle = '#303336';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#707070';
  ctxB.fillRect(0, 0, size, size);

  // Fine horizontal & vertical architectural upholstery basketweave (Photo 2/4 charcoal daybed!)
  const step = 4;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const warp = ((x / step) + (y / step)) % 2 === 0;
      const v = (warp ? 56 : 42) + Math.floor((rand() - 0.5) * 14);
      ctxD.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
      ctxD.fillRect(x, y, step - 1, step - 1);

      const bv = warp ? 158 : 98;
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fillRect(x, y, step - 1, step - 1);
    }
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 8);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  return { map, bumpMap };
}

function buildPaleBirchWallTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const rand = createRng(9512);

  // Smooth warm blonde birch architectural wall paneling (Photos 2, 4, 5 — warm enough so backlit white G pops in bright afternoon!)
  ctxD.fillStyle = '#cbb798';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#909090';
  ctxB.fillRect(0, 0, size, size);

  // 4 wide vertical architectural birch wall panels with ultra-crisp vertical hairline joints
  const panels = 4;
  const pw = size / panels;
  for (let p = 0; p < panels; p++) {
    const px = p * pw;
    const toneShift = Math.floor((rand() - 0.5) * 10);
    ctxD.fillStyle = `rgb(${205 + toneShift},${185 + toneShift},${155 + toneShift})`;
    ctxD.fillRect(px + 1, 0, pw - 2, size);

    // Subtle vertical birch wood grain
    for (let g = 0; g < 36; g++) {
      const gx = px + 3 + rand() * (pw - 6);
      ctxD.strokeStyle =
        rand() > 0.45 ? 'rgba(142, 112, 78, 0.12)' : 'rgba(255, 246, 232, 0.1)';
      ctxD.lineWidth = 0.8 + rand() * 1.4;
      ctxD.beginPath();
      ctxD.moveTo(gx, 0);
      ctxD.lineTo(gx + (rand() - 0.5) * 3, size);
      ctxD.stroke();
    }

    // Crisp architectural vertical panel seam
    ctxD.fillStyle = 'rgba(92, 72, 50, 0.42)';
    ctxD.fillRect(px, 0, 2, size);
    ctxB.fillStyle = '#404040';
    ctxB.fillRect(px, 0, 2, size);
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  return { map, bumpMap };
}

function buildCafePolishedConcreteTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const [cRough, ctxR] = makeCanvas2D(size, size);
  const rand = createRng(4812);

  // Warm polished dark taupe-charcoal architectural concrete (Photos 1, 2, 3)
  ctxD.fillStyle = '#4c4945';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#606060';
  ctxR.fillRect(0, 0, size, size);

  // Soft troweled concrete sheen clouds & subtle mineral aggregate
  const clouds = ['#57534e', '#44413d', '#5c5852', '#3f3d39', '#524f4a'];
  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 24 + rand() * 88;
    const ry = 18 + rand() * 68;
    ctxD.fillStyle = clouds[Math.floor(rand() * clouds.length)];
    ctxD.globalAlpha = 0.14 + rand() * 0.14;
    ctxD.beginPath();
    ctxD.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctxD.fill();

    const rv = 72 + Math.floor(rand() * 58);
    ctxR.fillStyle = `rgba(${rv},${rv},${rv},0.22)`;
    ctxR.beginPath();
    ctxR.ellipse(x, y, rx * 0.85, ry * 0.85, rand() * Math.PI, 0, Math.PI * 2);
    ctxR.fill();
  }
  ctxD.globalAlpha = 1;

  // Fine mineral terrazzo/concrete micro-specks
  for (let s = 0; s < 1600; s++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 56 + Math.floor(rand() * 44);
    ctxD.fillStyle = `rgba(${v},${v - 2},${v - 4},0.24)`;
    ctxD.fillRect(x, y, 1.5, 1.5);
  }

  // Crisp subtle saw-cut architectural floor control joint grid
  ctxD.strokeStyle = 'rgba(28, 26, 24, 0.32)';
  ctxD.lineWidth = 2;
  ctxB.strokeStyle = '#383838';
  ctxB.lineWidth = 2;
  for (const pos of [0, size * 0.5]) {
    ctxD.beginPath();
    ctxD.moveTo(pos, 0);
    ctxD.lineTo(pos, size);
    ctxD.moveTo(0, pos);
    ctxD.lineTo(size, pos);
    ctxD.stroke();

    ctxB.beginPath();
    ctxB.moveTo(pos, 0);
    ctxB.lineTo(pos, size);
    ctxB.moveTo(0, pos);
    ctxB.lineTo(size, pos);
    ctxB.stroke();
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 4.5);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 4.5);

  const roughnessMap = new THREE.CanvasTexture(cRough);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 4.5);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  registry.trackTex(roughnessMap);
  return { map, bumpMap, roughnessMap };
}

function buildDarkGreenVerticalSubwayTileTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const rand = createRng(8462);

  // Crisp light warm-white grout lines matching Photo 3 vertical stacked forest-green subway tiles
  ctxD.fillStyle = '#e2dfd7';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#282828';
  ctxB.fillRect(0, 0, size, size);

  const cols = 16;
  const rows = 4;
  const tileW = size / cols;
  const tileH = size / rows;
  const grout = 2.6;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = c * tileW;
      const ty = r * tileH;
      const shift = Math.floor((rand() - 0.5) * 14);
      const red = Math.max(12, Math.min(44, 21 + Math.floor(shift * 0.6)));
      const grn = Math.max(36, Math.min(82, 56 + shift));
      const blu = Math.max(26, Math.min(68, 44 + Math.floor(shift * 0.8)));

      ctxD.fillStyle = `rgb(${red},${grn},${blu})`;
      ctxD.fillRect(tx + grout, ty + grout, tileW - grout * 2, tileH - grout * 2);

      // Subtle glossy kiln-glaze vertical sheen along left edge of each vertical tile
      ctxD.fillStyle = 'rgba(220, 255, 240, 0.14)';
      ctxD.fillRect(tx + grout + 1, ty + grout + 2, 3, tileH - grout * 2 - 4);
      ctxD.fillStyle = 'rgba(0, 0, 0, 0.16)';
      ctxD.fillRect(tx + tileW - grout - 3, ty + grout + 2, 2, tileH - grout * 2 - 4);

      ctxB.fillStyle = '#e0e0e0';
      ctxB.fillRect(tx + grout, ty + grout, tileW - grout * 2, tileH - grout * 2);
    }
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.25, 1.25);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.25, 1.25);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  return { map, bumpMap };
}

function buildEmbossedWhiteTileTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const rand = createRng(8593);

  ctxD.fillStyle = '#dcd9d1';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#484848';
  ctxB.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 10;
  const tileW = size / cols;
  const tileH = size / rows;
  const grout = 2.4;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : tileW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const tx = c * tileW + offset;
      const ty = r * tileH;
      const shade = 247 + Math.floor((rand() - 0.5) * 6);
      ctxD.fillStyle = `rgb(${shade},${shade - 1},${shade - 4})`;
      ctxD.fillRect(tx + grout, ty + grout, tileW - grout * 2, tileH - grout * 2);

      ctxB.fillStyle = '#cccccc';
      ctxB.fillRect(tx + grout, ty + grout, tileW - grout * 2, tileH - grout * 2);

      // Subtle architectural geometric curved-arc relief embossing (Photo 4!)
      if ((r + c) % 2 === 0) {
        ctxD.strokeStyle = 'rgba(215, 211, 203, 0.42)';
        ctxD.lineWidth = 2;
        ctxD.beginPath();
        ctxD.arc(tx + tileW * 0.5, ty + tileH, tileH * 0.72, Math.PI * 1.15, Math.PI * 1.85);
        ctxD.stroke();

        ctxB.strokeStyle = '#ffffff';
        ctxB.lineWidth = 3;
        ctxB.beginPath();
        ctxB.arc(tx + tileW * 0.5, ty + tileH, tileH * 0.72, Math.PI * 1.15, Math.PI * 1.85);
        ctxB.stroke();
      }
      // Top ceramic glaze specular lip
      ctxD.fillStyle = 'rgba(255,255,255,0.45)';
      ctxD.fillRect(tx + grout + 1, ty + grout + 1, tileW - grout * 2 - 2, 3);
    }
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 2.2);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 2.2);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  return { map, bumpMap };
}

function buildBraidedHempRopeTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);

  ctxD.fillStyle = '#c5a375';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#606060';
  ctxB.fillRect(0, 0, size, size);

  // Bold diagonal twisted 3-strand natural manila/hemp braid (Photo 3 stanchion ropes!)
  const strands = 8;
  const step = size / strands;
  for (let i = -strands; i < strands * 2; i++) {
    const x0 = i * step;
    const gradD = ctxD.createLinearGradient(x0, 0, x0 + step, 0);
    gradD.addColorStop(0, '#8d6c43');
    gradD.addColorStop(0.28, '#d4b587');
    gradD.addColorStop(0.55, '#e2c99e');
    gradD.addColorStop(0.85, '#b18e60');
    gradD.addColorStop(1, '#7c5d37');
    ctxD.strokeStyle = gradD;
    ctxD.lineWidth = step * 0.72;
    ctxD.beginPath();
    ctxD.moveTo(x0, 0);
    ctxD.lineTo(x0 + size, size);
    ctxD.stroke();

    ctxB.strokeStyle = '#ececec';
    ctxB.lineWidth = step * 0.48;
    ctxB.beginPath();
    ctxB.moveTo(x0 + step * 0.15, 0);
    ctxB.lineTo(x0 + size + step * 0.15, size);
    ctxB.stroke();
  }

  const map = new THREE.CanvasTexture(cDiff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(12, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(12, 2);

  registry.trackTex(map);
  registry.trackTex(bumpMap);
  return { map, bumpMap };
}

export function createSharedInteriorMaterials(
  textures: ProceduralTextureLibrary,
  registry: DisposableRegistry,
): SharedInteriorMaterials {
  const terrazzoSet = textures.getTerrazzoFloor();
  const acousticSet = textures.getAcousticTimber();
  const timberSlatSet = textures.getMassTimberSlats();
  const deckSet = textures.getWoodDecking();

  const storeOakTex = buildOakPlankTexture(registry, [219, 191, 152], 6, 4, 4102);
  // Deepened warm wide-plank medium honey-oak floor matching Google Store Mountain View Photos 1-5 under afternoon sun
  const storeHoneyOakTex = buildOakPlankTexture(registry, [142, 100, 60], 8, 5, 4417);
  storeHoneyOakTex.map.rotation = Math.PI / 2;
  storeHoneyOakTex.bumpMap.rotation = Math.PI / 2;
  const birchTex = buildOakPlankTexture(registry, [229, 209, 174], 4, 4, 4208);
  const huddleOakTex = buildOakPlankTexture(registry, [201, 164, 120], 5, 4, 4319);
  const darkWalnutDeckTex = buildDarkWalnutDeckTexture(registry, 7, 5);
  const darkWalnutSlatTex = buildDarkWalnutDeckTexture(registry, 3, 2);
  const paleOakTex = buildFineQuarterSawnOakTexture(registry);
  const paleBirchWallTex = buildPaleBirchWallTexture(registry);
  const venetianTex = buildVenetianPlasterTexture(registry);
  const marbleTex = buildHonedMarbleTexture(registry);
  const subwayTex = buildWhiteSubwayTileTexture(registry);
  const boucleTex = buildBoucleTexture(registry);
  const charcoalWovenTex = buildCharcoalWovenTexture(registry);
  const corkTex = buildCorkTexture(registry);
  const cafeConcreteTex = buildCafePolishedConcreteTexture(registry);
  const cafeGreenTileTex = buildDarkGreenVerticalSubwayTileTexture(registry);
  const cafeEmbossedTileTex = buildEmbossedWhiteTileTexture(registry);
  const cafeRopeTex = buildBraidedHempRopeTexture(registry);

  const track = <T extends THREE.Material>(m: T): T => registry.trackMat(m);

  return {
    terrazzoFloor: track(
      new THREE.MeshStandardMaterial({
        map: terrazzoSet.map,
        roughnessMap: terrazzoSet.roughnessMap,
        bumpMap: terrazzoSet.bumpMap,
        bumpScale: 0.008,
        color: '#f2ede4',
        roughness: 0.38,
        metalness: 0.04,
      }),
    ),
    blondeOakFloor: track(
      new THREE.MeshStandardMaterial({
        map: storeOakTex.map,
        bumpMap: storeOakTex.bumpMap,
        bumpScale: 0.012,
        roughness: 0.52,
        metalness: 0.02,
      }),
    ),
    storeHoneyOakFloor: track(
      new THREE.MeshStandardMaterial({
        map: storeHoneyOakTex.map,
        bumpMap: storeHoneyOakTex.bumpMap,
        bumpScale: 0.018,
        roughness: 0.42,
        metalness: 0.03,
      }),
    ),
    birchFloor: track(
      new THREE.MeshStandardMaterial({
        map: birchTex.map,
        bumpMap: birchTex.bumpMap,
        bumpScale: 0.01,
        roughness: 0.54,
        metalness: 0.02,
      }),
    ),
    huddleOakFloor: track(
      new THREE.MeshStandardMaterial({
        map: huddleOakTex.map,
        bumpMap: huddleOakTex.bumpMap,
        bumpScale: 0.014,
        roughness: 0.54,
        metalness: 0.02,
      }),
    ),
    darkWalnutDeck: track(
      new THREE.MeshStandardMaterial({
        map: darkWalnutDeckTex.map,
        bumpMap: darkWalnutDeckTex.bumpMap,
        roughnessMap: darkWalnutDeckTex.roughnessMap,
        bumpScale: 0.024,
        roughness: 0.56,
        metalness: 0.04,
      }),
    ),
    darkWalnutSlats: track(
      new THREE.MeshStandardMaterial({
        map: darkWalnutSlatTex.map,
        bumpMap: darkWalnutSlatTex.bumpMap,
        bumpScale: 0.02,
        color: '#8f6b50',
        roughness: 0.58,
        metalness: 0.03,
      }),
    ),
    blondeOak: track(
      new THREE.MeshStandardMaterial({
        color: '#dcc098',
        roughness: 0.48,
        metalness: 0.02,
      }),
    ),
    paleWhiteOak: track(
      new THREE.MeshStandardMaterial({
        map: paleOakTex.map,
        bumpMap: paleOakTex.bumpMap,
        bumpScale: 0.009,
        roughness: 0.46,
        metalness: 0.02,
      }),
    ),
    paleBirchPanel: track(
      new THREE.MeshStandardMaterial({
        map: paleBirchWallTex.map,
        bumpMap: paleBirchWallTex.bumpMap,
        bumpScale: 0.01,
        roughness: 0.56,
        metalness: 0.01,
      }),
    ),
    warmOak: track(
      new THREE.MeshStandardMaterial({
        color: '#c7a072',
        roughness: 0.52,
        metalness: 0.02,
      }),
    ),
    drumOak: track(
      new THREE.MeshStandardMaterial({
        map: paleOakTex.map,
        bumpMap: paleOakTex.bumpMap,
        bumpScale: 0.014,
        color: '#d8b07a',
        roughness: 0.5,
        metalness: 0.02,
      }),
    ),
    drumOakDark: track(
      new THREE.MeshStandardMaterial({
        color: '#9c764c',
        roughness: 0.62,
        metalness: 0.02,
      }),
    ),
    flutedOak: track(
      new THREE.MeshStandardMaterial({
        map: timberSlatSet.map,
        roughnessMap: timberSlatSet.roughnessMap,
        bumpMap: timberSlatSet.bumpMap,
        bumpScale: 0.028,
        color: '#e2c9a4',
        roughness: 0.54,
      }),
    ),
    douglasFir: track(
      new THREE.MeshStandardMaterial({
        color: '#c49664',
        roughness: 0.58,
        metalness: 0.02,
      }),
    ),
    acousticSlats: track(
      new THREE.MeshStandardMaterial({
        map: acousticSet.map,
        roughnessMap: acousticSet.roughnessMap,
        bumpMap: acousticSet.bumpMap,
        bumpScale: 0.032,
        roughness: 0.62,
      }),
    ),
    teakWood: track(
      new THREE.MeshStandardMaterial({
        map: deckSet.map,
        bumpMap: deckSet.bumpMap,
        bumpScale: 0.018,
        color: '#c49566',
        roughness: 0.64,
        metalness: 0.02,
      }),
    ),
    birchWood: track(
      new THREE.MeshStandardMaterial({
        color: '#ead8ba',
        roughness: 0.52,
        metalness: 0.02,
      }),
    ),
    corkWall: track(
      new THREE.MeshStandardMaterial({
        map: corkTex.map,
        bumpMap: corkTex.bumpMap,
        bumpScale: 0.022,
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    chalkPlaster: track(
      new THREE.MeshStandardMaterial({
        color: '#f5f2eb',
        roughness: 0.82,
        metalness: 0.0,
      }),
    ),
    storeCeilingWhite: track(
      new THREE.MeshStandardMaterial({
        color: '#f2f0ea',
        roughness: 0.86,
        metalness: 0.0,
      }),
    ),
    venetianPlaster: track(
      new THREE.MeshStandardMaterial({
        map: venetianTex.map,
        bumpMap: venetianTex.bumpMap,
        bumpScale: 0.008,
        roughness: 0.76,
        metalness: 0.02,
      }),
    ),
    honedMarble: track(
      new THREE.MeshStandardMaterial({
        map: marbleTex.map,
        bumpMap: marbleTex.bumpMap,
        bumpScale: 0.005,
        roughness: 0.28,
        metalness: 0.04,
      }),
    ),
    whiteSubwayTile: track(
      new THREE.MeshStandardMaterial({
        map: subwayTex.map,
        bumpMap: subwayTex.bumpMap,
        bumpScale: 0.018,
        roughness: 0.2,
        metalness: 0.04,
      }),
    ),
    travertine: track(
      new THREE.MeshStandardMaterial({
        color: '#e8e1d5',
        roughness: 0.44,
        metalness: 0.04,
      }),
    ),
    acousticFeltDark: track(
      new THREE.MeshStandardMaterial({
        color: '#272b30',
        roughness: 0.94,
        metalness: 0.0,
      }),
    ),
    acousticFeltWarm: track(
      new THREE.MeshStandardMaterial({
        color: '#ddd5c7',
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    boucleCream: track(
      new THREE.MeshStandardMaterial({
        map: boucleTex.map,
        bumpMap: boucleTex.bumpMap,
        bumpScale: 0.018,
        roughness: 0.94,
        metalness: 0.0,
      }),
    ),
    charcoalWovenFabric: track(
      new THREE.MeshStandardMaterial({
        map: charcoalWovenTex.map,
        bumpMap: charcoalWovenTex.bumpMap,
        bumpScale: 0.016,
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    lightGreyFabric: track(
      new THREE.MeshStandardMaterial({
        color: '#b8bdc2',
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    matteBlackMetal: track(
      new THREE.MeshStandardMaterial({
        color: '#24272c',
        roughness: 0.42,
        metalness: 0.72,
      }),
    ),
    matteDarkBronze: track(
      new THREE.MeshStandardMaterial({
        color: '#2c241f',
        roughness: 0.48,
        metalness: 0.38,
      }),
    ),
    matteCharcoalShell: track(
      new THREE.MeshStandardMaterial({
        color: '#34373c',
        roughness: 0.56,
        metalness: 0.08,
      }),
    ),
    brushedSteel: track(
      new THREE.MeshStandardMaterial({
        color: '#cfd5dc',
        roughness: 0.22,
        metalness: 0.88,
      }),
    ),
    champagneAluminum: track(
      new THREE.MeshStandardMaterial({
        color: '#d4cab8',
        roughness: 0.34,
        metalness: 0.76,
      }),
    ),
    warmBrass: track(
      new THREE.MeshStandardMaterial({
        color: '#caa96c',
        roughness: 0.28,
        metalness: 0.86,
      }),
    ),
    glassClear: track(
      new THREE.MeshPhysicalMaterial({
        color: '#e8f4fc',
        roughness: 0.06,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        reflectivity: 0.92,
        envMapIntensity: 1.65,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    ),
    glassFrosted: track(
      new THREE.MeshPhysicalMaterial({
        color: '#eef4f8',
        roughness: 0.34,
        metalness: 0.05,
        clearcoat: 0.45,
        reflectivity: 0.75,
        envMapIntensity: 1.2,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      }),
    ),
    fabricOatmeal: track(
      new THREE.MeshStandardMaterial({
        color: '#e2dacd',
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    fabricTerracotta: track(
      new THREE.MeshStandardMaterial({
        color: '#c27858',
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    fabricSage: track(
      new THREE.MeshStandardMaterial({
        color: '#7d8f7b',
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    fabricSlate: track(
      new THREE.MeshStandardMaterial({
        color: '#536c89',
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    fabricMustard: track(
      new THREE.MeshStandardMaterial({
        color: '#d9aa52',
        roughness: 0.86,
        metalness: 0.0,
      }),
    ),
    cafeSageShell: track(
      new THREE.MeshStandardMaterial({
        color: '#7d8f7b',
        roughness: 0.58,
        metalness: 0.04,
      }),
    ),
    cafeTerracottaShell: track(
      new THREE.MeshStandardMaterial({
        color: '#c27858',
        roughness: 0.58,
        metalness: 0.04,
      }),
    ),
    cafeCreamShell: track(
      new THREE.MeshStandardMaterial({
        color: '#e7dfd3',
        roughness: 0.58,
        metalness: 0.04,
      }),
    ),
    cafeConcreteFloor: track(
      new THREE.MeshStandardMaterial({
        map: cafeConcreteTex.map,
        bumpMap: cafeConcreteTex.bumpMap,
        roughnessMap: cafeConcreteTex.roughnessMap,
        bumpScale: 0.009,
        roughness: 0.34,
        metalness: 0.06,
      }),
    ),
    cafeGreenSubwayTile: track(
      new THREE.MeshStandardMaterial({
        map: cafeGreenTileTex.map,
        bumpMap: cafeGreenTileTex.bumpMap,
        bumpScale: 0.022,
        roughness: 0.17,
        metalness: 0.07,
      }),
    ),
    cafeEmbossedWhiteTile: track(
      new THREE.MeshStandardMaterial({
        map: cafeEmbossedTileTex.map,
        bumpMap: cafeEmbossedTileTex.bumpMap,
        bumpScale: 0.024,
        roughness: 0.18,
        metalness: 0.04,
      }),
    ),
    cafeTerracottaBanquette: track(
      new THREE.MeshStandardMaterial({
        color: '#a65035',
        roughness: 0.86,
        metalness: 0.0,
      }),
    ),
    cafeForestBanquette: track(
      new THREE.MeshStandardMaterial({
        color: '#1b4737',
        roughness: 0.86,
        metalness: 0.0,
      }),
    ),
    cafeChairOrange: track(
      new THREE.MeshStandardMaterial({
        color: '#d46032',
        roughness: 0.42,
        metalness: 0.04,
      }),
    ),
    cafeChairBeige: track(
      new THREE.MeshStandardMaterial({
        color: '#dfd0b4',
        roughness: 0.44,
        metalness: 0.04,
      }),
    ),
    cafeChairWhite: track(
      new THREE.MeshStandardMaterial({
        color: '#f2f2f0',
        roughness: 0.38,
        metalness: 0.04,
      }),
    ),
    cafeChairBlue: track(
      new THREE.MeshStandardMaterial({
        color: '#2d6bc4',
        roughness: 0.42,
        metalness: 0.04,
      }),
    ),
    cafeWhiteTable: track(
      new THREE.MeshStandardMaterial({
        color: '#f3f2ee',
        roughness: 0.32,
        metalness: 0.06,
      }),
    ),
    cafePartitionCream: track(
      new THREE.MeshStandardMaterial({
        color: '#ebe5d8',
        roughness: 0.82,
        metalness: 0.01,
      }),
    ),
    cafeTealPlanter: track(
      new THREE.MeshStandardMaterial({
        color: '#264d50',
        roughness: 0.54,
        metalness: 0.04,
      }),
    ),
    cafeHempRope: track(
      new THREE.MeshStandardMaterial({
        map: cafeRopeTex.map,
        bumpMap: cafeRopeTex.bumpMap,
        bumpScale: 0.028,
        roughness: 0.9,
        metalness: 0.0,
      }),
    ),
    cafeBlondeOakCeiling: track(
      new THREE.MeshStandardMaterial({
        map: paleOakTex.map,
        bumpMap: paleOakTex.bumpMap,
        bumpScale: 0.015,
        color: '#d4ab76',
        roughness: 0.56,
        metalness: 0.02,
      }),
    ),
    cafeBlondeOakCofferPanel: track(
      new THREE.MeshStandardMaterial({
        map: paleOakTex.map,
        bumpMap: paleOakTex.bumpMap,
        bumpScale: 0.014,
        color: '#c29660',
        roughness: 0.62,
        metalness: 0.01,
      }),
    ),
    cafeBlondeOakArch: track(
      new THREE.MeshStandardMaterial({
        map: paleOakTex.map,
        bumpMap: paleOakTex.bumpMap,
        bumpScale: 0.014,
        color: '#cca06a',
        roughness: 0.5,
        metalness: 0.02,
      }),
    ),
    cafeVitrineGlass: track(
      new THREE.MeshPhysicalMaterial({
        color: '#dff2ec',
        roughness: 0.05,
        metalness: 0.06,
        transparent: true,
        opacity: 0.19,
        depthWrite: false,
      }),
    ),
    terracottaCeramic: track(
      new THREE.MeshStandardMaterial({
        color: '#c37858',
        roughness: 0.66,
        metalness: 0.03,
      }),
    ),
    creamCeramic: track(
      new THREE.MeshStandardMaterial({
        color: '#e8e0d3',
        roughness: 0.56,
        metalness: 0.04,
      }),
    ),
    oliveFoliage: track(
      new THREE.MeshStandardMaterial({
        color: '#6e8368',
        roughness: 0.78,
        metalness: 0.0,
      }),
    ),
    ficusFoliage: track(
      new THREE.MeshStandardMaterial({
        color: '#486944',
        roughness: 0.72,
        metalness: 0.0,
      }),
    ),
    trailingIvyDark: track(
      new THREE.MeshStandardMaterial({
        color: '#3f6239',
        roughness: 0.68,
        metalness: 0.0,
      }),
    ),
    trailingIvyBright: track(
      new THREE.MeshStandardMaterial({
        color: '#628a4f',
        roughness: 0.64,
        metalness: 0.0,
      }),
    ),
    pendantGlow: track(
      new THREE.MeshStandardMaterial({
        color: '#fff6e6',
        emissive: new THREE.Color('#ffd08a'),
        emissiveIntensity: 0.9,
        roughness: 0.2,
      }),
    ),
    coveGlow: track(
      new THREE.MeshStandardMaterial({
        color: '#fff9f0',
        emissive: new THREE.Color('#ffdfa8'),
        emissiveIntensity: 0.65,
        roughness: 0.28,
      }),
    ),
    coolCoolerGlow: track(
      new THREE.MeshStandardMaterial({
        color: '#f2f9ff',
        emissive: new THREE.Color('#cce6ff'),
        emissiveIntensity: 0.78,
        roughness: 0.2,
      }),
    ),
    accentBlueGlow: track(
      new THREE.MeshStandardMaterial({
        color: '#e8f1ff',
        emissive: new THREE.Color('#5b9bff'),
        emissiveIntensity: 0.75,
        roughness: 0.2,
      }),
    ),
  };
}

export function addAABBCollider(
  ctx: InteriorBuildContext,
  id: string,
  cx: number,
  cz: number,
  width: number,
  depth: number,
  height: number,
  tag = 'interior-furniture',
  minY = INTERIOR_FLOOR_Y,
): AABBCollider {
  const col: AABBCollider = {
    type: 'aabb',
    id,
    minX: cx - width * 0.5,
    maxX: cx + width * 0.5,
    minY,
    maxY: minY + height,
    minZ: cz - depth * 0.5,
    maxZ: cz + depth * 0.5,
    tag,
  };
  ctx.colliders.push(col);
  return col;
}

export function addCylinderCollider(
  ctx: InteriorBuildContext,
  id: string,
  x: number,
  z: number,
  radius: number,
  height: number,
  tag = 'interior-furniture',
  minY = INTERIOR_FLOOR_Y,
): CylinderCollider {
  const col: CylinderCollider = {
    type: 'cylinder',
    id,
    x,
    z,
    radius,
    minY,
    maxY: minY + height,
    tag,
  };
  ctx.colliders.push(col);
  return col;
}

export function addWarmInteriorLight(
  ctx: InteriorBuildContext,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  color: string,
  distance: number,
  baseIntensity: number,
  nightIntensity: number,
): THREE.PointLight {
  const light = new THREE.PointLight(color, baseIntensity, distance, 1.65);
  light.position.set(x, y, z);
  light.castShadow = false;
  parent.add(light);
  ctx.lights.push({ light, baseIntensity, nightIntensity });
  return light;
}

/**
 * Builds venue-authentic flooring transitions (pale terrazzo + honey-oak + polished charcoal
 * concrete + acoustic Douglas fir), bespoke per-venue ceilings (Office Reception Lobby crisp
 * acoustic ceiling & warm linear strips, Google Store smooth white ceiling & track spots,
 * Café coffered pale-oak square ceiling, Huddle sculpted hanging acoustic felt baffles,
 * Concourse 9.2m timber fins), linear LED coves & warm lighting.
 */
export function buildFlooringCeilingsAndLighting(ctx: InteriorBuildContext): void {
  const shellGroup = new THREE.Group();
  shellGroup.name = 'interiors-flooring-ceilings';
  ctx.root.add(shellGroup);

  // 1. Primary continuous pale terrazzo floor across BUILDING_BOUNDS (X:[-48,42] Z:[-20,4])
  const totalW = BUILDING_BOUNDS.maxX - BUILDING_BOUNDS.minX; // 90m
  const totalD = BUILDING_BOUNDS.maxZ - BUILDING_BOUNDS.minZ; // 24m
  const cx = (BUILDING_BOUNDS.minX + BUILDING_BOUNDS.maxX) * 0.5; // -3
  const cz = (BUILDING_BOUNDS.minZ + BUILDING_BOUNDS.maxZ) * 0.5; // -8

  const baseFloorGeo = ctx.registry.trackGeo(new THREE.PlaneGeometry(totalW, totalD));
  baseFloorGeo.rotateX(-Math.PI / 2);
  const baseFloor = new THREE.Mesh(baseFloorGeo, ctx.materials.terrazzoFloor);
  baseFloor.position.set(cx, INTERIOR_FLOOR_Y, cz);
  baseFloor.receiveShadow = true;
  shellGroup.add(baseFloor);

  // Subtle floor plinth edge apron so INTERIOR_FLOOR_Y (0.98m) meets TERRACE_Y (0.96m) cleanly with zero gap
  const apronGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(totalW + 0.04, 0.025, totalD + 0.04));
  const apron = new THREE.Mesh(apronGeo, ctx.materials.travertine);
  apron.position.set(cx, TERRACE_Y + 0.007, cz);
  apron.receiveShadow = true;
  shellGroup.add(apron);

  // 2. Venue-authentic floor inlays with slim architectural trim
  //    (Office Entrance X:[-48,-36] keeps the sleek pale terrazzo floor extending into the glass vestibule!)
  const floorInlays: Array<{
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    mat: THREE.MeshStandardMaterial;
  }> = [
    // Google Store (X:[-36,-8]) full-room continuous warm honey/medium-tone wide-plank oak floor (Photos 1-5!)
    {
      minX: ROOMS['google-store'].minX + 0.14,
      maxX: ROOMS['google-store'].maxX - 0.14,
      minZ: ROOMS['google-store'].minZ + 0.14,
      maxZ: ROOMS['google-store'].maxZ - 0.14,
      mat: ctx.materials.storeHoneyOakFloor,
    },
    // Café @ Mountain View (X:[-8,+20]) polished warm dark taupe-charcoal architectural concrete floor (Photos 1-4!)
    {
      minX: ROOMS.cafe.minX + 0.14,
      maxX: ROOMS.cafe.maxX - 0.14,
      minZ: ROOMS.cafe.minZ + 0.14,
      maxZ: ROOMS.cafe.maxZ - 0.14,
      mat: ctx.materials.cafeConcreteFloor,
    },
    // The Huddle (X:[+20,+42]) warm acoustic oak hall floor
    {
      minX: ROOMS.huddle.minX + 0.32,
      maxX: ROOMS.huddle.maxX - 0.32,
      minZ: ROOMS.huddle.minZ + 0.32,
      maxZ: ROOMS.huddle.maxZ - 0.32,
      mat: ctx.materials.huddleOakFloor,
    },
  ];

  for (const inlay of floorInlays) {
    const w = inlay.maxX - inlay.minX;
    const d = inlay.maxZ - inlay.minZ;
    const ix = (inlay.minX + inlay.maxX) * 0.5;
    const iz = (inlay.minZ + inlay.maxZ) * 0.5;

    const geo = ctx.registry.trackGeo(new THREE.PlaneGeometry(w, d));
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, inlay.mat);
    mesh.position.set(ix, INTERIOR_FLOOR_Y + 0.004, iz);
    mesh.receiveShadow = true;
    shellGroup.add(mesh);

    const trimH = 0.006;
    const trimT = 0.032;
    const topBar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w + trimT, trimH, trimT)),
      ctx.materials.champagneAluminum,
    );
    topBar.position.set(ix, INTERIOR_FLOOR_Y + 0.004, inlay.minZ);
    const botBar = topBar.clone();
    botBar.position.set(ix, INTERIOR_FLOOR_Y + 0.004, inlay.maxZ);
    const leftBar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(trimT, trimH, d + trimT)),
      ctx.materials.champagneAluminum,
    );
    leftBar.position.set(inlay.minX, INTERIOR_FLOOR_Y + 0.004, iz);
    const rightBar = leftBar.clone();
    rightBar.position.set(inlay.maxX, INTERIOR_FLOOR_Y + 0.004, iz);
    shellGroup.add(topBar, botBar, leftBar, rightBar);
  }

  // 3. Per-Venue Architectural Ceiling Plenums & Bespoke Acoustic Ceiling Systems
  const dummy = new THREE.Object3D();

  // 3a. Gradient Canopy Office Reception Lobby (X:[-48,-36], Z:[-14,4]) —
  //     Clean matte-white acoustic ceiling with recessed warm linear LED light strips
  //     (stops cleanly at Z = 4.0 so the protruding cedar vestibule canopy at Z:[4.0,6.6] stays unobstructed!)
  const lobbyCeilY = STANDARD_CEILING_Y - 0.05; // 7.11m
  const lobbyPlenumGeo = ctx.registry.trackGeo(new THREE.PlaneGeometry(12.0, 18.0));
  lobbyPlenumGeo.rotateX(Math.PI / 2);
  const lobbyPlenum = new THREE.Mesh(lobbyPlenumGeo, ctx.materials.storeCeilingWhite);
  lobbyPlenum.position.set(-42.0, lobbyCeilY, -5.0);
  shellGroup.add(lobbyPlenum);

  // Warm recessed linear architectural light strips framed in slim matte-black slot channels
  const lobbyChannelGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(9.6, 0.036, 0.16));
  const lobbyLightStripGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(9.45, 0.024, 0.085));
  for (const lz of [-11.4, -7.4, -3.2, 0.9]) {
    const channel = new THREE.Mesh(lobbyChannelGeo, ctx.materials.matteBlackMetal);
    channel.position.set(-42.0, lobbyCeilY - 0.016, lz);
    const strip = new THREE.Mesh(lobbyLightStripGeo, ctx.materials.coveGlow);
    strip.position.set(-42.0, lobbyCeilY - 0.028, lz);
    shellGroup.add(channel, strip);
  }

  // Subtle perimeter pale-oak acoustic ceiling trim ribs framing the reception lobby ceiling
  const lobbyRibGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(0.06, 0.14, 17.2));
  for (const rx of [-47.45, -36.55]) {
    const rib = new THREE.Mesh(lobbyRibGeo, ctx.materials.paleWhiteOak);
    rib.position.set(rx, lobbyCeilY - 0.08, -5.0);
    shellGroup.add(rib);
  }

  // 3b. Google Store (X:[-36,-8]) — Smooth matte off-white architectural ceiling (Photos 1-5!)
  //     with recessed matte-black linear HVAC slot channels & parallel white track spotlight rails!
  const storeCeilY = STANDARD_CEILING_Y - 0.06; // 7.10m
  const storePlenumGeo = ctx.registry.trackGeo(new THREE.PlaneGeometry(28.0, 18.0));
  storePlenumGeo.rotateX(Math.PI / 2);
  const storePlenum = new THREE.Mesh(storePlenumGeo, ctx.materials.storeCeilingWhite);
  storePlenum.position.set(-22.0, storeCeilY, -5.0);
  shellGroup.add(storePlenum);

  // Recessed crisp matte-black linear HVAC / architectural slot channels (Photos 1, 2, 4, 5)
  const hvacSlotEW = ctx.registry.trackGeo(new THREE.BoxGeometry(26.6, 0.035, 0.095));
  for (const lz of [-11.8, -7.2, -2.4, 2.1]) {
    const slot = new THREE.Mesh(hvacSlotEW, ctx.materials.matteBlackMetal);
    slot.position.set(-22.0, storeCeilY - 0.015, lz);
    shellGroup.add(slot);
  }
  const hvacSlotNS = ctx.registry.trackGeo(new THREE.BoxGeometry(0.095, 0.035, 16.4));
  for (const lx of [-32.2, -25.8, -13.2, -10.2]) {
    const slot = new THREE.Mesh(hvacSlotNS, ctx.materials.matteBlackMetal);
    slot.position.set(lx, storeCeilY - 0.015, -5.0);
    shellGroup.add(slot);
  }

  // Parallel matte-white ceiling lighting tracks carrying angled cylindrical white track spots (Photos 1-5!)
  const whiteTrackEW = ctx.registry.trackGeo(new THREE.BoxGeometry(25.8, 0.045, 0.055));
  const storeTrackZs = [-12.6, -9.4, -5.0, -0.6, 2.75];
  for (const tz of storeTrackZs) {
    const rail = new THREE.Mesh(whiteTrackEW, ctx.materials.chalkPlaster);
    rail.position.set(-22.0, storeCeilY - 0.04, tz);
    shellGroup.add(rail);
  }

  // White directional cylindrical track spotlights along every track rail (2 draw calls via InstancedMesh!)
  const storeSpotXs = [-34.2, -31.6, -29.0, -26.4, -23.4, -20.2, -17.0, -14.0, -11.4, -9.2];
  const storeSpotCount = storeSpotXs.length * storeTrackZs.length;
  const trackSpotBodyGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.048, 0.056, 0.17, 12));
  const trackSpotLensGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.016, 10));
  const storeSpotBodies = new THREE.InstancedMesh(
    trackSpotBodyGeo,
    ctx.materials.chalkPlaster,
    storeSpotCount,
  );
  const storeSpotLenses = new THREE.InstancedMesh(
    trackSpotLensGeo,
    ctx.materials.pendantGlow,
    storeSpotCount,
  );
  let stIdx = 0;
  for (let zi = 0; zi < storeTrackZs.length; zi++) {
    const sz = storeTrackZs[zi];
    for (let xi = 0; xi < storeSpotXs.length; xi++) {
      const sx = storeSpotXs[xi];
      // Aim spots gently toward the drum, walls & lounge
      const tiltX = sz > 1.0 ? -0.22 : sz < -10.0 ? 0.28 : (xi % 2 === 0 ? 0.18 : -0.18);
      const tiltZ = sx < -28 ? 0.25 : sx > -12 ? -0.28 : 0;
      dummy.position.set(sx, storeCeilY - 0.145, sz);
      dummy.rotation.set(tiltX, 0, tiltZ);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      storeSpotBodies.setMatrixAt(stIdx, dummy.matrix);

      const lensOff = new THREE.Vector3(0, -0.088, 0).applyEuler(new THREE.Euler(tiltX, 0, tiltZ));
      dummy.position.set(sx + lensOff.x, storeCeilY - 0.145 + lensOff.y, sz + lensOff.z);
      dummy.updateMatrix();
      storeSpotLenses.setMatrixAt(stIdx, dummy.matrix);
      stIdx++;
    }
  }
  storeSpotBodies.instanceMatrix.needsUpdate = true;
  storeSpotLenses.instanceMatrix.needsUpdate = true;
  shellGroup.add(storeSpotBodies, storeSpotLenses);

  // 3c. Café @ Mountain View (X:[-8,+20]) — Photo-Accurate Coffered Pale-Oak Square Ceiling Grid
  //     with recessed black linear HVAC reveal slots over the dining hall (Z:[-6.4, +3.6]) +
  //     smooth white architectural counter soffit & fascia with warm downlights over back counter (Z:[-13.8, -7.8])!
  const cafeUpperPlenumGeo = ctx.registry.trackGeo(new THREE.PlaneGeometry(28.0, 18.0));
  cafeUpperPlenumGeo.rotateX(Math.PI / 2);
  const cafeUpperPlenum = new THREE.Mesh(cafeUpperPlenumGeo, ctx.materials.acousticFeltDark);
  cafeUpperPlenum.position.set(6.0, STANDARD_CEILING_Y - 0.04, -5.0);
  shellGroup.add(cafeUpperPlenum);

  // Exposed industrial steel HVAC duct & truss accent in the dark reveal gap between coffered ceiling & counter soffit
  const hvacDuct = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 26.4, 14)),
    ctx.materials.matteCharcoalShell,
  );
  hvacDuct.rotation.z = Math.PI / 2;
  hvacDuct.position.set(6.0, STANDARD_CEILING_Y - 0.85, -7.05);
  shellGroup.add(hvacDuct);

  // Warm timber-slatted upper ceiling bay above the curved blonde-oak arch on far left (X:[-7.9,-4.0], Photo 3!)
  const leftTimberCeil = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.9, 0.08, 7.6)),
    ctx.materials.warmOak,
  );
  leftTimberCeil.position.set(-5.95, STANDARD_CEILING_Y - 0.55, -10.0);
  shellGroup.add(leftTimberCeil);

  // Coffered Pale-Oak Square Ceiling Grid over Dining Hall (X:[-7.5, 19.55], Z:[-6.4, 3.6], soffit Y = 5.50m)
  const cofferY = INTERIOR_FLOOR_Y + 4.52; // 5.50m (well above 4.96m door headers!)
  const cofferCols = 11;
  const cofferRows = 4;
  const cofferMinX = -7.5;
  const cofferTotalW = 27.05;
  const cofferMidX = cofferMinX + cofferTotalW * 0.5; // 6.025
  const cofferMinZ = -6.4;
  const cellW = cofferTotalW / cofferCols; // ~2.46m square modules
  const cellD = 10.0 / cofferRows; // 2.50m square modules

  // Recessed warm blonde-oak square ceiling coffer panels (1 InstancedMesh draw call, Photos 1 & 2!)
  const cofferPanelGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(cellW - 0.28, 0.06, cellD - 0.28));
  const cofferPanels = new THREE.InstancedMesh(
    cofferPanelGeo,
    ctx.materials.cafeBlondeOakCofferPanel,
    cofferCols * cofferRows,
  );
  let cpIdx = 0;
  for (let r = 0; r < cofferRows; r++) {
    for (let c = 0; c < cofferCols; c++) {
      dummy.position.set(
        cofferMinX + (c + 0.5) * cellW,
        cofferY + 0.22,
        cofferMinZ + (r + 0.5) * cellD,
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cofferPanels.setMatrixAt(cpIdx++, dummy.matrix);
    }
  }
  cofferPanels.instanceMatrix.needsUpdate = true;
  shellGroup.add(cofferPanels);

  // Wide intersecting pale-oak coffer beams + centered matte-black linear HVAC reveal slots (Photos 1 & 2!)
  const oakBeamMatrices: THREE.Matrix4[] = [];
  const blackSlotMatrices: THREE.Matrix4[] = [];
  const beamW = 0.28;
  const beamH = 0.24;

  // East-West beams (cofferRows + 1 = 5 beams running X:[-7.5, 19.55])
  for (let r = 0; r <= cofferRows; r++) {
    const bz = cofferMinZ + r * cellD;
    dummy.position.set(cofferMidX, cofferY + beamH * 0.5, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(cofferTotalW + beamW, beamH, beamW);
    dummy.updateMatrix();
    oakBeamMatrices.push(dummy.matrix.clone());

    // Black linear HVAC slot centered in each span along this E-W oak beam
    for (let c = 0; c < cofferCols; c++) {
      const sx = cofferMinX + (c + 0.5) * cellW;
      dummy.position.set(sx, cofferY - 0.004, bz);
      dummy.scale.set(cellW - 0.72, 0.022, 0.068);
      dummy.updateMatrix();
      blackSlotMatrices.push(dummy.matrix.clone());
    }
  }

  // North-South beams (cofferCols + 1 = 12 beams running Z:[-6.4, 3.6])
  for (let c = 0; c <= cofferCols; c++) {
    const bx = cofferMinX + c * cellW;
    dummy.position.set(bx, cofferY + beamH * 0.5, -1.4);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(beamW, beamH, 10.28);
    dummy.updateMatrix();
    oakBeamMatrices.push(dummy.matrix.clone());

    for (let r = 0; r < cofferRows; r++) {
      const sz = cofferMinZ + (r + 0.5) * cellD;
      dummy.position.set(bx, cofferY - 0.004, sz);
      dummy.scale.set(0.068, 0.022, cellD - 0.72);
      dummy.updateMatrix();
      blackSlotMatrices.push(dummy.matrix.clone());
    }
  }

  // Dark acoustic shadow-joint intersections (matching crisp black node reveals in Photo 1 & 2)
  for (let r = 0; r <= cofferRows; r++) {
    for (let c = 0; c <= cofferCols; c++) {
      dummy.position.set(cofferMinX + c * cellW, cofferY - 0.006, cofferMinZ + r * cellD);
      dummy.scale.set(0.11, 0.024, 0.11);
      dummy.updateMatrix();
      blackSlotMatrices.push(dummy.matrix.clone());
    }
  }

  const unitBoxGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const cofferBeamsInst = new THREE.InstancedMesh(
    unitBoxGeo,
    ctx.materials.cafeBlondeOakCeiling,
    oakBeamMatrices.length,
  );
  for (let i = 0; i < oakBeamMatrices.length; i++) {
    cofferBeamsInst.setMatrixAt(i, oakBeamMatrices[i]);
  }
  cofferBeamsInst.instanceMatrix.needsUpdate = true;

  const cofferSlotsInst = new THREE.InstancedMesh(
    unitBoxGeo,
    ctx.materials.matteBlackMetal,
    blackSlotMatrices.length,
  );
  for (let i = 0; i < blackSlotMatrices.length; i++) {
    cofferSlotsInst.setMatrixAt(i, blackSlotMatrices[i]);
  }
  cofferSlotsInst.instanceMatrix.needsUpdate = true;
  shellGroup.add(cofferBeamsInst, cofferSlotsInst);

  // Smooth matte-white architectural ceiling soffit & fascia over Back Counter & Kitchen (X:[-4.15, 19.75], Z:[-13.8, -7.8], Photos 3 & 4!)
  const counterSoffitY = INTERIOR_FLOOR_Y + 3.74; // 4.72m
  const counterSoffit = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(23.9, 0.14, 6.0)),
    ctx.materials.storeCeilingWhite,
  );
  counterSoffit.position.set(7.8, counterSoffitY + 0.07, -10.8);
  shellGroup.add(counterSoffit);

  // Crisp tall vertical matte-white bulkhead fascia facing dining hall above counter (Photo 3!)
  const counterBulkheadH = Math.max(0.5, STANDARD_CEILING_Y - counterSoffitY - 0.12);
  const counterBulkhead = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(23.9, counterBulkheadH, 0.16)),
    ctx.materials.storeCeilingWhite,
  );
  counterBulkhead.position.set(7.8, counterSoffitY + counterBulkheadH * 0.5, -7.84);
  shellGroup.add(counterBulkhead);

  // Narrow matte-black linear HVAC slot channels inset along front edge of white counter soffit (Photo 3!)
  for (const sx of [-2.4, 1.2, 5.2, 9.6, 14.0, 17.8]) {
    const cSlot = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(3.2, 0.025, 0.085)),
      ctx.materials.matteBlackMetal,
    );
    cSlot.position.set(sx, counterSoffitY - 0.005, -8.38);
    shellGroup.add(cSlot);
  }

  // Two neat rows of warm recessed circular LED downlights across the white counter soffit (Photo 4!)
  const downlightXs = [-3.2, -1.0, 1.4, 3.8, 6.2, 8.6, 11.0, 13.4, 15.8, 18.2];
  const downlightZs = [-9.45, -12.15];
  const dlGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 12));
  const dlInst = new THREE.InstancedMesh(
    dlGeo,
    ctx.materials.pendantGlow,
    downlightXs.length * downlightZs.length,
  );
  let dlIdx = 0;
  for (const dz of downlightZs) {
    for (const dx of downlightXs) {
      dummy.position.set(dx, counterSoffitY - 0.004, dz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dlInst.setMatrixAt(dlIdx++, dummy.matrix);
    }
  }
  dlInst.instanceMatrix.needsUpdate = true;
  shellGroup.add(dlInst);

  // 3d. The Huddle (X:[+20,+42]) — Dark acoustic plenum + Sculpted Hanging Warm-Neutral Acoustic Felt
  //     Ceiling Baffles alternating with Douglas fir acoustic fins & integrated warm LED bars!
  const huddlePlenumGeo = ctx.registry.trackGeo(new THREE.PlaneGeometry(22.0, 18.0));
  huddlePlenumGeo.rotateX(Math.PI / 2);
  const huddlePlenum = new THREE.Mesh(huddlePlenumGeo, ctx.materials.acousticFeltDark);
  huddlePlenum.position.set(31.0, STANDARD_CEILING_Y - 0.04, -5.0);
  shellGroup.add(huddlePlenum);

  // Sculpted felt ceiling baffles running E-W across The Huddle with gentle architectural wave rhythm
  const feltBaffleRows = 12;
  const feltBaffleGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(20.2, 0.44, 0.075));
  const feltBaffles = new THREE.InstancedMesh(
    feltBaffleGeo,
    ctx.materials.acousticFeltWarm,
    feltBaffleRows,
  );
  const firFinGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(20.2, 0.34, 0.055));
  const firFins = new THREE.InstancedMesh(firFinGeo, ctx.materials.douglasFir, feltBaffleRows);

  for (let i = 0; i < feltBaffleRows; i++) {
    const bz = -13.1 + (i / (feltBaffleRows - 1)) * 16.0;
    const waveDrop = Math.sin((i / (feltBaffleRows - 1)) * Math.PI) * 0.14;
    dummy.position.set(31.0, STANDARD_CEILING_Y - 0.38 - waveDrop, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    feltBaffles.setMatrixAt(i, dummy.matrix);

    dummy.position.set(31.0, STANDARD_CEILING_Y - 0.28 - waveDrop * 0.5, bz + 0.68);
    dummy.updateMatrix();
    firFins.setMatrixAt(i, dummy.matrix);
  }
  feltBaffles.instanceMatrix.needsUpdate = true;
  firFins.instanceMatrix.needsUpdate = true;
  shellGroup.add(feltBaffles, firFins);

  // Integrated warm linear LED luminaires tucked cleanly between Huddle acoustic felt baffles
  const huddleLedGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(19.6, 0.04, 0.11));
  for (const hz of [-10.8, -5.6, -0.4, 2.5]) {
    const led = new THREE.Mesh(huddleLedGeo, ctx.materials.coveGlow);
    led.position.set(31.0, STANDARD_CEILING_Y - 0.56, hz);
    shellGroup.add(led);
  }

  // 3e. Concourse high gallery ceiling plenum (y = 9.2) & tall skylight timber fins
  const concourseSlabGeo = ctx.registry.trackGeo(new THREE.PlaneGeometry(totalW, 6));
  concourseSlabGeo.rotateX(Math.PI / 2);
  const concourseCeiling = new THREE.Mesh(concourseSlabGeo, ctx.materials.chalkPlaster);
  concourseCeiling.position.set(cx, CONCOURSE_CEILING_Y - 0.04, -17);
  shellGroup.add(concourseCeiling);

  const concBaffleCount = 34;
  const concBaffleGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(0.12, 0.42, 5.2));
  const concBaffles = new THREE.InstancedMesh(
    concBaffleGeo,
    ctx.materials.warmOak,
    concBaffleCount,
  );
  for (let i = 0; i < concBaffleCount; i++) {
    const bx = -46.2 + (i / (concBaffleCount - 1)) * 86.4;
    dummy.position.set(bx, CONCOURSE_CEILING_Y - 0.32, -17.0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    concBaffles.setMatrixAt(i, dummy.matrix);
  }
  concBaffles.instanceMatrix.needsUpdate = true;
  shellGroup.add(concBaffles);

  // Concourse glowing gallery coves
  const concCoveGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(85.0, 0.04, 0.14));
  for (const czPos of [-19.2, -14.6]) {
    const cove = new THREE.Mesh(concCoveGeo, ctx.materials.coveGlow);
    cove.position.set(cx, CONCOURSE_CEILING_Y - 0.56, czPos);
    shellGroup.add(cove);
  }

  // Track emissive materials so they glow richly at golden hour / sunset / night
  ctx.emissives.push(
    { material: ctx.materials.pendantGlow, dayIntensity: 0.55, nightIntensity: 2.35 },
    { material: ctx.materials.coveGlow, dayIntensity: 0.48, nightIntensity: 1.9 },
    { material: ctx.materials.coolCoolerGlow, dayIntensity: 0.72, nightIntensity: 1.5 },
    { material: ctx.materials.accentBlueGlow, dayIntensity: 0.55, nightIntensity: 1.65 },
  );

  // 4. Consolidated warm architectural interior PointLights (5 zone lights for fast PBR shaders)
  //    Office Reception Lobby (visible through protruding cedar glass entrance)
  addWarmInteriorLight(ctx, shellGroup, -42.0, INTERIOR_FLOOR_Y + 4.6, -2.0, '#ffefd8', 26, 5.4, 19);
  //    Google Store Mountain View (shifted +12m into X:[-36,-8])
  addWarmInteriorLight(ctx, shellGroup, -22.0, INTERIOR_FLOOR_Y + 4.9, -6.5, '#ffefd8', 38, 7.6, 27);
  //    Café @ Mountain View (expanded west into X:[-8,+20])
  addWarmInteriorLight(ctx, shellGroup, 6.5, INTERIOR_FLOOR_Y + 4.5, -6.8, '#ffe4c2', 36, 7.6, 28);
  //    The Huddle (X:[+20,+42])
  addWarmInteriorLight(ctx, shellGroup, 31.0, INTERIOR_FLOOR_Y + 4.8, -6.5, '#ffe6c6', 32, 6.5, 24);
  //    Outdoor Elevated Dark-Wood Café Deck warm evening overhead accent (X:[-8,+22])
  addWarmInteriorLight(ctx, shellGroup, 6.0, PATIO_DECK_Y + 5.0, 9.5, '#ffd8a8', 36, 2.2, 22);
}

/**
 * Creates a rounded stadium / capsule 2D shape centered at (0, 0).
 */
export function createCapsuleShape(width: number, depth: number): THREE.Shape {
  const shape = new THREE.Shape();
  const r = Math.min(width, depth) * 0.5;
  const halfStraight = Math.max(0.001, width * 0.5 - r);

  shape.absarc(-halfStraight, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
  shape.absarc(halfStraight, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
  shape.closePath();
  return shape;
}

/**
 * Aidlin Darling Design's signature sculpted monolithic rounded-capsule pale white-oak
 * display table for Google Store Mountain View:
 * - Thick softly beveled stadium/capsule tabletop (`ExtrudeGeometry`)
 * - Solid sculpted rounded/fluted white-oak monolithic pedestal bases (recessed bronze toe-kicks)
 * - Recessed dark-bronze central cable management tray & matte ceramic/oak device riser spine
 */
export function buildCapsuleOakTable(
  ctx: InteriorBuildContext,
  width: number,
  depth: number,
  height: number,
  opts?: {
    withCableTray?: boolean;
    withRiserStrip?: boolean;
    twinPedestal?: boolean;
    topMat?: THREE.Material;
    baseMat?: THREE.Material;
  },
): THREE.Group {
  const table = new THREE.Group();
  const topMat = opts?.topMat ?? ctx.materials.paleWhiteOak;
  const baseMat = opts?.baseMat ?? ctx.materials.flutedOak;
  const withCableTray = opts?.withCableTray ?? true;
  const withRiserStrip = opts?.withRiserStrip ?? true;
  const twinPedestal = opts?.twinPedestal ?? width >= 2.55;

  const slabThickness = 0.082;
  const bevel = 0.022;
  const totalSlabH = slabThickness + bevel * 2; // ~0.126m thick sculpted visual slab

  // 1. Sculpted rounded-capsule pale white-oak slab with smooth bullnose bevel
  const topShape = createCapsuleShape(width - bevel * 2, depth - bevel * 2);
  const topGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(topShape, {
      depth: slabThickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 4,
      curveSegments: 16,
    }),
  );
  // Rotate from XY plane into horizontal XZ plane (normal pointing +Y)
  topGeo.rotateX(-Math.PI / 2);
  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.position.y = height - totalSlabH + bevel;
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  table.add(topMesh);

  // 2. Sculpted monolithic solid oak pedestal plinth base(s) with recessed champagne-bronze toe-kicks
  const pedH = height - totalSlabH;
  const kickH = 0.055;
  const pedBodyH = Math.max(0.18, pedH - kickH);

  if (twinPedestal) {
    const pedW = Math.min(0.62, width * 0.24);
    const pedD = depth * 0.56;
    const pedOffset = width * 0.27;
    const pedShape = createCapsuleShape(pedW, pedD);
    const pedGeo = ctx.registry.trackGeo(
      new THREE.ExtrudeGeometry(pedShape, {
        depth: pedBodyH,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
        curveSegments: 14,
      }),
    );
    pedGeo.rotateX(-Math.PI / 2);

    const kickShape = createCapsuleShape(pedW - 0.05, pedD - 0.05);
    const kickGeo = ctx.registry.trackGeo(
      new THREE.ExtrudeGeometry(kickShape, {
        depth: kickH,
        bevelEnabled: false,
        curveSegments: 12,
      }),
    );
    kickGeo.rotateX(-Math.PI / 2);

    for (const sx of [-1, 1]) {
      const ped = new THREE.Mesh(pedGeo, baseMat);
      ped.position.set(sx * pedOffset, kickH, 0);
      ped.castShadow = true;
      ped.receiveShadow = true;
      table.add(ped);

      const kick = new THREE.Mesh(kickGeo, ctx.materials.matteBlackMetal);
      kick.position.set(sx * pedOffset, 0, 0);
      kick.castShadow = false;
      table.add(kick);
    }

    // Concealed architectural horizontal beam linking twin pedestals (houses power/data)
    const beam = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(pedOffset * 2, 0.14, 0.18)),
      ctx.materials.paleWhiteOak,
    );
    beam.position.set(0, pedH - 0.12, 0);
    beam.castShadow = false;
    table.add(beam);
  } else {
    // Elongated single sculpted monolithic rounded pedestal plinth
    const pedW = width * 0.58;
    const pedD = depth * 0.52;
    const pedShape = createCapsuleShape(pedW, pedD);
    const pedGeo = ctx.registry.trackGeo(
      new THREE.ExtrudeGeometry(pedShape, {
        depth: pedBodyH,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
        curveSegments: 14,
      }),
    );
    pedGeo.rotateX(-Math.PI / 2);

    const ped = new THREE.Mesh(pedGeo, baseMat);
    ped.position.set(0, kickH, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    table.add(ped);

    const kickShape = createCapsuleShape(pedW - 0.06, pedD - 0.06);
    const kickGeo = ctx.registry.trackGeo(
      new THREE.ExtrudeGeometry(kickShape, {
        depth: kickH,
        bevelEnabled: false,
        curveSegments: 12,
      }),
    );
    kickGeo.rotateX(-Math.PI / 2);
    const kick = new THREE.Mesh(kickGeo, ctx.materials.matteBlackMetal);
    kick.castShadow = false;
    table.add(kick);
  }

  // 3. Recessed central bronze cable management slot
  if (withCableTray) {
    const trayW = width - depth * 0.72;
    if (trayW > 0.4) {
      const tray = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(trayW, 0.008, 0.065)),
        ctx.materials.matteBlackMetal,
      );
      tray.position.set(0, height + 0.001, 0);
      tray.castShadow = false;
      table.add(tray);

      const trim = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(trayW + 0.04, 0.005, 0.092)),
        ctx.materials.champagneAluminum,
      );
      trim.position.set(0, height - 0.001, 0);
      trim.castShadow = false;
      table.add(trim);
    }
  }

  // 4. Low matte travertine-ceramic architectural display riser plinth along center spine
  if (withRiserStrip) {
    const riserW = Math.max(0.6, width - depth * 0.9);
    const riserShape = createCapsuleShape(riserW, 0.22);
    const riserGeo = ctx.registry.trackGeo(
      new THREE.ExtrudeGeometry(riserShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 2,
        curveSegments: 12,
      }),
    );
    riserGeo.rotateX(-Math.PI / 2);
    const riser = new THREE.Mesh(riserGeo, ctx.materials.creamCeramic);
    riser.position.set(0, height + 0.004, 0);
    riser.castShadow = false;
    riser.receiveShadow = true;
    table.add(riser);
  }

  return table;
}

/**
 * Architectural chamfered solid-timber trestle table (used for workshop & makers tables).
 */
export function buildOakDisplayTable(
  ctx: InteriorBuildContext,
  width: number,
  depth: number,
  height: number,
  topMat: THREE.Material,
  legMat: THREE.Material,
): THREE.Group {
  const table = new THREE.Group();
  const topThickness = 0.068;

  // Rounded-corner architectural timber tabletop
  const r = Math.min(0.14, depth * 0.2);
  const hw = width * 0.5 - 0.01;
  const hd = depth * 0.5 - 0.01;
  const topShape = new THREE.Shape();
  topShape.moveTo(-hw + r, -hd);
  topShape.lineTo(hw - r, -hd);
  topShape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  topShape.lineTo(hw, hd - r);
  topShape.quadraticCurveTo(hw, hd, hw - r, hd);
  topShape.lineTo(-hw + r, hd);
  topShape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  topShape.lineTo(-hw, -hd + r);
  topShape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const topGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(topShape, {
      depth: topThickness - 0.02,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 8,
    }),
  );
  topGeo.rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(topGeo, topMat);
  top.position.y = height - topThickness + 0.01;
  top.castShadow = true;
  top.receiveShadow = true;
  table.add(top);

  // Recessed mitered under-apron stretcher
  const legH = height - topThickness;
  const apron = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(width - 0.34, 0.055, 0.1)),
    legMat,
  );
  apron.position.y = legH - 0.04;
  apron.castShadow = false;
  table.add(apron);

  // Twin architectural A-frame splayed timber trestle legs
  const legGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(0.065, legH, 0.052));
  const dx = width * 0.5 - 0.24;
  const dz = depth * 0.5 - 0.16;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(sx * dx, legH * 0.5, sz * dz * 0.86);
      leg.rotation.x = sz * 0.09;
      leg.rotation.z = -sx * 0.05;
      leg.castShadow = false;
      table.add(leg);
    }
    const cross = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.052, 0.05, depth - 0.32)),
      legMat,
    );
    cross.position.set(sx * dx, 0.2, 0);
    cross.castShadow = false;
    table.add(cross);
  }

  return table;
}

/**
 * Builds a sculpted mid-century curved bentwood / molded-shell dining & lounge chair
 * with a wrap-around curved C-shell backrest, contoured upholstered seat pad, and splayed tapered legs.
 */
export function buildSculptedMidCenturyChair(
  ctx: InteriorBuildContext,
  shellMat: THREE.Material,
  legMat: THREE.Material,
  cushionMat?: THREE.Material,
): THREE.Group {
  const chair = new THREE.Group();
  const seatY = 0.45;
  const padMat = cushionMat ?? shellMat;

  // 1. Contoured rounded seat pan shell
  const seatShell = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.245, 0.225, 0.036, 18)),
    shellMat,
  );
  seatShell.scale.set(1.04, 1.0, 0.96);
  seatShell.position.y = seatY - 0.015;
  seatShell.castShadow = false;
  seatShell.receiveShadow = true;
  chair.add(seatShell);

  // Softly upholstered rounded cushion inset
  const cushion = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.222, 0.228, 0.034, 16)),
    padMat,
  );
  cushion.scale.set(1.02, 1.0, 0.94);
  cushion.position.y = seatY + 0.015;
  cushion.castShadow = false;
  chair.add(cushion);

  // 2. Sculpted wrap-around curved bentwood/shell backrest (solid extruded C-arc with smooth bevel!)
  const rOut = 0.258;
  const rIn = 0.228;
  const arcStart = Math.PI * 0.12; // wraps smoothly around rear -Z
  const arcEnd = Math.PI * 0.88;
  const backShape = new THREE.Shape();
  backShape.absarc(0, 0, rOut, arcStart, arcEnd, false);
  backShape.absarc(0, 0, rIn, arcEnd, arcStart, true);
  backShape.closePath();

  const backGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(backShape, {
      depth: 0.23,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
      curveSegments: 12,
    }),
  );
  // Rotate so the C-arc wraps around -Z (facing +Z forward) and extrudes upward along +Y
  backGeo.rotateX(-Math.PI / 2);
  const backShell = new THREE.Mesh(backGeo, shellMat);
  backShell.position.set(0, seatY + 0.085, 0.02);
  backShell.rotation.x = -0.07;
  backShell.castShadow = false;
  chair.add(backShell);

  // Twin subtle sculpted rear spine supports joining seat pan to curved backrest
  for (const sx of [-0.145, 0.145]) {
    const spine = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.015, 0.018, 0.24, 8)),
      legMat,
    );
    spine.position.set(sx, seatY + 0.09, -0.19);
    spine.rotation.x = -0.14;
    spine.castShadow = false;
    chair.add(spine);
  }

  // 3. Four splayed tapered mid-century legs + crisp X-cross underframe
  const legGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.019, 0.012, seatY, 8));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(sx * 0.19, seatY * 0.48, sz * 0.18);
      leg.rotation.z = sx * 0.1;
      leg.rotation.x = -sz * 0.1;
      leg.castShadow = false;
      chair.add(leg);
    }
  }

  for (const ang of [Math.PI * 0.25, -Math.PI * 0.25]) {
    const brace = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.38, 0.022, 0.024)),
      legMat,
    );
    brace.position.set(0, seatY - 0.04, 0);
    brace.rotation.y = ang;
    brace.castShadow = false;
    chair.add(brace);
  }

  return chair;
}

/**
 * Modern chair alias delegating to our sculpted mid-century curved bentwood/shell chair
 * so all venues automatically benefit from bespoke curved seating geometry.
 */
export function buildModernChair(
  ctx: InteriorBuildContext,
  frameMat: THREE.Material,
  cushionMat: THREE.Material,
): THREE.Group {
  return buildSculptedMidCenturyChair(ctx, cushionMat, frameMat, cushionMat);
}

/**
 * Builds a sculptural ribbed ceramic architectural planter containing a lush indoor
 * California Olive or Fiddle-Leaf/Weeping Ficus tree with organic branching & airy foliage.
 */
export function buildPottedIndoorTree(
  ctx: InteriorBuildContext,
  variant: 'olive' | 'ficus',
  potStyle: 'terracotta' | 'cream' | 'slate',
  heightScale = 1.0,
  seed = 101,
): THREE.Group {
  const g = new THREE.Group();
  const rand = createRng(seed);

  const potMat =
    potStyle === 'terracotta'
      ? ctx.materials.terracottaCeramic
      : potStyle === 'cream'
        ? ctx.materials.creamCeramic
        : ctx.materials.matteCharcoalShell;

  // Ribbed architectural ceramic planter profile via LatheGeometry
  const potPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.28, 0.08),
    new THREE.Vector2(0.32, 0.22),
    new THREE.Vector2(0.31, 0.25),
    new THREE.Vector2(0.335, 0.36),
    new THREE.Vector2(0.322, 0.39),
    new THREE.Vector2(0.34, 0.5),
    new THREE.Vector2(0.33, 0.58),
    new THREE.Vector2(0.295, 0.58),
    new THREE.Vector2(0.285, 0.5),
  ];
  const potGeo = ctx.registry.trackGeo(new THREE.LatheGeometry(potPts, 20));
  const pot = new THREE.Mesh(potGeo, potMat);
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  // Dark rich soil/bark mulch bed
  const soil = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.285, 0.285, 0.04, 14)),
    ctx.materials.acousticFeltDark,
  );
  soil.position.y = 0.52;
  soil.castShadow = false;
  g.add(soil);

  const leafMat = variant === 'olive' ? ctx.materials.oliveFoliage : ctx.materials.ficusFoliage;
  const trunkH = (variant === 'olive' ? 1.45 : 1.32) * heightScale;

  // Multi-stem organic trunk & branches
  const branchConfigs =
    variant === 'olive'
      ? [
          { x: 0, z: 0, h: trunkH, rx: 0.06, rz: -0.08, r: 0.036 },
          { x: 0.04, z: -0.02, h: trunkH * 0.88, rx: -0.16, rz: -0.22, r: 0.024 },
          { x: -0.03, z: 0.03, h: trunkH * 0.82, rx: 0.18, rz: 0.2, r: 0.022 },
        ]
      : [
          { x: 0, z: 0, h: trunkH, rx: 0.03, rz: 0.04, r: 0.04 },
          { x: -0.03, z: -0.02, h: trunkH * 0.78, rx: -0.14, rz: 0.18, r: 0.024 },
          { x: 0.03, z: 0.03, h: trunkH * 0.72, rx: 0.15, rz: -0.16, r: 0.022 },
        ];

  for (const br of branchConfigs) {
    const stem = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(br.r * 0.65, br.r, br.h, 8)),
      ctx.materials.warmOak,
    );
    stem.position.set(br.x, 0.52 + br.h * 0.5, br.z);
    stem.rotation.set(br.rx, 0, br.rz);
    stem.castShadow = false;
    g.add(stem);
  }

  // Airy layered organic foliage canopy clusters
  const clusterCount = variant === 'olive' ? 11 : 9;
  const canopyBaseY = 0.52 + trunkH * 0.74;
  for (let i = 0; i < clusterCount; i++) {
    const ang = (i / clusterCount) * Math.PI * 2 + rand() * 0.55;
    const rad = (0.14 + (i % 3) * 0.15) * heightScale;
    const lift = (0.08 + (i / clusterCount) * 0.62) * heightScale;
    const puffR = (variant === 'olive' ? 0.21 : 0.26) * (0.82 + rand() * 0.36) * heightScale;

    const puff = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.DodecahedronGeometry(puffR, 1)),
      leafMat,
    );
    puff.scale.set(
      1.12 + rand() * 0.2,
      variant === 'olive' ? 0.66 + rand() * 0.18 : 0.82 + rand() * 0.18,
      1.05 + rand() * 0.2,
    );
    puff.position.set(Math.cos(ang) * rad, canopyBaseY + lift, Math.sin(ang) * rad);
    puff.rotation.set(rand() * 0.4, rand() * Math.PI, rand() * 0.4);
    puff.castShadow = false;
    g.add(puff);
  }

  return g;
}

/**
 * Helper to create a suspended warm architectural glass globe or alabaster pendant light.
 */
export function buildPendantLight(
  ctx: InteriorBuildContext,
  ceilingY: number,
  dropY: number,
  radius = 0.18,
): THREE.Group {
  const g = new THREE.Group();
  const cordLen = Math.max(0.2, ceilingY - dropY - radius);

  const canopy = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12)),
    ctx.materials.matteBlackMetal,
  );
  canopy.position.y = ceilingY - 0.02;
  g.add(canopy);

  const cord = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.008, 0.008, cordLen, 6)),
    ctx.materials.matteBlackMetal,
  );
  cord.position.y = dropY + radius + cordLen * 0.5;
  g.add(cord);

  const cap = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.045, 0.068, 0.08, 12)),
    ctx.materials.warmBrass,
  );
  cap.position.y = dropY + radius + 0.02;
  g.add(cap);

  const globe = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.SphereGeometry(radius, 18, 14)),
    ctx.materials.pendantGlow,
  );
  globe.position.y = dropY;
  g.add(globe);

  return g;
}

/**
 * Generates a crisp, zero-clipping portrait kiosk UI texture (512×640)
 * for freestanding touchscreen kiosks (The Huddle Events & Café Order Kiosk).
 */
export function createPortraitKioskTexture(
  ctx: InteriorBuildContext,
  opts: {
    badge: string;
    titleLines: string[];
    subtitle: string;
    accentColor: string;
    bgTop: string;
    bgBottom: string;
    cards: Array<{ tag: string; tagColor: string; label: string }>;
    ctaText: string;
  },
): THREE.CanvasTexture {
  const W = 512;
  const H = 640;
  const [canvas, c] = makeCanvas2D(W, H);

  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, opts.bgTop);
  bg.addColorStop(1, opts.bgBottom);
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // Google 4-color top architectural stripe
  const gCols = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  gCols.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(i * (W / 4), 0, W / 4, 10);
  });

  // Top category pill badge
  c.fillStyle = 'rgba(255,255,255,0.12)';
  c.fillRect(36, 36, W - 72, 38);
  c.fillStyle = opts.accentColor;
  c.fillRect(36, 36, 6, 38);
  c.fillStyle = '#e2e8f0';
  c.font = '700 18px "Plus Jakarta Sans", Inter, sans-serif';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(opts.badge.toUpperCase(), 54, 56, W - 104);

  // Title lines
  c.fillStyle = '#ffffff';
  c.font = '700 40px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  opts.titleLines.forEach((line, idx) => {
    c.fillText(line, 36, 118 + idx * 46, W - 72);
  });

  // Subtitle
  const subY = 118 + opts.titleLines.length * 46 + 14;
  c.fillStyle = '#cbd5e1';
  c.font = '500 20px Inter, sans-serif';
  const words = opts.subtitle.split(/\s+/);
  const subLines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (c.measureText(next).width <= W - 72) {
      cur = next;
    } else {
      if (cur) subLines.push(cur);
      cur = w;
    }
  }
  if (cur) subLines.push(cur);
  subLines.slice(0, 2).forEach((ln, idx) => {
    c.fillText(ln, 36, subY + idx * 27, W - 72);
  });

  // Preview cards
  const cardStartY = subY + 76;
  opts.cards.slice(0, 3).forEach((card, idx) => {
    const cy = cardStartY + idx * 82;
    c.fillStyle = 'rgba(255,255,255,0.08)';
    c.fillRect(36, cy, W - 72, 68);
    c.fillStyle = card.tagColor;
    c.fillRect(36, cy, 7, 68);

    c.fillStyle = card.tagColor;
    c.font = '700 14px "Plus Jakarta Sans", sans-serif';
    c.fillText(card.tag.toUpperCase(), 56, cy + 22, W - 108);

    c.fillStyle = '#f8fafc';
    c.font = '600 19px Inter, sans-serif';
    c.fillText(card.label, 56, cy + 47, W - 108);
  });

  // Bottom CTA button
  c.fillStyle = opts.accentColor;
  c.fillRect(36, H - 84, W - 72, 54);
  c.fillStyle = '#0f172a';
  c.font = '700 20px "Plus Jakarta Sans", Inter, sans-serif';
  c.textAlign = 'center';
  c.fillText(opts.ctaText, W / 2, H - 56, W - 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  ctx.registry.trackTex(tex);
  return tex;
}

function normalizeGeometryForMerge(
  source: THREE.BufferGeometry,
  transform: THREE.Matrix4,
): THREE.BufferGeometry | null {
  const posAttr = source.getAttribute('position');
  if (!posAttr || posAttr.count === 0) return null;

  const geo = source.index ? source.toNonIndexed() : source.clone();
  geo.applyMatrix4(transform);

  if (!geo.getAttribute('normal')) {
    geo.computeVertexNormals();
  }
  if (!geo.getAttribute('uv')) {
    const count = geo.getAttribute('position').count;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }

  for (const attrName of Object.keys(geo.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
      geo.deleteAttribute(attrName);
    }
  }
  geo.clearGroups();
  return geo;
}

/**
 * Safely merges static interior meshes sharing the exact same Material & shadow flags
 * while strictly respecting Interactable boundaries and skipping animated (`noMerge`),
 * invisible hit-test, and InstancedMesh objects.
 */
export function optimizeInteriorDrawCalls(ctx: InteriorBuildContext): void {
  ctx.root.updateMatrixWorld(true);

  const nodeToOwner = new WeakMap<THREE.Object3D, THREE.Object3D>();

  for (const item of ctx.interactables) {
    if (item.kind === 'seat') continue;
    item.mesh.traverse((child) => {
      nodeToOwner.set(child, item.mesh);
    });
  }

  const isProtected = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (cur.userData?.noMerge) return true;
      cur = cur.parent;
    }
    return false;
  };

  interface MergeBucket {
    owner: THREE.Object3D;
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    meshes: THREE.Mesh[];
  }

  const buckets = new Map<string, MergeBucket>();
  const worldPos = new THREE.Vector3();

  ctx.root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj instanceof THREE.InstancedMesh) return;
    if (!obj.visible) return;
    if (Array.isArray(obj.material)) return;
    const mat = obj.material;
    if (!mat || !mat.visible) return;
    if (mat.transparent && mat.opacity <= 0.01) return;

    // Trim shadow-casting overhead for interior props tucked fully beneath the opaque canopy roof
    if (obj.castShadow) {
      obj.getWorldPosition(worldPos);
      if (worldPos.z < 5.0) {
        obj.castShadow = false;
      }
    }

    if (isProtected(obj)) return;

    const owner = nodeToOwner.get(obj) ?? ctx.root;
    const key = `${owner.uuid}::${mat.uuid}::${obj.castShadow ? 1 : 0}::${obj.receiveShadow ? 1 : 0}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        owner,
        material: mat,
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        meshes: [],
      };
      buckets.set(key, bucket);
    }
    bucket.meshes.push(obj);
  });

  const invOwnerWorld = new THREE.Matrix4();
  const relMatrix = new THREE.Matrix4();

  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < 2) continue;

    invOwnerWorld.copy(bucket.owner.matrixWorld).invert();
    const prepared: THREE.BufferGeometry[] = [];
    const mergedMeshes: THREE.Mesh[] = [];

    for (const mesh of bucket.meshes) {
      relMatrix.multiplyMatrices(invOwnerWorld, mesh.matrixWorld);
      const norm = normalizeGeometryForMerge(mesh.geometry, relMatrix);
      if (norm) {
        prepared.push(norm);
        mergedMeshes.push(mesh);
      }
    }

    if (prepared.length < 2) {
      for (const g of prepared) g.dispose();
      continue;
    }

    const mergedGeo = mergeGeometries(prepared, false);
    for (const g of prepared) g.dispose();
    if (!mergedGeo) continue;

    ctx.registry.trackGeo(mergedGeo);
    const mergedMesh = new THREE.Mesh(mergedGeo, bucket.material);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.name = `batched-${bucket.material.type}`;
    bucket.owner.add(mergedMesh);

    for (const old of mergedMeshes) {
      old.removeFromParent();
    }
  }
}
