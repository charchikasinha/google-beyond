import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createOakWoodMaterial } from '../../materials/materials';

interface WayfindingEntry {
  label: string;
  meta: string;
  color: string;
}

interface SignpostSpec {
  id: string;
  position: [number, number, number];
  rotationY: number;
  header: string;
  entries: WayfindingEntry[];
}

function createDirectionalBoardTexture(
  header: string,
  entries: WayfindingEntry[]
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  // Deep architectural slate background
  ctx.fillStyle = '#23262b';
  ctx.fillRect(0, 0, 640, 480);

  // Subtle frame border
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 620, 460);

  // Google 4-color top accent strip
  const barColors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  barColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(32 + i * 145, 24, 138, 7);
  });

  // Header
  ctx.fillStyle = '#e8eaed';
  ctx.font = '600 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(header.toUpperCase(), 32, 74);

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(32, 92, 576, 2);

  // Entries
  entries.forEach((entry, idx) => {
    const y = 152 + idx * 108;

    // Google color indicator dot
    ctx.fillStyle = entry.color;
    ctx.beginPath();
    ctx.arc(46, y - 6, 10, 0, Math.PI * 2);
    ctx.fill();

    // Destination label
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(entry.label, 72, y);

    // Distance / direction subtitle
    ctx.fillStyle = '#9aa0a6';
    ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(entry.meta, 72, y + 34);

    if (idx < entries.length - 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(32, y + 58, 576, 2);
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

const WAYFINDING_SIGNPOSTS: SignpostSpec[] = [
  {
    id: 'sign-nw-joaquin',
    position: [-54, 0, 9.6],
    rotationY: 0.45,
    header: 'West · Shoreline Corridor',
    entries: [
      { label: '← N. Shoreline Blvd', meta: '0.1 mi · Main Campus Arterial', color: '#4285F4' },
      { label: '← Google Bldgs 40–43', meta: '0.5 mi · Original Campus Offices', color: '#EA4335' },
      { label: '↖ Shoreline Lake & Park', meta: '1.1 mi · Baylands & Boating', color: '#34A853' },
    ],
  },
  {
    id: 'sign-ne-joaquin',
    position: [54, 0, 9.6],
    rotationY: -0.45,
    header: 'East · North Bayshore',
    entries: [
      { label: '→ Charleston East Campus', meta: '0.3 mi · Google Offices', color: '#4285F4' },
      { label: '→ North Bayshore Green Loop', meta: 'Pedestrian & GBike Greenway', color: '#34A853' },
      { label: '→ Alta Ave & Visitor Parking', meta: '0.2 mi · Alta Garage', color: '#FBBC04' },
    ],
  },
  {
    id: 'sign-sw-plaza',
    position: [-50, 0, 26.8],
    rotationY: 0.32,
    header: 'West & North Campus',
    entries: [
      { label: '↑ Bay View Campus', meta: '0.9 mi · Solar Canopy Offices', color: '#4285F4' },
      { label: '← N. Shoreline Blvd', meta: '0.1 mi · Google Bldgs 40–43 (0.5 mi)', color: '#EA4335' },
      { label: '↖ Shoreline Lake & Park', meta: '1.1 mi · Trails & Bay Views', color: '#34A853' },
    ],
  },
  {
    id: 'sign-se-plaza',
    position: [46, 0, 26.8],
    rotationY: -0.32,
    header: 'East & South Campus',
    entries: [
      { label: '→ Charleston East Campus', meta: '0.3 mi · Alta Ave & Green Loop', color: '#4285F4' },
      { label: '↘ Charleston Park', meta: '0.4 mi · Native Meadow & Lawn', color: '#34A853' },
      { label: '↓ Googleplex (1600 Amphitheatre)', meta: '0.6 mi · Global HQ', color: '#FBBC04' },
    ],
  },
  {
    id: 'sign-south-greenloop',
    position: [0, 0, 66.5],
    rotationY: Math.PI,
    header: 'South · Googleplex & Park',
    entries: [
      { label: '↓ Googleplex (1600 Amphitheatre Pkwy)', meta: '0.6 mi · Main Campus HQ', color: '#4285F4' },
      { label: '↓ Android Lawn Statues', meta: '0.7 mi · Visitor Photo Spot', color: '#34A853' },
      { label: '↘ Charleston Park', meta: '0.4 mi · Community Parkland', color: '#FBBC04' },
    ],
  },
  {
    id: 'sign-ne-north-trail',
    position: [48, 0, -33],
    rotationY: -2.4,
    header: 'North · Bay View & Baylands',
    entries: [
      { label: '↑ Bay View Campus', meta: '0.9 mi · Google Bay View', color: '#4285F4' },
      { label: '↗ Shoreline Amphitheatre', meta: '0.7 mi · Concert Venue', color: '#EA4335' },
      { label: '↑ Stevens Creek Trail / SF Bay', meta: 'Scenic Cycling & Bay Trail', color: '#34A853' },
    ],
  },
  {
    id: 'sign-nw-north-trail',
    position: [-48, 0, -33],
    rotationY: 2.4,
    header: 'North & West Landmarks',
    entries: [
      { label: '↑ Bay View Campus', meta: '0.9 mi · Stevens Creek Trail', color: '#4285F4' },
      { label: '↖ Shoreline Lake & Park', meta: '1.1 mi · Nature Preserve', color: '#34A853' },
      { label: '← Google Bldgs 40–43', meta: '0.5 mi · N. Shoreline Blvd', color: '#FBBC04' },
    ],
  },
];

const CampusSignpost: React.FC<{
  spec: SignpostSpec;
  slateMat: THREE.Material;
  oakMat: THREE.Material;
}> = ({ spec, slateMat, oakMat }) => {
  const boardTex = useMemo(
    () => createDirectionalBoardTexture(spec.header, spec.entries),
    [spec.header, spec.entries]
  );

  return (
    <group position={spec.position} rotation={[0, spec.rotationY, 0]}>
      {/* Concrete / slate plinth base */}
      <mesh position={[0, 0.12, 0]} material={slateMat} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.24, 0.44]} />
      </mesh>
      {/* Left & right anodized dark slate uprights */}
      <mesh position={[-0.96, 1.48, 0]} material={slateMat} castShadow>
        <boxGeometry args={[0.12, 2.72, 0.18]} />
      </mesh>
      <mesh position={[0.96, 1.48, 0]} material={slateMat} castShadow>
        <boxGeometry args={[0.12, 2.72, 0.18]} />
      </mesh>
      {/* Warm FSC oak top cap beam */}
      <mesh position={[0, 2.86, 0]} material={oakMat} castShadow>
        <boxGeometry args={[2.16, 0.12, 0.24]} />
      </mesh>
      {/* Main sign panel housing */}
      <mesh position={[0, 1.82, 0]} material={slateMat} castShadow>
        <boxGeometry args={[1.82, 1.44, 0.14]} />
      </mesh>
      {/* Crisp front & back high-res directional sign faces */}
      <mesh position={[0, 1.82, 0.078]}>
        <planeGeometry args={[1.76, 1.34]} />
        <meshStandardMaterial map={boardTex} roughness={0.34} metalness={0.05} />
      </mesh>
      <mesh position={[0, 1.82, -0.078]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.76, 1.34]} />
        <meshStandardMaterial map={boardTex} roughness={0.34} metalness={0.05} />
      </mesh>
    </group>
  );
};

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Eliminates empty void around the campus perimeter with:
 * - 7 crisp Google Mountain View architectural directional wayfinding signposts
 * - Distant silhouettes of Bay View, Shoreline Amphitheatre, Googleplex,
 *   Charleston East, and Google Bldgs 40–43
 * - Instanced perimeter California oak & eucalyptus treeline + Santa Cruz foothill horizon
 */
export const CampusContextAndWayfinding: React.FC = () => {
  const oakMat = useMemo(() => createOakWoodMaterial(2, 1), []);
  const slateMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2c3036',
        roughness: 0.44,
        metalness: 0.65,
      }),
    []
  );

  // Soft atmospheric materials for distant campus architecture
  const distantWallMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#dde2e7',
        roughness: 0.68,
        metalness: 0.1,
      }),
    []
  );
  const distantGlassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#95b2c7',
        roughness: 0.25,
        metalness: 0.55,
      }),
    []
  );
  const distantRoofMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#eef2f5',
        roughness: 0.45,
        metalness: 0.2,
      }),
    []
  );
  const foothillMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#889e8c',
        roughness: 0.96,
        metalness: 0.0,
      }),
    []
  );
  const distantTrunkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#5c4d3e',
        roughness: 0.92,
      }),
    []
  );
  const distantFoliageMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#526b49',
        roughness: 0.88,
      }),
    []
  );

  // Instanced distant tree ring outside walkable bounds (|x| > 78 or z < -48 or z > 84)
  const distantTrees = useMemo(() => {
    const rand = seededRand(90210);
    const items: { x: number; z: number; scale: number; tall: boolean }[] = [];
    for (let i = 0; i < 150; i++) {
      const angle = (i / 150) * Math.PI * 2 + (rand() - 0.5) * 0.06;
      const rx = 86 + rand() * 52;
      const rz = 76 + rand() * 58;
      const x = Math.cos(angle) * rx;
      const z = 16 + Math.sin(angle) * rz;
      // Leave clear sightlines along Joaquin Road extension (z = 11..24)
      if (z > 10 && z < 25 && Math.abs(x) < 120) continue;
      items.push({
        x,
        z,
        scale: 1.0 + rand() * 1.15,
        tall: rand() > 0.55,
      });
    }
    return items;
  }, []);

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!trunkRef.current || !crownRef.current) return;
    distantTrees.forEach((t, i) => {
      const h = (t.tall ? 6.5 : 3.8) * t.scale;
      dummy.position.set(t.x, h * 0.45, t.z);
      dummy.rotation.set(0, i * 1.3, 0);
      dummy.scale.set(t.scale * 0.8, h / 4, t.scale * 0.8);
      dummy.updateMatrix();
      trunkRef.current!.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, h + 1.4 * t.scale, t.z);
      dummy.scale.set(
        t.scale * (t.tall ? 1.5 : 2.2),
        t.scale * (t.tall ? 2.6 : 1.5),
        t.scale * (t.tall ? 1.5 : 2.2)
      );
      dummy.updateMatrix();
      crownRef.current!.setMatrixAt(i, dummy.matrix);
    });
    trunkRef.current.instanceMatrix.needsUpdate = true;
    crownRef.current.instanceMatrix.needsUpdate = true;
  }, [distantTrees, dummy]);

  // Santa Cruz Mountain foothill silhouettes on far horizon
  const foothills = useMemo(() => {
    const hills: { x: number; z: number; sx: number; sy: number; sz: number }[] = [];
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const dist = 215 + (i % 3) * 18;
      // Higher foothills to the southwest/west (Santa Cruz Mountains), lower toward SF Bay (north)
      const mountainWeight = 0.65 + 0.55 * Math.sin(angle - 0.6);
      hills.push({
        x: Math.cos(angle) * dist,
        z: 16 + Math.sin(angle) * dist,
        sx: 46 + (i % 4) * 12,
        sy: Math.max(10, 24 * mountainWeight + (i % 3) * 6),
        sz: 34 + (i % 3) * 10,
      });
    }
    return hills;
  }, []);

  return (
    <group name="campus-context-and-wayfinding">
      {/* === 1. EXTENDED SOFT MEADOW HORIZON SKIRT (ELIMINATES EMPTY VOID) === */}
      <mesh position={[0, -0.22, 16]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[520, 520]} />
        <meshStandardMaterial color="#6e865c" roughness={0.96} metalness={0} />
      </mesh>

      {/* === 2. SEVEN GOOGLE MOUNTAIN VIEW DIRECTIONAL WAYFINDING SIGNPOSTS === */}
      {WAYFINDING_SIGNPOSTS.map((spec) => (
        <CampusSignpost
          key={spec.id}
          spec={spec}
          slateMat={slateMat}
          oakMat={oakMat}
        />
      ))}

      {/* === 3. DISTANT GOOGLE CAMPUS ARCHITECTURAL SILHOUETTES === */}

      {/* NORTH: Bay View Campus Sweeping White Tent Canopies (-25, 0, -118) */}
      <group position={[-25, 0, -118]}>
        <mesh position={[0, 4.5, 0]} material={distantGlassMat}>
          <boxGeometry args={[68, 9, 34]} />
        </mesh>
        {[-22, 0, 22].map((ox, i) => (
          <mesh key={i} position={[ox, 13.5, 0]} scale={[1.35, 0.72, 1.2]} material={distantRoofMat}>
            <coneGeometry args={[12.5, 11, 4]} />
          </mesh>
        ))}
      </group>

      {/* NORTHEAST: Iconic Shoreline Amphitheatre Twin White Peaks (74, 0, -132) */}
      <group position={[74, 0, -132]} rotation={[0, -0.4, 0]}>
        <mesh position={[-11, 13, 0]} material={distantRoofMat}>
          <coneGeometry args={[18, 26, 6]} />
        </mesh>
        <mesh position={[11, 12, 2]} material={distantRoofMat}>
          <coneGeometry args={[17, 24, 6]} />
        </mesh>
        <mesh position={[0, 3.5, 8]} material={distantWallMat}>
          <boxGeometry args={[38, 7, 14]} />
        </mesh>
      </group>

      {/* EAST: Charleston East Curved Roof Campus (118, 0, -6) */}
      <group position={[118, 0, -6]}>
        <mesh position={[0, 5.5, 0]} material={distantGlassMat}>
          <boxGeometry args={[36, 11, 56]} />
        </mesh>
        <mesh position={[0, 12.2, 0]} scale={[1.15, 0.35, 1.65]} material={distantRoofMat}>
          <sphereGeometry args={[18, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      </group>

      {/* SOUTH: Googleplex (1600 Amphitheatre Pkwy) Office Cluster (8, 0, 132) */}
      <group position={[8, 0, 132]}>
        {[
          { pos: [-26, 5.5, 0] as [number, number, number], size: [26, 11, 18] as [number, number, number], col: '#4285F4' },
          { pos: [4, 6.5, -6] as [number, number, number], size: [28, 13, 20] as [number, number, number], col: '#EA4335' },
          { pos: [34, 5.5, 2] as [number, number, number], size: [24, 11, 18] as [number, number, number], col: '#34A853' },
          { pos: [-4, 5.0, 18] as [number, number, number], size: [30, 10, 16] as [number, number, number], col: '#FBBC04' },
        ].map((b, i) => (
          <group key={i} position={b.pos}>
            <mesh material={distantWallMat}>
              <boxGeometry args={b.size} />
            </mesh>
            <mesh position={[0, 0.6, -b.size[2] / 2 - 0.1]} material={distantGlassMat}>
              <planeGeometry args={[b.size[0] * 0.86, b.size[1] * 0.62]} />
            </mesh>
            {/* Subtle Google architectural louver accent stripe */}
            <mesh position={[0, b.size[1] / 2 + 0.35, 0]}>
              <boxGeometry args={[b.size[0] * 0.9, 0.7, b.size[2] * 0.9]} />
              <meshStandardMaterial color={b.col} roughness={0.55} />
            </mesh>
          </group>
        ))}
      </group>

      {/* WEST: Google Buildings 40–43 Along N. Shoreline Blvd (-124, 0, 6) */}
      <group position={[-124, 0, 6]}>
        {[-24, 4, 30].map((oz, i) => (
          <group key={i} position={[0, 5.5, oz]}>
            <mesh material={distantWallMat}>
              <boxGeometry args={[24, 11, 20]} />
            </mesh>
            <mesh position={[12.1, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={distantGlassMat}>
              <planeGeometry args={[17, 7.5]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* === 4. INSTANCED PERIMETER OAK & EUCALYPTUS HORIZON TREELINE === */}
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, distantTrees.length]}
        material={distantTrunkMat}
      >
        <cylinderGeometry args={[0.32, 0.52, 4.0, 6]} />
      </instancedMesh>
      <instancedMesh
        ref={crownRef}
        args={[undefined, undefined, distantTrees.length]}
        material={distantFoliageMat}
      >
        <dodecahedronGeometry args={[2.1, 1]} />
      </instancedMesh>

      {/* === 5. SANTA CRUZ MOUNTAIN FOOTHILL HORIZON SILHOUETTES === */}
      {foothills.map((h, i) => (
        <mesh
          key={`hill-${i}`}
          position={[h.x, -2, h.z]}
          scale={[h.sx, h.sy, h.sz]}
          material={foothillMat}
        >
          <sphereGeometry args={[1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      ))}
    </group>
  );
};
