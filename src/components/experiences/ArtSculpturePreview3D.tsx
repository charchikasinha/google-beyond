import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type SculptureActionType =
  | 'spin'
  | 'flip'
  | 'vanish-toggle'
  | 'light-toggle'
  | 'inspect-detail'
  | 'reset';

export interface SculptureActionSignal {
  id: number;
  type: SculptureActionType;
}

export interface ArtSculpturePreview3DProps {
  /** Artwork ID ('art-*') or Architecture Hotspot ID ('arch-*') */
  itemId: string;
  /** Imperative command trigger from parent UI pills */
  actionSignal?: SculptureActionSignal | null;
  /** Whether smooth studio turntable auto-rotation is enabled */
  autoSpin: boolean;
  /** Pause rendering when hidden behind Real Photo toggle */
  active?: boolean;
  /** Fired when user clicks directly on the 3D sculpture (without dragging) */
  onSculptureClick?: (itemId: string) => void;
  /** Live interactive state feedback (e.g. Quantum vanishing axis / night glow) */
  onInteractiveStateChange?: (state: {
    vanishingAligned: boolean;
    nightMode: boolean;
  }) => void;
}

interface HeroPose {
  yaw: number;
  pitch: number;
  zoom: number;
  autoSpinSpeed: number;
  floatOffset?: number;
  shadowRadius?: number;
}

interface SculptureHandles {
  root: THREE.Group;
  textures: THREE.Texture[];
  // Per-sculpture interactive animation handles
  rockBoulderPivot?: THREE.Group;
  rockBearingRing?: THREE.Group;
  goDomeFlip?: {
    triggerFlip: () => void;
    update: (dt: number) => void;
  };
  orbInnerLight?: THREE.PointLight;
  orbCoreMat?: THREE.MeshStandardMaterial;
  orbShellMat?: THREE.MeshPhysicalMaterial;
  haloDichroicMat?: THREE.MeshPhysicalMaterial;
  haloInnerLight?: THREE.PointLight;
  haloLedMat?: THREE.MeshBasicMaterial;
  gradientCanvas?: {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    texture: THREE.CanvasTexture;
  };
  animatedPulses?: Array<{ mesh: THREE.Object3D; phase: number; baseY: number; amp: number }>;
  waterMesh?: THREE.Mesh;
  solarShimmerMats?: THREE.MeshPhysicalMaterial[];
}

const GROUND_Y = -1.16;

// ============================================================================
// DETERMINISTIC SEEDED PRNG & RESOURCE DISPOSAL HELPERS
// ============================================================================

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D context for ArtSculpturePreview3D');
  }
  return [canvas, ctx];
}

function disposeObjectTree(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const std = mat as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.alphaMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.bumpMap?.dispose();
        std.normalMap?.dispose();
        std.emissiveMap?.dispose();
        std.aoMap?.dispose();
        mat.dispose();
      }
    }
  });
}

function normalizeAngleRad(a: number): number {
  let r = ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  if (r > Math.PI) r -= Math.PI * 2;
  return r;
}

function getHeroPose(itemId: string): HeroPose {
  switch (itemId) {
    case 'art-the-orb':
      return { yaw: 0.42, pitch: 0.14, zoom: 5.05, autoSpinSpeed: 0.24, shadowRadius: 1.5 };
    case 'art-halo':
      return { yaw: 0.26, pitch: 0.22, zoom: 5.0, autoSpinSpeed: 0.18, shadowRadius: 1.5 };
    case 'art-curious':
      return { yaw: -0.52, pitch: 0.16, zoom: 4.95, autoSpinSpeed: 0.22, shadowRadius: 1.65 };
    case 'art-rockspinner':
      return { yaw: 0.36, pitch: 0.18, zoom: 4.85, autoSpinSpeed: 0.14, shadowRadius: 1.35 };
    case 'art-quantum-meditation':
      return { yaw: 0.68, pitch: 0.14, zoom: 4.95, autoSpinSpeed: 0.26, shadowRadius: 1.35 };
    case 'art-go':
      return { yaw: -0.34, pitch: 0.28, zoom: 4.55, autoSpinSpeed: 0.18, floatOffset: 0.44, shadowRadius: 1.72 };
    case 'art-farm-to-table':
      return { yaw: -0.16, pitch: 0.05, zoom: 5.15, autoSpinSpeed: 0.07, floatOffset: 0.24, shadowRadius: 1.7 };
    case 'art-maka-oniye':
      return { yaw: 0.18, pitch: 0.05, zoom: 4.85, autoSpinSpeed: 0.08, floatOffset: 0.22, shadowRadius: 1.45 };
    case 'art-gradient-canvas':
      return { yaw: -0.18, pitch: 0.04, zoom: 4.95, autoSpinSpeed: 0.07, floatOffset: 0.22, shadowRadius: 1.65 };
    // Architecture maquettes: crisp isometric museum scale-model pose
    case 'arch-dragonscale':
      return { yaw: -0.56, pitch: 0.36, zoom: 5.1, autoSpinSpeed: 0.2, shadowRadius: 1.65 };
    case 'arch-smiles':
      return { yaw: -0.42, pitch: 0.24, zoom: 5.1, autoSpinSpeed: 0.18, shadowRadius: 1.65 };
    case 'arch-timber-masts':
      return { yaw: -0.52, pitch: 0.22, zoom: 5.15, autoSpinSpeed: 0.2, shadowRadius: 1.55 };
    case 'arch-geothermal':
      return { yaw: -0.62, pitch: 0.3, zoom: 5.15, autoSpinSpeed: 0.2, shadowRadius: 1.55 };
    case 'arch-cistern':
      return { yaw: -0.58, pitch: 0.28, zoom: 5.15, autoSpinSpeed: 0.18, shadowRadius: 1.6 };
    case 'arch-all-electric':
      return { yaw: -0.5, pitch: 0.3, zoom: 5.05, autoSpinSpeed: 0.2, shadowRadius: 1.55 };
    case 'arch-reoaking':
      return { yaw: -0.45, pitch: 0.26, zoom: 5.05, autoSpinSpeed: 0.2, shadowRadius: 1.6 };
    case 'arch-living-building':
      return { yaw: -0.52, pitch: 0.26, zoom: 5.1, autoSpinSpeed: 0.18, shadowRadius: 1.6 };
    default:
      return { yaw: -0.4, pitch: 0.18, zoom: 5.1, autoSpinSpeed: 0.2, shadowRadius: 1.5 };
  }
}

// ============================================================================
// PROCEDURAL STUDIO TEXTURES
// ============================================================================

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  grad.addColorStop(0.42, 'rgba(15, 23, 42, 0.16)');
  grad.addColorStop(0.75, 'rgba(15, 23, 42, 0.045)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOrbVoronoiTextures(): {
  map: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cAlpha, ctxA] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rand = createSeededRng(20231029);

  // Pure luminous pearl-white powder-coated aluminum base (NO dark pinhole collars -> zero speckled noise!)
  ctxD.fillStyle = '#fbfcfe';
  ctxD.fillRect(0, 0, size, size);

  const stripCount = 28;
  const stripH = size / stripCount;
  for (let s = 0; s < stripCount; s++) {
    const y0 = s * stripH;
    const v = 247 + Math.floor((rand() - 0.5) * 6);
    ctxD.fillStyle = `rgb(${v},${v + 1},${Math.min(255, v + 3)})`;
    ctxD.fillRect(0, y0, size, stripH + 1);
  }

  ctxA.fillStyle = '#ffffff';
  ctxA.fillRect(0, 0, size, size);

  ctxB.fillStyle = '#b0b0b0';
  ctxB.fillRect(0, 0, size, size);
  for (let s = 0; s < stripCount; s++) {
    const y0 = s * stripH;
    const g = ctxB.createLinearGradient(0, y0, 0, y0 + stripH);
    g.addColorStop(0.0, '#969696');
    g.addColorStop(0.22, '#cfcfcf');
    g.addColorStop(0.5, '#bababa');
    g.addColorStop(0.78, '#d2d2d2');
    g.addColorStop(1.0, '#929292');
    ctxB.fillStyle = g;
    ctxB.fillRect(0, y0, size, stripH);

    ctxD.strokeStyle = 'rgba(205, 214, 226, 0.28)';
    ctxD.lineWidth = 1.1;
    ctxD.beginPath();
    ctxD.moveTo(0, y0 + 0.5);
    ctxD.lineTo(size, y0 + 0.5);
    ctxD.stroke();
  }

  // Subtle diagonal CNC riveted strip seams
  ctxD.strokeStyle = 'rgba(210, 218, 230, 0.20)';
  ctxD.lineWidth = 1.0;
  ctxB.strokeStyle = '#9c9c9c';
  ctxB.lineWidth = 1.2;
  for (let i = -4; i <= 12; i++) {
    const x0 = (i / 8) * size;
    ctxD.beginPath();
    ctxD.moveTo(x0, 0);
    ctxD.lineTo(x0 + size * 0.5, size);
    ctxD.stroke();

    ctxB.beginPath();
    ctxB.moveTo(x0, 0);
    ctxB.lineTo(x0 + size * 0.5, size);
    ctxB.stroke();
  }

  // Clean regularly spaced laser-cut micro-perforations with solid opaque structural rim bands
  const rows = 44;
  const cols = 44;
  const dy = size / rows;
  const dx = size / cols;

  for (let r = 0; r < rows; r++) {
    const vFrac = (r + 0.5) / rows;
    if (vFrac < 0.14 || vFrac > 0.88 || r % 7 === 0) continue;

    const cy = (r + 0.5) * dy;
    const rowEnv = Math.sin(((vFrac - 0.14) / 0.74) * Math.PI);

    for (let c = 0; c < cols; c++) {
      const cx = (c + (r % 2) * 0.5) * dx;
      const holeR = 2.4 + rowEnv * 1.4 + (rand() - 0.5) * 0.35;

      ctxD.fillStyle = 'rgba(208, 218, 232, 0.36)';
      ctxD.beginPath();
      ctxD.arc(cx, cy, holeR + 0.7, 0, Math.PI * 2);
      ctxD.fill();

      ctxB.fillStyle = '#e4e4e4';
      ctxB.beginPath();
      ctxB.arc(cx, cy, holeR + 0.8, 0, Math.PI * 2);
      ctxB.fill();
      ctxB.fillStyle = '#383838';
      ctxB.beginPath();
      ctxB.arc(cx, cy, holeR, 0, Math.PI * 2);
      ctxB.fill();

      ctxA.fillStyle = '#000000';
      ctxA.beginPath();
      ctxA.arc(cx, cy, holeR, 0, Math.PI * 2);
      ctxA.fill();
    }
  }

  const wrap = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: wrap(cDiff, true),
    alphaMap: wrap(cAlpha, false),
    bumpMap: wrap(cBump, false),
  };
}

function createCopperPennyTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cRough, ctxR] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rand = createSeededRng(160000);

  ctxD.fillStyle = '#5a2f18';
  ctxD.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#848484';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#1e1e1e';
  ctxB.fillRect(0, 0, size, size);

  const palette = ['#cf7440', '#df8c56', '#b85c2d', '#e8a26e', '#9e4f28', '#c97848', '#7e482c'];
  const rows = 42;
  const cols = 30;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const ox = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const cx = c * colW + ox + (rand() - 0.5) * 2.2;
      const cy = r * rowH + (rand() - 0.5) * 1.6;
      const w = colW * (0.76 + rand() * 0.22);
      const h = rowH * (0.68 + rand() * 0.25);
      const tilt = (rand() - 0.5) * 0.24;
      const col = palette[Math.floor(rand() * palette.length)];

      ctxD.save();
      ctxD.translate(cx, cy);
      ctxD.rotate(tilt);
      const grad = ctxD.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
      grad.addColorStop(0, '#f7c496');
      grad.addColorStop(0.45, col);
      grad.addColorStop(1, '#4c2511');
      ctxD.fillStyle = grad;
      ctxD.beginPath();
      ctxD.roundRect(-w * 0.5, -h * 0.5, w, h, h * 0.45);
      ctxD.fill();
      ctxD.restore();

      const rv = 48 + Math.floor(rand() * 88);
      ctxR.save();
      ctxR.translate(cx, cy);
      ctxR.rotate(tilt);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.beginPath();
      ctxR.roundRect(-w * 0.5, -h * 0.5, w, h, h * 0.45);
      ctxR.fill();
      ctxR.restore();

      ctxB.save();
      ctxB.translate(cx, cy);
      ctxB.rotate(tilt);
      const bg = ctxB.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
      bg.addColorStop(0, '#fafafa');
      bg.addColorStop(0.5, '#a4a4a4');
      bg.addColorStop(1, '#242424');
      ctxB.fillStyle = bg;
      ctxB.beginPath();
      ctxB.roundRect(-w * 0.5, -h * 0.5, w, h, h * 0.45);
      ctxB.fill();
      ctxB.restore();
    }
  }

  const wrap = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.5, 2.8);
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

function createGraniteTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cRough, ctxR] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rand = createSeededRng(1869);

  ctxD.fillStyle = '#979188';
  ctxD.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#d2d2d2';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  const patches = ['#aca496', '#807b73', '#bba990', '#6d6962', '#9e927f'];
  for (let i = 0; i < 140; i++) {
    ctxD.globalAlpha = 0.26;
    ctxD.fillStyle = patches[Math.floor(rand() * patches.length)];
    ctxD.beginPath();
    ctxD.arc(rand() * size, rand() * size, 14 + rand() * 44, 0, Math.PI * 2);
    ctxD.fill();
  }
  ctxD.globalAlpha = 1;

  const grains = ['#f0ede6', '#dad5cb', '#373532', '#524f4a', '#bda98d', '#cbc6bc'];
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.9 + rand() * 2.5;
    ctxD.fillStyle = grains[Math.floor(rand() * grains.length)];
    ctxD.fillRect(x, y, r, r);

    const b = Math.floor(70 + rand() * 145);
    ctxB.fillStyle = `rgb(${b},${b},${b})`;
    ctxB.fillRect(x, y, r, r);

    const rv = Math.floor(155 + rand() * 85);
    ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
    ctxR.fillRect(x, y, r, r);
  }

  const wrap = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.5, 2.5);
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

function createGoDiscTexture(darkSide: boolean): THREE.CanvasTexture {
  const size = 192;
  const [canvas, ctx] = makeCanvas(size, size);
  const rand = createSeededRng(darkSide ? 5502 : 5501);
  const cx = size * 0.5;
  const cy = size * 0.5;

  if (darkSide) {
    ctx.fillStyle = '#2b2d30';
    ctx.fillRect(0, 0, size, size);
  } else {
    // Tactile alabaster-white radial shading so white discs read cleanly with beveled relief against light studio backdrop!
    const grad = ctx.createRadialGradient(cx - 14, cy - 14, 10, cx, cy, size * 0.5);
    grad.addColorStop(0.0, '#f4f3ef');
    grad.addColorStop(0.76, '#e6e7e5');
    grad.addColorStop(1.0, '#c8ccd2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Fine brushed matte finish matching close-up Photo 5
  for (let i = 0; i < 520; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 2 + rand() * 8;
    ctx.fillStyle = darkSide
      ? rand() > 0.5
        ? 'rgba(255,255,255,0.06)'
        : 'rgba(12,14,18,0.14)'
      : rand() > 0.5
        ? 'rgba(255,255,255,0.26)'
        : 'rgba(148,154,164,0.16)';
    ctx.fillRect(x, y, w, 1.2);
  }

  // Crisp beveled circular rim accent for clear studio silhouette contrast
  ctx.strokeStyle = darkSide ? 'rgba(255,255,255,0.15)' : 'rgba(86,94,108,0.48)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  // Two authentic tiny stainless mounting dots near opposite edges (Photo 5!)
  ctx.fillStyle = darkSide ? 'rgba(190,196,204,0.52)' : 'rgba(100,108,118,0.72)';
  for (const dx of [-size * 0.34, size * 0.34]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle inscribed question motif
  ctx.fillStyle = darkSide ? 'rgba(232,236,242,0.34)' : 'rgba(54,62,74,0.38)';
  ctx.font = '600 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', cx, cy - 8);
  ctx.fillRect(cx - 26, cy + 18, 52, 2.8);
  ctx.fillRect(cx - 18, cy + 27, 36, 2.4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFarmToTablePanelTexture(panelIndex: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(384, 480);

  // Warm archival paper cream base
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 480);
  if (panelIndex === 0) {
    // Panel 1: Santa Clara Valley Soil, Sun & Orchard Blossoms
    skyGrad.addColorStop(0, '#f9e7c3');
    skyGrad.addColorStop(0.55, '#f2d08c');
    skyGrad.addColorStop(1, '#d89b56');
  } else if (panelIndex === 1) {
    // Panel 2: California Harvest Fields & Roundtrip Journey
    skyGrad.addColorStop(0, '#d7ebf5');
    skyGrad.addColorStop(0.52, '#f6e7c6');
    skyGrad.addColorStop(1, '#98b473');
  } else {
    // Panel 3: Communal Mountain View Table & Botanical Abundance
    skyGrad.addColorStop(0, '#f5ece0');
    skyGrad.addColorStop(0.55, '#e8d7bd');
    skyGrad.addColorStop(1, '#c98856');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 384, 480);

  if (panelIndex === 0) {
    // Golden California sun
    ctx.fillStyle = '#e86f38';
    ctx.beginPath();
    ctx.arc(278, 108, 46, 0, Math.PI * 2);
    ctx.fill();

    // Rolling Santa Clara foothills
    ctx.fillStyle = '#6f8f52';
    ctx.beginPath();
    ctx.moveTo(0, 290);
    ctx.quadraticCurveTo(110, 215, 220, 265);
    ctx.quadraticCurveTo(310, 295, 384, 240);
    ctx.lineTo(384, 480);
    ctx.lineTo(0, 480);
    ctx.closePath();
    ctx.fill();

    // Rich furrowed terracotta earth & rows of sprouts
    ctx.fillStyle = '#6b422a';
    ctx.beginPath();
    ctx.moveTo(0, 340);
    ctx.quadraticCurveTo(192, 305, 384, 345);
    ctx.lineTo(384, 480);
    ctx.lineTo(0, 480);
    ctx.closePath();
    ctx.fill();

    // Citrus orchard tree with stylized oranges
    ctx.fillStyle = '#4a3222';
    ctx.fillRect(108, 220, 22, 130);
    ctx.fillStyle = '#386b45';
    ctx.beginPath();
    ctx.arc(119, 200, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    [
      [92, 184],
      [138, 174],
      [152, 214],
      [88, 224],
      [118, 204],
    ].forEach(([ox, oy]) => {
      ctx.beginPath();
      ctx.arc(ox, oy, 10, 0, Math.PI * 2);
      ctx.fill();
    });

    // Sprouting botanical leaves in foreground soil
    ctx.strokeStyle = '#92c46b';
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const sx = 44 + i * 60;
      ctx.beginPath();
      ctx.moveTo(sx, 435);
      ctx.quadraticCurveTo(sx - 12, 395, sx - 20, 382);
      ctx.moveTo(sx, 435);
      ctx.quadraticCurveTo(sx + 14, 398, sx + 22, 386);
      ctx.stroke();
    }
  } else if (panelIndex === 1) {
    // Coastal hills & sweeping crop bands
    ctx.fillStyle = '#7ea16b';
    ctx.beginPath();
    ctx.moveTo(0, 220);
    ctx.quadraticCurveTo(160, 155, 384, 215);
    ctx.lineTo(384, 480);
    ctx.lineTo(0, 480);
    ctx.closePath();
    ctx.fill();

    // Striped patchwork farm valleys
    const bandColors = ['#c9a04e', '#4d7c4f', '#d47c45', '#688d59'];
    bandColors.forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, 260 + idx * 52);
      ctx.quadraticCurveTo(192, 230 + idx * 52, 384, 278 + idx * 48);
      ctx.lineTo(384, 320 + idx * 52);
      ctx.lineTo(0, 315 + idx * 52);
      ctx.closePath();
      ctx.fill();
    });

    // Sweeping roundtrip ribbon curve linking farm -> table
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-10, 385);
    ctx.bezierCurveTo(120, 320, 240, 250, 394, 300);
    ctx.stroke();

    // Stylized harvest crate & produce accents
    ctx.fillStyle = '#c8553d';
    ctx.beginPath();
    ctx.arc(192, 294, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5b841';
    ctx.beginPath();
    ctx.arc(236, 286, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.arc(154, 302, 22, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Panel 3: Communal Mountain View Table, Ceramics & Botanicals
    // Terracotta arch backdrop
    ctx.fillStyle = '#d4784d';
    ctx.beginPath();
    ctx.arc(192, 215, 118, Math.PI, 0);
    ctx.lineTo(310, 315);
    ctx.lineTo(74, 315);
    ctx.closePath();
    ctx.fill();

    // Warm oak communal table surface
    ctx.fillStyle = '#8b5a34';
    ctx.fillRect(0, 315, 384, 165);
    ctx.fillStyle = '#a87043';
    ctx.fillRect(0, 315, 384, 24);

    // Ceramic stoneware bowls, carafe & vibrant seasonal produce
    ctx.fillStyle = '#f7f4ec';
    ctx.beginPath();
    ctx.ellipse(132, 336, 54, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b5876';
    ctx.fillRect(236, 228, 42, 98);
    ctx.beginPath();
    ctx.ellipse(257, 228, 21, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lush olive branches emerging from ceramic carafe
    ctx.strokeStyle = '#366544';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(257, 228);
    ctx.quadraticCurveTo(230, 162, 188, 128);
    ctx.moveTo(257, 228);
    ctx.quadraticCurveTo(286, 168, 318, 146);
    ctx.stroke();

    ctx.fillStyle = '#4e8a5c';
    [
      [212, 164],
      [194, 140],
      [284, 174],
      [308, 152],
      [234, 184],
    ].forEach(([lx, ly]) => {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 15, 7, -0.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Citrus slices & figs in foreground bowl
    ctx.fillStyle = '#ef7b45';
    ctx.beginPath();
    ctx.arc(116, 326, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4c542';
    ctx.beginPath();
    ctx.arc(146, 324, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a3b69';
    ctx.beginPath();
    ctx.arc(132, 314, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle paper weave border
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 368, 464);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMakaOniyeTexture(panelIndex: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(384, 480);
  const rand = createSeededRng(panelIndex === 0 ? 7711 : 8822);

  // Cotton rag paper mat border
  ctx.fillStyle = '#f4f0e8';
  ctx.fillRect(0, 0, 384, 480);

  // Inner monotype print area
  const mx = 34;
  const my = 38;
  const mw = 316;
  const mh = 404;

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, mw, mh);
  ctx.clip();

  // Layered earthy monotype pigment wash (ochre / indigo / raw sienna)
  const wash = ctx.createLinearGradient(mx, my, mx, my + mh);
  if (panelIndex === 0) {
    wash.addColorStop(0, '#1f324d'); // deep indigo sky
    wash.addColorStop(0.45, '#3b5369');
    wash.addColorStop(0.68, '#c68347'); // warm ochre earth
    wash.addColorStop(1, '#8c4427'); // raw sienna soil
  } else {
    wash.addColorStop(0, '#2a4158');
    wash.addColorStop(0.38, '#a4693b');
    wash.addColorStop(0.72, '#d9a45b');
    wash.addColorStop(1, '#263947');
  }
  ctx.fillStyle = wash;
  ctx.fillRect(mx, my, mw, mh);

  // Hand-pulled monotype painterly ink texture strokes
  for (let i = 0; i < 65; i++) {
    ctx.globalAlpha = 0.08 + rand() * 0.14;
    ctx.fillStyle = i % 3 === 0 ? '#f1d3a2' : i % 3 === 1 ? '#172336' : '#b85c34';
    ctx.beginPath();
    ctx.ellipse(
      mx + rand() * mw,
      my + rand() * mh,
      25 + rand() * 85,
      8 + rand() * 24,
      (rand() - 0.5) * 0.4,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Concentric "Breathing Earth" organic arcs & celestial pulse rings
  ctx.strokeStyle = 'rgba(244, 232, 206, 0.72)';
  ctx.lineWidth = 2.4;
  const cx = mx + mw * (panelIndex === 0 ? 0.54 : 0.46);
  const cy = my + mh * 0.48;
  for (let r = 24; r <= 122; r += 18) {
    ctx.globalAlpha = 0.68 - r / 240;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Layered earth horizon strata ribbons
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = panelIndex === 0 ? '#d89b52' : '#c46a38';
  ctx.beginPath();
  ctx.moveTo(mx, my + mh * 0.68);
  ctx.bezierCurveTo(mx + mw * 0.3, my + mh * 0.6, mx + mw * 0.7, my + mh * 0.76, mx + mw, my + mh * 0.66);
  ctx.lineTo(mx + mw, my + mh * 0.78);
  ctx.bezierCurveTo(mx + mw * 0.65, my + mh * 0.84, mx + mw * 0.35, my + mh * 0.72, mx, my + mh * 0.79);
  ctx.closePath();
  ctx.fill();

  // Subtle hand-pulled indigo vertical rain / botanical threads
  ctx.strokeStyle = 'rgba(232, 215, 185, 0.34)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 18; i++) {
    const lx = mx + 18 + i * 16.5;
    ctx.beginPath();
    ctx.moveTo(lx, my + 24 + (i % 4) * 14);
    ctx.lineTo(lx + Math.sin(i) * 5, my + mh - 36 - (i % 3) * 18);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle plate-mark emboss frame
  ctx.strokeStyle = 'rgba(120, 108, 92, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(mx, my, mw, mh);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawGradientCanvasFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
): void {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#090d1a');
  bg.addColorStop(0.5, '#121830');
  bg.addColorStop(1, '#0c1022');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Flowing Refik-Anadol-inspired data pigment waves
  const ribbons = [
    { c1: 'rgba(66, 133, 244, 0.62)', c2: 'rgba(56, 189, 248, 0.14)', yBase: 0.34, amp: 52, freq: 2.3, speed: 0.85 },
    { c1: 'rgba(168, 85, 247, 0.56)', c2: 'rgba(236, 72, 153, 0.12)', yBase: 0.52, amp: 60, freq: 1.9, speed: -0.7 },
    { c1: 'rgba(251, 188, 4, 0.44)', c2: 'rgba(249, 115, 22, 0.1)', yBase: 0.66, amp: 44, freq: 2.7, speed: 1.05 },
    { c1: 'rgba(52, 168, 83, 0.45)', c2: 'rgba(20, 184, 166, 0.1)', yBase: 0.44, amp: 38, freq: 3.1, speed: -0.95 },
  ];

  ribbons.forEach((rb, idx) => {
    const grad = ctx.createLinearGradient(0, h * (rb.yBase - 0.25), w, h * (rb.yBase + 0.25));
    grad.addColorStop(0, rb.c2);
    grad.addColorStop(0.5, rb.c1);
    grad.addColorStop(1, rb.c2);
    ctx.fillStyle = grad;

    ctx.beginPath();
    for (let x = 0; x <= w; x += 12) {
      const u = x / w;
      const y =
        h * rb.yBase +
        Math.sin(u * Math.PI * rb.freq + t * rb.speed + idx * 1.4) * rb.amp +
        Math.cos(u * Math.PI * 4.2 - t * rb.speed * 0.6) * (rb.amp * 0.32);
      if (x === 0) ctx.moveTo(x, y - 34);
      else ctx.lineTo(x, y - 34);
    }
    for (let x = w; x >= 0; x -= 12) {
      const u = x / w;
      const y =
        h * rb.yBase +
        Math.sin(u * Math.PI * rb.freq + t * rb.speed + idx * 1.4) * rb.amp +
        Math.cos(u * Math.PI * 4.2 - t * rb.speed * 0.6) * (rb.amp * 0.32);
      ctx.lineTo(x, y + 36);
    }
    ctx.closePath();
    ctx.fill();
  });

  // Luminous generative particle field
  for (let i = 0; i < 64; i++) {
    const u = ((i * 0.173 + t * 0.03 * (1 + (i % 3) * 0.35)) % 1 + 1) % 1;
    const x = u * w;
    const y = h * (0.2 + 0.6 * ((Math.sin(i * 2.1 + t * 0.8) + 1) * 0.5));
    const r = 1.4 + (i % 3) * 0.9;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.72)' : 'rgba(147,197,253,0.68)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ============================================================================
// GEOMETRY BUILDERS FOR ICONIC SCULPTURES
// ============================================================================

function buildOrbShellGeometry(): THREE.BufferGeometry {
  const centerY = 4.24;
  const outerSphereR = 4.36;
  const scaleY = 1.045;

  interface TrumpetAxis {
    dir: THREE.Vector3;
    neckRatio: number;
    ovalEcc: number;
    ovalAngle: number;
    lipFlare: number;
    isGroundPortal: boolean;
  }

  const makeAxis = (
    azDeg: number,
    elevDeg: number,
    neckRatio: number,
    ovalEcc: number,
    ovalAngle: number,
    lipFlare: number,
    isGroundPortal = false,
  ): TrumpetAxis => {
    const az = (azDeg * Math.PI) / 180;
    const el = (elevDeg * Math.PI) / 180;
    const ce = Math.cos(el);
    return {
      dir: new THREE.Vector3(Math.cos(az) * ce, Math.sin(el), Math.sin(az) * ce).normalize(),
      neckRatio,
      ovalEcc,
      ovalAngle,
      lipFlare,
      isGroundPortal,
    };
  };

  // Exact same 12 airy flaring coral petal bells with wide see-through oval oculi & continuously grounded legs!
  const trumpets: TrumpetAxis[] = [
    makeAxis(0, -28, 0.56, 0.14, 0.0, 0.18, true),
    makeAxis(90, -28, 0.56, 0.14, 0.0, 0.18, true),
    makeAxis(180, -28, 0.56, 0.14, 0.0, 0.18, true),
    makeAxis(270, -28, 0.56, 0.14, 0.0, 0.18, true),
    makeAxis(42, 16, 0.57, 0.22, 0.35, 0.24),
    makeAxis(134, 21, 0.56, 0.24, -0.38, 0.26),
    makeAxis(222, 14, 0.58, 0.20, 0.48, 0.24),
    makeAxis(312, 19, 0.56, 0.22, -0.28, 0.26),
    makeAxis(84, 54, 0.55, 0.22, 0.42, 0.28),
    makeAxis(204, 58, 0.55, 0.20, -0.32, 0.30),
    makeAxis(324, 52, 0.56, 0.22, 0.26, 0.28),
    makeAxis(148, 85, 0.56, 0.16, 0.5, 0.22),
  ];

  const allNeighborDirs: THREE.Vector3[] = [
    ...trumpets.map((t) => t.dir),
    new THREE.Vector3(0, -1, 0),
  ];

  const worldUp = new THREE.Vector3(0, 1, 0);
  const altRef = new THREE.Vector3(1, 0, 0);

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];

  const colThroatAO = new THREE.Color('#c3d3e5');
  const colMidShell = new THREE.Color('#e6eef6');
  const colOuterRim = new THREE.Color('#fafcff');
  const colGroundBounce = new THREE.Color('#cdd9e6');
  const workCol = new THREE.Color();

  const segA = 48;
  const segT = 20;

  const uDir = new THREE.Vector3();
  const sampleDir = new THREE.Vector3();

  for (let k = 0; k < trumpets.length; k++) {
    const tr = trumpets[k];
    const D = tr.dir;

    const T1 = new THREE.Vector3();
    if (Math.abs(D.y) < 0.94) {
      T1.crossVectors(worldUp, D).normalize();
    } else {
      T1.crossVectors(altRef, D).normalize();
    }
    const T2 = new THREE.Vector3().crossVectors(D, T1).normalize();
    if (T2.y < 0) {
      T2.negate();
      T1.negate();
    }

    const thetaVorArr = new Float32Array(segA + 1);
    for (let ia = 0; ia <= segA; ia++) {
      const alpha = (ia / segA) * Math.PI * 2;
      const ca = Math.cos(alpha);
      const sa = Math.sin(alpha);
      uDir.set(
        ca * T1.x + sa * T2.x,
        ca * T1.y + sa * T2.y,
        ca * T1.z + sa * T2.z,
      );

      const kSmooth = 7.8;
      let sumExp = 0;
      let minPhi = Math.PI * 0.48;
      const phis: number[] = [];

      for (let j = 0; j < allNeighborDirs.length; j++) {
        if (j === k) continue;
        const Dj = allNeighborDirs[j];
        const dotKD = D.dot(Dj);
        if (dotKD < -0.92) continue;
        const a = uDir.dot(Dj);
        const b = 1.0 - dotKD;
        let phiJ = a > 0.001 ? Math.atan2(b, a) : Math.PI * 0.48;
        if (tr.isGroundPortal && j === trumpets.length) {
          phiJ *= 1.24;
        }
        if (phiJ < minPhi) minPhi = phiJ;
        phis.push(phiJ);
      }
      for (const p of phis) {
        sumExp += Math.exp(-kSmooth * (p - minPhi));
      }
      const sminPhi = minPhi - Math.log(Math.max(1e-6, sumExp)) / kSmooth;
      thetaVorArr[ia] = Math.max(0.36, Math.min(Math.PI * 0.47, sminPhi));
    }

    const alphaMin = tr.isGroundPortal ? -0.58 : 0;
    const alphaMax = tr.isGroundPortal ? Math.PI + 0.58 : Math.PI * 2;
    const saCut = Math.sin(-0.58);

    const gx: number[][] = [];
    const gy: number[][] = [];
    const gz: number[][] = [];
    const gu: number[][] = [];
    const gv: number[][] = [];
    const gr: number[][] = [];
    const gg: number[][] = [];
    const gb: number[][] = [];

    for (let it = 0; it <= segT; it++) {
      const s = it / segT;
      gx[it] = [];
      gy[it] = [];
      gz[it] = [];
      gu[it] = [];
      gv[it] = [];
      gr[it] = [];
      gg[it] = [];
      gb[it] = [];

      for (let ia = 0; ia <= segA; ia++) {
        const alpha = alphaMin + (ia / segA) * (alphaMax - alphaMin);
        const wrappedIdx = ((((alpha / (Math.PI * 2)) % 1) + 1) % 1) * segA;
        const i0 = Math.floor(wrappedIdx) % segA;
        const i1 = (i0 + 1) % segA;
        const frac = wrappedIdx - Math.floor(wrappedIdx);
        const thetaVor = thetaVorArr[i0] * (1 - frac) + thetaVorArr[i1] * frac;

        const ca = Math.cos(alpha);
        const sa = Math.sin(alpha);
        const ovalMod = 1.0 + tr.ovalEcc * Math.cos(2 * (alpha - tr.ovalAngle));
        const phiNeck = Math.min(thetaVor * 0.72, Math.max(0.24, thetaVor * tr.neckRatio * ovalMod));

        const throatS = 0.22;
        const innerNeckR = tr.isGroundPortal ? 3.00 : 2.86;
        let phi: number;
        let rad: number;

        if (s < throatS) {
          const uIn = (throatS - s) / throatS;
          phi = phiNeck * (1.0 + 0.22 * uIn * uIn);
          rad = innerNeckR - 0.34 * Math.sin(uIn * Math.PI * 0.5);
        } else {
          const w = (s - throatS) / (1.0 - throatS);
          const outerTargetPhi = thetaVor * 1.12;
          phi = phiNeck + (outerTargetPhi - phiNeck) * Math.pow(w, 1.48);

          const lipWave =
            (Math.sin(3 * alpha + k * 1.7) * 0.13 + Math.cos(2 * alpha - k * 1.1) * 0.10) *
            Math.pow(w, 1.7);
          const pleat = Math.sin(alpha * 12 + w * 3.5 + k) * 0.016 * Math.sin(w * Math.PI);
          const radCurve = Math.pow(w, 0.74);
          rad =
            innerNeckR +
            (outerSphereR + tr.lipFlare * Math.pow(w, 1.8) - innerNeckR) * radCurve +
            lipWave +
            pleat;
        }

        const sp = Math.sin(phi);
        const cp = Math.cos(phi);
        sampleDir.set(
          cp * D.x + sp * (ca * T1.x + sa * T2.x),
          cp * D.y + sp * (ca * T1.y + sa * T2.y),
          cp * D.z + sp * (ca * T1.z + sa * T2.z),
        );

        let vx = sampleDir.x * rad;
        let vy = (centerY + sampleDir.y * rad) * scaleY;
        let vz = sampleDir.z * rad;

        if (tr.isGroundPortal && sa < 0.14) {
          const footT = THREE.MathUtils.clamp((0.14 - sa) / (0.14 - saCut), 0, 1);
          const hScale = 1.0 - Math.pow(footT, 1.38);
          vy = 0.0 + Math.max(0, vy) * hScale;
          const spread = 1.0 + Math.pow(footT, 2.2) * 0.05;
          vx *= spread;
          vz *= spread;
        }

        if (vy < 0.0) vy = 0.0;

        if (s < 0.48) {
          workCol.copy(colThroatAO).lerp(colMidShell, THREE.MathUtils.smoothstep(s, 0.04, 0.48));
        } else {
          workCol.copy(colMidShell).lerp(colOuterRim, THREE.MathUtils.smoothstep(s, 0.48, 0.94));
        }
        const groundShade = 1.0 - THREE.MathUtils.smoothstep(vy, 0.0, 2.2);
        if (groundShade > 0.001) {
          workCol.lerp(colGroundBounce, groundShade * 0.34);
        }

        gx[it][ia] = vx;
        gy[it][ia] = vy;
        gz[it][ia] = vz;
        gu[it][ia] = (ia / segA) * (tr.isGroundPortal ? 1.85 : 2.6);
        gv[it][ia] = s;
        gr[it][ia] = workCol.r;
        gg[it][ia] = workCol.g;
        gb[it][ia] = workCol.b;
      }
    }

    const pushV = (it: number, ia: number) => {
      positions.push(gx[it][ia], gy[it][ia], gz[it][ia]);
      uvs.push(gu[it][ia], gv[it][ia]);
      colors.push(gr[it][ia], gg[it][ia], gb[it][ia]);
    };

    for (let it = 0; it < segT; it++) {
      for (let ia = 0; ia < segA; ia++) {
        pushV(it, ia);
        pushV(it + 1, ia);
        pushV(it + 1, ia + 1);

        pushV(it, ia);
        pushV(it + 1, ia + 1);
        pushV(it, ia + 1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildHaloCutawayDichroicGeometry(
  cutoutCenterAngle: number,
  cutoutHalfAngle: number,
): THREE.BufferGeometry {
  const segU = 34;
  const segV = 13;
  const cylRadius = 2.66;
  const wallHeight = 3.2;
  const domeTopY = 5.35;
  const oculusRadius = 0.92;

  const gx: number[][] = [];
  const gy: number[][] = [];
  const gz: number[][] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    gx[iv] = [];
    gy[iv] = [];
    gz[iv] = [];

    let r: number;
    let y: number;
    if (v <= 0.55) {
      const t = v / 0.55;
      y = t * wallHeight;
      r = cylRadius - Math.sin(t * Math.PI) * 0.08;
    } else {
      const t = (v - 0.55) / 0.45;
      const phi = t * (Math.PI * 0.48);
      r = oculusRadius + (cylRadius - oculusRadius) * Math.cos(phi);
      y = wallHeight + (domeTopY - wallHeight) * Math.sin(phi);
    }

    for (let iu = 0; iu <= segU; iu++) {
      const theta = ((iu % segU) / segU) * Math.PI * 2 + (iv % 2 === 1 ? Math.PI / segU : 0);
      const jitter =
        iv > 0 && iv < segV
          ? Math.sin(iu * 2.7 + iv * 1.9) * 0.11 + Math.cos(iu * 4.3 - iv * 3.1) * 0.06
          : 0;
      const rr = r + jitter;
      gx[iv][iu] = Math.cos(theta) * rr;
      gy[iv][iu] = y;
      gz[iv][iu] = Math.sin(theta) * rr;
    }
  }

  const isCutaway = (x: number, z: number): boolean => {
    const ang = Math.atan2(z, x);
    let diff = Math.abs(normalizeAngleRad(ang - cutoutCenterAngle));
    return diff < cutoutHalfAngle;
  };

  // Vibrant dichroic soap-bubble facet palette
  const palette = [
    new THREE.Color('#f59e0b'),
    new THREE.Color('#fbbf24'),
    new THREE.Color('#10b981'),
    new THREE.Color('#06b6d4'),
    new THREE.Color('#ec4899'),
    new THREE.Color('#8b5cf6'),
    new THREE.Color('#f97316'),
  ];

  const positions: number[] = [];
  const colors: number[] = [];
  let fIdx = 0;

  const pushTri = (
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
  ) => {
    const mx = (ax + bx + cx) / 3;
    const mz = (az + bz + cz) / 3;
    if (isCutaway(mx, mz)) return;
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    const c = palette[fIdx++ % palette.length];
    colors.push(c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b);
  };

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      pushTri(
        gx[iv][iu], gy[iv][iu], gz[iv][iu],
        gx[iv + 1][iu], gy[iv + 1][iu], gz[iv + 1][iu],
        gx[iv + 1][iu + 1], gy[iv + 1][iu + 1], gz[iv + 1][iu + 1],
      );
      pushTri(
        gx[iv][iu], gy[iv][iu], gz[iv][iu],
        gx[iv + 1][iu + 1], gy[iv + 1][iu + 1], gz[iv + 1][iu + 1],
        gx[iv][iu + 1], gy[iv][iu + 1], gz[iv][iu + 1],
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function sampleMeditatingFigureZRange(x: number, y: number): [number, number] | null {
  const ax = Math.abs(x);
  let zMin = Infinity;
  let zMax = -Infinity;

  const includeEllipsoid = (
    cx: number, cy: number, cz: number,
    rx: number, ry: number, rz: number,
  ) => {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    const rem = 1 - dx * dx - dy * dy;
    if (rem > 0) {
      const dz = Math.sqrt(rem) * rz;
      if (cz - dz < zMin) zMin = cz - dz;
      if (cz + dz > zMax) zMax = cz + dz;
    }
  };

  // Lotus legs & wide knees
  includeEllipsoid(0, 0.24, 0.04, 1.06, 0.26, 0.62);
  includeEllipsoid(-0.76, 0.25, 0.36, 0.34, 0.24, 0.42);
  includeEllipsoid(0.76, 0.25, 0.36, 0.34, 0.24, 0.42);
  includeEllipsoid(0, 0.22, 0.48, 0.72, 0.2, 0.26);

  // Upright meditative torso & pelvis
  includeEllipsoid(0, 0.56, -0.04, 0.48, 0.34, 0.34);
  includeEllipsoid(0, 0.96, -0.03, 0.4, 0.42, 0.29);
  includeEllipsoid(0, 1.38, -0.02, 0.56, 0.3, 0.28);

  // Shoulders, upper arms & hands resting in lap (dhyana mudra)
  includeEllipsoid(-0.52, 1.42, -0.02, 0.22, 0.2, 0.22);
  includeEllipsoid(0.52, 1.42, -0.02, 0.22, 0.2, 0.22);
  includeEllipsoid(-0.56, 1.08, 0.04, 0.16, 0.34, 0.17);
  includeEllipsoid(0.56, 1.08, 0.04, 0.16, 0.34, 0.17);
  includeEllipsoid(-0.34, 0.68, 0.24, 0.28, 0.14, 0.2);
  includeEllipsoid(0.34, 0.68, 0.24, 0.28, 0.14, 0.2);
  includeEllipsoid(0, 0.62, 0.36, 0.26, 0.13, 0.18);

  // Neck & serene contemplative head
  includeEllipsoid(0, 1.72, -0.01, 0.15, 0.18, 0.15);
  includeEllipsoid(0, 2.09, 0.02, 0.24, 0.34, 0.27);
  if (ax < 0.12) {
    includeEllipsoid(0, 2.04, 0.18, 0.11, 0.18, 0.15);
  }

  if (!Number.isFinite(zMin) || zMax - zMin < 0.035) return null;
  return [zMin, zMax];
}

function buildQuantumSlabGeometry(x: number, slabThickness: number): THREE.BufferGeometry | null {
  const ySteps = 60;
  const yMax = 2.48;
  const samples: Array<{ y: number; zMin: number; zMax: number }> = [];
  for (let i = 0; i <= ySteps; i++) {
    const y = (i / ySteps) * yMax;
    const range = sampleMeditatingFigureZRange(x, y);
    if (range) {
      samples.push({ y, zMin: range[0], zMax: range[1] });
    }
  }
  if (samples.length < 4) return null;

  const shape = new THREE.Shape();
  shape.moveTo(samples[0].zMin, samples[0].y);
  for (let i = 1; i < samples.length; i++) shape.lineTo(samples[i].zMin, samples[i].y);
  for (let i = samples.length - 1; i >= 0; i--) shape.lineTo(samples[i].zMax, samples[i].y);
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: slabThickness,
    bevelEnabled: false,
    curveSegments: 3,
  });
  extrude.translate(0, 0, -slabThickness * 0.5);
  // Rotate so the slab plane is parallel to YZ (thin along X), facing +Z when yaw = 0!
  extrude.rotateY(-Math.PI * 0.5);
  extrude.computeVertexNormals();
  return extrude;
}

// ============================================================================
// MASTER SCULPTURE & ARCHITECTURE MAQUETTE BUILDER (ALL 17 ITEMS)
// ============================================================================

function normalizeModelToStudio(
  rawGroup: THREE.Group,
  targetExtent = 2.45,
  floatOffset = 0,
): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.add(rawGroup);

  rawGroup.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rawGroup);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.01);
  const scale = targetExtent / maxDim;

  rawGroup.scale.setScalar(scale);
  rawGroup.position.set(
    -center.x * scale,
    GROUND_Y + floatOffset - box.min.y * scale,
    -center.z * scale,
  );

  return wrapper;
}

function buildStudioModel(itemId: string): SculptureHandles {
  const textures: THREE.Texture[] = [];
  const raw = new THREE.Group();
  const handles: SculptureHandles = { root: raw, textures };

  // --------------------------------------------------------------------------
  // 1. THE ORB — MARC FORNES / THEVERYMANY (Photo-Accurate 14-Trumpet Coral Shell)
  // --------------------------------------------------------------------------
  if (itemId === 'art-the-orb') {
    const microPerf = createOrbVoronoiTextures();
    textures.push(microPerf.map, microPerf.alphaMap, microPerf.bumpMap);

    const shellGeo = buildOrbShellGeometry();
    const shellMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      color: '#ffffff',
      emissive: '#ffbe76',
      emissiveIntensity: 0.0,
      map: microPerf.map,
      alphaMap: microPerf.alphaMap,
      bumpMap: microPerf.bumpMap,
      bumpScale: 0.024,
      alphaTest: 0.36,
      metalness: 0.24,
      roughness: 0.34,
      clearcoat: 0.2,
      clearcoatRoughness: 0.3,
      side: THREE.DoubleSide,
    });
    const shell = new THREE.Mesh(shellGeo, shellMat);
    raw.add(shell);

    // Subtle warm golden internal sculptural lantern glow shining through the oval oculi & micro-lace
    const orbCoreMat = new THREE.MeshStandardMaterial({
      color: '#fff2cc',
      emissive: '#fbbf24',
      emissiveIntensity: 0.65,
      roughness: 0.3,
      transparent: true,
      opacity: 0.16,
    });
    const coreGlow = new THREE.Mesh(new THREE.SphereGeometry(2.15, 24, 18), orbCoreMat);
    coreGlow.position.y = 4.4;
    raw.add(coreGlow);

    const orbInnerLight = new THREE.PointLight('#ffcf70', 2.6, 22, 1.4);
    orbInnerLight.position.set(0, 4.5, 0);
    raw.add(orbInnerLight);

    handles.orbInnerLight = orbInnerLight;
    handles.orbCoreMat = orbCoreMat;
    handles.orbShellMat = shellMat;
    handles.root = normalizeModelToStudio(raw, 2.55);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 2. HALO — SOFTlab (Cutaway Cylindrical Pavilion: Brushed Aluminum + Dichroic Geode)
  // --------------------------------------------------------------------------
  if (itemId === 'art-halo') {
    const cutoutCenter = Math.PI * 0.5; // +Z front facing camera
    const cutoutHalf = 0.95; // ~108 deg clean museum cutaway revealing interior facets!

    const tubeMat = new THREE.MeshStandardMaterial({
      color: '#dfe3ea',
      metalness: 0.82,
      roughness: 0.26,
    });

    const tubeGeo = new THREE.CylinderGeometry(0.048, 0.048, 1.0, 10);
    const outerRingN = 128;
    const innerRingN = 96;
    const matrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();

    const collectRing = (count: number, radius: number, offset: number) => {
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + offset;
        const diffCut = Math.abs(normalizeAngleRad(ang - cutoutCenter));
        if (diffCut < cutoutHalf) continue;

        // Scalloped walk-in arches on rear-left and rear-right sides
        let bottomY = 0.04;
        for (const archAng of [Math.PI * 1.25, Math.PI * 1.85]) {
          const d = Math.abs(normalizeAngleRad(ang - archAng));
          if (d < 0.42) {
            bottomY = Math.max(bottomY, 2.85 * Math.cos((d / 0.42) * (Math.PI * 0.5)));
          }
        }
        const topY = 5.75 + Math.sin(ang * 3 + 0.4) * 0.14;
        const len = Math.max(0.5, topY - bottomY);
        dummy.position.set(Math.cos(ang) * radius, bottomY + len * 0.5, Math.sin(ang) * radius);
        dummy.scale.set(1, len, 1);
        dummy.updateMatrix();
        matrices.push(dummy.matrix.clone());
      }
    };

    collectRing(outerRingN, 3.16, 0);
    collectRing(innerRingN, 2.98, Math.PI / innerRingN);

    const tubesInst = new THREE.InstancedMesh(tubeGeo, tubeMat, matrices.length);
    matrices.forEach((m, idx) => tubesInst.setMatrixAt(idx, m));
    tubesInst.instanceMatrix.needsUpdate = true;
    raw.add(tubesInst);

    // Cutaway upper crown arc ring
    const crownArc = new THREE.Mesh(
      new THREE.TorusGeometry(3.07, 0.1, 12, 56, Math.PI * 2 - cutoutHalf * 2),
      tubeMat,
    );
    crownArc.rotation.x = Math.PI * 0.5;
    crownArc.rotation.z = cutoutCenter + cutoutHalf;
    crownArc.position.y = 5.68;
    raw.add(crownArc);

    // Sleek dark reflective interior pavilion floor disc
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(3.05, 3.08, 0.12, 56),
      new THREE.MeshStandardMaterial({ color: '#272c36', roughness: 0.18, metalness: 0.35 }),
    );
    floor.position.y = 0.06;
    raw.add(floor);

    // Vibrant iridescent faceted dichroic acrylic geode interior!
    const dichroicGeo = buildHaloCutawayDichroicGeometry(cutoutCenter, cutoutHalf - 0.12);
    const haloDichroicMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      color: '#ffffff',
      emissive: '#f59e0b',
      emissiveIntensity: 0.14,
      iridescence: 1.0,
      iridescenceIOR: 1.7,
      iridescenceThicknessRange: [180, 650],
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      metalness: 0.24,
      roughness: 0.14,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    raw.add(new THREE.Mesh(dichroicGeo, haloDichroicMat));

    // Crisp stainless wireframe structural module ribs
    const ribs = new THREE.Mesh(
      dichroicGeo,
      new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        metalness: 0.92,
        roughness: 0.18,
        wireframe: true,
      }),
    );
    ribs.scale.set(0.992, 0.996, 0.992);
    raw.add(ribs);

    // Programmable internal LED accent ring & warm/violet interior light
    const haloLedMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.55,
    });
    const ledRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.055, 8, 48, Math.PI * 2 - cutoutHalf * 1.8),
      haloLedMat,
    );
    ledRing.rotation.x = Math.PI * 0.5;
    ledRing.rotation.z = cutoutCenter + cutoutHalf * 0.9;
    ledRing.position.y = 3.2;
    raw.add(ledRing);

    const haloInnerLight = new THREE.PointLight('#fbbf24', 2.8, 16, 1.4);
    haloInnerLight.position.set(0, 3.1, 0.2);
    raw.add(haloInnerLight);

    handles.haloDichroicMat = haloDichroicMat;
    handles.haloLedMat = haloLedMat;
    handles.haloInnerLight = haloInnerLight;
    handles.root = normalizeModelToStudio(raw, 2.5);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 3. CURIOUS — MR. & MRS. FERGUSON ART (Copper Penny Grizzly Lifting Plinth Corner)
  // --------------------------------------------------------------------------
  if (itemId === 'art-curious') {
    const penny = createCopperPennyTextures();
    textures.push(penny.map, penny.roughnessMap, penny.bumpMap);

    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#cec6b8',
      roughness: 0.82,
      metalness: 0.04,
    });
    const plinthBase = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.44, 2.02), plinthMat);
    plinthBase.position.set(-0.1, 0.22, 0);
    raw.add(plinthBase);

    // Tilted lifted corner stone slab pried up by the bear!
    const priedSlab = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.14, 1.88), plinthMat);
    priedSlab.position.set(0.92, 0.6, 0.05);
    priedSlab.rotation.z = 0.24;
    priedSlab.rotation.x = -0.06;
    raw.add(priedSlab);

    const voidShadow = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.24, 1.5),
      new THREE.MeshStandardMaterial({ color: '#272420', roughness: 0.95 }),
    );
    voidShadow.position.set(0.86, 0.41, 0.04);
    raw.add(voidShadow);

    // Tiny gleaming brass "Curious?" plaque tucked at the front plinth edge
    const miniPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 0.03),
      new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.85, roughness: 0.25 }),
    );
    miniPlaque.position.set(1.15, 0.24, 1.02);
    raw.add(miniPlaque);

    const copperBearMat = new THREE.MeshStandardMaterial({
      color: '#e08950',
      map: penny.map,
      roughnessMap: penny.roughnessMap,
      bumpMap: penny.bumpMap,
      bumpScale: 0.075,
      metalness: 0.86,
      roughness: 0.34,
    });
    const darkBronzeMat = new THREE.MeshStandardMaterial({
      color: '#382012',
      metalness: 0.8,
      roughness: 0.28,
    });

    const bear = new THREE.Group();
    bear.position.set(-0.14, 0.44, 0);

    const addPart = (
      r: number,
      sx: number, sy: number, sz: number,
      px: number, py: number, pz: number,
      rx = 0, ry = 0, rz = 0,
      mat: THREE.Material = copperBearMat,
    ) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat);
      m.scale.set(sx, sy, sz);
      m.position.set(px, py, pz);
      m.rotation.set(rx, ry, rz);
      bear.add(m);
    };

    // Muscular barrel torso, iconic grizzly shoulder hump, haunches & stubby tail
    addPart(0.76, 1.35, 0.92, 0.82, -0.08, 1.18, 0, 0, 0, -0.14);
    addPart(0.62, 0.95, 0.98, 0.85, 0.48, 1.37, 0, 0, 0, -0.24);
    addPart(0.66, 0.98, 0.92, 0.84, -0.78, 1.06, 0, 0, 0, 0.12);
    addPart(0.16, 0.85, 0.75, 0.8, -1.36, 1.02, 0);

    // Hind legs planted firmly on plinth
    for (const side of [-1, 1]) {
      const zOff = side * 0.42;
      addPart(0.32, 0.92, 1.48, 0.86, -0.82, 0.64, zOff, 0, 0, 0.12);
      addPart(0.24, 0.88, 1.25, 0.82, -0.92, 0.3, zOff, 0, 0, -0.14);
      addPart(0.22, 1.48, 0.46, 0.96, -0.82, 0.1, zOff);
    }

    // Thick forelegs & clawed paws actively lifting the corner stone slab!
    for (const side of [-1, 1]) {
      const zOff = side * 0.4;
      addPart(0.3, 0.88, 1.42, 0.86, 0.68, 0.92, zOff, 0, 0, -0.26);
      addPart(0.23, 0.82, 1.32, 0.8, 0.98, 0.56, zOff, 0, 0, -0.42);
      addPart(0.22, 1.38, 0.48, 0.98, 1.26, 0.32 + (side > 0 ? 0.08 : 0.02), zOff * 0.9, 0, 0, 0.22);
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.17, 7), darkBronzeMat);
        claw.position.set(1.48, 0.3 + (side > 0 ? 0.08 : 0.02), zOff * 0.9 + c * 0.072);
        claw.rotation.z = -1.25;
        bear.add(claw);
      }
    }

    // Thick neck & tilted inquisitive head peeking underneath the slab
    addPart(0.42, 1.05, 0.88, 0.88, 0.94, 1.22, 0.02, 0, 0, -0.45);
    const head = new THREE.Group();
    head.position.set(1.26, 1.04, 0.04);
    head.rotation.set(0.14, 0.16, -0.58);

    const addHead = (
      r: number, sx: number, sy: number, sz: number,
      px: number, py: number, pz: number, mat: THREE.Material = copperBearMat,
    ) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mat);
      m.scale.set(sx, sy, sz);
      m.position.set(px, py, pz);
      head.add(m);
    };
    addHead(0.36, 1.12, 0.96, 1.04, 0, 0, 0);
    addHead(0.22, 1.35, 0.78, 0.78, 0.36, -0.06, 0);
    addHead(0.088, 0.95, 0.78, 1.05, 0.62, -0.03, 0, darkBronzeMat);
    addHead(0.11, 0.65, 1.0, 0.9, -0.08, 0.32, 0.24);
    addHead(0.11, 0.65, 1.0, 0.9, -0.08, 0.32, -0.24);
    addHead(0.042, 1, 1, 1, 0.25, 0.1, 0.18, darkBronzeMat);
    addHead(0.042, 1, 1, 1, 0.25, 0.1, -0.18, darkBronzeMat);

    bear.add(head);
    raw.add(bear);

    handles.root = normalizeModelToStudio(raw, 2.65);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 4. ROCKSPINNER — ZACHARY COFFIN (Interactive Granite Boulder on Chrome Ball Bearings)
  // --------------------------------------------------------------------------
  if (itemId === 'art-rockspinner') {
    const granite = createGraniteTextures();
    textures.push(granite.map, granite.roughnessMap, granite.bumpMap);

    const brushedSteel = new THREE.MeshStandardMaterial({
      color: '#7c848f',
      metalness: 0.86,
      roughness: 0.28,
    });
    const darkSteel = new THREE.MeshStandardMaterial({
      color: '#3b4048',
      metalness: 0.8,
      roughness: 0.36,
    });
    const chromeBall = new THREE.MeshStandardMaterial({
      color: '#f4f7fb',
      metalness: 0.98,
      roughness: 0.05,
    });

    // Anchor flange + tapered steel drum + machined bearing raceway
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.12, 0.14, 36), darkSteel);
    flange.position.y = 0.07;
    raw.add(flange);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.92, 0.78, 36), brushedSteel);
    drum.position.y = 0.52;
    raw.add(drum);

    const lowerRace = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.068, 14, 40), darkSteel);
    lowerRace.rotation.x = Math.PI * 0.5;
    lowerRace.position.y = 0.93;
    raw.add(lowerRace);

    // 18 gleaming chrome ball bearings visibly seated in the bearing raceway
    const rockBearingRing = new THREE.Group();
    rockBearingRing.position.y = 1.0;
    const ballGeo = new THREE.SphereGeometry(0.068, 16, 12);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const b = new THREE.Mesh(ballGeo, chromeBall);
      b.position.set(Math.cos(a) * 0.71, 0, Math.sin(a) * 0.71);
      rockBearingRing.add(b);
    }
    raw.add(rockBearingRing);

    // Rotating upper steel cradle + sculpted faceted Sierra granite boulder!
    const rockBoulderPivot = new THREE.Group();
    rockBoulderPivot.position.y = 1.07;

    const cradle = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.72, 0.24, 36), brushedSteel);
    cradle.position.y = 0.12;
    rockBoulderPivot.add(cradle);

    const boulderGeo = new THREE.IcosahedronGeometry(1.18, 4);
    const bPos = boulderGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const vx = bPos.getX(i);
      const vy = bPos.getY(i);
      const vz = bPos.getZ(i);
      const len = Math.hypot(vx, vy, vz) || 1;
      const nx = vx / len;
      const ny = vy / len;
      const nz = vz / len;
      const ridge1 = Math.sin(nx * 3.1 + ny * 2.2) * Math.cos(nz * 2.7) * 0.19;
      const ridge2 = Math.cos(nx * 5.4 - nz * 4.1 + ny * 1.8) * 0.09;
      const cleavage = Math.max(-0.15, Math.min(0.15, Math.sin(nx * 2.0 - ny * 3.4 + 0.8) * 0.17));
      const scaleR = 1.0 + ridge1 + ridge2 + cleavage;
      bPos.setXYZ(i, vx * scaleR * 1.12, vy * scaleR * 0.9, vz * scaleR * 1.02);
    }
    boulderGeo.computeVertexNormals();

    const graniteMat = new THREE.MeshStandardMaterial({
      color: '#bab2a6',
      map: granite.map,
      roughnessMap: granite.roughnessMap,
      bumpMap: granite.bumpMap,
      bumpScale: 0.09,
      roughness: 0.86,
      metalness: 0.05,
    });
    const boulder = new THREE.Mesh(boulderGeo, graniteMat);
    boulder.position.y = 1.04;
    rockBoulderPivot.add(boulder);

    raw.add(rockBoulderPivot);

    handles.rockBoulderPivot = rockBoulderPivot;
    handles.rockBearingRing = rockBearingRing;
    handles.root = normalizeModelToStudio(raw, 2.5);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 5. QUANTUM MEDITATION II — JULIAN VOSS-ANDREAE (Vanishing Sliced Mirror Steel)
  // --------------------------------------------------------------------------
  if (itemId === 'art-quantum-meditation') {
    const mirrorSteelMat = new THREE.MeshStandardMaterial({
      color: '#eef2f7',
      metalness: 0.98,
      roughness: 0.06,
    });

    // Sleek minimal architectural stone plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(2.45, 0.24, 1.56),
      new THREE.MeshStandardMaterial({ color: '#393f4a', roughness: 0.55, metalness: 0.18 }),
    );
    plinth.position.y = 0.12;
    raw.add(plinth);

    // 31 precision waterjet-cut parallel vertical stainless steel slices
    // Thin slabThickness (0.013) vs spacing (0.069) -> GENUINELY vanishes when rotated straight-on!
    const sliceCount = 31;
    const xMin = -1.04;
    const xMax = 1.04;
    const slabThickness = 0.013;

    const slicesGroup = new THREE.Group();
    slicesGroup.position.y = 0.24;

    for (let i = 0; i < sliceCount; i++) {
      const x = xMin + (i / (sliceCount - 1)) * (xMax - xMin);
      const geo = buildQuantumSlabGeometry(x, slabThickness);
      if (!geo) continue;
      const slab = new THREE.Mesh(geo, mirrorSteelMat);
      slab.position.x = x;
      slicesGroup.add(slab);
    }

    // Two subtle thin concealed horizontal tie-rods holding the wave-front slices in alignment
    const rodMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.9, roughness: 0.2 });
    const rodGeo = new THREE.CylinderGeometry(0.011, 0.011, 1.85, 8);
    rodGeo.rotateZ(Math.PI * 0.5);
    const rod1 = new THREE.Mesh(rodGeo, rodMat);
    rod1.position.set(0, 0.26, 0.08);
    slicesGroup.add(rod1);
    const rod2 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.92, 8).rotateZ(Math.PI * 0.5), rodMat);
    rod2.position.set(0, 1.06, -0.02);
    slicesGroup.add(rod2);

    raw.add(slicesGroup);
    handles.root = normalizeModelToStudio(raw, 2.5);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 6. GO — HOU DE SOUSA (Photo-Accurate Curved White-Steel Lattice Dome + Flipping B&W Discs)
  // --------------------------------------------------------------------------
  if (itemId === 'art-go') {
    const blackTex = createGoDiscTexture(true);
    const whiteTex = createGoDiscTexture(false);
    textures.push(blackTex, whiteTex);

    const steelMat = new THREE.MeshStandardMaterial({
      color: '#e5e9ef',
      metalness: 0.36,
      roughness: 0.30,
    });
    const curbMat = new THREE.MeshStandardMaterial({
      color: '#cbd1d6',
      roughness: 0.82,
      metalness: 0.04,
    });

    const domeRadius = 2.68;
    const baseY = 0.17;
    const domeTopY = 2.38;
    const domeH = domeTopY - baseY;
    const archCenter = Math.PI * 0.62; // wide walk-in arch warmly angled toward studio camera
    const archHalfAngle = 0.72;
    const archMaxH = 2.02;

    const pointOnDome = (phi: number, theta: number): THREE.Vector3 => {
      const r = domeRadius * Math.sin(phi);
      const y = baseY + domeH * Math.cos(phi);
      return new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);
    };
    const normalOnDome = (phi: number, theta: number): THREE.Vector3 => {
      const nx = (Math.sin(phi) * Math.cos(theta)) / domeRadius;
      const ny = Math.cos(phi) / domeH;
      const nz = (Math.sin(phi) * Math.sin(theta)) / domeRadius;
      return new THREE.Vector3(nx, ny, nz).normalize();
    };
    const archCeilingAt = (theta: number, halfA = archHalfAngle, maxH = archMaxH): number => {
      const diff = Math.abs(normalizeAngleRad(theta - archCenter));
      if (diff >= halfA) return -1;
      return maxH * Math.pow(Math.cos((diff / halfA) * (Math.PI * 0.5)), 0.68);
    };
    const isInsideArch = (p: THREE.Vector3, anglePad = 0, heightPad = 0): boolean => {
      const theta = Math.atan2(p.z, p.x);
      const ceil = archCeilingAt(theta, archHalfAngle + anglePad, archMaxH + heightPad);
      return ceil > 0 && p.y < ceil;
    };

    const nonArchStart = archCenter + archHalfAngle;
    const nonArchSpan = Math.PI * 2 - archHalfAngle * 2;

    // 1. Curved segmented pale-concrete foundation curb ring (open at walk-in arch, matching Photo 5!)
    const curbSegCount = 6;
    const curbInnerR = domeRadius - 0.21;
    const curbOuterR = domeRadius + 0.25;
    const curbMidR = (curbInnerR + curbOuterR) * 0.5;
    const curbHalfW = (curbOuterR - curbInnerR) * 0.5;
    const curbJointGap = 0.022;

    for (let s = 0; s < curbSegCount; s++) {
      const a0 = nonArchStart + (s / curbSegCount) * nonArchSpan + (s === 0 ? 0.0 : curbJointGap * 0.5);
      const a1 =
        nonArchStart +
        ((s + 1) / curbSegCount) * nonArchSpan -
        (s === curbSegCount - 1 ? 0.0 : curbJointGap * 0.5);

      const shape = new THREE.Shape();
      const arcSteps = 14;
      for (let i = 0; i <= arcSteps; i++) {
        const a = a0 + (i / arcSteps) * (a1 - a0);
        const px = Math.cos(a) * curbOuterR;
        const py = -Math.sin(a) * curbOuterR;
        if (i === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
      }
      for (let i = arcSteps; i >= 0; i--) {
        const a = a0 + (i / arcSteps) * (a1 - a0);
        const px = Math.cos(a) * curbInnerR;
        const py = -Math.sin(a) * curbInnerR;
        shape.lineTo(px, py);
      }
      shape.closePath();

      const segGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.092,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.016,
        bevelSegments: 2,
      });
      segGeo.rotateX(-Math.PI / 2);
      const segMesh = new THREE.Mesh(segGeo, curbMat);
      segMesh.position.y = 0.008;
      raw.add(segMesh);

      for (const endA of [a0, a1]) {
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(curbHalfW * 0.96, curbHalfW * 1.03, 0.114, 14),
          curbMat,
        );
        cap.position.set(Math.cos(endA) * curbMidR, 0.062, Math.sin(endA) * curbMidR);
        raw.add(cap);
      }
    }

    // 2. Circular white powder-coated steel base plates & standoffs bolted onto concrete curb
    const basePlateCount = 12;
    const plateGeo = new THREE.CylinderGeometry(0.132, 0.138, 0.018, 16);
    const standoffGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.08, 8);
    for (let i = 0; i <= basePlateCount; i++) {
      const ang = nonArchStart + (i / basePlateCount) * nonArchSpan;
      const px = Math.cos(ang) * domeRadius;
      const pz = Math.sin(ang) * domeRadius;

      const plate = new THREE.Mesh(plateGeo, steelMat);
      plate.position.set(px, 0.122, pz);
      raw.add(plate);

      const stand = new THREE.Mesh(standoffGeo, steelMat);
      stand.position.set(px, 0.155, pz);
      raw.add(stand);
    }

    // 3. Collect all white tubular steel struts (diagonal lattice + base ring + arch rim + spindles)
    //    and render in 1 single InstancedMesh for instant crisp studio performance!
    const struts: Array<[THREE.Vector3, THREE.Vector3, number]> = [];
    const strutKeys = new Set<string>();
    const pushStrut = (a: THREE.Vector3, b: THREE.Vector3, radius: number) => {
      const aIn = isInsideArch(a, -0.01, -0.02);
      const bIn = isInsideArch(b, -0.01, -0.02);
      if (aIn && bIn) return;
      let p1 = a;
      let p2 = b;
      if (aIn !== bIn) {
        let lo = aIn ? 0 : 1;
        let hi = aIn ? 1 : 0;
        const tmp = new THREE.Vector3();
        for (let iter = 0; iter < 8; iter++) {
          const mid = (lo + hi) * 0.5;
          tmp.lerpVectors(a, b, mid);
          if (isInsideArch(tmp, -0.01, -0.02)) lo = mid;
          else hi = mid;
        }
        const clipPt = new THREE.Vector3().lerpVectors(a, b, hi);
        if (aIn) p1 = clipPt;
        else p2 = clipPt;
      }
      if (p1.distanceTo(p2) < 0.05) return;
      const key =
        `${Math.round(p1.x * 50)},${Math.round(p1.y * 50)},${Math.round(p1.z * 50)}-` +
        `${Math.round(p2.x * 50)},${Math.round(p2.y * 50)},${Math.round(p2.z * 50)}`;
      if (strutKeys.has(key)) return;
      strutKeys.add(key);
      struts.push([p1.clone(), p2.clone(), radius]);
    };

    const sectors = 5;
    const M = 12;
    const sectorSpan = (Math.PI * 2) / sectors;
    const sectorOffset = archCenter - sectorSpan * 0.5;
    const rowPhi = (r: number): number =>
      r >= M ? Math.PI * 0.5 : (r / (M - 0.32)) * (Math.PI * 0.5);
    const gridPt = (s: number, r: number, c: number): THREE.Vector3 => {
      if (r === 0) return pointOnDome(0, 0);
      return pointOnDome(rowPhi(r), sectorOffset + (s + c / r) * sectorSpan);
    };

    for (let s = 0; s < sectors; s++) {
      for (let r = 0; r < M; r++) {
        for (let c = 0; c <= r; c++) {
          const p = gridPt(s, r, c);
          pushStrut(p, gridPt(s, r + 1, c), 0.018);
          pushStrut(p, gridPt(s, r + 1, c + 1), 0.018);
        }
      }
    }

    // Curved base ring & walk-in arch portal rib
    for (let i = 0; i < 60; i++) {
      const a0 = nonArchStart + (i / 60) * nonArchSpan;
      const a1 = nonArchStart + ((i + 1) / 60) * nonArchSpan;
      struts.push([
        new THREE.Vector3(Math.cos(a0) * domeRadius, baseY, Math.sin(a0) * domeRadius),
        new THREE.Vector3(Math.cos(a1) * domeRadius, baseY, Math.sin(a1) * domeRadius),
        0.025,
      ]);
    }
    const archRimPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i++) {
      const u = i / 28;
      const theta = archCenter - archHalfAngle + u * (archHalfAngle * 2);
      const yTarget = Math.max(baseY, archCeilingAt(theta));
      const phi = Math.acos(Math.max(0, Math.min(1, (yTarget - baseY) / domeH)));
      archRimPts.push(pointOnDome(phi, theta));
    }
    for (let i = 0; i < 28; i++) {
      struts.push([archRimPts[i], archRimPts[i + 1], 0.024]);
    }

    // 4. Populate ~284 curved-surface circular flippable Go discs
    interface StudioDisc {
      pos: THREE.Vector3;
      baseQuat: THREE.Quaternion;
      phi: number;
      theta: number;
      startAngle: number;
      targetAngle: number;
      currentAngle: number;
      delay: number;
      animTime: number;
    }
    const discs: StudioDisc[] = [];
    const xAxisV = new THREE.Vector3();
    const yAxisV = new THREE.Vector3();
    const zAxisV = new THREE.Vector3();
    const basisMat = new THREE.Matrix4();

    for (let s = 0; s < sectors; s++) {
      for (let r = 1; r < M; r++) {
        const phi = rowPhi(r);
        for (let c = 0; c < r; c++) {
          const pLeft = gridPt(s, r, c);
          const pRight = gridPt(s, r, c + 1);
          const thetaMid = sectorOffset + (s + (c + 0.5) / r) * sectorSpan;
          const center = pointOnDome(phi, thetaMid);
          if (isInsideArch(center, -0.02, 0.08)) continue;

          const spL = pLeft.clone().lerp(pRight, 0.08);
          const spR = pLeft.clone().lerp(pRight, 0.92);
          if (!isInsideArch(spL, -0.02, 0) && !isInsideArch(spR, -0.02, 0)) {
            struts.push([spL, spR, 0.009]);
          }

          const normal = normalOnDome(phi, thetaMid);
          xAxisV.subVectors(pRight, pLeft);
          xAxisV.addScaledVector(normal, -xAxisV.dot(normal)).normalize();
          zAxisV.copy(normal);
          yAxisV.crossVectors(zAxisV, xAxisV).normalize();
          basisMat.makeBasis(xAxisV, yAxisV, zAxisV);
          const baseQuat = new THREE.Quaternion().setFromRotationMatrix(basisMat);

          const cluster =
            Math.sin(thetaMid * 3.2 + phi * 4.4) +
            Math.cos(thetaMid * 5.1 - phi * 3.6) * 0.72 +
            Math.sin(s * 2.1 + r * 0.9 + c * 1.3) * 0.48;
          const startsWhite = cluster > 0.42;
          const hash = Math.abs(Math.sin(s * 127.1 + r * 311.7 + c * 74.7) * 43758.5453) % 1;
          const restTilt = hash > 0.89 ? ((hash - 0.89) / 0.11 - 0.5) * 1.05 : 0;
          const initAngle = (startsWhite ? 0 : Math.PI) + restTilt;

          discs.push({
            pos: center,
            baseQuat,
            phi,
            theta: thetaMid,
            startAngle: initAngle,
            targetAngle: initAngle,
            currentAngle: initAngle,
            delay: 0,
            animTime: 1,
          });
        }
      }
    }

    // Instanced white tubular steel struts (1 draw call!)
    const unitTubeGeo = new THREE.CylinderGeometry(1, 1, 1, 8);
    const strutsInst = new THREE.InstancedMesh(unitTubeGeo, steelMat, struts.length);
    const upY = new THREE.Vector3(0, 1, 0);
    const dirV = new THREE.Vector3();
    const midV = new THREE.Vector3();
    const qStrut = new THREE.Quaternion();
    const sStrut = new THREE.Vector3();
    const mStrut = new THREE.Matrix4();
    struts.forEach(([p1, p2, rad], idx) => {
      dirV.subVectors(p2, p1);
      const len = dirV.length();
      dirV.divideScalar(Math.max(1e-5, len));
      midV.copy(p1).add(p2).multiplyScalar(0.5);
      qStrut.setFromUnitVectors(upY, dirV);
      sStrut.set(rad, len, rad);
      mStrut.compose(midV, qStrut, sStrut);
      strutsInst.setMatrixAt(idx, mStrut);
    });
    strutsInst.instanceMatrix.needsUpdate = true;
    raw.add(strutsInst);

    // Instanced beveled two-sided B&W circular Go discs (2 draw calls!)
    const discR = 0.135;
    const halfDiscGeo = new THREE.CylinderGeometry(discR * 0.91, discR, 0.014, 18);
    halfDiscGeo.rotateX(Math.PI * 0.5);
    const lightFaceMat = new THREE.MeshStandardMaterial({
      map: whiteTex,
      color: '#eeede9',
      roughness: 0.42,
      metalness: 0.06,
    });
    const darkFaceMat = new THREE.MeshStandardMaterial({
      map: blackTex,
      color: '#34373c',
      roughness: 0.42,
      metalness: 0.08,
    });

    const whiteInst = new THREE.InstancedMesh(halfDiscGeo, lightFaceMat, discs.length);
    const blackInst = new THREE.InstancedMesh(halfDiscGeo, darkFaceMat, discs.length);
    raw.add(whiteInst, blackInst);

    const xAxis = new THREE.Vector3(1, 0, 0);
    const flipPiX = new THREE.Quaternion().setFromAxisAngle(xAxis, Math.PI);
    const tmpFlip = new THREE.Quaternion();
    const tmpQW = new THREE.Quaternion();
    const tmpQB = new THREE.Quaternion();
    const tmpN = new THREE.Vector3();
    const tmpP = new THREE.Vector3();
    const unitS = new THREE.Vector3(1, 1, 1);
    const tmpM = new THREE.Matrix4();

    const syncStudioDiscs = () => {
      for (let i = 0; i < discs.length; i++) {
        const d = discs[i];
        tmpFlip.setFromAxisAngle(xAxis, d.currentAngle);
        tmpQW.copy(d.baseQuat).multiply(tmpFlip);
        tmpQB.copy(tmpQW).multiply(flipPiX);
        tmpN.set(0, 0, 1).applyQuaternion(tmpQW);

        tmpP.copy(d.pos).addScaledVector(tmpN, 0.007);
        tmpM.compose(tmpP, tmpQW, unitS);
        whiteInst.setMatrixAt(i, tmpM);

        tmpP.copy(d.pos).addScaledVector(tmpN, -0.007);
        tmpM.compose(tmpP, tmpQB, unitS);
        blackInst.setMatrixAt(i, tmpM);
      }
      whiteInst.instanceMatrix.needsUpdate = true;
      blackInst.instanceMatrix.needsUpdate = true;
    };
    syncStudioDiscs();

    let waveMode = 0;
    let animating = false;
    handles.goDomeFlip = {
      triggerFlip: () => {
        const mode = waveMode % 3;
        waveMode += 1;
        for (const d of discs) {
          d.startAngle = d.currentAngle;
          d.targetAngle = Math.round(d.currentAngle / Math.PI) * Math.PI + Math.PI;
          d.animTime = 0;
          if (mode === 0) {
            d.delay = d.phi * 0.52;
          } else if (mode === 1) {
            const relA =
              ((d.theta - nonArchStart) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            d.delay = relA * 0.20 + d.phi * 0.12;
          } else {
            const sp = (((d.theta + d.phi * 1.4) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            d.delay = sp * 0.17;
          }
        }
        animating = true;
      },
      update: (dt: number) => {
        if (!animating) return;
        let anyActive = false;
        const dur = 0.56;
        for (const d of discs) {
          if (d.delay > 0) {
            d.delay = Math.max(0, d.delay - dt);
            anyActive = true;
            continue;
          }
          if (d.animTime < 1) {
            d.animTime = Math.min(1, d.animTime + dt / dur);
            const t = d.animTime;
            const ease =
              t < 1 ? 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI * 2) * 0.04 * (1 - t) : 1;
            d.currentAngle = d.startAngle + (d.targetAngle - d.startAngle) * ease;
            if (t < 1) anyActive = true;
          }
        }
        syncStudioDiscs();
        if (!anyActive) animating = false;
      },
    };

    handles.root = normalizeModelToStudio(raw, 2.95, 0.44);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 7. FARM TO TABLE ROUNDTRIP — JOHN PATRICK THOMAS (3-Panel Gallery Triptych)
  // --------------------------------------------------------------------------
  if (itemId === 'art-farm-to-table') {
    const oakFrameMat = new THREE.MeshStandardMaterial({
      color: '#cfa87c',
      roughness: 0.46,
      metalness: 0.04,
    });
    const backMat = new THREE.MeshStandardMaterial({
      color: '#ebe6dc',
      roughness: 0.72,
    });

    const panelW = 1.24;
    const panelH = 1.56;
    const gap = 0.14;

    for (let i = 0; i < 3; i++) {
      const tex = createFarmToTablePanelTexture(i);
      textures.push(tex);

      const x = (i - 1) * (panelW + gap);
      const panelGroup = new THREE.Group();
      panelGroup.position.set(x, 0, 0);

      // Subtle museum acoustic backing + slim FSC oak floating frame
      const body = new THREE.Mesh(new THREE.BoxGeometry(panelW + 0.07, panelH + 0.07, 0.075), oakFrameMat);
      panelGroup.add(body);

      const canvasBack = new THREE.Mesh(new THREE.BoxGeometry(panelW, panelH, 0.082), backMat);
      panelGroup.add(canvasBack);

      const artPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(panelW - 0.02, panelH - 0.02),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52, metalness: 0.02 }),
      );
      artPlane.position.z = 0.044;
      panelGroup.add(artPlane);

      raw.add(panelGroup);
    }

    handles.root = normalizeModelToStudio(raw, 2.85, 0.24);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 8. MAKA ONIYE (BREATHING EARTH) — ANGELICA TRIMBLE-YANU (Monotype Diptych)
  // --------------------------------------------------------------------------
  if (itemId === 'art-maka-oniye') {
    const fscOakMat = new THREE.MeshStandardMaterial({
      color: '#c79f72',
      roughness: 0.44,
      metalness: 0.04,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.06,
      metalness: 0.02,
      transmission: 0.15,
      transparent: true,
      opacity: 0.14,
      clearcoat: 1.0,
    });

    const fw = 1.32;
    const fh = 1.66;
    const gap = 0.22;

    for (let i = 0; i < 2; i++) {
      const tex = createMakaOniyeTexture(i);
      textures.push(tex);

      const x = (i === 0 ? -1 : 1) * (fw * 0.5 + gap * 0.5);
      const frameGrp = new THREE.Group();
      frameGrp.position.set(x, 0, 0);

      // Deep museum oak box frame
      const outer = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.12, fh + 0.12, 0.095), fscOakMat);
      frameGrp.add(outer);

      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(fw, fh),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0.01 }),
      );
      art.position.z = 0.05;
      frameGrp.add(art);

      const glass = new THREE.Mesh(new THREE.PlaneGeometry(fw + 0.01, fh + 0.01), glassMat);
      glass.position.z = 0.054;
      frameGrp.add(glass);

      raw.add(frameGrp);
    }

    handles.root = normalizeModelToStudio(raw, 2.6, 0.22);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 9. GRADIENT CANVAS — LUMINOUS GENERATIVE DIGITAL ART PANEL
  // --------------------------------------------------------------------------
  if (itemId === 'art-gradient-canvas') {
    const [canvas, ctx] = makeCanvas(512, 320);
    drawGradientCanvasFrame(ctx, 512, 320, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    textures.push(tex);

    const chassisMat = new THREE.MeshStandardMaterial({
      color: '#1b2029',
      metalness: 0.78,
      roughness: 0.26,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#64748b',
      metalness: 0.88,
      roughness: 0.2,
    });

    const w = 3.2;
    const h = 1.92;
    // Ultra-slim architectural recessed LED monolith
    raw.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.12), chassisMat));
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.135), trimMat);
    raw.add(bezel);

    const screenMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.92,
      roughness: 0.14,
      metalness: 0.08,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat);
    screen.position.z = 0.072;
    raw.add(screen);

    // Subtle matte rear mounting spine (visible when user orbits 360°)
    const rearSpine = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h * 0.56, 0.08), chassisMat);
    rearSpine.position.z = -0.09;
    raw.add(rearSpine);

    handles.gradientCanvas = { canvas, ctx, texture: tex };
    handles.root = normalizeModelToStudio(raw, 2.75, 0.22);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 10. ARCH — DRAGONSCALE SOLAR CANOPY ROOF
  // --------------------------------------------------------------------------
  if (itemId === 'arch-dragonscale') {
    const solarShimmerMats: THREE.MeshPhysicalMaterial[] = [];
    const cols = 7;
    const rows = 6;
    const tileShape = new THREE.Shape();
    tileShape.moveTo(0, 0.34);
    tileShape.lineTo(0.27, 0);
    tileShape.lineTo(0, -0.34);
    tileShape.lineTo(-0.27, 0);
    tileShape.closePath();

    const tileGeo = new THREE.ExtrudeGeometry(tileShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    tileGeo.center();

    // Warm mass-timber catenary soffit arch underneath the dragonscale skin
    const soffitGeo = new THREE.PlaneGeometry(3.4, 2.8, 18, 14);
    const sPos = soffitGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const px = sPos.getX(i);
      const py = sPos.getY(i);
      const archZ = 0.42 * Math.cos((px / 1.9) * Math.PI * 0.5) * Math.cos((py / 1.7) * Math.PI * 0.45);
      sPos.setZ(i, archZ);
    }
    soffitGeo.computeVertexNormals();
    soffitGeo.rotateX(-Math.PI * 0.5);
    const timberSoffit = new THREE.Mesh(
      soffitGeo,
      new THREE.MeshStandardMaterial({ color: '#c89b6e', roughness: 0.58, side: THREE.DoubleSide }),
    );
    timberSoffit.position.y = 0.34;
    raw.add(timberSoffit);

    // Overlapping silver prismatic BIPV dragonscale shingles curving across the roof wave
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const u = (c - (cols - 1) * 0.5) * 0.48 + (r % 2 === 1 ? 0.24 : 0);
        const v = (r - (rows - 1) * 0.5) * 0.42;
        const archY = 0.52 + 0.44 * Math.cos((u / 2.1) * Math.PI * 0.5) * Math.cos((v / 1.8) * Math.PI * 0.45);
        const tiltX = -Math.PI * 0.42 + (v / 3.0) * 0.25;
        const tiltZ = -(u / 3.2) * 0.28;

        const mat = new THREE.MeshPhysicalMaterial({
          color: (r + c) % 2 === 0 ? '#cdd6e0' : '#bcc8d6',
          metalness: 0.78,
          roughness: 0.18,
          clearcoat: 0.9,
          clearcoatRoughness: 0.12,
          iridescence: 0.42,
          iridescenceIOR: 1.4,
        });
        solarShimmerMats.push(mat);

        const tile = new THREE.Mesh(tileGeo, mat);
        tile.position.set(u, archY + r * 0.015, v);
        tile.rotation.set(tiltX, 0, tiltZ);
        raw.add(tile);
      }
    }

    // Subtle sleek architectural display stand struts holding the cutaway canopy specimen
    const strutMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.75, roughness: 0.32 });
    for (const [sx, sz] of [[-1.2, -0.9], [1.2, -0.9], [-1.2, 0.9], [1.2, 0.9]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.62, 10), strutMat);
      leg.position.set(sx, 0.31, sz);
      raw.add(leg);
    }

    handles.solarShimmerMats = solarShimmerMats;
    handles.root = normalizeModelToStudio(raw, 2.7);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 11. ARCH — 64 "SMILE" CLERESTORY SKYLIGHTS
  // --------------------------------------------------------------------------
  if (itemId === 'arch-smiles') {
    const silverRoofMat = new THREE.MeshPhysicalMaterial({
      color: '#cfd7e0',
      metalness: 0.72,
      roughness: 0.24,
      clearcoat: 0.6,
    });
    const timberMat = new THREE.MeshStandardMaterial({ color: '#c89b6e', roughness: 0.56 });
    const mullionMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.8, roughness: 0.28 });

    // Base warm timber workspace deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 2.2), timberMat);
    deck.position.y = 0.07;
    raw.add(deck);

    // Lower canopy lobe
    const lowerLobeGeo = new THREE.BoxGeometry(3.2, 0.12, 1.05);
    const lowerLobe = new THREE.Mesh(lowerLobeGeo, silverRoofMat);
    lowerLobe.position.set(0, 1.08, 0.56);
    lowerLobe.rotation.x = 0.22;
    raw.add(lowerLobe);

    // Upper peeling canopy hood forming the signature curved "Smile" clerestory opening
    const hoodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.55, 1.15, 0.12),
      new THREE.Vector3(-0.78, 1.72, 0.08),
      new THREE.Vector3(0, 1.94, 0.06),
      new THREE.Vector3(0.78, 1.72, 0.08),
      new THREE.Vector3(1.55, 1.15, 0.12),
    ]);
    const hoodTube = new THREE.Mesh(new THREE.TubeGeometry(hoodCurve, 32, 0.11, 12, false), silverRoofMat);
    raw.add(hoodTube);

    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.12, 1.18), silverRoofMat);
    upperDeck.position.set(0, 1.62, -0.52);
    upperDeck.rotation.x = -0.18;
    raw.add(upperDeck);

    // Crescent smile glass lens + vertical mullions
    const smileShape = new THREE.Shape();
    smileShape.moveTo(-1.45, 1.16);
    smileShape.quadraticCurveTo(0, 1.92, 1.45, 1.16);
    smileShape.quadraticCurveTo(0, 1.24, -1.45, 1.16);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 0.25,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.74,
      side: THREE.DoubleSide,
    });
    const smileGlass = new THREE.Mesh(new THREE.ShapeGeometry(smileShape, 24), glassMat);
    smileGlass.position.z = 0.09;
    raw.add(smileGlass);

    for (let i = -3; i <= 3; i++) {
      const mx = i * 0.36;
      const archH = 0.66 * (1 - (mx / 1.55) ** 2);
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.028, Math.max(0.12, archH), 0.05), mullionMat);
      mullion.position.set(mx, 1.2 + archH * 0.45, 0.1);
      raw.add(mullion);
    }

    // Soft warm indirect daylight shafts streaming onto the timber deck
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = -1; i <= 1; i++) {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.35), beamMat);
      beam.position.set(i * 0.72, 0.78, -0.18);
      beam.rotation.x = -0.45;
      raw.add(beam);
    }

    // Minimal rear structural columns
    for (const sx of [-1.42, 1.42]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.35, 12), mullionMat);
      col.position.set(sx, 0.74, -0.82);
      raw.add(col);
    }

    handles.root = normalizeModelToStudio(raw, 2.7);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 12. ARCH — MASS TIMBER & STEEL HANGAR FRAME (Tapered Mast + Spider Capital + CLT Soffit)
  // --------------------------------------------------------------------------
  if (itemId === 'arch-timber-masts') {
    const steelMat = new THREE.MeshStandardMaterial({ color: '#d4dae2', metalness: 0.84, roughness: 0.26 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: '#3b424c', metalness: 0.8, roughness: 0.32 });
    const cltTimber = new THREE.MeshStandardMaterial({ color: '#cfa172', roughness: 0.52 });
    const plinthMat = new THREE.MeshStandardMaterial({ color: '#dbd5c9', roughness: 0.78 });

    // Clean concrete architectural floor plinth
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.22, 0.14, 40), plinthMat);
    base.position.y = 0.07;
    raw.add(base);

    // Tapered cruciform steel mast
    const mastShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 1.92, 24), steelMat);
    mastShaft.position.y = 1.06;
    raw.add(mastShaft);

    // Cruciform vertical stiffening fins
    for (let k = 0; k < 2; k++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.72, 0.045), steelMat);
      fin.rotation.y = (k * Math.PI) / 2;
      fin.position.y = 1.02;
      raw.add(fin);
    }

    // Steel collar node
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.18, 24), darkSteel);
    collar.position.y = 1.88;
    raw.add(collar);

    // 4 branching spider-strut steel arms lifting the mass-timber acoustic waffle soffit
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 1.18, 12), steelMat);
      strut.position.set(Math.cos(a) * 0.42, 2.26, Math.sin(a) * 0.42);
      strut.rotation.z = -Math.cos(a) * 0.68;
      strut.rotation.x = Math.sin(a) * 0.68;
      raw.add(strut);
    }

    // Slatted FSC Cross-Laminated Timber (CLT) acoustic waffle canopy square
    const canopyTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.08, 2.55),
      new THREE.MeshStandardMaterial({ color: '#cbd4de', metalness: 0.7, roughness: 0.26 }),
    );
    canopyTop.position.y = 2.74;
    raw.add(canopyTop);

    for (let i = -4; i <= 4; i++) {
      const slatX = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.12, 0.07), cltTimber);
      slatX.position.set(0, 2.63, i * 0.28);
      raw.add(slatX);

      if (i % 2 === 0) {
        const slatZ = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 2.48), cltTimber);
        slatZ.position.set(i * 0.28, 2.63, 0);
        raw.add(slatZ);
      }
    }

    handles.root = normalizeModelToStudio(raw, 2.55);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 13. ARCH — INTEGRATED GEOEXCHANGE PILE SYSTEM
  // --------------------------------------------------------------------------
  if (itemId === 'arch-geothermal') {
    const animatedPulses: NonNullable<SculptureHandles['animatedPulses']> = [];

    // Translucent layered earth strata cutaway block
    const strataTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.18, 2.4),
      new THREE.MeshStandardMaterial({ color: '#7fa16b', roughness: 0.82 }),
    );
    strataTop.position.y = 1.64;
    raw.add(strataTop);

    const earthBlock = new THREE.Mesh(
      new THREE.BoxGeometry(2.38, 1.56, 2.38),
      new THREE.MeshPhysicalMaterial({
        color: '#a38262',
        roughness: 0.5,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    );
    earthBlock.position.y = 0.78;
    raw.add(earthBlock);

    // Subtle wireframe outline of geological cube
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.38, 1.56, 2.38)),
      new THREE.LineBasicMaterial({ color: '#8b6f54', transparent: true, opacity: 0.45 }),
    );
    edges.position.y = 0.78;
    raw.add(edges);

    // Miniature sweeping silver canopy pavilion resting above grade
    const miniCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.14, 1.45),
      new THREE.MeshStandardMaterial({ color: '#d0d8e2', metalness: 0.75, roughness: 0.26 }),
    );
    miniCanopy.position.y = 2.02;
    raw.add(miniCanopy);

    // 9 vertical foundation geoexchange energy piles with closed-loop thermal U-tubes
    const pileMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.65,
      transparent: true,
      opacity: 0.42,
    });
    const coolLoopMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.65,
      roughness: 0.22,
    });
    const warmLoopMat = new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: '#ea580c',
      emissiveIntensity: 0.65,
      roughness: 0.22,
    });

    for (let ix = -1; ix <= 1; ix++) {
      for (let iz = -1; iz <= 1; iz++) {
        const px = ix * 0.66;
        const pz = iz * 0.66;
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.52, 12), pileMat);
        pile.position.set(px, 0.84, pz);
        raw.add(pile);

        // Twin closed-loop geothermal pipes (cool descending + warm ascending)
        const pipeA = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.58, 8), coolLoopMat);
        pipeA.position.set(px - 0.035, 0.88, pz);
        raw.add(pipeA);

        const pipeB = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.58, 8), warmLoopMat);
        pipeB.position.set(px + 0.035, 0.88, pz);
        raw.add(pipeB);

        const pulseOrb = new THREE.Mesh(
          new THREE.SphereGeometry(0.052, 10, 10),
          (ix + iz) % 2 === 0 ? coolLoopMat : warmLoopMat,
        );
        pulseOrb.position.set(px, 0.85, pz);
        raw.add(pulseOrb);
        animatedPulses.push({ mesh: pulseOrb, phase: (ix + 2) * 1.1 + (iz + 2) * 0.8, baseY: 0.85, amp: 0.56 });
      }
    }

    handles.animatedPulses = animatedPulses;
    handles.root = normalizeModelToStudio(raw, 2.5);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 14. ARCH — 721,000-GALLON RAINWATER CISTERN
  // --------------------------------------------------------------------------
  if (itemId === 'arch-cistern') {
    const animatedPulses: NonNullable<SculptureHandles['animatedPulses']> = [];

    // Sloped silver dragonscale eave collecting rainwater overhead
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.1, 1.6),
      new THREE.MeshStandardMaterial({ color: '#cfd7e2', metalness: 0.74, roughness: 0.24 }),
    );
    roof.position.set(0, 2.08, -0.2);
    roof.rotation.z = -0.18;
    raw.add(roof);

    // Architectural cutaway concrete subterranean cistern basin (3 walls + floor, open front!)
    const concreteMat = new THREE.MeshStandardMaterial({ color: '#a8a29e', roughness: 0.78 });
    const tankFloor = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 1.8), concreteMat);
    tankFloor.position.y = 0.07;
    raw.add(tankFloor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.12, 0.12), concreteMat);
    backWall.position.set(0, 0.62, -0.84);
    raw.add(backWall);

    for (const sx of [-1.19, 1.19]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.12, 1.8), concreteMat);
      sideWall.position.set(sx, 0.62, 0);
      raw.add(sideWall);
    }

    // Crystal clear front cutaway glass pane holding shimmering harvested turquoise rainwater
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: '#0ea5e9',
      emissive: '#0369a1',
      emissiveIntensity: 0.15,
      roughness: 0.08,
      metalness: 0.06,
      transmission: 0.35,
      transparent: true,
      opacity: 0.78,
      clearcoat: 1.0,
    });
    const waterMesh = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.82, 1.58), waterMat);
    waterMesh.position.set(0, 0.56, 0.03);
    raw.add(waterMesh);

    // Downspout pipe channeling water from canopy eave into cistern
    const pipeMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.8, roughness: 0.3 });
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.25, 12), pipeMat);
    spout.position.set(1.06, 1.35, -0.45);
    raw.add(spout);

    // Falling shimmering rainwater droplets
    const dropMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.5,
      roughness: 0.1,
    });
    for (let i = 0; i < 6; i++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), dropMat);
      drop.scale.set(0.75, 1.35, 0.75);
      drop.position.set(0.65 - i * 0.25, 1.4, -0.1 + (i % 2) * 0.25);
      raw.add(drop);
      animatedPulses.push({ mesh: drop, phase: i * 1.05, baseY: 1.44, amp: 0.36 });
    }

    handles.waterMesh = waterMesh;
    handles.animatedPulses = animatedPulses;
    handles.root = normalizeModelToStudio(raw, 2.55);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 15. ARCH — 100% ALL-ELECTRIC OPERATIONS & KITCHENS
  // --------------------------------------------------------------------------
  if (itemId === 'arch-all-electric') {
    const animatedPulses: NonNullable<SculptureHandles['animatedPulses']> = [];
    const oakMat = new THREE.MeshStandardMaterial({ color: '#cfa374', roughness: 0.52 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#d8dee6', metalness: 0.84, roughness: 0.24 });
    const cooktopMat = new THREE.MeshPhysicalMaterial({ color: '#111827', roughness: 0.08, clearcoat: 1.0 });

    // Sculpted pale-oak & stainless induction kitchen island maquette
    const counterBase = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.92, 1.42), oakMat);
    counterBase.position.y = 0.46;
    raw.add(counterBase);

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.09, 1.5), steelMat);
    counterTop.position.y = 0.96;
    raw.add(counterTop);

    // Flush black ceramic induction range + 4 glowing clean-electric induction coils
    const range = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.03, 1.05), cooktopMat);
    range.position.set(-0.2, 1.02, 0);
    raw.add(range);

    const coilMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 1.15,
      roughness: 0.2,
    });
    for (const [cx, cz] of [[-0.64, -0.24], [0.22, -0.24], [-0.64, 0.24], [0.22, 0.24]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 10, 28), coilMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.set(cx, 1.045, cz);
      raw.add(ring);
    }

    // Elevated miniature tilted solar shingle feeding clean electric pulse arc to the island
    const solarPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.06, 0.82),
      new THREE.MeshPhysicalMaterial({ color: '#3b82f6', metalness: 0.72, roughness: 0.16, clearcoat: 0.9 }),
    );
    solarPanel.position.set(0.75, 1.86, -0.25);
    solarPanel.rotation.x = 0.35;
    solarPanel.rotation.z = -0.2;
    raw.add(solarPanel);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.88, 10), steelMat);
    mast.position.set(0.82, 1.4, -0.32);
    raw.add(mast);

    // Clean energy pulse orbs rising gently
    const sparkMat = new THREE.MeshStandardMaterial({
      color: '#4ade80',
      emissive: '#22c55e',
      emissiveIntensity: 0.95,
    });
    for (let i = 0; i < 4; i++) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), sparkMat);
      orb.position.set(0.76 - i * 0.32, 1.42, -0.15 + i * 0.06);
      raw.add(orb);
      animatedPulses.push({ mesh: orb, phase: i * 1.4, baseY: 1.44, amp: 0.16 });
    }

    handles.animatedPulses = animatedPulses;
    handles.root = normalizeModelToStudio(raw, 2.55);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 16. ARCH — RE-OAKING SILICON VALLEY NATIVE ECOLOGY
  // --------------------------------------------------------------------------
  if (itemId === 'arch-reoaking') {
    const earthMat = new THREE.MeshStandardMaterial({ color: '#8d6e53', roughness: 0.88 });
    const meadowMat = new THREE.MeshStandardMaterial({ color: '#7fa163', roughness: 0.82 });
    const barkMat = new THREE.MeshStandardMaterial({ color: '#5c4636', roughness: 0.9 });
    const oakLeafDark = new THREE.MeshStandardMaterial({ color: '#3c623d', roughness: 0.74 });
    const oakLeafMid = new THREE.MeshStandardMaterial({ color: '#517a48', roughness: 0.72 });
    const milkweedOrange = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.55 });

    // Sculptural circular landscape maquette disc
    const baseSlice = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.38, 0.28, 44), earthMat);
    baseSlice.position.y = 0.14;
    raw.add(baseSlice);

    const turf = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.08, 44), meadowMat);
    turf.position.y = 0.3;
    raw.add(turf);

    // Sculpted California Coast Live Oak trunk & spreading multi-limb branches
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 0.88, 12), barkMat);
    trunk.position.set(-0.08, 0.72, 0);
    trunk.rotation.z = 0.12;
    raw.add(trunk);

    const branches: Array<[number, number, number, number, number]> = [
      [-0.36, 1.24, 0.18, 0.55, 0.2],
      [0.34, 1.28, -0.14, -0.58, -0.18],
      [0.06, 1.32, 0.34, -0.12, 0.45],
    ];
    branches.forEach(([bx, by, bz, rz, rx]) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.68, 10), barkMat);
      b.position.set(bx, by, bz);
      b.rotation.set(rx, 0, rz);
      raw.add(b);
    });

    // Layered evergreen Coast live oak crown clusters
    const foliageSpecs: Array<[number, number, number, number, boolean]> = [
      [0.0, 1.76, 0.0, 0.68, false],
      [-0.58, 1.56, 0.2, 0.54, true],
      [0.56, 1.58, -0.16, 0.56, false],
      [0.12, 1.54, 0.52, 0.48, true],
      [-0.22, 1.62, -0.44, 0.5, true],
      [0.36, 1.82, 0.24, 0.44, false],
    ];
    foliageSpecs.forEach(([fx, fy, fz, fr, dark]) => {
      const c = new THREE.Mesh(new THREE.DodecahedronGeometry(fr, 1), dark ? oakLeafDark : oakLeafMid);
      c.scale.set(1.15, 0.74, 1.08);
      c.position.set(fx, fy, fz);
      raw.add(c);
    });

    // River-cobble bioswale & native milkweed / Monarch pollinator accents
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.78 });
    for (let i = 0; i < 8; i++) {
      const a = -0.6 + i * 0.24;
      const cobble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), stoneMat);
      cobble.scale.set(1.2, 0.55, 0.9);
      cobble.position.set(Math.cos(a) * 0.92, 0.36, Math.sin(a) * 0.78 + 0.2);
      raw.add(cobble);
    }

    // Bright orange narrowleaf milkweed blooms & 2 stylized Monarch accents
    for (const [mx, mz] of [[-0.78, 0.56], [-0.52, 0.76], [0.76, 0.48], [0.58, 0.74]]) {
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), milkweedOrange);
      bloom.position.set(mx, 0.44, mz);
      raw.add(bloom);
    }

    handles.root = normalizeModelToStudio(raw, 2.55);
    return handles;
  }

  // --------------------------------------------------------------------------
  // 17. ARCH — LIVING BUILDING CHALLENGE & POROUS DESIGN (DEFAULT FALLBACK TOO)
  // --------------------------------------------------------------------------
  {
    const terrazzoMat = new THREE.MeshStandardMaterial({ color: '#ece7dc', roughness: 0.38 });
    const oakRibMat = new THREE.MeshStandardMaterial({ color: '#cfa274', roughness: 0.48 });
    const birdSafeGlass = new THREE.MeshPhysicalMaterial({
      color: '#dbeafe',
      roughness: 0.08,
      metalness: 0.06,
      transparent: true,
      opacity: 0.48,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    });
    const mullionMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.78, roughness: 0.28 });
    const petalGreen = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#059669',
      emissiveIntensity: 0.28,
      roughness: 0.32,
    });

    // Zero-step honed terrazzo public plaza-to-interior floor slab
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.14, 2.0), terrazzoMat);
    floor.position.y = 0.07;
    raw.add(floor);

    // Warm FSC oak & cork slatted interior ribbon wall
    for (let i = 0; i < 11; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.48, 0.14), oakRibMat);
      slat.position.set(-1.1 + i * 0.22, 0.88, -0.68);
      raw.add(slat);
    }

    // Bird-safe low-iron glass curtain wall with crisp vertical mullions
    const glassWall = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.48), birdSafeGlass);
    glassWall.position.set(0, 0.88, 0.52);
    raw.add(glassWall);

    for (let i = -2; i <= 2; i++) {
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.52, 0.06), mullionMat);
      mul.position.set(i * 0.62, 0.88, 0.52);
      raw.add(mul);
    }

    // Protective acoustic timber roof canopy plate
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.12, 2.1), oakRibMat);
    roof.position.y = 1.66;
    raw.add(roof);

    // Iconic emerald Living Building Materials Petal rosette crest floating cleanly at center
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), petalGreen);
      petal.scale.set(0.65, 1.35, 0.24);
      petal.position.set(Math.cos(a) * 0.22, 0.88 + Math.sin(a) * 0.22, -0.05);
      petal.rotation.z = a - Math.PI * 0.5;
      raw.add(petal);
    }

    handles.root = normalizeModelToStudio(raw, 2.6);
    return handles;
  }
}

// ============================================================================
// REACT STUDIO VIEWPORT COMPONENT
// ============================================================================

export const ArtSculpturePreview3D: React.FC<ArtSculpturePreview3DProps> = ({
  itemId,
  actionSignal,
  autoSpin,
  active = true,
  onSculptureClick,
  onInteractiveStateChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Persistent scene handles across item switches so we keep 1 single WebGL context!
  const sceneRefs = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    pivot: THREE.Group;
    shadowMesh: THREE.Mesh;
    handles: SculptureHandles | null;
  } | null>(null);

  const rotationRef = useRef({
    yaw: 0.4,
    pitch: 0.16,
    targetYaw: 0.4,
    targetPitch: 0.16,
    zoom: 5.05,
    targetZoom: 5.05,
    dragging: false,
  });

  const interactiveRef = useRef({
    rockAngularVel: 0,
    rockAngle: 0.25,
    rockWobble: 0,
    nightMode: false,
    vanishingLocked: false,
    lastReportedVanishing: false,
    lastReportedNight: false,
    autoSpinSpeed: 0.2,
  });

  const propsRef = useRef({
    itemId,
    autoSpin,
    active,
    onSculptureClick,
    onInteractiveStateChange,
  });
  propsRef.current = {
    itemId,
    autoSpin,
    active,
    onSculptureClick,
    onInteractiveStateChange,
  };

  // Trigger a sculpture-specific studio action
  const triggerStudioAction = (type: SculptureActionType) => {
    const id = propsRef.current.itemId;
    const handles = sceneRefs.current?.handles;
    const pose = getHeroPose(id);

    if (type === 'reset') {
      interactiveRef.current.vanishingLocked = false;
      rotationRef.current.targetYaw = pose.yaw;
      rotationRef.current.targetPitch = pose.pitch;
      rotationRef.current.targetZoom = pose.zoom;
      return;
    }

    if (type === 'spin' && id === 'art-rockspinner') {
      interactiveRef.current.rockAngularVel = Math.min(9.5, interactiveRef.current.rockAngularVel + 5.6);
      interactiveRef.current.rockWobble = 0.65;
      return;
    }

    if (type === 'flip' && id === 'art-go' && handles?.goDomeFlip) {
      handles.goDomeFlip.triggerFlip();
      return;
    }

    if (type === 'vanish-toggle' && id === 'art-quantum-meditation') {
      const nextLock = !interactiveRef.current.vanishingLocked;
      interactiveRef.current.vanishingLocked = nextLock;
      if (nextLock) {
        // Align straight-on with the nearest parallel slab vanishing axis (0 or ±PI)
        const cur = rotationRef.current.targetYaw;
        const nearestTurn = Math.round(cur / Math.PI) * Math.PI;
        rotationRef.current.targetYaw = nearestTurn;
        rotationRef.current.targetPitch = 0.02;
        rotationRef.current.targetZoom = 4.75;
      } else {
        rotationRef.current.targetYaw = pose.yaw;
        rotationRef.current.targetPitch = pose.pitch;
        rotationRef.current.targetZoom = pose.zoom;
      }
      return;
    }

    if (type === 'light-toggle') {
      interactiveRef.current.nightMode = !interactiveRef.current.nightMode;
      propsRef.current.onInteractiveStateChange?.({
        vanishingAligned: interactiveRef.current.lastReportedVanishing,
        nightMode: interactiveRef.current.nightMode,
      });
      interactiveRef.current.lastReportedNight = interactiveRef.current.nightMode;
      return;
    }

    if (type === 'inspect-detail') {
      if (id === 'art-curious') {
        rotationRef.current.targetYaw = -0.96;
        rotationRef.current.targetPitch = 0.24;
        rotationRef.current.targetZoom = 3.85;
      } else if (id === 'arch-dragonscale') {
        rotationRef.current.targetYaw = -0.3;
        rotationRef.current.targetPitch = 0.62;
        rotationRef.current.targetZoom = 4.25;
      } else {
        rotationRef.current.targetYaw += 0.95;
        rotationRef.current.targetZoom = Math.max(3.8, pose.zoom - 0.85);
      }
    }
  };

  // Mount ONE persistent Three.js studio WebGLRenderer for the lifetime of the modal
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Neutral museum softbox environment reflections (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 45);
    camera.position.set(0, 0.24, 5.05);

    // Clean 3-point museum studio lighting
    const hemi = new THREE.HemisphereLight('#ffffff', '#d8d5ce', 1.0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fffaf2', 1.75);
    keyLight.position.set(4.8, 6.8, 5.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#dbeafe', 0.95);
    rimLight.position.set(-5.0, 4.2, -4.6);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight('#f8efe2', 0.5);
    fillLight.position.set(0, -3.2, 3.4);
    scene.add(fillLight);

    // Pure soft studio contact shadow disc ONLY (zero floor scenery or pedestal clutter)
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(3.2, 3.2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI * 0.5;
    shadowMesh.position.y = GROUND_Y - 0.02;
    scene.add(shadowMesh);

    const pivot = new THREE.Group();
    scene.add(pivot);

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      pivot,
      shadowMesh,
      handles: null,
    };

    // Pointer drag-rotate + click detection + scroll-zoom
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;
    let dragDist = 0;

    const onPointerDown = (e: PointerEvent) => {
      rotationRef.current.dragging = true;
      downX = e.clientX;
      downY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragDist = 0;
      renderer.domElement.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!rotationRef.current.dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragDist += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;

      // Unlock vanishing camera lock once user drags manually
      if (dragDist > 4) {
        interactiveRef.current.vanishingLocked = false;
      }

      rotationRef.current.targetYaw += dx * 0.0105;
      rotationRef.current.targetPitch = THREE.MathUtils.clamp(
        rotationRef.current.targetPitch + dy * 0.008,
        -0.58,
        0.92,
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasDragging = rotationRef.current.dragging;
      rotationRef.current.dragging = false;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }

      const totalMove = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (wasDragging && totalMove < 6 && dragDist < 8) {
        const curId = propsRef.current.itemId;
        if (curId === 'art-rockspinner') {
          triggerStudioAction('spin');
          propsRef.current.onSculptureClick?.(curId);
        } else if (curId === 'art-go') {
          triggerStudioAction('flip');
          propsRef.current.onSculptureClick?.(curId);
        } else if (curId === 'art-quantum-meditation') {
          triggerStudioAction('vanish-toggle');
          propsRef.current.onSculptureClick?.(curId);
        } else if (curId === 'art-halo' || curId === 'art-the-orb') {
          triggerStudioAction('light-toggle');
          propsRef.current.onSculptureClick?.(curId);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      rotationRef.current.targetZoom = THREE.MathUtils.clamp(
        rotationRef.current.targetZoom + e.deltaY * 0.003,
        3.15,
        8.2,
      );
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const resizeObs = new ResizeObserver(() => {
      const nw = Math.max(1, container.clientWidth);
      const nh = Math.max(1, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObs.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    let elapsed = 0;
    let gradTimer = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!propsRef.current.active) return;

      elapsed += dt;
      const rot = rotationRef.current;
      const inter = interactiveRef.current;
      const handles = sceneRefs.current?.handles;

      if (propsRef.current.autoSpin && !rot.dragging && !inter.vanishingLocked) {
        rot.targetYaw += dt * inter.autoSpinSpeed;
      }

      const smooth = Math.min(1, dt * 8.5);
      rot.yaw = THREE.MathUtils.lerp(rot.yaw, rot.targetYaw, smooth);
      rot.pitch = THREE.MathUtils.lerp(rot.pitch, rot.targetPitch, smooth);
      rot.zoom = THREE.MathUtils.lerp(rot.zoom, rot.targetZoom, smooth);

      pivot.rotation.y = rot.yaw;
      pivot.rotation.x = rot.pitch;
      camera.position.z = rot.zoom;
      camera.position.y = 0.22 + rot.pitch * 0.12;
      camera.lookAt(0, -0.02, 0);

      // Sculpture-specific live physics & ambient effects
      if (handles?.rockBoulderPivot && handles.rockBearingRing) {
        if (inter.rockAngularVel > 0.004) {
          inter.rockAngle += inter.rockAngularVel * dt;
          inter.rockAngularVel *= Math.exp(-dt * 0.62);
          inter.rockWobble *= Math.exp(-dt * 1.4);
          handles.rockBoulderPivot.rotation.y = inter.rockAngle;
          handles.rockBoulderPivot.rotation.z = Math.sin(elapsed * 9) * 0.018 * inter.rockWobble;
          handles.rockBearingRing.rotation.y = inter.rockAngle * 0.5;
        }
      }

      if (handles?.goDomeFlip) {
        handles.goDomeFlip.update(dt);
      }

      if (handles?.orbInnerLight && handles.orbCoreMat) {
        const pulse = 1 + Math.sin(elapsed * 1.8) * 0.12;
        const targetIntensity = (inter.nightMode ? 7.8 : 2.6) * pulse;
        handles.orbInnerLight.intensity = THREE.MathUtils.lerp(handles.orbInnerLight.intensity, targetIntensity, Math.min(1, dt * 5));
        handles.orbCoreMat.emissiveIntensity = THREE.MathUtils.lerp(
          handles.orbCoreMat.emissiveIntensity,
          inter.nightMode ? 2.4 : 0.65,
          Math.min(1, dt * 5),
        );
        handles.orbCoreMat.opacity = THREE.MathUtils.lerp(
          handles.orbCoreMat.opacity,
          inter.nightMode ? 0.52 : 0.16,
          Math.min(1, dt * 5),
        );
        if (handles.orbShellMat) {
          handles.orbShellMat.emissiveIntensity = THREE.MathUtils.lerp(
            handles.orbShellMat.emissiveIntensity,
            inter.nightMode ? 0.28 * pulse : 0.0,
            Math.min(1, dt * 5),
          );
        }
      }

      if (handles?.haloDichroicMat && handles.haloInnerLight && handles.haloLedMat) {
        const targetEmissive = inter.nightMode ? new THREE.Color('#6366f1') : new THREE.Color('#f59e0b');
        const targetLightCol = inter.nightMode ? new THREE.Color('#818cf8') : new THREE.Color('#fbbf24');
        handles.haloDichroicMat.emissive.lerp(targetEmissive, Math.min(1, dt * 5));
        handles.haloDichroicMat.emissiveIntensity = THREE.MathUtils.lerp(
          handles.haloDichroicMat.emissiveIntensity,
          inter.nightMode ? 0.42 + Math.sin(elapsed * 2.1) * 0.08 : 0.14,
          Math.min(1, dt * 5),
        );
        handles.haloInnerLight.color.lerp(targetLightCol, Math.min(1, dt * 5));
        handles.haloInnerLight.intensity = THREE.MathUtils.lerp(
          handles.haloInnerLight.intensity,
          inter.nightMode ? 5.6 : 2.6,
          Math.min(1, dt * 5),
        );
        handles.haloLedMat.color.lerp(targetLightCol, Math.min(1, dt * 5));
      }

      if (handles?.gradientCanvas) {
        gradTimer += dt;
        if (gradTimer >= 0.045) {
          gradTimer = 0;
          drawGradientCanvasFrame(
            handles.gradientCanvas.ctx,
            handles.gradientCanvas.canvas.width,
            handles.gradientCanvas.canvas.height,
            elapsed,
          );
          handles.gradientCanvas.texture.needsUpdate = true;
        }
      }

      if (handles?.animatedPulses) {
        for (const p of handles.animatedPulses) {
          p.mesh.position.y = p.baseY + Math.sin(elapsed * 2.4 + p.phase) * p.amp;
        }
      }

      if (handles?.waterMesh) {
        handles.waterMesh.scale.y = 1 + Math.sin(elapsed * 2.2) * 0.025;
      }

      if (handles?.solarShimmerMats) {
        for (let i = 0; i < handles.solarShimmerMats.length; i++) {
          const m = handles.solarShimmerMats[i];
          m.iridescence = 0.35 + Math.sin(elapsed * 1.4 + i * 0.45) * 0.18;
        }
      }

      // Report live optical vanishing alignment when viewing Quantum Meditation II!
      if (propsRef.current.itemId === 'art-quantum-meditation') {
        const normYaw = Math.abs(normalizeAngleRad(rot.yaw));
        const nearZero = normYaw < 0.14 || Math.abs(normYaw - Math.PI) < 0.14;
        const aligned = nearZero && Math.abs(rot.pitch) < 0.3;
        if (aligned !== inter.lastReportedVanishing) {
          inter.lastReportedVanishing = aligned;
          propsRef.current.onInteractiveStateChange?.({
            vanishingAligned: aligned,
            nightMode: inter.nightMode,
          });
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);

      if (sceneRefs.current?.handles) {
        disposeObjectTree(sceneRefs.current.handles.root);
        sceneRefs.current.handles.textures.forEach((t) => t.dispose());
      }
      disposeObjectTree(scene);
      shadowTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRefs.current = null;
    };
  }, []);

  // Swap the active 3D sculpture cleanly inside the persistent studio scene when itemId changes
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    // Dispose previous sculpture geometry, materials & textures completely
    if (refs.handles) {
      refs.pivot.remove(refs.handles.root);
      disposeObjectTree(refs.handles.root);
      refs.handles.textures.forEach((t) => t.dispose());
      refs.handles = null;
    }

    const nextHandles = buildStudioModel(itemId);
    refs.pivot.add(nextHandles.root);
    refs.handles = nextHandles;

    const pose = getHeroPose(itemId);
    rotationRef.current.yaw = pose.yaw;
    rotationRef.current.pitch = pose.pitch;
    rotationRef.current.targetYaw = pose.yaw;
    rotationRef.current.targetPitch = pose.pitch;
    rotationRef.current.zoom = pose.zoom;
    rotationRef.current.targetZoom = pose.zoom;

    const sRadius = pose.shadowRadius ?? 1.5;
    refs.shadowMesh.scale.set(sRadius / 1.5, sRadius / 1.5, 1);
    refs.shadowMesh.position.y = GROUND_Y + (itemId === 'art-go' ? 0.44 : 0) - 0.02;

    interactiveRef.current.rockAngularVel = itemId === 'art-rockspinner' ? 0.9 : 0;
    interactiveRef.current.rockAngle = 0.25;
    interactiveRef.current.rockWobble = 0;
    interactiveRef.current.nightMode = false;
    interactiveRef.current.vanishingLocked = false;
    interactiveRef.current.lastReportedVanishing = false;
    interactiveRef.current.lastReportedNight = false;
    interactiveRef.current.autoSpinSpeed = pose.autoSpinSpeed;

    propsRef.current.onInteractiveStateChange?.({
      vanishingAligned: false,
      nightMode: false,
    });
  }, [itemId]);

  // Execute imperative commands from parent buttons ("Spin Rockspinner", "Flip Go Discs", etc.)
  useEffect(() => {
    if (!actionSignal) return;
    triggerStudioAction(actionSignal.type);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionSignal?.id]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full cursor-grab select-none active:cursor-grabbing"
      aria-label={`Interactive 3D studio sculpture preview for ${itemId}`}
    />
  );
};
