import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Check,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  ShoppingBag,
  Sparkles,
  Smartphone,
  Watch,
  Headphones,
  Thermometer,
  X,
} from 'lucide-react';
import {
  getStoreProducts,
  type EnrichedProduct,
  type ProductModelKind,
  type ScreenDemoOption,
} from './experienceData';

interface ProductInspector3DProps {
  initialPayloadId?: string;
  onClose: () => void;
  onPlayChime?: (kind?: 'click' | 'open' | 'discover' | 'order') => void;
}

interface DynamicModelHandles {
  root: THREE.Group;
  colorMaterials: THREE.MeshStandardMaterial[];
  accentMaterials: THREE.MeshStandardMaterial[];
  screenTexture: THREE.CanvasTexture | null;
  screenCanvas: HTMLCanvasElement | null;
  screenCtx: CanvasRenderingContext2D | null;
  // Interactive animated sub-parts
  lidPivot?: THREE.Group;
  foldLeftPivot?: THREE.Group;
  foldRightPivot?: THREE.Group;
  dialRing?: THREE.Object3D;
  ancWaves?: THREE.Mesh[];
  merchVariantGroups?: THREE.Group[];
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw, hh);
  shape.moveTo(-hw + cr, -hh);
  shape.lineTo(hw - cr, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  shape.lineTo(hw, hh - cr);
  shape.quadraticCurveTo(hw, hh, hw - cr, hh);
  shape.lineTo(-hw + cr, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  shape.lineTo(-hw, -hh + cr);
  shape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return shape;
}

function createStadiumShape(w: number, h: number): THREE.Shape {
  return createRoundedRectShape(w, h, Math.min(w, h) * 0.49);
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
        std.roughnessMap?.dispose();
        std.bumpMap?.dispose();
        std.normalMap?.dispose();
        std.emissiveMap?.dispose();
        mat.dispose();
      }
    }
  });
}

function drawSimulatedScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: ScreenDemoOption['mode'],
  t: number,
  targetTemp: number,
  colorName: string,
): void {
  ctx.clearRect(0, 0, w, h);

  if (mode === 'camera') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1e3a5f');
    grad.addColorStop(0.5, '#5989b8');
    grad.addColorStop(0.74, '#f0c994');
    grad.addColorStop(1, '#2d3748');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Stylized Gradient Canopy dragonscale silhouette in viewfinder
    ctx.fillStyle = 'rgba(226, 236, 245, 0.85)';
    ctx.beginPath();
    ctx.moveTo(w * 0.08, h * 0.62);
    ctx.quadraticCurveTo(w * 0.34, h * 0.42, w * 0.5, h * 0.49);
    ctx.quadraticCurveTo(w * 0.72, h * 0.39, w * 0.92, h * 0.62);
    ctx.lineTo(w * 0.92, h * 0.68);
    ctx.lineTo(w * 0.08, h * 0.68);
    ctx.closePath();
    ctx.fill();

    // Glowing Orb silhouette
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.67, w * 0.09, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();

    // Camera UI grid
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo((w / 3) * i, h * 0.12);
      ctx.lineTo((w / 3) * i, h * 0.78);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, h * (0.12 + 0.22 * i));
      ctx.lineTo(w, h * (0.12 + 0.22 * i));
      ctx.stroke();
    }

    // Animated Magic Editor focus ring
    const rx = w * (0.52 + Math.sin(t * 0.8) * 0.04);
    const ry = h * (0.56 + Math.cos(t * 0.9) * 0.02);
    ctx.strokeStyle = '#FBBC04';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rx, ry, 28 + Math.sin(t * 3) * 4, 0, Math.PI * 2);
    ctx.stroke();

    // Top bar
    ctx.fillStyle = 'rgba(10, 14, 22, 0.72)';
    ctx.fillRect(0, 0, w, h * 0.11);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MAGIC EDITOR · 5× PRO', w / 2, h * 0.072);

    // Bottom shutter dock
    ctx.fillStyle = 'rgba(10, 14, 22, 0.86)';
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText('0.5×    1×    2×    [5×]    10×', w / 2, h * 0.835);
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.915, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#4285F4';
    ctx.stroke();
    return;
  }

  if (mode === 'gemini') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0b1020');
    bg.addColorStop(0.55, '#131d38');
    bg.addColorStop(1, '#1a1230');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Gemini Live glowing radial orb
    const cx = w / 2;
    const cy = h * 0.4;
    const pulse = 1 + Math.sin(t * 2.8) * 0.1;
    const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.36 * pulse);
    aura.addColorStop(0, 'rgba(138, 180, 248, 0.95)');
    aura.addColorStop(0.45, 'rgba(168, 85, 247, 0.52)');
    aura.addColorStop(0.8, 'rgba(66, 133, 244, 0.16)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.38 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Four-point Gemini star
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(t * 0.9) * 0.12);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    const sr = Math.min(w, h) * 0.12 * pulse;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const na = a + Math.PI / 4;
      ctx.lineTo(Math.cos(a) * sr, Math.sin(a) * sr);
      ctx.quadraticCurveTo(0, 0, Math.cos(na) * sr * 0.28, Math.sin(na) * sr * 0.28);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Animated voice waveform bars
    const barCount = 15;
    for (let i = 0; i < barCount; i++) {
      const u = (i / (barCount - 1)) * 2 - 1;
      const env = Math.cos(u * Math.PI * 0.5);
      const bh = (14 + Math.abs(Math.sin(t * 4.5 + i * 0.7)) * 46) * env;
      const bx = w * 0.16 + (i / (barCount - 1)) * w * 0.68;
      ctx.fillStyle = i % 2 === 0 ? '#60a5fa' : '#c084fc';
      ctx.fillRect(bx - 4, h * 0.66 - bh / 2, 8, bh);
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Gemini Live', w / 2, h * 0.79);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '500 17px system-ui, sans-serif';
    ctx.fillText('“64 smile skylights & 4 MW solar roof”', w / 2, h * 0.855);
    return;
  }

  if (mode === 'fitness') {
    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    const baseR = Math.min(w, h) * 0.39;

    const rings = [
      { r: baseR, color: '#34A853', pct: 0.78 + Math.sin(t * 0.9) * 0.04 },
      { r: baseR - 30, color: '#4285F4', pct: 0.88 + Math.cos(t * 0.7) * 0.03 },
      { r: baseR - 60, color: '#EA4335', pct: 0.65 + Math.sin(t * 1.1) * 0.05 },
    ];
    rings.forEach((ring) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 20;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = ring.color;
      ctx.beginPath();
      ctx.arc(cx, cy, ring.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ring.pct);
      ctx.stroke();
    });

    const bpm = Math.round(72 + Math.sin(t * 2.2) * 3);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('10:09', cx, cy - 6);
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`♥ ${bpm} BPM`, cx, cy + 36);
    ctx.fillStyle = '#4ade80';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('Readiness 92 · 8,420 steps', cx, cy + 72);
    return;
  }

  if (mode === 'climate') {
    const isCool = targetTemp <= 70;
    const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.52);
    bg.addColorStop(0, isCool ? '#0d3b66' : '#7c2d12');
    bg.addColorStop(1, '#08101c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.41;

    // Dial tick marks
    const totalTicks = 48;
    const activeTicks = Math.round(((targetTemp - 58) / 24) * totalTicks);
    for (let i = 0; i < totalTicks; i++) {
      const angle = Math.PI * 0.72 + (i / (totalTicks - 1)) * Math.PI * 1.56;
      const isLit = i <= activeTicks;
      const inner = r - (isLit ? 26 : 18);
      ctx.strokeStyle = isLit ? (isCool ? '#60a5fa' : '#fb923c') : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = isLit ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
      ctx.stroke();
    }

    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isCool ? 'COOLING TO' : 'HEATING TO', cx, cy - 58);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 104px system-ui, sans-serif';
    ctx.fillText(`${targetTemp}°`, cx, cy + 32);

    // Eco Leaf badge
    ctx.fillStyle = '#34A853';
    ctx.beginPath();
    ctx.arc(cx, cy + 84, 18 + Math.sin(t * 2) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('ECO · SOLAR CLEAN GRID', cx, cy + 124);
    return;
  }

  if (mode === 'anc') {
    ctx.fillStyle = '#0d1321';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Silent Seal™ 2.0 ANC', w / 2, h * 0.22);

    // Incoming noise wave (red/orange) vs anti-phase wave (cyan/green)
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(234, 67, 53, 0.72)';
    ctx.beginPath();
    for (let x = 24; x < w - 24; x += 4) {
      const y = h * 0.5 + Math.sin((x / w) * 14 + t * 5) * 42;
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(52, 168, 83, 0.9)';
    ctx.beginPath();
    for (let x = 24; x < w - 24; x += 4) {
      const y = h * 0.5 - Math.sin((x / w) * 14 + t * 5) * 42;
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Cancelled flatline
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, h * 0.5);
    ctx.lineTo(w - 24, h * 0.5);
    ctx.stroke();

    ctx.fillStyle = '#86efac';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('Tensor A1 · 3M adaptations/sec', w / 2, h * 0.8);
    return;
  }

  if (mode === 'hub') {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);

    // Header
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Mountain View · 72°F Sunny', 28, 50);

    // 4 smart tiles
    const tiles = [
      { title: 'Canopy Solar', value: '3.94 MW', sub: 'Generating Clean', bg: '#1e3a5f', accent: '#60a5fa' },
      { title: 'Living Room', value: `${targetTemp}°F Eco`, sub: 'Nest Thermostat', bg: '#14332a', accent: '#34d399' },
      { title: 'Patio Lights', value: 'Warm 65%', sub: 'Golden Hour Scene', bg: '#3b2416', accent: '#fbbf24' },
      { title: 'Air Quality', value: 'AQI 22', sub: 'Excellent · Bay Breeze', bg: '#261e3c', accent: '#c084fc' },
    ];
    tiles.forEach((tile, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = 28 + col * (w / 2 - 22);
      const ty = 74 + row * 126;
      const tw = w / 2 - 36;
      const th = 110;
      ctx.fillStyle = tile.bg;
      ctx.fillRect(tx, ty, tw, th);
      ctx.fillStyle = tile.accent;
      ctx.fillRect(tx, ty, 6, th);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillText(tile.title, tx + 18, ty + 30);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillText(tile.value, tx + 18, ty + 68);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 15px system-ui, sans-serif';
      ctx.fillText(tile.sub, tx + 18, ty + 94);
    });
    return;
  }

  // Merch fabric print canvas
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(32, 33, 36, 0.12)';
  ctx.lineWidth = 6;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // Google 4-color dots
  const dotColors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  dotColors.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(w / 2 - 66 + idx * 44, h * 0.28, 13, 0, Math.PI * 2);
    ctx.fill();
  });

  // Stylized GBike silhouette
  ctx.strokeStyle = '#202124';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(w * 0.36, h * 0.56, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w * 0.64, h * 0.56, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#FBBC04';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h * 0.56);
  ctx.lineTo(w * 0.48, h * 0.44);
  ctx.lineTo(w * 0.62, h * 0.44);
  ctx.lineTo(w * 0.64, h * 0.56);
  ctx.stroke();
  ctx.fillStyle = '#EA4335';
  ctx.fillRect(w * 0.63, h * 0.35, 24, 20);

  ctx.fillStyle = '#202124';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MOUNTAIN VIEW', w / 2, h * 0.77);
  ctx.fillStyle = '#5f6368';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(`2000 N. SHORELINE · ${colorName.toUpperCase()}`, w / 2, h * 0.85);
}

function buildProductModel(kind: ProductModelKind, initialHex: string): DynamicModelHandles {
  const root = new THREE.Group();
  const colorMaterials: THREE.MeshStandardMaterial[] = [];
  const accentMaterials: THREE.MeshStandardMaterial[] = [];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialHex),
    roughness: 0.28,
    metalness: 0.12,
    clearcoat: 0.5,
    clearcoatRoughness: 0.18,
  });
  colorMaterials.push(bodyMat);

  const frameMetalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialHex).lerp(new THREE.Color('#d8dce2'), 0.45),
    roughness: 0.18,
    metalness: 0.88,
  });
  accentMaterials.push(frameMetalMat);

  const darkGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#0e1116',
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
  });

  const lensMat = new THREE.MeshPhysicalMaterial({
    color: '#050811',
    roughness: 0.04,
    metalness: 0.3,
    clearcoat: 1.0,
    reflectivity: 1.0,
  });

  const makeScreenCanvas = (w: number, h: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, tex };
  };

  if (kind === 'pixel-pro') {
    const { canvas, ctx, tex } = makeScreenCanvas(512, 1024);

    // Main extruded rounded phone chassis
    const bodyShape = createRoundedRectShape(1.48, 3.04, 0.24);
    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.15,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 5,
    });
    bodyGeo.center();
    const chassis = new THREE.Mesh(bodyGeo, frameMetalMat);
    root.add(chassis);

    // Matte silk back glass panel
    const backShape = createRoundedRectShape(1.4, 2.94, 0.2);
    const backGeo = new THREE.ExtrudeGeometry(backShape, {
      depth: 0.02,
      bevelEnabled: false,
    });
    backGeo.center();
    const backPanel = new THREE.Mesh(backGeo, bodyMat);
    backPanel.position.z = -0.098;
    root.add(backPanel);

    // Signature Pixel pill / stadium camera visor on rear
    const visorShape = createStadiumShape(1.18, 0.44);
    const visorGeo = new THREE.ExtrudeGeometry(visorShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 4,
    });
    visorGeo.center();
    const visor = new THREE.Mesh(visorGeo, frameMetalMat);
    visor.position.set(0, 0.86, -0.155);
    root.add(visor);

    const visorGlassShape = createStadiumShape(1.06, 0.34);
    const visorGlassGeo = new THREE.ExtrudeGeometry(visorGlassShape, {
      depth: 0.02,
      bevelEnabled: false,
    });
    visorGlassGeo.center();
    const visorGlass = new THREE.Mesh(visorGlassGeo, darkGlassMat);
    visorGlass.position.set(0, 0.86, -0.212);
    root.add(visorGlass);

    // Triple pro lenses + flash + temp sensor
    const lensRingMat = new THREE.MeshStandardMaterial({ color: '#9ca3af', metalness: 0.9, roughness: 0.2 });
    const lensXs = [-0.34, -0.04, 0.25];
    lensXs.forEach((lx, idx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(idx === 2 ? 0.095 : 0.105, 0.014, 12, 24), lensRingMat);
      ring.position.set(lx, 0.86, -0.228);
      root.add(ring);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(idx === 2 ? 0.088 : 0.098, 24), lensMat);
      glass.rotation.y = Math.PI;
      glass.position.set(lx, 0.86, -0.229);
      root.add(glass);
    });
    // Flash LED
    const flash = new THREE.Mesh(
      new THREE.CircleGeometry(0.036, 16),
      new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fde68a', emissiveIntensity: 0.4 }),
    );
    flash.rotation.y = Math.PI;
    flash.position.set(0.45, 0.92, -0.226);
    root.add(flash);

    // Subtle metallic G badge on center rear
    const gRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 12, 28, Math.PI * 1.65), lensRingMat);
    gRing.rotation.z = 0.55;
    gRing.position.set(0, -0.04, -0.114);
    root.add(gRing);

    // Tactile side power & volume rocker
    const powerBtn = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.05), frameMetalMat);
    powerBtn.position.set(0.77, 0.42, 0);
    root.add(powerBtn);
    const volBtn = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.46, 0.05), frameMetalMat);
    volBtn.position.set(0.77, -0.06, 0);
    root.add(volBtn);

    // Front display bezel + active OLED canvas plane
    const bezel = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.94), darkGlassMat);
    bezel.position.z = 0.106;
    root.add(bezel);

    const screenMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.72,
      roughness: 0.12,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.82), screenMat);
    screen.position.z = 0.112;
    root.add(screen);

    return { root, colorMaterials, accentMaterials, screenTexture: tex, screenCanvas: canvas, screenCtx: ctx };
  }

  if (kind === 'pixel-fold') {
    const { canvas, ctx, tex } = makeScreenCanvas(768, 768);

    // Central brushed steel spine
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.74, 20), frameMetalMat);
    root.add(spine);

    const foldLeftPivot = new THREE.Group();
    const foldRightPivot = new THREE.Group();
    root.add(foldLeftPivot, foldRightPivot);

    const halfGeo = new THREE.BoxGeometry(1.32, 2.74, 0.09);
    const leftHalf = new THREE.Mesh(halfGeo, bodyMat);
    leftHalf.position.set(-0.68, 0, 0);
    foldLeftPivot.add(leftHalf);

    const rightHalf = new THREE.Mesh(halfGeo, bodyMat);
    rightHalf.position.set(0.68, 0, 0);
    foldRightPivot.add(rightHalf);

    // Left & right halves of the 8-inch inner Super Actua Flex display
    const screenMatL = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.7,
      roughness: 0.1,
    });
    const uvL = new THREE.PlaneGeometry(1.24, 2.58);
    const posUvL = uvL.attributes.uv;
    for (let i = 0; i < posUvL.count; i++) {
      posUvL.setX(i, posUvL.getX(i) * 0.5);
    }
    const leftScreen = new THREE.Mesh(uvL, screenMatL);
    leftScreen.position.set(-0.66, 0, 0.049);
    foldLeftPivot.add(leftScreen);

    const uvR = new THREE.PlaneGeometry(1.24, 2.58);
    const posUvR = uvR.attributes.uv;
    for (let i = 0; i < posUvR.count; i++) {
      posUvR.setX(i, 0.5 + posUvR.getX(i) * 0.5);
    }
    const rightScreen = new THREE.Mesh(uvR, screenMatL);
    rightScreen.position.set(0.66, 0, 0.049);
    foldRightPivot.add(rightScreen);

    // Rear dual-row camera island on right half back
    const island = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.07), frameMetalMat);
    island.position.set(0.9, 0.92, -0.075);
    foldRightPivot.add(island);
    const camDots: Array<[number, number]> = [
      [0.78, 1.04],
      [1.02, 1.04],
      [0.78, 0.8],
    ];
    camDots.forEach(([cx, cy]) => {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 20), lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(cx, cy, -0.115);
      foldRightPivot.add(lens);
    });

    // Outer cover glass on left half back
    const coverGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 2.56), darkGlassMat);
    coverGlass.rotation.y = Math.PI;
    coverGlass.position.set(-0.68, 0, -0.049);
    foldLeftPivot.add(coverGlass);

    return {
      root,
      colorMaterials,
      accentMaterials,
      screenTexture: tex,
      screenCanvas: canvas,
      screenCtx: ctx,
      foldLeftPivot,
      foldRightPivot,
    };
  }

  if (kind === 'pixel-watch') {
    const { canvas, ctx, tex } = makeScreenCanvas(512, 512);

    // Circular aluminum pebble case
    const caseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.88, 0.34, 48), frameMetalMat);
    caseMesh.rotation.x = Math.PI / 2;
    root.add(caseMesh);

    // Domed 3D Actua glass crystal
    const domeGeo = new THREE.SphereGeometry(0.93, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.36);
    const dome = new THREE.Mesh(
      domeGeo,
      new THREE.MeshPhysicalMaterial({
        color: '#11151d',
        roughness: 0.04,
        metalness: 0.08,
        reflectivity: 0.92,
        transparent: true,
        opacity: 0.65,
        clearcoat: 1.0,
      }),
    );
    dome.rotation.x = Math.PI / 2;
    dome.scale.set(1, 0.38, 1);
    dome.position.z = 0.06;
    root.add(dome);

    // Circular AMOLED display
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.85,
      roughness: 0.15,
    });
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.82, 48), faceMat);
    face.position.z = 0.18;
    root.add(face);

    // Tactile knurled haptic crown
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 24), frameMetalMat);
    crown.rotation.z = Math.PI / 2;
    crown.position.set(0.99, 0.04, 0.0);
    root.add(crown);

    const sideBtn = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.1), frameMetalMat);
    sideBtn.position.set(0.89, 0.44, -0.02);
    sideBtn.rotation.z = -0.45;
    root.add(sideBtn);

    // Curved sculpted fluoroelastomer active watch band (top + bottom loops)
    const bandMat = bodyMat;
    bandMat.roughness = 0.68;
    bandMat.metalness = 0.02;
    bandMat.clearcoat = 0.05;

    const topCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.84, -0.04),
      new THREE.Vector3(0, 1.48, -0.25),
      new THREE.Vector3(0, 1.62, -0.92),
      new THREE.Vector3(0, 1.15, -1.46),
    ]);
    const botCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.84, -0.04),
      new THREE.Vector3(0, -1.48, -0.25),
      new THREE.Vector3(0, -1.62, -0.92),
      new THREE.Vector3(0, -1.15, -1.46),
    ]);

    const bandProfile = new THREE.TubeGeometry(topCurve, 28, 0.26, 12, false);
    bandProfile.scale(1.65, 1, 0.42);
    root.add(new THREE.Mesh(bandProfile, bandMat));

    const botProfile = new THREE.TubeGeometry(botCurve, 28, 0.26, 12, false);
    botProfile.scale(1.65, 1, 0.42);
    root.add(new THREE.Mesh(botProfile, bandMat));

    // Rear heart-rate optical sensor array
    const rearSensor = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 32),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.1, emissive: '#10b981', emissiveIntensity: 0.35 }),
    );
    rearSensor.rotation.y = Math.PI;
    rearSensor.position.z = -0.18;
    root.add(rearSensor);

    return { root, colorMaterials, accentMaterials, screenTexture: tex, screenCanvas: canvas, screenCtx: ctx };
  }

  if (kind === 'pixel-buds') {
    const { canvas, ctx, tex } = makeScreenCanvas(512, 256);

    const caseWhiteMat = new THREE.MeshPhysicalMaterial({
      color: '#f2f1ed',
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.25,
    });
    const innerWellMat = new THREE.MeshStandardMaterial({
      color: '#202328',
      roughness: 0.55,
    });

    // Lower smooth egg/pebble charging case
    const bottomGeo = new THREE.SphereGeometry(1.12, 40, 28, 0, Math.PI * 2, Math.PI * 0.44, Math.PI * 0.56);
    bottomGeo.scale(1.06, 1.28, 0.68);
    const lowerCase = new THREE.Mesh(bottomGeo, caseWhiteMat);
    lowerCase.position.y = -0.12;
    root.add(lowerCase);

    // Dark interior deck of lower case
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 0.08, 36), innerWellMat);
    deck.scale.set(1.02, 1, 0.64);
    deck.position.y = 0.08;
    root.add(deck);

    // Status LED dot on front
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 12, 12),
      new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#22c55e', emissiveIntensity: 1.4 }),
    );
    led.position.set(0, -0.22, 0.75);
    root.add(led);

    // Animated hinged upper lid pivot at back edge
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.14, -0.68);
    root.add(lidPivot);

    const lidGeo = new THREE.SphereGeometry(1.12, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.44);
    lidGeo.scale(1.06, 1.28, 0.68);
    const lidMesh = new THREE.Mesh(lidGeo, caseWhiteMat);
    lidMesh.position.set(0, -0.26, 0.68);
    lidPivot.add(lidMesh);
    lidPivot.rotation.x = -1.35; // Starts open so visitor sees the earbuds inside!

    // Twin sculpted Pixel Buds Pro 2 resting inside magnetic wells
    [-0.44, 0.44].forEach((bx, idx) => {
      const budGroup = new THREE.Group();
      budGroup.position.set(bx, 0.28, 0.05);
      budGroup.rotation.z = idx === 0 ? 0.22 : -0.22;

      const budBody = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 24), bodyMat);
      budBody.scale.set(1.08, 1.0, 0.85);
      budGroup.add(budBody);

      // Matte-gloss touch cap with tiny G detail
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.08, 24), bodyMat);
      cap.position.set(0, 0.19, 0.05);
      budGroup.add(cap);

      // Twist-to-adjust stabilizer wing
      const wing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 10, 20, Math.PI), innerWellMat);
      wing.position.set(idx === 0 ? -0.15 : 0.15, 0.02, -0.05);
      wing.rotation.z = idx === 0 ? 1.2 : -1.2;
      budGroup.add(wing);

      // Silicone ear tip
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 20), innerWellMat);
      tip.position.set(idx === 0 ? 0.14 : -0.14, -0.18, 0.12);
      tip.rotation.z = idx === 0 ? 0.65 : -0.65;
      budGroup.add(tip);

      root.add(budGroup);
    });

    // Floating holographic ANC waveform display badge hovering gently beside case
    const ancWaves: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.38 + i * 0.26, 0.016, 12, 48),
        new THREE.MeshBasicMaterial({
          color: i === 1 ? '#34A853' : '#4285F4',
          transparent: true,
          opacity: 0.38 - i * 0.1,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.24;
      root.add(ring);
      ancWaves.push(ring);
    }

    // Mini status telemetry screen plaque behind/below
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 0.96),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.92,
      }),
    );
    plaque.position.set(0, -1.35, 0.45);
    plaque.rotation.x = -0.35;
    root.add(plaque);

    return {
      root,
      colorMaterials,
      accentMaterials,
      screenTexture: tex,
      screenCanvas: canvas,
      screenCtx: ctx,
      lidPivot,
      ancWaves,
    };
  }

  if (kind === 'nest-thermostat') {
    const { canvas, ctx, tex } = makeScreenCanvas(512, 512);

    // Metallic beveled outer rotating dial ring
    const dialMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialHex),
      metalness: 0.92,
      roughness: 0.16,
    });
    colorMaterials.length = 0;
    colorMaterials.push(dialMat);

    const dialGroup = new THREE.Group();
    const outerRing = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.24, 0.56, 64), dialMat);
    outerRing.rotation.x = Math.PI / 2;
    dialGroup.add(outerRing);

    const bevelTrim = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.07, 16, 64), dialMat);
    bevelTrim.position.z = 0.26;
    dialGroup.add(bevelTrim);
    root.add(dialGroup);

    // Rear wall mount plate
    const backplate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.04, 0.22, 48),
      new THREE.MeshStandardMaterial({ color: '#1f2329', roughness: 0.55 }),
    );
    backplate.rotation.x = Math.PI / 2;
    backplate.position.z = -0.34;
    root.add(backplate);

    // Dynamic Farsight circular screen
    const screenMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.85,
      roughness: 0.12,
    });
    const face = new THREE.Mesh(new THREE.CircleGeometry(1.18, 64), screenMat);
    face.position.z = 0.295;
    root.add(face);

    // Subtle domed crystal cover
    const domeGeo = new THREE.SphereGeometry(1.24, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.28);
    const dome = new THREE.Mesh(
      domeGeo,
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.03,
        reflectivity: 0.92,
        transparent: true,
        opacity: 0.35,
        clearcoat: 1.0,
      }),
    );
    dome.rotation.x = Math.PI / 2;
    dome.scale.set(1, 0.32, 1);
    dome.position.z = 0.16;
    root.add(dome);

    return {
      root,
      colorMaterials,
      accentMaterials,
      screenTexture: tex,
      screenCanvas: canvas,
      screenCtx: ctx,
      dialRing: dialGroup,
    };
  }

  if (kind === 'nest-hub') {
    const { canvas, ctx, tex } = makeScreenCanvas(768, 480);

    const fabricMat = bodyMat;
    fabricMat.roughness = 0.86;
    fabricMat.metalness = 0.0;
    fabricMat.clearcoat = 0.0;

    // Fabric-wrapped acoustic base
    const baseShape = createStadiumShape(2.2, 0.88);
    const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.76,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 4,
    });
    baseGeo.center();
    const speakerBase = new THREE.Mesh(baseGeo, fabricMat);
    speakerBase.rotation.x = Math.PI / 2;
    speakerBase.position.set(0, -0.58, -0.35);
    root.add(speakerBase);

    // Floating angled 10" HD smart display
    const screenPivot = new THREE.Group();
    screenPivot.position.set(0, 0.28, 0.22);
    screenPivot.rotation.x = -0.22;
    root.add(screenPivot);

    const frameShape = createRoundedRectShape(2.96, 1.96, 0.14);
    const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    frameGeo.center();
    const frame = new THREE.Mesh(frameGeo, fabricMat);
    screenPivot.add(frame);

    const bezel = new THREE.Mesh(new THREE.PlaneGeometry(2.84, 1.84), darkGlassMat);
    bezel.position.z = 0.056;
    screenPivot.add(bezel);

    const display = new THREE.Mesh(
      new THREE.PlaneGeometry(2.68, 1.66),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.75,
        roughness: 0.14,
      }),
    );
    display.position.z = 0.062;
    screenPivot.add(display);

    // Centered top Nest Cam lens
    const cam = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), lensMat);
    cam.position.set(0, 0.87, 0.064);
    screenPivot.add(cam);

    return { root, colorMaterials, accentMaterials, screenTexture: tex, screenCanvas: canvas, screenCtx: ctx };
  }

  // mv-merch: Switchable Tote Bag / Shoreline Hoodie / Stan Dino Ceramic Mug
  const { canvas, ctx, tex } = makeScreenCanvas(512, 512);
  const fabricMat = bodyMat;
  fabricMat.roughness = 0.85;
  fabricMat.metalness = 0.02;
  fabricMat.clearcoat = 0.0;

  // Variant 0: Google Campus Bike Canvas Tote
  const toteGroup = new THREE.Group();
  const toteBody = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.25, 0.56), fabricMat);
  toteBody.position.y = -0.22;
  toteGroup.add(toteBody);

  const printPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 1.62),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }),
  );
  printPatch.position.set(0, -0.18, 0.286);
  toteGroup.add(printPatch);

  // Twin curved colorful canvas handles
  [-0.22, 0.22].forEach((sz, idx) => {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.54, 0.85, sz),
      new THREE.Vector3(-0.46, 1.56, sz),
      new THREE.Vector3(0, 1.72, sz),
      new THREE.Vector3(0.46, 1.56, sz),
      new THREE.Vector3(0.54, 0.85, sz),
    ]);
    const strap = new THREE.Mesh(
      new THREE.TubeGeometry(strapCurve, 24, 0.055, 8, false),
      new THREE.MeshStandardMaterial({
        color: idx === 0 ? '#4285F4' : '#34A853',
        roughness: 0.82,
      }),
    );
    toteGroup.add(strap);
  });

  // Variant 1: Heavyweight "2000 N. Shoreline" Hoodie
  const hoodieGroup = new THREE.Group();
  hoodieGroup.visible = false;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.1, 0.62), fabricMat);
  torso.position.y = -0.15;
  hoodieGroup.add(torso);
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.55, 0.1), fabricMat);
  pocket.position.set(0, -0.62, 0.34);
  hoodieGroup.add(pocket);
  [-1.08, 1.08].forEach((sx) => {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 1.65, 16), fabricMat);
    sleeve.position.set(sx, -0.18, 0);
    sleeve.rotation.z = sx < 0 ? 0.24 : -0.24;
    hoodieGroup.add(sleeve);
  });
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), fabricMat);
  hood.scale.set(1.1, 0.9, 1.0);
  hood.position.set(0, 1.08, -0.14);
  hoodieGroup.add(hood);
  const chestGraphic = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 1.12),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }),
  );
  chestGraphic.position.set(0, 0.2, 0.32);
  hoodieGroup.add(chestGraphic);

  // Variant 2: Stan T-Rex Ceramic Mural Mug
  const mugGroup = new THREE.Group();
  mugGroup.visible = false;
  const mugMat = new THREE.MeshPhysicalMaterial({
    color: '#faf8f4',
    roughness: 0.16,
    clearcoat: 0.85,
  });
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.8, 1.85, 40), mugMat);
  mugGroup.add(mugBody);
  const mugRim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.05, 12, 40), bodyMat);
  mugRim.rotation.x = Math.PI / 2;
  mugRim.position.y = 0.91;
  mugGroup.add(mugRim);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.09, 14, 28, Math.PI), bodyMat);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.82, 0.05, 0);
  mugGroup.add(handle);
  const wrap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.848, 0.808, 1.38, 40, 1, true, -Math.PI * 0.45, Math.PI * 0.9),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.2 }),
  );
  mugGroup.add(wrap);

  root.add(toteGroup, hoodieGroup, mugGroup);

  return {
    root,
    colorMaterials,
    accentMaterials,
    screenTexture: tex,
    screenCanvas: canvas,
    screenCtx: ctx,
    merchVariantGroups: [toteGroup, hoodieGroup, mugGroup],
  };
}

/** Default studio camera distance per model (~18% pulled back for clean margins above/below). */
function defaultZoomFor(kind: ProductModelKind): number {
  if (kind === 'nest-hub' || kind === 'pixel-fold') return 6.6;
  if (kind === 'pixel-pro' || kind === 'pixel-watch' || kind === 'mv-merch') return 6.0;
  return 5.8;
}

function resolveInitialProduct(products: EnrichedProduct[], payloadId?: string): EnrichedProduct {
  if (!payloadId) return products[0];
  const q = payloadId.toLowerCase().trim();
  // Exact ID match
  const exact = products.find((p) => p.id.toLowerCase() === q);
  if (exact) return exact;
  // Category exact match
  const byCat = products.find((p) => p.category.toLowerCase() === q);
  if (byCat) return byCat;
  // Fuzzy substring match
  const fuzzy = products.find(
    (p) =>
      p.id.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      q.includes(p.category.toLowerCase()),
  );
  return fuzzy ?? products[0];
}

export const ProductInspector3D: React.FC<ProductInspector3DProps> = ({
  initialPayloadId,
  onClose,
  onPlayChime,
}) => {
  const products = useMemo(() => getStoreProducts(), []);
  const [selectedProduct, setSelectedProduct] = useState<EnrichedProduct>(() =>
    resolveInitialProduct(products, initialPayloadId),
  );
  const [colorIdx, setColorIdx] = useState(0);
  const [demoIdx, setDemoIdx] = useState(0);
  const [autoSpin, setAutoSpin] = useState(true);
  const [budsOpen, setBudsOpen] = useState(true);
  const [foldOpen, setFoldOpen] = useState(true);
  const [thermostatTemp, setThermostatTemp] = useState(70);
  const [merchVariant, setMerchVariant] = useState(
    () => resolveInitialProduct(products, initialPayloadId).defaultMerchVariant ?? 0,
  );

  // Re-sync when initialPayloadId changes
  useEffect(() => {
    if (initialPayloadId) {
      const next = resolveInitialProduct(products, initialPayloadId);
      setSelectedProduct(next);
      setColorIdx(0);
      setDemoIdx(0);
      if (next.defaultMerchVariant !== undefined) {
        setMerchVariant(next.defaultMerchVariant);
      }
    }
  }, [initialPayloadId, products]);

  const activeColor = selectedProduct.colorways[colorIdx] ?? selectedProduct.colorways[0];
  const activeDemo = selectedProduct.demos[demoIdx] ?? selectedProduct.demos[0];

  // Live refs read by Three.js RAF without rebuilding WebGLRenderer
  const stateRef = useRef({
    autoSpin,
    budsOpen,
    foldOpen,
    thermostatTemp,
    merchVariant,
    demoMode: activeDemo.mode,
    colorName: activeColor?.name ?? 'Porcelain',
    colorHex: activeColor?.hex ?? '#EFECE6',
  });
  stateRef.current = {
    autoSpin,
    budsOpen,
    foldOpen,
    thermostatTemp,
    merchVariant,
    demoMode: activeDemo.mode,
    colorName: activeColor?.name ?? 'Porcelain',
    colorHex: activeColor?.hex ?? '#EFECE6',
  };

  const mountRef = useRef<HTMLDivElement | null>(null);
  const modelRef = useRef<DynamicModelHandles | null>(null);
  const rotationRef = useRef({ yaw: -0.35, pitch: 0.14, targetYaw: -0.35, targetPitch: 0.14, zoom: 5.8, targetZoom: 5.8 });

  // Live PBR color update without rebuilding geometry
  useEffect(() => {
    const handles = modelRef.current;
    if (!handles || !activeColor) return;
    const base = new THREE.Color(activeColor.hex);
    handles.colorMaterials.forEach((m) => {
      m.color.copy(base);
    });
    const frameTint = base.clone().lerp(new THREE.Color('#d8dce2'), 0.45);
    handles.accentMaterials.forEach((m) => {
      m.color.copy(frameTint);
    });
  }, [activeColor]);

  // Mount dedicated Three.js WebGLRenderer & rebuild model when product changes
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 40);
    camera.position.set(0, 0.25, rotationRef.current.zoom);

    // 3-point product studio lighting
    const hemi = new THREE.HemisphereLight('#f8fafc', '#cbd5e1', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fffaf2', 1.65);
    keyLight.position.set(4.5, 5.5, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#93c5fd', 1.05);
    rimLight.position.set(-4.5, 3.0, -4.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight('#fde68a', 0.45);
    fillLight.position.set(0, -3.5, 3.0);
    scene.add(fillLight);

    // Subtle oak-and-stone turntable studio disc
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 1.96, 0.08, 64),
      new THREE.MeshStandardMaterial({
        color: '#dfd6c8',
        roughness: 0.48,
        metalness: 0.05,
        transparent: true,
        opacity: 0.48,
      }),
    );
    pedestal.position.y = -1.86;
    scene.add(pedestal);

    const pivot = new THREE.Group();
    scene.add(pivot);

    const handles = buildProductModel(selectedProduct.modelKind, stateRef.current.colorHex);
    pivot.add(handles.root);
    modelRef.current = handles;

    // Reset gentle starting pose for each product
    rotationRef.current = {
      yaw: selectedProduct.modelKind === 'pixel-pro' ? -0.42 : -0.32,
      pitch: 0.15,
      targetYaw: selectedProduct.modelKind === 'pixel-pro' ? -0.42 : -0.32,
      targetPitch: 0.15,
      zoom: defaultZoomFor(selectedProduct.modelKind),
      targetZoom: defaultZoomFor(selectedProduct.modelKind),
    };

    // Pointer drag-rotate & wheel zoom
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rotationRef.current.targetYaw += dx * 0.011;
      rotationRef.current.targetPitch = THREE.MathUtils.clamp(
        rotationRef.current.targetPitch + dy * 0.0085,
        -0.85,
        0.95,
      );
    };
    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      rotationRef.current.targetZoom = THREE.MathUtils.clamp(
        rotationRef.current.targetZoom + e.deltaY * 0.0032,
        3.2,
        9.5,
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
    let screenTimer = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      const s = stateRef.current;
      if (s.autoSpin && !dragging) {
        rotationRef.current.targetYaw += dt * 0.42;
      }

      rotationRef.current.yaw = THREE.MathUtils.lerp(rotationRef.current.yaw, rotationRef.current.targetYaw, Math.min(1, dt * 10));
      rotationRef.current.pitch = THREE.MathUtils.lerp(rotationRef.current.pitch, rotationRef.current.targetPitch, Math.min(1, dt * 10));
      rotationRef.current.zoom = THREE.MathUtils.lerp(rotationRef.current.zoom, rotationRef.current.targetZoom, Math.min(1, dt * 10));

      pivot.rotation.y = rotationRef.current.yaw;
      pivot.rotation.x = rotationRef.current.pitch;
      pivot.position.y = Math.sin(elapsed * 1.6) * 0.055;
      camera.position.z = rotationRef.current.zoom;
      camera.lookAt(0, 0, 0);

      // Interactive articulated product states
      if (handles.lidPivot) {
        const targetLid = s.budsOpen ? -1.42 : 0.0;
        handles.lidPivot.rotation.x = THREE.MathUtils.lerp(handles.lidPivot.rotation.x, targetLid, Math.min(1, dt * 7));
      }
      if (handles.foldLeftPivot && handles.foldRightPivot) {
        const targetAngle = s.foldOpen ? 0.1 : 1.44;
        handles.foldLeftPivot.rotation.y = THREE.MathUtils.lerp(handles.foldLeftPivot.rotation.y, targetAngle, Math.min(1, dt * 6));
        handles.foldRightPivot.rotation.y = THREE.MathUtils.lerp(handles.foldRightPivot.rotation.y, -targetAngle, Math.min(1, dt * 6));
      }
      if (handles.dialRing) {
        const targetDial = (s.thermostatTemp - 70) * 0.14;
        handles.dialRing.rotation.z = THREE.MathUtils.lerp(handles.dialRing.rotation.z, -targetDial, Math.min(1, dt * 8));
      }
      if (handles.ancWaves) {
        const showAnc = s.demoMode === 'anc';
        handles.ancWaves.forEach((ring, i) => {
          ring.visible = showAnc;
          if (showAnc) {
            const pulse = 1 + Math.sin(elapsed * 3.5 - i * 1.1) * 0.08;
            ring.scale.set(pulse, pulse, 1);
          }
        });
      }
      if (handles.merchVariantGroups) {
        handles.merchVariantGroups.forEach((grp, idx) => {
          grp.visible = idx === s.merchVariant;
        });
      }

      // Redraw live dynamic screen texture (~20 Hz)
      screenTimer += dt;
      if (handles.screenCtx && handles.screenCanvas && handles.screenTexture && screenTimer >= 0.05) {
        screenTimer = 0;
        drawSimulatedScreen(
          handles.screenCtx,
          handles.screenCanvas.width,
          handles.screenCanvas.height,
          s.demoMode,
          elapsed,
          s.thermostatTemp,
          s.colorName,
        );
        handles.screenTexture.needsUpdate = true;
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

      disposeObjectTree(scene);
      handles.screenTexture?.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      modelRef.current = null;
    };
  }, [selectedProduct.id, selectedProduct.modelKind]);

  const handleSelectProduct = (prod: EnrichedProduct) => {
    setSelectedProduct(prod);
    setColorIdx(0);
    setDemoIdx(0);
    if (prod.defaultMerchVariant !== undefined) {
      setMerchVariant(prod.defaultMerchVariant);
    }
    onPlayChime?.('click');
  };

  const handleResetView = () => {
    rotationRef.current.targetYaw = -0.35;
    rotationRef.current.targetPitch = 0.15;
    rotationRef.current.targetZoom = defaultZoomFor(selectedProduct.modelKind);
  };

  const categoryIcon = (cat: EnrichedProduct['category']) => {
    switch (cat) {
      case 'pixel':
        return <Smartphone className="h-4 w-4" />;
      case 'watch':
        return <Watch className="h-4 w-4" />;
      case 'buds':
        return <Headphones className="h-4 w-4" />;
      case 'nest':
        return <Thermometer className="h-4 w-4" />;
      case 'merch':
        return <ShoppingBag className="h-4 w-4" />;
    }
  };

  return (
    <div className="flex h-[min(88vh,760px)] w-[min(96vw,1180px)] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0f151f]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#4285F4]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#EA4335]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FBBC04]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#34A853]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-semibold tracking-tight text-white">
                Google Store Mountain View — 3D Hardware Inspector
              </h2>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                Interactive 360° Studio
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Drag to rotate 360° · Scroll to zoom · Switch official colorways & live screen demos
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20"
          aria-label="Close Product Inspector"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main 3-Column Body */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[240px_1fr_340px]">
        {/* Left Sidebar — Product Catalog */}
        <div className="flex gap-2 overflow-x-auto border-b border-white/10 bg-black/20 p-3 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <div className="hidden px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 lg:block">
            Google Hardware & Merch
          </div>
          {products.map((prod) => {
            const active = prod.id === selectedProduct.id;
            return (
              <button
                key={prod.id}
                type="button"
                onClick={() => handleSelectProduct(prod)}
                className={`flex shrink-0 items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition lg:w-full ${
                  active
                    ? 'border-[#4285F4]/60 bg-[#4285F4]/20 text-white shadow-sm'
                    : 'border-transparent bg-white/[0.03] text-slate-300 hover:border-white/10 hover:bg-white/[0.07]'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    active ? 'bg-[#4285F4] text-white' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {categoryIcon(prod.category)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{prod.name}</div>
                  <div className="text-[11px] text-slate-400">{prod.price}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Center — Live Three.js 3D Viewport */}
        <div className="relative flex min-h-[300px] flex-col bg-gradient-to-b from-[#162030] via-[#101826] to-[#0b1019]">
          <div
            ref={mountRef}
            className="h-full w-full flex-1 cursor-grab active:cursor-grabbing"
          />

          {/* Top Floating Viewport Controls */}
          <div className="pointer-events-none absolute inset-x-4 top-4 flex items-start justify-between gap-2">
            <div className="pointer-events-auto rounded-2xl border border-white/10 bg-black/45 px-3.5 py-2 backdrop-blur-md">
              <div className="text-[11px] font-medium uppercase tracking-wider text-blue-300">
                Active Finish
              </div>
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <span
                  className="h-3 w-3 rounded-full border border-white/40"
                  style={{ backgroundColor: activeColor?.hex ?? '#EFECE6' }}
                />
                {activeColor?.name ?? 'Porcelain'}
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoSpin((v) => !v)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition ${
                  autoSpin
                    ? 'border-blue-400/50 bg-blue-500/20 text-blue-200'
                    : 'border-white/15 bg-black/45 text-slate-300 hover:bg-white/10'
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" />
                {autoSpin ? 'Auto-Spin On' : 'Auto-Spin Off'}
              </button>
              <button
                type="button"
                onClick={handleResetView}
                className="flex items-center gap-1 rounded-xl border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-slate-300 backdrop-blur-md transition hover:bg-white/15"
                title="Reset camera angle"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          {/* Bottom Interactive Hardware Controls */}
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
            {/* Hardware-specific interactive controls */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              {selectedProduct.modelKind === 'pixel-buds' && (
                <button
                  type="button"
                  onClick={() => {
                    setBudsOpen((v) => !v);
                    onPlayChime?.('click');
                  }}
                  className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 backdrop-blur-md transition hover:bg-emerald-500/30"
                >
                  {budsOpen ? 'Close Charging Case' : 'Open Charging Case'}
                </button>
              )}

              {selectedProduct.modelKind === 'pixel-fold' && (
                <button
                  type="button"
                  onClick={() => {
                    setFoldOpen((v) => !v);
                    onPlayChime?.('click');
                  }}
                  className="rounded-xl border border-blue-400/40 bg-blue-500/20 px-3 py-1.5 text-xs font-semibold text-blue-200 backdrop-blur-md transition hover:bg-blue-500/30"
                >
                  {foldOpen ? 'Fold Device' : 'Unfold 8" Flex Display'}
                </button>
              )}

              {(selectedProduct.modelKind === 'nest-thermostat' ||
                selectedProduct.modelKind === 'nest-hub') && (
                <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/55 px-2.5 py-1.5 backdrop-blur-md">
                  <span className="text-[11px] text-slate-300">Twist Dial</span>
                  <button
                    type="button"
                    onClick={() => setThermostatTemp((t) => Math.max(60, t - 1))}
                    className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="min-w-[36px] text-center text-xs font-bold text-amber-300">
                    {thermostatTemp}°F
                  </span>
                  <button
                    type="button"
                    onClick={() => setThermostatTemp((t) => Math.min(80, t + 1))}
                    className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              )}

              {selectedProduct.modelKind === 'mv-merch' && (
                <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-black/55 p-1 backdrop-blur-md">
                  {['Campus Bike Tote', 'Shoreline Hoodie', 'Stan T-Rex Mug'].map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setMerchVariant(idx)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                        merchVariant === idx
                          ? 'bg-white text-slate-900'
                          : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Simulated Screen Demo Selector */}
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/55 p-1 backdrop-blur-md">
              <Sparkles className="ml-1.5 h-3.5 w-3.5 text-amber-300" />
              {selectedProduct.demos.map((demo, idx) => (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => {
                    setDemoIdx(idx);
                    onPlayChime?.('click');
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                    demoIdx === idx
                      ? 'bg-[#4285F4] text-white'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Panel — Colorways, Specs & Explore CTA */}
        <div className="flex min-h-0 flex-col border-t border-white/10 bg-[#121926] lg:border-l lg:border-t-0">
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-semibold text-white">
                  {selectedProduct.name}
                </h3>
                <span className="text-base font-semibold text-emerald-300">
                  {selectedProduct.price}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-blue-300">{selectedProduct.tagline}</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {selectedProduct.description}
              </p>
            </div>

            {/* Colorway Picker */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Official Colorways
                </span>
                <span className="text-xs font-medium text-white">{activeColor?.name}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedProduct.colorways.map((cw, idx) => {
                  const selected = idx === colorIdx;
                  return (
                    <button
                      key={cw.name}
                      type="button"
                      onClick={() => {
                        setColorIdx(idx);
                        onPlayChime?.('click');
                      }}
                      title={cw.name}
                      className={`group flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs transition ${
                        selected
                          ? 'border-blue-400 bg-blue-500/20 text-white'
                          : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="flex h-4 w-4 items-center justify-center rounded-full border border-white/40 shadow-inner"
                        style={{ backgroundColor: cw.hex }}
                      >
                        {selected && <Check className="h-2.5 w-2.5 text-white drop-shadow" />}
                      </span>
                      <span className="max-w-[110px] truncate">{cw.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Screen Demo Banner */}
            <div className="rounded-2xl border border-blue-400/25 bg-blue-500/10 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-300">
                <Sparkles className="h-3.5 w-3.5" />
                Live Simulated Screen Demo
              </div>
              <div className="mt-1 text-sm font-medium text-white">{activeDemo.label}</div>
              <div className="text-xs text-slate-300">{activeDemo.subtitle}</div>
            </div>

            {/* Authentic Specifications */}
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Key Specifications
              </div>
              <div className="space-y-2">
                {selectedProduct.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {spec.label}
                    </div>
                    <div className="mt-0.5 text-xs leading-snug text-slate-100">{spec.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer Action */}
          <div className="border-t border-white/10 bg-black/25 p-4">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-2xl bg-[#4285F4] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-500"
            >
              Explore in Store
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
