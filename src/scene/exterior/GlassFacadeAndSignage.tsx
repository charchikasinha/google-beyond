import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ENTRANCE_DOORS, PODIUM_ELEVATION } from '../../config/worldLayout';
import {
  createBrushedAluminumMaterial,
  createConcreteMaterial,
  createGlassFacadeMaterial,
  createOakWoodMaterial,
} from '../../materials/materials';

interface WallSegmentProps {
  axis: 'x' | 'z';
  start: number;
  end: number;
  fixedCoord: number;
  height?: number;
  glassMat: THREE.Material;
  mullionMat: THREE.Material;
}

const CurtainWallSegment: React.FC<WallSegmentProps> = ({
  axis,
  start,
  end,
  fixedCoord,
  height = 6.8,
  glassMat,
  mullionMat,
}) => {
  const length = Math.abs(end - start);
  const mid = (start + end) / 2;
  const bayCount = Math.max(1, Math.round(length / 2.6));
  const bayStep = length / bayCount;

  const position: [number, number, number] =
    axis === 'x'
      ? [mid, height / 2, fixedCoord]
      : [fixedCoord, height / 2, mid];

  const rotationY = axis === 'x' ? 0 : Math.PI / 2;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh material={glassMat}>
        <boxGeometry args={[length, height, 0.06]} />
      </mesh>
      <mesh position={[0, -height / 2 + 0.08, 0]} material={mullionMat} castShadow>
        <boxGeometry args={[length + 0.08, 0.16, 0.2]} />
      </mesh>
      <mesh position={[0, height / 2 - 0.1, 0]} material={mullionMat} castShadow>
        <boxGeometry args={[length + 0.08, 0.2, 0.22]} />
      </mesh>
      {/* Transom bar at 3.4 m above podium */}
      <mesh position={[0, -height / 2 + 3.4, 0]} material={mullionMat}>
        <boxGeometry args={[length, 0.12, 0.16]} />
      </mesh>
      {Array.from({ length: bayCount + 1 }).map((_, idx) => {
        const offset = -length / 2 + idx * bayStep;
        return (
          <mesh key={idx} position={[offset, 0, 0]} material={mullionMat} castShadow>
            <boxGeometry args={[0.09, height, 0.18]} />
          </mesh>
        );
      })}
    </group>
  );
};

interface OpenGlassPortalProps {
  axis: 'x' | 'z';
  start: number;
  end: number;
  fixedCoord: number;
  clearHeight?: number;
  topHeight?: number;
  glassMat: THREE.Material;
  mullionMat: THREE.Material;
}

const OpenGlassPortal: React.FC<OpenGlassPortalProps> = ({
  axis,
  start,
  end,
  fixedCoord,
  clearHeight = 3.4,
  topHeight = 6.8,
  glassMat,
  mullionMat,
}) => {
  const length = Math.abs(end - start);
  const mid = (start + end) / 2;
  const transomH = topHeight - clearHeight;
  const pos: [number, number, number] =
    axis === 'x' ? [mid, 0, fixedCoord] : [fixedCoord, 0, mid];
  const rotY = axis === 'x' ? 0 : Math.PI / 2;

  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0, clearHeight + transomH / 2, 0]} material={glassMat}>
        <boxGeometry args={[length, transomH, 0.06]} />
      </mesh>
      <mesh position={[0, clearHeight, 0]} material={mullionMat} castShadow>
        <boxGeometry args={[length + 0.16, 0.2, 0.26]} />
      </mesh>
      <mesh position={[0, topHeight - 0.1, 0]} material={mullionMat}>
        <boxGeometry args={[length + 0.16, 0.2, 0.22]} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (length / 2), 0, 0]}>
          <mesh position={[0, topHeight / 2, 0]} material={mullionMat} castShadow>
            <boxGeometry args={[0.15, topHeight, 0.26]} />
          </mesh>
          {/* Open sliding glass door leaf tucked cleanly outside the portal */}
          <mesh position={[side * 0.75, clearHeight / 2, 0.14]} material={glassMat}>
            <boxGeometry args={[1.3, clearHeight - 0.12, 0.05]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

function createStorefrontSignTexture(
  title: string,
  subtitle: string,
  accentColor: string,
  showGoogleDots = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 240;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#202124';
  ctx.fillRect(0, 0, 1024, 240);

  // Subtle architectural trim
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 1004, 220);

  if (showGoogleDots) {
    const colors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
    colors.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(44 + i * 234, 22, 224, 8);
    });
  } else {
    ctx.fillStyle = accentColor;
    ctx.fillRect(44, 22, 936, 8);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 66px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 512, 114);

  ctx.fillStyle = '#bdc1c6';
  ctx.font = '500 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(subtitle, 512, 184);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createMonumentTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f7f5f0';
  ctx.fillRect(0, 0, 1024, 320);

  ctx.strokeStyle = 'rgba(60,64,67,0.15)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 1000, 296);

  const colors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  colors.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(44 + i * 234, 28, 224, 10);
  });

  ctx.fillStyle = '#202124';
  ctx.font = '600 62px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Google Visitor Experience', 512, 138);

  ctx.fillStyle = '#5f6368';
  ctx.font = '500 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('GRADIENT CANOPY  ·  2000 N. SHORELINE BLVD', 512, 212);

  ctx.fillStyle = '#5f6368';
  ctx.font = '400 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('STORE  ·  POP-UP SHOP  ·  THE HUDDLE  ·  CAFÉ  ·  THE PLAZA', 512, 264);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createWayfindingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#26292e';
  ctx.fillRect(0, 0, 512, 768);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('Gradient Canopy', 42, 72);

  const colors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  colors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(42 + i * 105, 94, 98, 6);
  });

  const rows: { label: string; dir: string; dot: string }[] = [
    { label: 'Google Store', dir: '↑ West Stairs / Ramp', dot: '#EA4335' },
    { label: 'Pop-Up Shop', dir: '↑ Central Stairs (West)', dot: '#FBBC04' },
    { label: 'The Huddle', dir: '↑ Central Stairs (East)', dot: '#4285F4' },
    { label: 'Café @ Mountain View', dir: '↑ East Stairs / Patio', dot: '#34A853' },
    { label: 'The Orb & Art Plaza', dir: '↓ Across Joaquin Rd', dot: '#4285F4' },
    { label: 'Halo Knoll & Park', dir: '↘ Southeast Meadow', dot: '#34A853' },
  ];

  rows.forEach((row, idx) => {
    const y = 178 + idx * 92;
    ctx.fillStyle = row.dot;
    ctx.beginPath();
    ctx.arc(54, y - 6, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8f9fa';
    ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(row.label, 80, y);

    ctx.fillStyle = '#9aa0a6';
    ctx.font = '400 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(row.dir, 80, y + 30);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(42, y + 50, 428, 2);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export const GlassFacadeAndSignage: React.FC = () => {
  const glassMat = useMemo(() => createGlassFacadeMaterial(0.24), []);
  const aluminumMat = useMemo(() => createBrushedAluminumMaterial(2, 1), []);
  const concreteMat = useMemo(() => createConcreteMaterial(2, 1), []);
  const oakMat = useMemo(() => createOakWoodMaterial(2, 1), []);

  const mullionMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#34373B',
        roughness: 0.38,
        metalness: 0.75,
      }),
    []
  );

  const storeSignTex = useMemo(
    () => createStorefrontSignTexture('Google Store', 'PIXEL · NEST · FITBIT · MERCH', '#EA4335', true),
    []
  );
  const popupSignTex = useMemo(
    () => createStorefrontSignTexture('Pop-Up Shop', 'MOMENT BY SAN JOSÉ MADE', '#FBBC04', false),
    []
  );
  const huddleSignTex = useMemo(
    () => createStorefrontSignTexture('The Huddle', 'COMMUNITY & EVENTS', '#4285F4', false),
    []
  );
  const cafeSignTex = useMemo(
    () => createStorefrontSignTexture('Café @ Mountain View', 'ESPRESSO · SEASONAL CALIFORNIA FARE', '#34A853', false),
    []
  );

  const monumentTex = useMemo(() => createMonumentTexture(), []);
  const wayfindingTex = useMemo(() => createWayfindingTexture(), []);

  const { store, popup, huddle, cafe } = ENTRANCE_DOORS;

  return (
    <group name="glass-facade-and-signage">
      {/* ================================================================ */}
      {/* ELEVATED BUILDING CURTAIN WALLS & 4 SEPARATE STOREFRONTS (Y=1.8) */}
      {/* ================================================================ */}
      <group position={[0, PODIUM_ELEVATION, 0]}>
        {/* FRONT GLAZED FACADE AT z = -4 WITH 4 DISTINCT STOREFRONT PORTALS */}
        <CurtainWallSegment axis="x" start={-38} end={store.x - store.width / 2} fixedCoord={-4} glassMat={glassMat} mullionMat={mullionMat} />
        <OpenGlassPortal axis="x" start={store.x - store.width / 2} end={store.x + store.width / 2} fixedCoord={-4} glassMat={glassMat} mullionMat={mullionMat} />

        <CurtainWallSegment axis="x" start={store.x + store.width / 2} end={popup.x - popup.width / 2} fixedCoord={-4} glassMat={glassMat} mullionMat={mullionMat} />
        <OpenGlassPortal axis="x" start={popup.x - popup.width / 2} end={popup.x + popup.width / 2} fixedCoord={-4} glassMat={glassMat} mullionMat={mullionMat} />

        <CurtainWallSegment axis="x" start={popup.x + popup.width / 2} end={huddle.x - huddle.width / 2} fixedCoord={-4} glassMat={glassMat} mullionMat={mullionMat} />
        <OpenGlassPortal axis="x" start={huddle.x - huddle.width / 2} end={huddle.x + huddle.width / 2} fixedCoord={-4} glassMat={glassMat} mullionMat={mullionMat} />

        <CurtainWallSegment axis="x" start={huddle.x + huddle.width / 2} end={cafe.x - cafe.width / 2} fixedCoord={-4} glassMat={glassMat} mullionMat={mullionMat} />
        <OpenGlassPortal axis="x" start={cafe.x - cafe.width / 2} end={cafe.x + cafe.width / 2} fixedCoord={-4} glassMat={glassMat} mullionMat={mullionMat} />

        <CurtainWallSegment axis="x" start={cafe.x + cafe.width / 2} end={38} fixedCoord={-4} glassMat={glassMat} mullionMat={mullionMat} />

        {/* SIDE & NORTH PERIMETER CURTAIN WALLS */}
        <CurtainWallSegment axis="z" start={-24} end={-4} fixedCoord={-38} glassMat={glassMat} mullionMat={mullionMat} />
        <CurtainWallSegment axis="x" start={-38} end={38} fixedCoord={-24} glassMat={glassMat} mullionMat={mullionMat} />
        {/* East Café Wall at x = 38 with wide open patio passage z = -14..-6 */}
        <CurtainWallSegment axis="z" start={-24} end={-14} fixedCoord={38} glassMat={glassMat} mullionMat={mullionMat} />
        <OpenGlassPortal axis="z" start={-14} end={-6} fixedCoord={38} glassMat={glassMat} mullionMat={mullionMat} />
        <CurtainWallSegment axis="z" start={-6} end={-4} fixedCoord={38} glassMat={glassMat} mullionMat={mullionMat} />

        {/* === 4 SEPARATE ARCHITECTURAL STOREFRONT TRANSOM SIGNS === */}
        {[
          { x: store.x, w: 5.4, tex: storeSignTex },
          { x: popup.x, w: 4.4, tex: popupSignTex },
          { x: huddle.x, w: 4.8, tex: huddleSignTex },
          { x: cafe.x, w: 5.6, tex: cafeSignTex },
        ].map((sign, idx) => (
          <group key={`storefront-sign-${idx}`} position={[sign.x, 4.1, -3.76]}>
            <mesh material={mullionMat} castShadow>
              <boxGeometry args={[sign.w + 0.16, 1.18, 0.14]} />
            </mesh>
            <mesh position={[0, 0, 0.08]}>
              <planeGeometry args={[sign.w, 1.06]} />
              <meshStandardMaterial map={sign.tex} roughness={0.34} metalness={0.05} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================================ */}
      {/* STREET-LEVEL MONUMENT SIGN & WAYFINDING PYLONS (Y = 0)          */}
      {/* ================================================================ */}
      <group position={[-12, 0, 27.5]} rotation={[0, 0.12, 0]}>
        <mesh position={[0, 0.35, 0]} material={concreteMat} castShadow receiveShadow>
          <boxGeometry args={[6.2, 0.7, 1.05]} />
        </mesh>
        <mesh position={[0, 0.78, 0]} material={oakMat} castShadow>
          <boxGeometry args={[5.9, 0.18, 0.88]} />
        </mesh>
        <mesh position={[0, 1.8, 0]} material={aluminumMat} castShadow receiveShadow>
          <boxGeometry args={[5.7, 1.86, 0.42]} />
        </mesh>
        <mesh position={[0, 1.8, 0.22]}>
          <planeGeometry args={[5.48, 1.68]} />
          <meshStandardMaterial map={monumentTex} roughness={0.32} metalness={0.05} />
        </mesh>
        <mesh position={[0, 1.8, -0.22]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[5.48, 1.68]} />
          <meshStandardMaterial map={monumentTex} roughness={0.32} metalness={0.05} />
        </mesh>
      </group>

      {/* Pedestrian Wayfinding Pylons along the South Sidewalk */}
      {[
        { pos: [10, 0, 24.8] as [number, number, number], rotY: -0.18 },
        { pos: [-18, 0, 24.8] as [number, number, number], rotY: 0.22 },
      ].map((totem, i) => (
        <group key={`wayfinding-${i}`} position={totem.pos} rotation={[0, totem.rotY, 0]}>
          <mesh position={[0, 0.1, 0]} material={mullionMat} castShadow>
            <boxGeometry args={[1.1, 0.2, 0.34]} />
          </mesh>
          <mesh position={[0, 1.32, 0]} material={mullionMat} castShadow receiveShadow>
            <boxGeometry args={[1.0, 2.3, 0.18]} />
          </mesh>
          <mesh position={[0, 1.42, 0.098]}>
            <planeGeometry args={[0.92, 1.9]} />
            <meshStandardMaterial map={wayfindingTex} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.42, -0.098]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.92, 1.9]} />
            <meshStandardMaterial map={wayfindingTex} roughness={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
