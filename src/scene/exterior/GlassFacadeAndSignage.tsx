import React, { useMemo } from 'react';
import * as THREE from 'three';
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
  yBase?: number;
  glassMat: THREE.Material;
  mullionMat: THREE.Material;
}

const CurtainWallSegment: React.FC<WallSegmentProps> = ({
  axis,
  start,
  end,
  fixedCoord,
  height = 8.4,
  yBase = 0,
  glassMat,
  mullionMat,
}) => {
  const length = Math.abs(end - start);
  const mid = (start + end) / 2;
  const bayCount = Math.max(1, Math.round(length / 2.6));
  const bayStep = length / bayCount;

  const position: [number, number, number] =
    axis === 'x'
      ? [mid, yBase + height / 2, fixedCoord]
      : [fixedCoord, yBase + height / 2, mid];

  const rotationY = axis === 'x' ? 0 : Math.PI / 2;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Low-iron architectural glass panel */}
      <mesh material={glassMat}>
        <boxGeometry args={[length, height, 0.06]} />
      </mesh>

      {/* Bottom architectural sill & top header */}
      <mesh position={[0, -height / 2 + 0.09, 0]} material={mullionMat} castShadow>
        <boxGeometry args={[length + 0.08, 0.18, 0.2]} />
      </mesh>
      <mesh position={[0, height / 2 - 0.1, 0]} material={mullionMat} castShadow>
        <boxGeometry args={[length + 0.08, 0.2, 0.22]} />
      </mesh>

      {/* Mid-height horizontal transom at 4.2 m */}
      {yBase < 1 && height > 5 && (
        <mesh position={[0, -height / 2 + 4.2, 0]} material={mullionMat}>
          <boxGeometry args={[length, 0.12, 0.16]} />
        </mesh>
      )}

      {/* Slender vertical anodized mullions */}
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

interface PortalHeaderProps {
  axis: 'x' | 'z';
  start: number;
  end: number;
  fixedCoord: number;
  clearHeight?: number;
  topHeight?: number;
  glassMat: THREE.Material;
  mullionMat: THREE.Material;
}

/**
 * Wide-open walk-in glass portal: open from y=0 to clearHeight (4.2 m),
 * with overhead glass transom and open sliding doors tucked neatly aside.
 */
const OpenGlassPortal: React.FC<PortalHeaderProps> = ({
  axis,
  start,
  end,
  fixedCoord,
  clearHeight = 4.2,
  topHeight = 8.4,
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
      {/* Overhead glass transom */}
      <mesh position={[0, clearHeight + transomH / 2, 0]} material={glassMat}>
        <boxGeometry args={[length, transomH, 0.06]} />
      </mesh>
      {/* Portal header beam */}
      <mesh position={[0, clearHeight, 0]} material={mullionMat} castShadow>
        <boxGeometry args={[length + 0.16, 0.22, 0.26]} />
      </mesh>
      <mesh position={[0, topHeight - 0.1, 0]} material={mullionMat}>
        <boxGeometry args={[length + 0.16, 0.2, 0.22]} />
      </mesh>

      {/* Portal side jambs & tucked-open sliding glass door leaves */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (length / 2), 0, 0]}>
          <mesh position={[0, topHeight / 2, 0]} material={mullionMat} castShadow>
            <boxGeometry args={[0.16, topHeight, 0.26]} />
          </mesh>
          {/* Retracted sliding door leaf resting flush outside the jamb */}
          <mesh position={[side * 0.9, clearHeight / 2, 0.14]} material={glassMat}>
            <boxGeometry args={[1.6, clearHeight - 0.12, 0.05]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

function createSignTexture(
  primaryText: string,
  secondaryText: string,
  width = 1024,
  height = 256,
  darkBg = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = darkBg ? '#202124' : '#f7f5f0';
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural border
  ctx.strokeStyle = darkBg ? 'rgba(255,255,255,0.12)' : 'rgba(60,64,67,0.14)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  // Google 4-color accent bar along top edge
  const colors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  const segW = (width - 80) / 4;
  colors.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(40 + i * segW, 24, segW - 6, 8);
  });

  // Primary Title
  ctx.fillStyle = darkBg ? '#ffffff' : '#202124';
  ctx.font = '600 62px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(primaryText, width / 2, height * 0.48);

  // Secondary Subtitle
  ctx.fillStyle = darkBg ? '#bdc1c6' : '#5f6368';
  ctx.font = '500 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(secondaryText, width / 2, height * 0.77);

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

  // Header
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 34px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('Gradient Canopy', 42, 76);

  // 4-color bar
  const colors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  colors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(42 + i * 105, 98, 98, 6);
  });

  const rows: { label: string; dir: string; dot: string }[] = [
    { label: 'Visitor Entrance', dir: '↑ Ahead', dot: '#34A853' },
    { label: 'Google Store', dir: '← West Wing', dot: '#EA4335' },
    { label: 'Café @ Mountain View', dir: '→ East Wing', dot: '#FBBC04' },
    { label: 'The Huddle', dir: '↑ North Atrium', dot: '#4285F4' },
    { label: 'Pop-Up Shop', dir: '→ South-East', dot: '#EA4335' },
    { label: 'Public Art Walk', dir: '← West Plaza', dot: '#FBBC04' },
    { label: 'Native Gardens', dir: '→ Green Loop', dot: '#34A853' },
  ];

  rows.forEach((row, idx) => {
    const y = 178 + idx * 80;
    ctx.fillStyle = row.dot;
    ctx.beginPath();
    ctx.arc(54, y - 6, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8f9fa';
    ctx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(row.label, 80, y);

    ctx.fillStyle = '#9aa0a6';
    ctx.font = '400 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(row.dir, 80, y + 28);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(42, y + 46, 428, 2);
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

  const monumentTex = useMemo(
    () =>
      createSignTexture(
        'Google Visitor Experience',
        'GRADIENT CANOPY  ·  2000 N. SHORELINE BLVD',
        1024,
        320,
        false
      ),
    []
  );

  const portalSignTex = useMemo(
    () =>
      createSignTexture(
        'Google Visitor Experience',
        'WELCOME TO GRADIENT CANOPY',
        1024,
        220,
        true
      ),
    []
  );

  const wayfindingTex = useMemo(() => createWayfindingTexture(), []);

  return (
    <group name="glass-facade-and-signage">
      {/* === SOUTH MAIN FACADE (z = 22) === */}
      <CurtainWallSegment axis="x" start={-14} end={-5.5} fixedCoord={22} glassMat={glassMat} mullionMat={mullionMat} />
      <OpenGlassPortal axis="x" start={-5.5} end={5.5} fixedCoord={22} glassMat={glassMat} mullionMat={mullionMat} />
      <CurtainWallSegment axis="x" start={5.5} end={17} fixedCoord={22} glassMat={glassMat} mullionMat={mullionMat} />
      <OpenGlassPortal axis="x" start={17} end={25} fixedCoord={22} glassMat={glassMat} mullionMat={mullionMat} />
      <CurtainWallSegment axis="x" start={25} end={30} fixedCoord={22} glassMat={glassMat} mullionMat={mullionMat} />

      {/* === GOOGLE STORE SOUTH PROMENADE FACADE (z = 12) === */}
      <CurtainWallSegment axis="x" start={-32} end={-26} fixedCoord={12} glassMat={glassMat} mullionMat={mullionMat} />
      <OpenGlassPortal axis="x" start={-26} end={-18} fixedCoord={12} glassMat={glassMat} mullionMat={mullionMat} />
      <CurtainWallSegment axis="x" start={-18} end={-14} fixedCoord={12} glassMat={glassMat} mullionMat={mullionMat} />

      {/* === LOBBY WEST FACADE (x = -14, z = 12..22) === */}
      <CurtainWallSegment axis="z" start={12} end={14} fixedCoord={-14} glassMat={glassMat} mullionMat={mullionMat} />
      <OpenGlassPortal axis="z" start={14} end={20} fixedCoord={-14} glassMat={glassMat} mullionMat={mullionMat} />
      <CurtainWallSegment axis="z" start={20} end={22} fixedCoord={-14} glassMat={glassMat} mullionMat={mullionMat} />

      {/* === GOOGLE STORE WEST FACADE (x = -32, z = -14..12) === */}
      <CurtainWallSegment axis="z" start={-14} end={4} fixedCoord={-32} glassMat={glassMat} mullionMat={mullionMat} />
      <OpenGlassPortal axis="z" start={4} end={10} fixedCoord={-32} glassMat={glassMat} mullionMat={mullionMat} />
      <CurtainWallSegment axis="z" start={10} end={12} fixedCoord={-32} glassMat={glassMat} mullionMat={mullionMat} />

      {/* === EAST FACADE: CAFÉ & POP-UP TO PATIO/GARDENS (x = 30) === */}
      <CurtainWallSegment axis="z" start={-14} end={-6} fixedCoord={30} glassMat={glassMat} mullionMat={mullionMat} />
      <OpenGlassPortal axis="z" start={-6} end={6} fixedCoord={30} glassMat={glassMat} mullionMat={mullionMat} />
      <CurtainWallSegment axis="z" start={6} end={13} fixedCoord={30} glassMat={glassMat} mullionMat={mullionMat} />
      <OpenGlassPortal axis="z" start={13} end={19} fixedCoord={30} glassMat={glassMat} mullionMat={mullionMat} />
      <CurtainWallSegment axis="z" start={19} end={22} fixedCoord={30} glassMat={glassMat} mullionMat={mullionMat} />

      {/* === NORTH PERIMETER CURTAIN WALLS === */}
      <CurtainWallSegment axis="x" start={-32} end={-18} fixedCoord={-14} glassMat={glassMat} mullionMat={mullionMat} />
      <CurtainWallSegment axis="z" start={-30} end={-14} fixedCoord={-18} glassMat={glassMat} mullionMat={mullionMat} />
      <CurtainWallSegment axis="x" start={-18} end={14} fixedCoord={-30} glassMat={glassMat} mullionMat={mullionMat} />
      <CurtainWallSegment axis="z" start={-30} end={-14} fixedCoord={14} glassMat={glassMat} mullionMat={mullionMat} />
      <CurtainWallSegment axis="x" start={14} end={30} fixedCoord={-14} glassMat={glassMat} mullionMat={mullionMat} />

      {/* === MAIN ENTRANCE OVERHEAD PORTAL SIGN === */}
      <group position={[0, 4.75, 22.22]}>
        <mesh material={mullionMat} castShadow>
          <boxGeometry args={[7.4, 1.48, 0.16]} />
        </mesh>
        <mesh position={[0, 0, 0.09]}>
          <planeGeometry args={[7.2, 1.36]} />
          <meshStandardMaterial map={portalSignTex} roughness={0.35} metalness={0.05} />
        </mesh>
      </group>

      {/* === ARCHITECTURAL PLAZA MONUMENT SIGN ("Google Visitor Experience") === */}
      <group position={[-14, 0, 40]} rotation={[0, 0.18, 0]}>
        {/* Architectural concrete base plinth */}
        <mesh position={[0, 0.35, 0]} material={concreteMat} castShadow receiveShadow>
          <boxGeometry args={[6.4, 0.7, 1.1]} />
        </mesh>
        {/* Warm FSC oak accent collar */}
        <mesh position={[0, 0.78, 0]} material={oakMat} castShadow>
          <boxGeometry args={[6.1, 0.18, 0.9]} />
        </mesh>
        {/* Brushed aluminum monolith housing */}
        <mesh position={[0, 1.82, 0]} material={aluminumMat} castShadow receiveShadow>
          <boxGeometry args={[5.9, 1.9, 0.45]} />
        </mesh>
        {/* Front & back crisp sign faces */}
        <mesh position={[0, 1.82, 0.235]}>
          <planeGeometry args={[5.68, 1.72]} />
          <meshStandardMaterial map={monumentTex} roughness={0.32} metalness={0.05} />
        </mesh>
        <mesh position={[0, 1.82, -0.235]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[5.68, 1.72]} />
          <meshStandardMaterial map={monumentTex} roughness={0.32} metalness={0.05} />
        </mesh>
      </group>

      {/* === DIRECTIONAL WAYFINDING TOTEMS === */}
      {[
        { pos: [9.5, 0, 26] as [number, number, number], rotY: -0.25 },
        { pos: [-26.5, 0, 26] as [number, number, number], rotY: 0.3 },
      ].map((totem, i) => (
        <group key={`wayfinding-${i}`} position={totem.pos} rotation={[0, totem.rotY, 0]}>
          <mesh position={[0, 0.1, 0]} material={mullionMat} castShadow>
            <boxGeometry args={[1.15, 0.2, 0.36]} />
          </mesh>
          <mesh position={[0, 1.35, 0]} material={mullionMat} castShadow receiveShadow>
            <boxGeometry args={[1.05, 2.35, 0.18]} />
          </mesh>
          <mesh position={[0, 1.45, 0.098]}>
            <planeGeometry args={[0.96, 1.95]} />
            <meshStandardMaterial map={wayfindingTex} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.45, -0.098]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.96, 1.95]} />
            <meshStandardMaterial map={wayfindingTex} roughness={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
