import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { OUTDOOR_ARTWORKS, ArtworkDefinition, getArtworkColliders } from './artCatalog';
import { useAppStore } from '../../store/useAppStore';
import { registerColliders, unregisterColliders } from '../../systems/collision';

/* -------------------------------------------------------------------------- */
/* Procedural Art Textures (cached in module scope)                           */
/* -------------------------------------------------------------------------- */

function createPerforatedOrbTextures(): {
  colorMap: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  // Coral / sunset / crisp white chromatic aluminum gradient
  const grad = cCtx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0.0, '#f7f8fa');
  grad.addColorStop(0.32, '#f9eae2');
  grad.addColorStop(0.62, '#f4a28c');
  grad.addColorStop(0.86, '#ea6c5d');
  grad.addColorStop(1.0, '#f4f5f7');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  // Subtle riveted aluminum panel seams
  cCtx.strokeStyle = 'rgba(255,255,255,0.35)';
  cCtx.lineWidth = 1.5;
  for (let i = 0; i < size; i += 64) {
    cCtx.beginPath();
    cCtx.moveTo(0, i);
    cCtx.lineTo(size, i);
    cCtx.stroke();
    cCtx.beginPath();
    cCtx.moveTo(i, 0);
    cCtx.lineTo(i, size);
    cCtx.stroke();
  }

  // Alpha perforation pattern (organic circular cellular holes)
  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = size;
  alphaCanvas.height = size;
  const aCtx = alphaCanvas.getContext('2d')!;
  aCtx.fillStyle = '#ffffff';
  aCtx.fillRect(0, 0, size, size);

  aCtx.fillStyle = '#000000';
  const step = 32;
  for (let row = 0; row < size / step; row++) {
    const offset = (row % 2) * (step * 0.5);
    for (let col = -1; col <= size / step; col++) {
      const cx = col * step + offset;
      const cy = row * step;
      const r = 6.5 + ((row * 7 + col * 13) % 5) * 1.1;
      aCtx.beginPath();
      aCtx.arc(cx, cy, r, 0, Math.PI * 2);
      aCtx.fill();
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.wrapS = colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(3, 2);
  colorMap.colorSpace = THREE.SRGBColorSpace;

  const alphaMap = new THREE.CanvasTexture(alphaCanvas);
  alphaMap.wrapS = alphaMap.wrapT = THREE.RepeatWrapping;
  alphaMap.repeat.set(3, 2);

  return { colorMap, alphaMap };
}

function createCopperPennyTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9e5e2a';
  ctx.fillRect(0, 0, size, size);

  const tones = ['#b87333', '#c98442', '#d4955a', '#8c5223', '#a9672f', '#dc9f66'];
  const r = 7;
  let seed = 42;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let y = 0; y < size + r; y += r * 1.65) {
    const rowShift = Math.floor(y / (r * 1.65)) % 2 === 0 ? 0 : r * 0.85;
    for (let x = -r; x < size + r; x += r * 1.85) {
      const cx = x + rowShift + (nextRand() - 0.5) * 2;
      const cy = y + (nextRand() - 0.5) * 2;
      ctx.fillStyle = tones[Math.floor(nextRand() * tones.length)];
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 224, 185, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx - 1, cy - 1, r * 0.65, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGraniteTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8b867d';
  ctx.fillRect(0, 0, size, size);

  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const flecks = ['#69645c', '#4b4843', '#b8b2a7', '#d8d3c9', '#7b7468', '#9e978b'];
  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle = flecks[Math.floor(nextRand() * flecks.length)];
    const x = nextRand() * size;
    const y = nextRand() * size;
    const w = 1.5 + nextRand() * 4.5;
    const h = 1.5 + nextRand() * 4.5;
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlaqueTexture(title: string, artist: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1f2328';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = accent;
  ctx.fillRect(24, 24, 12, 208);

  ctx.fillStyle = '#f8f9fa';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 56, 98);

  ctx.fillStyle = '#bdc1c6';
  ctx.font = '26px system-ui, -apple-system, sans-serif';
  ctx.fillText(artist, 56, 148);

  ctx.fillStyle = '#8ab4f8';
  ctx.font = '20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Click to inspect artwork · Burning Man Project', 56, 204);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* -------------------------------------------------------------------------- */
/* Shared Interactive Pedestal Plaque                                         */
/* -------------------------------------------------------------------------- */

interface ArtPlaqueProps {
  art: ArtworkDefinition;
  hovered: boolean;
  onSelect: () => void;
  onHoverChange: (hovered: boolean) => void;
}

const ArtPlaque: React.FC<ArtPlaqueProps> = ({ art, hovered, onSelect, onHoverChange }) => {
  const ringRef = useRef<THREE.Mesh>(null);
  const plaqueTex = useMemo(
    () =>
      createPlaqueTexture(
        art.target.title,
        art.target.artist ?? 'Public Art',
        art.target.accentColor ?? '#4285F4'
      ),
    [art]
  );

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    const pulse = 1 + Math.sin(clock.getElapsedTime() * 2.6) * 0.08;
    const scale = hovered ? 1.18 : pulse;
    ringRef.current.scale.set(scale, scale, 1);
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  return (
    <group
      position={art.plaqueOffset}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHoverChange(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onHoverChange(false);
      }}
    >
      {/* Subtle ground ring beacon */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.38, 0.48, 32]} />
        <meshStandardMaterial
          color={art.target.accentColor ?? '#4285F4'}
          emissive={art.target.accentColor ?? '#4285F4'}
          emissiveIntensity={hovered ? 1.1 : 0.45}
          transparent
          opacity={hovered ? 0.95 : 0.6}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Architectural anodized post */}
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.12, 1.0, 0.12]} />
        <meshStandardMaterial color="#34373b" roughness={0.38} metalness={0.78} />
      </mesh>

      {/* Base footplate */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[0.24, 0.28, 0.06, 20]} />
        <meshStandardMaterial color="#2a2d31" roughness={0.5} metalness={0.65} />
      </mesh>

      {/* Angled exhibition plaque */}
      <group position={[0, 1.02, 0.06]} rotation={[-0.62, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.66, 0.36, 0.035]} />
          <meshStandardMaterial
            color={hovered ? '#43484f' : '#26292e'}
            roughness={0.35}
            metalness={0.7}
          />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[0.62, 0.31]} />
          <meshStandardMaterial
            map={plaqueTex}
            roughness={0.35}
            metalness={0.15}
            emissive="#ffffff"
            emissiveMap={plaqueTex}
            emissiveIntensity={hovered ? 0.35 : 0.12}
          />
        </mesh>
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/* 1. The Orb — Marc Fornes / THEVERYMANY                                     */
/* -------------------------------------------------------------------------- */

const TheOrbSculpture: React.FC<{ isNight: boolean; isDusk: boolean }> = ({ isNight, isDusk }) => {
  const { colorMap, alphaMap } = useMemo(() => createPerforatedOrbTextures(), []);

  const shellMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: colorMap,
        alphaMap,
        alphaTest: 0.38,
        roughness: 0.32,
        metalness: 0.42,
        clearcoat: 0.65,
        clearcoatRoughness: 0.25,
        iridescence: 0.38,
        iridescenceIOR: 1.35,
        side: THREE.DoubleSide,
      }),
    [colorMap, alphaMap]
  );

  // 5 organic sweeping structural leg arches
  const legAngles = [0, 1.25, 2.5, 3.75, 5.0];

  return (
    <group name="sculpture-the-orb">
      {/* Subtle architectural concrete apron */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[6.4, 6.7, 0.06, 48]} />
        <meshStandardMaterial color="#d8d4cb" roughness={0.82} metalness={0.02} />
      </mesh>

      {/* Primary central vaulted coral-aluminum dome */}
      <mesh position={[0, 4.4, 0]} scale={[1.15, 0.92, 1.05]} material={shellMat} castShadow receiveShadow>
        <icosahedronGeometry args={[3.8, 3]} />
      </mesh>

      {/* Secondary intersecting biomorphic lobes */}
      <mesh position={[2.6, 3.1, 1.4]} scale={[0.9, 1.05, 0.9]} material={shellMat} castShadow>
        <icosahedronGeometry args={[2.3, 2]} />
      </mesh>
      <mesh position={[-2.5, 3.3, -1.3]} scale={[0.95, 1.0, 0.9]} material={shellMat} castShadow>
        <icosahedronGeometry args={[2.4, 2]} />
      </mesh>
      <mesh position={[-0.6, 5.6, 1.8]} scale={[1.0, 0.78, 0.85]} material={shellMat} castShadow>
        <icosahedronGeometry args={[2.0, 2]} />
      </mesh>

      {/* 5 sweeping vaulted walk-through legs */}
      {legAngles.map((angle, idx) => (
        <group key={idx} rotation={[0, angle, 0]}>
          <mesh
            position={[3.6, 1.85, 0]}
            rotation={[0, 0, 0.42]}
            scale={[0.85, 1.35, 0.95]}
            material={shellMat}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.95, 1.45, 3.5, 18, 4, true]} />
          </mesh>
        </group>
      ))}

      {/* Sky-facing sculptural oculus crown ring */}
      <mesh position={[0, 7.6, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[1.65, 0.24, 16, 48]} />
        <meshPhysicalMaterial
          color="#f6f7f9"
          roughness={0.25}
          metalness={0.55}
          clearcoat={0.7}
        />
      </mesh>

      {/* Internal warm architectural uplighting at golden hour / dusk / night */}
      {(isNight || isDusk) && (
        <pointLight
          position={[0, 2.2, 0]}
          color="#ffba85"
          intensity={isNight ? 18 : 8}
          distance={16}
          decay={2}
        />
      )}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Halo — SOFTlab                                                          */
/* -------------------------------------------------------------------------- */

const HaloSculpture: React.FC<{ isNight: boolean; isDusk: boolean }> = ({ isNight, isDusk }) => {
  const innerDomeRef = useRef<THREE.Group>(null);
  const glowLightRef = useRef<THREE.PointLight>(null);

  const louverCount = 32;
  const radius = 3.35;
  const height = 5.6;

  // Dichroic panel colors (warm amber/coral/gold + iridescent cyan/violet)
  const panelColors = useMemo(
    () => ['#ff8a4c', '#fbbc04', '#34d399', '#38bdf8', '#a78bfa', '#f472b6'],
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (innerDomeRef.current) {
      innerDomeRef.current.rotation.y = t * 0.08;
    }
    if (glowLightRef.current) {
      const hue = isNight ? 0.56 + Math.sin(t * 0.35) * 0.16 : 0.1 + Math.sin(t * 0.3) * 0.06;
      glowLightRef.current.color.setHSL(hue, 0.85, 0.62);
    }
  });

  return (
    <group name="sculpture-halo">
      {/* Subtle landscaped native-grass knoll base */}
      <mesh position={[0, -0.22, 0]} receiveShadow>
        <cylinderGeometry args={[4.4, 5.6, 0.46, 36]} />
        <meshStandardMaterial color="#688052" roughness={0.9} metalness={0} />
      </mesh>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[3.75, 3.85, 0.08, 36]} />
        <meshStandardMaterial color="#d4cfc4" roughness={0.78} metalness={0.02} />
      </mesh>

      {/* Outer cylindrical ring of vertical anodized aluminum tubes */}
      {Array.from({ length: louverCount }).map((_, i) => {
        const angle = (i / louverCount) * Math.PI * 2;
        // Leave two graceful walk-in entrance portals
        const isPortal = (i >= 0 && i <= 2) || (i >= 16 && i <= 18);
        const tubeH = isPortal ? 1.8 : height;
        const tubeY = isPortal ? height - tubeH / 2 : tubeH / 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * radius, tubeY, Math.sin(angle) * radius]}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.075, 0.075, tubeH, 10]} />
            <meshStandardMaterial color="#c8cdd2" roughness={0.32} metalness={0.78} />
          </mesh>
        );
      })}

      {/* Upper & lower stainless crown rings */}
      <mesh position={[0, height, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[radius, 0.14, 14, 48]} />
        <meshStandardMaterial color="#d8dde2" roughness={0.25} metalness={0.85} />
      </mesh>
      <mesh position={[0, 3.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius - 0.18, 0.07, 10, 48]} />
        <meshStandardMaterial color="#cfd5db" roughness={0.28} metalness={0.82} />
      </mesh>

      {/* Faceted iridescent dichroic inner crystalline dome & rings */}
      <group ref={innerDomeRef} position={[0, 4.15, 0]}>
        {panelColors.map((col, idx) => {
          const angle = (idx / panelColors.length) * Math.PI * 2;
          return (
            <group key={idx} rotation={[0, angle, 0]}>
              {/* Angled dichroic glass facet panel */}
              <mesh position={[1.85, 0.35, 0]} rotation={[0.25, 0, -0.58]} castShadow>
                <boxGeometry args={[1.65, 1.45, 0.07]} />
                <meshPhysicalMaterial
                  color={col}
                  transparent
                  opacity={0.78}
                  transmission={0.62}
                  thickness={0.35}
                  ior={1.52}
                  roughness={0.08}
                  metalness={0.12}
                  iridescence={1.0}
                  iridescenceIOR={1.45}
                  emissive={col}
                  emissiveIntensity={isNight ? 0.55 : isDusk ? 0.28 : 0.12}
                />
              </mesh>
              {/* Lower hanging chromatic prism */}
              <mesh position={[2.2, -0.55, 0.55]} rotation={[0.15, 0.4, 0.22]}>
                <octahedronGeometry args={[0.52, 0]} />
                <meshPhysicalMaterial
                  color={panelColors[(idx + 2) % panelColors.length]}
                  transparent
                  opacity={0.82}
                  transmission={0.55}
                  roughness={0.06}
                  metalness={0.15}
                  iridescence={1.0}
                  iridescenceIOR={1.5}
                  emissive={panelColors[(idx + 2) % panelColors.length]}
                  emissiveIntensity={isNight ? 0.6 : 0.15}
                />
              </mesh>
            </group>
          );
        })}

        {/* Central luminous dichroic halo ring */}
        <mesh position={[0, 0.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.2, 0.18, 16, 36]} />
          <meshPhysicalMaterial
            color="#ffe082"
            transparent
            opacity={0.84}
            transmission={0.65}
            roughness={0.08}
            iridescence={1.0}
            iridescenceIOR={1.48}
            emissive={isNight ? '#60a5fa' : '#fbbf24'}
            emissiveIntensity={isNight ? 0.85 : 0.3}
          />
        </mesh>
      </group>

      {/* Color-shifting internal light */}
      <pointLight
        ref={glowLightRef}
        position={[0, 3.8, 0]}
        intensity={isNight ? 20 : isDusk ? 10 : 4}
        distance={15}
        decay={2}
      />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Go — Hou de Sousa (interactive flippable mosaic pavilion)               */
/* -------------------------------------------------------------------------- */

const GoSculpture: React.FC<{ flipWave: number }> = ({ flipWave }) => {
  const discRefs = useRef<(THREE.Group | null)[]>([]);
  const discTargets = useRef<number[]>([]);

  // Generate 42 disc anchor positions along 6 arched ribs
  const discs = useMemo(() => {
    const items: { pos: [number, number, number]; rotY: number; tilt: number; initialFlip: number }[] = [];
    const ribCount = 6;
    const rowsPerRib = 7;
    const radius = 2.45;
    for (let r = 0; r < ribCount; r++) {
      const azimuth = (r / ribCount) * Math.PI * 2;
      for (let k = 0; k < rowsPerRib; k++) {
        const elev = 0.25 + (k / (rowsPerRib - 1)) * 1.05;
        const ringR = Math.cos(elev) * radius;
        const y = 0.45 + Math.sin(elev) * 2.55;
        items.push({
          pos: [Math.cos(azimuth) * ringR, y, Math.sin(azimuth) * ringR],
          rotY: -azimuth + Math.PI / 2,
          tilt: elev * 0.45,
          initialFlip: (r + k) % 2 === 0 ? 0 : Math.PI,
        });
      }
    }
    return items;
  }, []);

  useEffect(() => {
    discTargets.current = discs.map((d, idx) => d.initialFlip + flipWave * Math.PI * ((idx % 3 === 0) ? 1 : 0.5));
  }, [discs, flipWave]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < discRefs.current.length; i++) {
      const grp = discRefs.current[i];
      if (!grp) continue;
      const target = discTargets.current[i] ?? 0;
      grp.rotation.y = THREE.MathUtils.lerp(grp.rotation.y, target, dt * 5.5);
    }
  });

  const archColors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853', '#FF7043', '#26A69A'];

  return (
    <group name="sculpture-go">
      {/* Ground stone ring */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[2.95, 3.05, 0.06, 32]} />
        <meshStandardMaterial color="#d6d1c6" roughness={0.8} metalness={0.02} />
      </mesh>

      {/* Interlocking sculptural arched ribs & chromatic translucent panels */}
      {[0, 1, 2].map((idx) => (
        <group key={idx} rotation={[0, (idx * Math.PI) / 3, 0]}>
          <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
            <torusGeometry args={[2.45, 0.1, 12, 40, Math.PI]} />
            <meshStandardMaterial color="#3c4043" roughness={0.42} metalness={0.68} />
          </mesh>
          {/* Translucent colorful geometric crown fins */}
          <mesh position={[0, 2.58, 0]} rotation={[0, 0.25, 0]}>
            <boxGeometry args={[1.4, 0.36, 0.06]} />
            <meshPhysicalMaterial
              color={archColors[idx * 2]}
              transparent
              opacity={0.72}
              transmission={0.5}
              roughness={0.12}
              iridescence={0.6}
            />
          </mesh>
        </group>
      ))}

      {/* Crown ring */}
      <mesh position={[0, 2.52, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.72, 0.08, 10, 28]} />
        <meshStandardMaterial color="#e8eaed" roughness={0.35} metalness={0.6} />
      </mesh>

      {/* Rotatable double-sided Go mosaic discs (dark charred wood + white marble) */}
      {discs.map((d, idx) => (
        <group key={idx} position={d.pos} rotation={[0, d.rotY, d.tilt]}>
          <group
            ref={(el) => {
              discRefs.current[idx] = el;
            }}
          >
            {/* White marble side */}
            <mesh position={[0, 0, 0.015]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.17, 0.17, 0.025, 16]} />
              <meshStandardMaterial color="#f2efe9" roughness={0.28} metalness={0.05} />
            </mesh>
            {/* Dark charred wood side */}
            <mesh position={[0, 0, -0.015]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.17, 0.17, 0.025, 16]} />
              <meshStandardMaterial color="#2a2623" roughness={0.62} metalness={0.08} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Curious — Mr & Mrs Ferguson Art (Copper Penny California Grizzly)       */
/* -------------------------------------------------------------------------- */

const CuriousSculpture: React.FC = () => {
  const copperTex = useMemo(() => createCopperPennyTexture(), []);

  const copperMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: copperTex,
        color: '#c97e42',
        roughness: 0.34,
        metalness: 0.84,
        clearcoat: 0.35,
        clearcoatRoughness: 0.3,
        flatShading: true,
      }),
    [copperTex]
  );

  return (
    <group name="sculpture-curious">
      {/* Architectural stone plinth */}
      <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.35, 1.48, 0.24, 24]} />
        <meshStandardMaterial color="#c9c4ba" roughness={0.8} metalness={0.04} />
      </mesh>

      {/* Standing / inquisitive rearing California Grizzly Bear */}
      <group position={[0, 0.24, 0]}>
        {/* Hind legs & paws */}
        <mesh position={[-0.36, 0.45, -0.12]} rotation={[0.08, 0, 0.06]} material={copperMat} castShadow>
          <capsuleGeometry args={[0.24, 0.52, 6, 8]} />
        </mesh>
        <mesh position={[0.36, 0.45, -0.12]} rotation={[0.08, 0, -0.06]} material={copperMat} castShadow>
          <capsuleGeometry args={[0.24, 0.52, 6, 8]} />
        </mesh>
        <mesh position={[-0.38, 0.1, 0.06]} scale={[1, 0.45, 1.35]} material={copperMat} castShadow>
          <dodecahedronGeometry args={[0.24, 0]} />
        </mesh>
        <mesh position={[0.38, 0.1, 0.06]} scale={[1, 0.45, 1.35]} material={copperMat} castShadow>
          <dodecahedronGeometry args={[0.24, 0]} />
        </mesh>

        {/* Broad grizzly haunches & torso */}
        <mesh position={[0, 1.08, -0.08]} scale={[1.05, 1.15, 0.95]} material={copperMat} castShadow>
          <dodecahedronGeometry args={[0.64, 1]} />
        </mesh>
        {/* Upper chest & iconic grizzly shoulder hump */}
        <mesh position={[0, 1.68, 0.04]} scale={[1.02, 0.96, 0.92]} material={copperMat} castShadow>
          <dodecahedronGeometry args={[0.56, 1]} />
        </mesh>
        <mesh position={[0, 1.92, -0.26]} scale={[0.9, 0.72, 0.85]} material={copperMat} castShadow>
          <dodecahedronGeometry args={[0.38, 0]} />
        </mesh>

        {/* Expressive forelimbs */}
        <mesh position={[-0.52, 1.48, 0.34]} rotation={[-0.68, 0.15, 0.24]} material={copperMat} castShadow>
          <capsuleGeometry args={[0.17, 0.52, 6, 8]} />
        </mesh>
        <mesh position={[0.52, 1.56, 0.38]} rotation={[-0.92, -0.2, -0.22]} material={copperMat} castShadow>
          <capsuleGeometry args={[0.17, 0.52, 6, 8]} />
        </mesh>

        {/* Slightly tilted curious head */}
        <group position={[0, 2.24, 0.28]} rotation={[0.14, 0.22, -0.1]}>
          <mesh scale={[1.0, 0.92, 1.05]} material={copperMat} castShadow>
            <dodecahedronGeometry args={[0.38, 1]} />
          </mesh>
          {/* Snout */}
          <mesh position={[0, -0.06, 0.34]} rotation={[Math.PI / 2, 0, 0]} material={copperMat} castShadow>
            <cylinderGeometry args={[0.13, 0.2, 0.3, 8]} />
          </mesh>
          {/* Rounded ears */}
          <mesh position={[-0.25, 0.28, -0.04]} material={copperMat} castShadow>
            <dodecahedronGeometry args={[0.12, 0]} />
          </mesh>
          <mesh position={[0.25, 0.28, -0.04]} material={copperMat} castShadow>
            <dodecahedronGeometry args={[0.12, 0]} />
          </mesh>
          {/* Hammered dark steel nose */}
          <mesh position={[0, -0.02, 0.5]}>
            <dodecahedronGeometry args={[0.085, 0]} />
            <meshStandardMaterial color="#232528" roughness={0.35} metalness={0.85} />
          </mesh>
          {/* Glossy blown-glass eyes */}
          <mesh position={[-0.14, 0.08, 0.31]}>
            <sphereGeometry args={[0.042, 12, 12]} />
            <meshPhysicalMaterial color="#121417" roughness={0.04} metalness={0.1} clearcoat={1} />
          </mesh>
          <mesh position={[0.14, 0.08, 0.31]}>
            <sphereGeometry args={[0.042, 12, 12]} />
            <meshPhysicalMaterial color="#121417" roughness={0.04} metalness={0.1} clearcoat={1} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Rockspinner — Zachary Coffin (Kinetic Spinning Granite Boulder)         */
/* -------------------------------------------------------------------------- */

const RockspinnerSculpture: React.FC<{ spinImpulse: number }> = ({ spinImpulse }) => {
  const boulderRef = useRef<THREE.Group>(null);
  const velocityRef = useRef(0.16);
  const lastImpulseRef = useRef(spinImpulse);
  const graniteTex = useMemo(() => createGraniteTexture(), []);

  useEffect(() => {
    if (spinImpulse !== lastImpulseRef.current) {
      lastImpulseRef.current = spinImpulse;
      velocityRef.current = Math.min(velocityRef.current + 2.4, 5.2);
    }
  }, [spinImpulse]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    // Smooth bearing coast-down toward gentle ambient rotation
    velocityRef.current = THREE.MathUtils.lerp(velocityRef.current, 0.16, dt * 0.45);
    if (boulderRef.current) {
      boulderRef.current.rotation.y += velocityRef.current * dt;
    }
  });

  return (
    <group name="sculpture-rockspinner">
      {/* Ground stone pad */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[1.65, 1.78, 0.06, 32]} />
        <meshStandardMaterial color="#ccc7bc" roughness={0.82} metalness={0.02} />
      </mesh>

      {/* Precision industrial stainless-steel pivot pedestal */}
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.36, 0.62, 0.68, 24]} />
        <meshStandardMaterial color="#a8b0b6" roughness={0.26} metalness={0.88} />
      </mesh>
      {/* Ball-bearing collar */}
      <mesh position={[0, 0.76, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.12, 24]} />
        <meshPhysicalMaterial color="#dce2e7" roughness={0.14} metalness={0.95} clearcoat={0.8} />
      </mesh>

      {/* Rotating multi-ton Sierra granite boulder */}
      <group ref={boulderRef} position={[0, 1.72, 0]}>
        <mesh scale={[1.18, 0.98, 0.92]} rotation={[0.25, 0.4, 0.18]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1.05, 1]} />
          <meshStandardMaterial
            map={graniteTex}
            roughness={0.86}
            metalness={0.05}
            flatShading
          />
        </mesh>
        {/* Secondary natural granite lobe for organic geological silhouette */}
        <mesh position={[0.36, 0.18, -0.22]} scale={[0.72, 0.65, 0.78]} rotation={[0.6, 0.2, 0.5]} castShadow>
          <dodecahedronGeometry args={[0.76, 0]} />
          <meshStandardMaterial
            map={graniteTex}
            color="#969188"
            roughness={0.88}
            metalness={0.04}
            flatShading
          />
        </mesh>
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Quantum Meditation II — Julian Voss-Andreae                             */
/* -------------------------------------------------------------------------- */

const QuantumMeditationSculpture: React.FC = () => {
  // 28 parallel mirror-polished stainless steel slices forming a seated meditating silhouette
  const slices = useMemo(() => {
    const count = 28;
    const totalWidth = 1.68;
    const result: { x: number; parts: { y: number; h: number; d: number; z: number }[] }[] = [];

    for (let i = 0; i < count; i++) {
      const u = (i / (count - 1)) * 2 - 1; // -1..+1 across figure width
      const absU = Math.abs(u);
      const x = u * (totalWidth / 2);
      const parts: { y: number; h: number; d: number; z: number }[] = [];

      // Crossed-legs lotus base (spans full width)
      const legDepth = Math.sqrt(Math.max(0.05, 1 - absU * absU)) * 1.15;
      const legHeight = 0.42 * (1 - absU * 0.35);
      parts.push({ y: 0.24 + legHeight / 2, h: legHeight, d: legDepth, z: 0.08 });

      // Seated torso & shoulders (|u| < 0.62)
      if (absU < 0.62) {
        const torsoFactor = Math.cos((absU / 0.62) * (Math.PI / 2));
        const torsoH = 0.92 * (0.65 + 0.35 * torsoFactor);
        const torsoD = 0.62 * (0.45 + 0.55 * torsoFactor);
        parts.push({ y: 0.62 + torsoH / 2, h: torsoH, d: torsoD, z: -0.02 });
      }

      // Serene head (|u| < 0.24)
      if (absU < 0.24) {
        const headFactor = Math.cos((absU / 0.24) * (Math.PI / 2));
        const headH = 0.44 * (0.6 + 0.4 * headFactor);
        const headD = 0.38 * (0.5 + 0.5 * headFactor);
        parts.push({ y: 1.56 + headH / 2, h: headH, d: headD, z: 0.02 });
      }

      result.push({ x, parts });
    }
    return result;
  }, []);

  const steelMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#e2e8ee',
        metalness: 0.96,
        roughness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        iridescence: 0.22,
        iridescenceIOR: 1.3,
      }),
    []
  );

  return (
    <group name="sculpture-quantum-meditation">
      {/* Dark basalt gallery plinth */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.24, 1.7]} />
        <meshStandardMaterial color="#303438" roughness={0.55} metalness={0.25} />
      </mesh>

      {/* Parallel mirror-polished steel slices with air gaps */}
      <group position={[0, 0.24, 0]}>
        {slices.map((slice, idx) => (
          <group key={idx} position={[slice.x, 0, 0]}>
            {slice.parts.map((part, pIdx) => (
              <mesh
                key={pIdx}
                position={[0, part.y, part.z]}
                material={steelMat}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[0.018, part.h, part.d]} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/* Top-level Sculptures Container                                             */
/* -------------------------------------------------------------------------- */

export const Sculptures: React.FC = () => {
  const timeOfDay = useAppStore((s) => s.timeOfDay);
  const setSelectedInteractive = useAppStore((s) => s.setSelectedInteractive);
  const setHoveredInteractive = useAppStore((s) => s.setHoveredInteractive);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [rockSpinImpulse, setRockSpinImpulse] = useState(0);
  const [goFlipWave, setGoFlipWave] = useState(0);

  const isNight = timeOfDay === 'night';
  const isDusk = timeOfDay === 'sunset' || timeOfDay === 'golden-hour';

  // Register compact AABB colliders around sculpture bases
  useEffect(() => {
    const colliders = getArtworkColliders();
    registerColliders(colliders);
    return () => {
      unregisterColliders(colliders.map((c) => c.id));
    };
  }, []);

  // Update cursor when hovering interactive sculptures
  useEffect(() => {
    document.body.style.cursor = hoveredId ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredId]);

  const handleSelectArt = (art: ArtworkDefinition) => {
    if (art.id === 'rockspinner') {
      setRockSpinImpulse((n) => n + 1);
    } else if (art.id === 'go') {
      setGoFlipWave((n) => n + 1);
    }
    setSelectedInteractive(art.target);
  };

  const handleHover = (art: ArtworkDefinition, isOver: boolean) => {
    setHoveredId(isOver ? art.id : null);
    setHoveredInteractive(isOver ? art.target : null);
  };

  return (
    <group name="outdoor-public-art">
      {OUTDOOR_ARTWORKS.map((art) => {
        const isHovered = hoveredId === art.id;
        return (
          <group
            key={art.id}
            position={art.position}
            rotation={[0, art.rotationY ?? 0, 0]}
          >
            {/* Clickable sculpture geometry */}
            <group
              onClick={(e) => {
                e.stopPropagation();
                handleSelectArt(art);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                handleHover(art, true);
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                handleHover(art, false);
              }}
            >
              {art.id === 'the-orb' && <TheOrbSculpture isNight={isNight} isDusk={isDusk} />}
              {art.id === 'halo' && <HaloSculpture isNight={isNight} isDusk={isDusk} />}
              {art.id === 'go' && <GoSculpture flipWave={goFlipWave} />}
              {art.id === 'curious' && <CuriousSculpture />}
              {art.id === 'rockspinner' && <RockspinnerSculpture spinImpulse={rockSpinImpulse} />}
              {art.id === 'quantum-meditation' && <QuantumMeditationSculpture />}
            </group>

            {/* Dedicated exhibition plaque pedestal */}
            <ArtPlaque
              art={art}
              hovered={isHovered}
              onSelect={() => handleSelectArt(art)}
              onHoverChange={(over) => handleHover(art, over)}
            />
          </group>
        );
      })}
    </group>
  );
};
