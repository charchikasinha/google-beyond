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
  ROOMS,
  STANDARD_CEILING_Y,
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
  birchFloor: THREE.MeshStandardMaterial;
  huddleOakFloor: THREE.MeshStandardMaterial;
  blondeOak: THREE.MeshStandardMaterial;
  warmOak: THREE.MeshStandardMaterial;
  flutedOak: THREE.MeshStandardMaterial;
  douglasFir: THREE.MeshStandardMaterial;
  acousticSlats: THREE.MeshStandardMaterial;
  teakWood: THREE.MeshStandardMaterial;
  birchWood: THREE.MeshStandardMaterial;
  corkWall: THREE.MeshStandardMaterial;
  chalkPlaster: THREE.MeshStandardMaterial;
  travertine: THREE.MeshStandardMaterial;
  matteBlackMetal: THREE.MeshStandardMaterial;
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
  pendantGlow: THREE.MeshStandardMaterial;
  coveGlow: THREE.MeshStandardMaterial;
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

  ctxD.fillStyle = '#a88c66';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#606060';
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
      const v = Math.floor((rand() - 0.5) * 20);
      const red = Math.min(255, Math.max(0, baseRgb[0] + v));
      const grn = Math.min(255, Math.max(0, baseRgb[1] + Math.floor(v * 0.85)));
      const blu = Math.min(255, Math.max(0, baseRgb[2] + Math.floor(v * 0.65)));
      ctxD.fillStyle = `rgb(${red},${grn},${blu})`;
      ctxD.fillRect(seg.x + 1, y + 1, seg.w - 2, plankH - 2);

      for (let g = 0; g < 12; g++) {
        const gy = y + 3 + rand() * (plankH - 6);
        ctxD.strokeStyle =
          rand() > 0.48 ? 'rgba(90, 62, 34, 0.12)' : 'rgba(255, 240, 215, 0.14)';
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

function buildCorkTexture(registry: DisposableRegistry): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [cDiff, ctxD] = makeCanvas2D(size, size);
  const [cBump, ctxB] = makeCanvas2D(size, size);
  const rand = createRng(7711);

  ctxD.fillStyle = '#b9936a';
  ctxD.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  const tones = ['#c8a47b', '#a87f56', '#9b724b', '#d1b088', '#8c643f'];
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

export function createSharedInteriorMaterials(
  textures: ProceduralTextureLibrary,
  registry: DisposableRegistry,
): SharedInteriorMaterials {
  const terrazzoSet = textures.getTerrazzoFloor();
  const acousticSet = textures.getAcousticTimber();
  const timberSlatSet = textures.getMassTimberSlats();
  const deckSet = textures.getWoodDecking();

  const storeOakTex = buildOakPlankTexture(registry, [214, 184, 144], 6, 4, 4102);
  const birchTex = buildOakPlankTexture(registry, [224, 203, 168], 4, 4, 4208);
  const huddleOakTex = buildOakPlankTexture(registry, [196, 158, 114], 5, 4, 4319);
  const corkTex = buildCorkTexture(registry);

  const track = <T extends THREE.Material>(m: T): T => registry.trackMat(m);

  return {
    terrazzoFloor: track(
      new THREE.MeshStandardMaterial({
        map: terrazzoSet.map,
        roughnessMap: terrazzoSet.roughnessMap,
        bumpMap: terrazzoSet.bumpMap,
        bumpScale: 0.008,
        roughness: 0.42,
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
    birchFloor: track(
      new THREE.MeshStandardMaterial({
        map: birchTex.map,
        bumpMap: birchTex.bumpMap,
        bumpScale: 0.01,
        roughness: 0.56,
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
    blondeOak: track(
      new THREE.MeshStandardMaterial({
        color: '#d8ba90',
        roughness: 0.5,
        metalness: 0.02,
      }),
    ),
    warmOak: track(
      new THREE.MeshStandardMaterial({
        color: '#c49b6c',
        roughness: 0.54,
        metalness: 0.02,
      }),
    ),
    flutedOak: track(
      new THREE.MeshStandardMaterial({
        map: timberSlatSet.map,
        roughnessMap: timberSlatSet.roughnessMap,
        bumpMap: timberSlatSet.bumpMap,
        bumpScale: 0.025,
        roughness: 0.58,
      }),
    ),
    douglasFir: track(
      new THREE.MeshStandardMaterial({
        color: '#b88352',
        roughness: 0.62,
        metalness: 0.02,
      }),
    ),
    acousticSlats: track(
      new THREE.MeshStandardMaterial({
        map: acousticSet.map,
        roughnessMap: acousticSet.roughnessMap,
        bumpMap: acousticSet.bumpMap,
        bumpScale: 0.032,
        roughness: 0.64,
      }),
    ),
    teakWood: track(
      new THREE.MeshStandardMaterial({
        map: deckSet.map,
        bumpMap: deckSet.bumpMap,
        bumpScale: 0.018,
        color: '#c79767',
        roughness: 0.66,
        metalness: 0.02,
      }),
    ),
    birchWood: track(
      new THREE.MeshStandardMaterial({
        color: '#e5d2b2',
        roughness: 0.54,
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
        color: '#f3efe8',
        roughness: 0.84,
        metalness: 0.0,
      }),
    ),
    travertine: track(
      new THREE.MeshStandardMaterial({
        color: '#e6dfd2',
        roughness: 0.44,
        metalness: 0.04,
      }),
    ),
    matteBlackMetal: track(
      new THREE.MeshStandardMaterial({
        color: '#23262a',
        roughness: 0.44,
        metalness: 0.72,
      }),
    ),
    brushedSteel: track(
      new THREE.MeshStandardMaterial({
        color: '#cdd3da',
        roughness: 0.24,
        metalness: 0.88,
      }),
    ),
    champagneAluminum: track(
      new THREE.MeshStandardMaterial({
        color: '#d4cab8',
        roughness: 0.34,
        metalness: 0.78,
      }),
    ),
    warmBrass: track(
      new THREE.MeshStandardMaterial({
        color: '#c8a86b',
        roughness: 0.28,
        metalness: 0.86,
      }),
    ),
    glassClear: track(
      new THREE.MeshPhysicalMaterial({
        color: '#eef6fc',
        roughness: 0.06,
        metalness: 0.02,
        transmission: 0.84,
        thickness: 0.06,
        ior: 1.5,
        transparent: true,
        opacity: 0.46,
      }),
    ),
    glassFrosted: track(
      new THREE.MeshPhysicalMaterial({
        color: '#f0f5f9',
        roughness: 0.34,
        metalness: 0.02,
        transmission: 0.52,
        thickness: 0.08,
        ior: 1.46,
        transparent: true,
        opacity: 0.68,
      }),
    ),
    fabricOatmeal: track(
      new THREE.MeshStandardMaterial({
        color: '#ded6c8',
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    fabricTerracotta: track(
      new THREE.MeshStandardMaterial({
        color: '#c76d53',
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    fabricSage: track(
      new THREE.MeshStandardMaterial({
        color: '#7c947d',
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    fabricSlate: track(
      new THREE.MeshStandardMaterial({
        color: '#516c8c',
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    fabricMustard: track(
      new THREE.MeshStandardMaterial({
        color: '#d7a445',
        roughness: 0.86,
        metalness: 0.0,
      }),
    ),
    pendantGlow: track(
      new THREE.MeshStandardMaterial({
        color: '#fff6e5',
        emissive: new THREE.Color('#ffcf86'),
        emissiveIntensity: 0.9,
        roughness: 0.2,
      }),
    ),
    coveGlow: track(
      new THREE.MeshStandardMaterial({
        color: '#fff9f0',
        emissive: new THREE.Color('#ffdca4'),
        emissiveIntensity: 0.65,
        roughness: 0.3,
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
 * Builds seamless terrazzo ground-floor slab across BUILDING_BOUNDS (y = 0.02),
 * recessed warm oak/birch plank inlays for Google Store, Pop-Up Shop, and The Huddle
 * with slim brass transition strips, plus suspended acoustic timber ceiling baffles,
 * museum track lighting rails, and warm architectural lighting across all interiors.
 */
export function buildFlooringCeilingsAndLighting(ctx: InteriorBuildContext): void {
  const shellGroup = new THREE.Group();
  shellGroup.name = 'interiors-flooring-ceilings';
  ctx.root.add(shellGroup);

  // 1. Primary continuous terrazzo floor across BUILDING_BOUNDS (X:[-48,42] Z:[-20,4])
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

  // Subtle floor plinth edge apron so y=0.02 meets outdoor y=0 cleanly with zero gap
  const apronGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(totalW + 0.04, 0.025, totalD + 0.04));
  const apron = new THREE.Mesh(apronGeo, ctx.materials.travertine);
  apron.position.set(cx, 0.007, cz);
  apron.receiveShadow = true;
  shellGroup.add(apron);

  // 2. Warm oak / birch architectural floor inlays with slim brass divider strips
  const floorInlays: Array<{
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    mat: THREE.MeshStandardMaterial;
  }> = [
    // Google Store warm blonde oak showcase zones flanking central terrazzo boulevard
    { minX: -47.4, maxX: -37.6, minZ: -13.4, maxZ: 3.4, mat: ctx.materials.blondeOakFloor },
    { minX: -30.4, maxX: -20.6, minZ: -13.4, maxZ: 3.4, mat: ctx.materials.blondeOakFloor },
    // Pop-Up Shop light birch boutique floor
    {
      minX: ROOMS['popup-shop'].minX + 0.35,
      maxX: ROOMS['popup-shop'].maxX - 0.35,
      minZ: ROOMS['popup-shop'].minZ + 0.35,
      maxZ: ROOMS['popup-shop'].maxZ - 0.35,
      mat: ctx.materials.birchFloor,
    },
    // The Huddle warm Douglas fir / oak hall floor
    {
      minX: ROOMS.huddle.minX + 0.35,
      maxX: ROOMS.huddle.maxX - 0.35,
      minZ: ROOMS.huddle.minZ + 0.35,
      maxZ: ROOMS.huddle.maxZ - 0.35,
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

    // Slim brass architectural perimeter trim
    const trimH = 0.006;
    const trimT = 0.035;
    const topBar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w + trimT, trimH, trimT)),
      ctx.materials.warmBrass,
    );
    topBar.position.set(ix, INTERIOR_FLOOR_Y + 0.004, inlay.minZ);
    const botBar = topBar.clone();
    botBar.position.set(ix, INTERIOR_FLOOR_Y + 0.004, inlay.maxZ);
    const leftBar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(trimT, trimH, d + trimT)),
      ctx.materials.warmBrass,
    );
    leftBar.position.set(inlay.minX, INTERIOR_FLOOR_Y + 0.004, iz);
    const rightBar = leftBar.clone();
    rightBar.position.set(inlay.maxX, INTERIOR_FLOOR_Y + 0.004, iz);
    shellGroup.add(topBar, botBar, leftBar, rightBar);
  }

  // 3. Acoustic ceiling soffits & suspended timber baffles over the 4 ground-floor rooms (y = 6.2)
  const roomSlabGeo = ctx.registry.trackGeo(new THREE.PlaneGeometry(totalW, 18));
  roomSlabGeo.rotateX(Math.PI / 2);
  const roomCeilingPlenum = new THREE.Mesh(roomSlabGeo, ctx.materials.chalkPlaster);
  roomCeilingPlenum.position.set(cx, STANDARD_CEILING_Y - 0.04, -5);
  shellGroup.add(roomCeilingPlenum);

  // Concourse high gallery ceiling plenum (y = 9.2)
  const concourseSlabGeo = ctx.registry.trackGeo(new THREE.PlaneGeometry(totalW, 6));
  concourseSlabGeo.rotateX(Math.PI / 2);
  const concourseCeiling = new THREE.Mesh(concourseSlabGeo, ctx.materials.chalkPlaster);
  concourseCeiling.position.set(cx, CONCOURSE_CEILING_Y - 0.04, -17);
  shellGroup.add(concourseCeiling);

  // Instanced architectural acoustic oak ceiling baffles across the 4 venues
  const baffleCount = 62;
  const baffleGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(0.11, 0.34, 16.4));
  const baffles = new THREE.InstancedMesh(baffleGeo, ctx.materials.blondeOak, baffleCount);
  baffles.receiveShadow = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < baffleCount; i++) {
    const bx = -46.8 + (i / (baffleCount - 1)) * 87.6;
    dummy.position.set(bx, STANDARD_CEILING_Y - 0.25, -5.0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    baffles.setMatrixAt(i, dummy.matrix);
  }
  baffles.instanceMatrix.needsUpdate = true;
  shellGroup.add(baffles);

  // Concourse tall suspended skylight timber fins (y = 8.75)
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
    dummy.updateMatrix();
    concBaffles.setMatrixAt(i, dummy.matrix);
  }
  concBaffles.instanceMatrix.needsUpdate = true;
  shellGroup.add(concBaffles);

  // 4. Museum black-aluminum track lighting rails + linear warm cove LED strips
  const trackRailZ = [-10.8, -5.0, 0.6];
  const trackRailGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(86.0, 0.06, 0.07));
  const coveStripGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(85.0, 0.04, 0.14));

  for (const rz of trackRailZ) {
    const rail = new THREE.Mesh(trackRailGeo, ctx.materials.matteBlackMetal);
    rail.position.set(cx, STANDARD_CEILING_Y - 0.48, rz);
    shellGroup.add(rail);
  }

  // Linear glowing architectural LED coves running along concourse & venue spines
  for (const czPos of [-19.2, -14.6, -13.2, 2.8]) {
    const cove = new THREE.Mesh(coveStripGeo, ctx.materials.coveGlow);
    cove.position.set(
      cx,
      czPos < -14 ? CONCOURSE_CEILING_Y - 0.56 : STANDARD_CEILING_Y - 0.44,
      czPos,
    );
    shellGroup.add(cove);
  }

  // Instanced track spotlight heads along the 3 ceiling track rails
  const spotHeadGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 0.18, 10));
  const spotsPerRail = 16;
  const spotHeads = new THREE.InstancedMesh(
    spotHeadGeo,
    ctx.materials.matteBlackMetal,
    spotsPerRail * trackRailZ.length,
  );
  let sIdx = 0;
  for (const rz of trackRailZ) {
    for (let i = 0; i < spotsPerRail; i++) {
      const sx = -45 + (i / (spotsPerRail - 1)) * 84;
      dummy.position.set(sx, STANDARD_CEILING_Y - 0.6, rz);
      dummy.rotation.set(i % 2 === 0 ? 0.32 : -0.32, 0, (i % 3 - 1) * 0.25);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      spotHeads.setMatrixAt(sIdx++, dummy.matrix);
    }
  }
  spotHeads.instanceMatrix.needsUpdate = true;
  shellGroup.add(spotHeads);

  // Track emissive materials so they glow richly at golden hour / sunset / night
  ctx.emissives.push(
    { material: ctx.materials.pendantGlow, dayIntensity: 0.55, nightIntensity: 2.35 },
    { material: ctx.materials.coveGlow, dayIntensity: 0.42, nightIntensity: 1.85 },
    { material: ctx.materials.accentBlueGlow, dayIntensity: 0.55, nightIntensity: 1.65 },
  );

  // 5. Carefully budgeted warm architectural interior PointLights (8 key fixtures)
  // Soft architectural fill by day; radiant warm gallery glow at golden-hour / sunset / night
  addWarmInteriorLight(ctx, shellGroup, -39, 4.9, -4.5, '#ffebd2', 24, 5.5, 22);
  addWarmInteriorLight(ctx, shellGroup, -26, 4.9, -4.5, '#ffe7c8', 22, 5.0, 20);
  addWarmInteriorLight(ctx, shellGroup, -13, 4.7, -5.0, '#ffecd4', 20, 4.5, 19);
  addWarmInteriorLight(ctx, shellGroup, 2, 4.8, -5.0, '#ffe2be', 22, 5.5, 23);
  addWarmInteriorLight(ctx, shellGroup, 13, 4.8, -6.5, '#ffe0b8', 22, 5.5, 23);
  addWarmInteriorLight(ctx, shellGroup, 31, 4.8, -5.0, '#ffe6c6', 24, 5.5, 21);
  // Concourse gallery uplights
  addWarmInteriorLight(ctx, shellGroup, -24, 7.2, -17.0, '#fff0dc', 28, 4.0, 18);
  addWarmInteriorLight(ctx, shellGroup, 12, 7.2, -17.0, '#fff0dc', 28, 4.0, 18);
  // Outdoor Café Patio warm evening overhead accent
  addWarmInteriorLight(ctx, shellGroup, 7, 4.4, 9.5, '#ffd8a8', 24, 1.5, 18);
}

/**
 * Helper to create a clean wooden display table with angled tapered architectural legs.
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
  const topThickness = 0.075;

  // Main oak slab tabletop
  const top = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(width, topThickness, depth)),
    topMat,
  );
  top.position.y = height - topThickness * 0.5;
  top.castShadow = true;
  top.receiveShadow = true;
  table.add(top);

  // Chamfered under-apron
  const apron = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(width - 0.18, 0.055, depth - 0.18)),
    legMat,
  );
  apron.position.y = height - topThickness - 0.025;
  table.add(apron);

  // 4 sleek tapered architectural legs
  const legH = height - topThickness;
  const legGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.032, 0.024, legH, 10));
  const dx = width * 0.5 - 0.16;
  const dz = depth * 0.5 - 0.16;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(sx * dx, legH * 0.5, sz * dz);
      leg.rotation.z = -sx * 0.04;
      leg.rotation.x = sz * 0.04;
      leg.castShadow = false;
      table.add(leg);
    }
  }

  return table;
}

/**
 * Helper to build a sleek modern wooden café/lounge chair with curved backrest & cushion.
 */
export function buildModernChair(
  ctx: InteriorBuildContext,
  frameMat: THREE.Material,
  cushionMat: THREE.Material,
): THREE.Group {
  const chair = new THREE.Group();
  const seatY = 0.45;

  const seat = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.46, 0.06, 0.44)),
    cushionMat,
  );
  seat.position.y = seatY;
  seat.castShadow = true;
  seat.receiveShadow = true;
  chair.add(seat);

  const seatBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.48, 0.035, 0.46)),
    frameMat,
  );
  seatBase.position.y = seatY - 0.04;
  chair.add(seatBase);

  // Curved horizontal backrest bar + two rear uprights
  const backRest = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.46, 0.2, 0.045)),
    frameMat,
  );
  backRest.position.set(0, seatY + 0.27, -0.2);
  backRest.rotation.x = -0.1;
  backRest.castShadow = false;
  chair.add(backRest);

  const legGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.018, 0.015, seatY, 8));
  for (const sx of [-0.19, 0.19]) {
    for (const sz of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(legGeo, frameMat);
      leg.position.set(sx, seatY * 0.5, sz);
      leg.castShadow = false;
      chair.add(leg);
    }
    const post = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.017, 0.017, 0.36, 8)),
      frameMat,
    );
    post.position.set(sx, seatY + 0.16, -0.19);
    post.rotation.x = -0.08;
    post.castShadow = false;
    chair.add(post);
  }

  return chair;
}

/**
 * Helper to create a suspended warm architectural glass globe pendant light.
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
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.045, 0.065, 0.08, 12)),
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

  // Top category pill badge (always fits comfortably inside 440px)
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

  // Keep only canonical attributes so mergeGeometries never rejects attribute mismatches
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
 * while strictly respecting Interactable boundaries (each Interactable merges only inside
 * its own root group so raycasting remains 100% accurate!) and skipping animated (`noMerge`),
 * invisible hit-test, and InstancedMesh objects.
 */
export function optimizeInteriorDrawCalls(ctx: InteriorBuildContext): void {
  ctx.root.updateMatrixWorld(true);

  // Map every node belonging to a non-seat Interactable to its Interactable root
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

  ctx.root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj instanceof THREE.InstancedMesh) return;
    if (!obj.visible) return;
    if (Array.isArray(obj.material)) return;
    const mat = obj.material;
    if (!mat || !mat.visible) return;
    // Skip invisible raycast hit-test meshes
    if (mat.transparent && mat.opacity <= 0.01) return;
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
