import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createBarkMaterial, createGrassMaterial } from '../../materials/materials';

/**
 * Deterministic PRNG so California oak groves, bunchgrasses, and poppy meadows
 * always appear in the exact same balanced positions.
 */
function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface TreePlacement {
  x: number;
  z: number;
  scale: number;
  rotY: number;
}

interface GrassPlacement {
  x: number;
  z: number;
  scale: number;
  rotY: number;
  phase: number;
}

function isOutsideHardscape(x: number, z: number): boolean {
  // Keep clear of Canopy building + promenade + Café patio
  if (x > -44 && x < 46 && z > -36 && z < 26) return false;
  // Keep clear of Outdoor Plaza
  if (x > -42 && x < 42 && z >= 22 && z < 52) return false;
  // Keep clear of Public Art Walk
  if (x > -51 && x < -31 && z > 7 && z < 47) return false;
  // Keep clear of South Green Loop road corridor
  if (z > 53 && z < 60 && x > -56 && x < 56) return false;
  return true;
}

export const NativeGardensAndTrees: React.FC = () => {
  const barkMat = useMemo(() => createBarkMaterial(1, 3), []);
  const bermGrassMat = useMemo(() => createGrassMaterial(5, 5), []);

  const oakCanopyDarkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#4B6342',
        roughness: 0.86,
        metalness: 0.0,
      }),
    []
  );
  const oakCanopyLightMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#698254',
        roughness: 0.84,
        metalness: 0.0,
      }),
    []
  );
  const bunchgrassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#9CA87C',
        roughness: 0.88,
        metalness: 0.0,
      }),
    []
  );
  const poppyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#F28C18',
        roughness: 0.72,
        metalness: 0.0,
      }),
    []
  );

  // Curated + procedurally distributed Coast Live Oaks around perimeter woodlands
  const trees = useMemo<TreePlacement[]>(() => {
    const rand = seededRandom(4207);
    const list: TreePlacement[] = [];

    // Hero perimeter Coast Live Oaks framing the campus
    const heroCoords: [number, number, number][] = [
      // North woodland backdrop behind Huddle & Canopy
      [-34, -44, 1.25],
      [-18, -46, 1.35],
      [0, -45, 1.4],
      [18, -46, 1.3],
      [34, -43, 1.2],
      [-48, -36, 1.15],
      [50, -34, 1.25],
      // East native oak grove flanking Café patio & gardens
      [52, -16, 1.2],
      [56, 2, 1.35],
      [52, 18, 1.15],
      [60, 28, 1.25],
      [50, 44, 1.3],
      // West oak border flanking Art Walk
      [-58, -18, 1.25],
      [-60, 4, 1.35],
      [-58, 22, 1.2],
      [-60, 40, 1.3],
      [-52, 50, 1.15],
      // South-west & South-east arrival oaks beyond Green Loop
      [-32, 63, 1.3],
      [-12, 64, 1.15],
      [14, 64, 1.2],
      [34, 62, 1.35],
    ];

    for (const [x, z, scale] of heroCoords) {
      list.push({ x, z, scale, rotY: rand() * Math.PI * 2 });
    }

    // Fill outer woodland ring up to 44 oaks
    let attempts = 0;
    while (list.length < 44 && attempts < 500) {
      attempts++;
      const x = -70 + rand() * 140;
      const z = -56 + rand() * 122;
      if (!isOutsideHardscape(x, z)) continue;
      // Avoid crowding existing oaks
      const tooClose = list.some(
        (t) => Math.hypot(t.x - x, t.z - z) < 7.5
      );
      if (tooClose) continue;
      list.push({
        x,
        z,
        scale: 0.85 + rand() * 0.55,
        rotY: rand() * Math.PI * 2,
      });
    }

    return list;
  }, []);

  // Native California bunchgrass tufts (InstancedMesh)
  const grasses = useMemo<GrassPlacement[]>(() => {
    const rand = seededRandom(8891);
    const list: GrassPlacement[] = [];
    let attempts = 0;
    while (list.length < 300 && attempts < 2000) {
      attempts++;
      const x = -70 + rand() * 140;
      const z = -54 + rand() * 120;
      if (!isOutsideHardscape(x, z)) continue;
      list.push({
        x,
        z,
        scale: 0.55 + rand() * 0.85,
        rotY: rand() * Math.PI * 2,
        phase: rand() * Math.PI * 2,
      });
    }
    return list;
  }, []);

  // Pollinator wildflower clusters (California Poppies & golden yarrow)
  const flowers = useMemo<GrassPlacement[]>(() => {
    const rand = seededRandom(31415);
    const list: GrassPlacement[] = [];

    // Concentrated vibrant pollinator beds along the east garden, Art Walk border & south loop
    const bedCenters: [number, number, number][] = [
      [48, 28, 7],
      [48, 12, 6],
      [48, -6, 6],
      [-54, 16, 6],
      [-54, 34, 6],
      [-26, 54, 7],
      [26, 54, 7],
      [0, -40, 8],
    ];

    for (const [cx, cz, radius] of bedCenters) {
      for (let i = 0; i < 28; i++) {
        const angle = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * radius;
        const x = cx + Math.cos(angle) * r;
        const z = cz + Math.sin(angle) * r;
        if (!isOutsideHardscape(x, z)) continue;
        list.push({
          x,
          z,
          scale: 0.45 + rand() * 0.65,
          rotY: rand() * Math.PI * 2,
          phase: rand() * Math.PI * 2,
        });
      }
    }
    return list;
  }, []);

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyMainRef = useRef<THREE.InstancedMesh>(null);
  const canopyUpperRef = useRef<THREE.InstancedMesh>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Populate static oak tree instances once
  useEffect(() => {
    if (!trunkRef.current || !canopyMainRef.current || !canopyUpperRef.current) return;

    trees.forEach((t, i) => {
      // Trunk
      dummy.position.set(t.x, 1.8 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0.04);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      trunkRef.current!.setMatrixAt(i, dummy.matrix);

      // Broad lower Coast Live Oak dome
      dummy.position.set(t.x, 4.3 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.scale * 1.45, t.scale * 0.92, t.scale * 1.35);
      dummy.updateMatrix();
      canopyMainRef.current!.setMatrixAt(i, dummy.matrix);

      // Offset sunlit upper crown cluster
      dummy.position.set(
        t.x + Math.cos(t.rotY) * 0.9 * t.scale,
        5.5 * t.scale,
        t.z + Math.sin(t.rotY) * 0.9 * t.scale
      );
      dummy.rotation.set(0, t.rotY + 1.1, 0);
      dummy.scale.set(t.scale * 1.05, t.scale * 0.78, t.scale * 1.0);
      dummy.updateMatrix();
      canopyUpperRef.current!.setMatrixAt(i, dummy.matrix);
    });

    trunkRef.current.instanceMatrix.needsUpdate = true;
    canopyMainRef.current.instanceMatrix.needsUpdate = true;
    canopyUpperRef.current.instanceMatrix.needsUpdate = true;
  }, [trees, dummy]);

  // Initial population of grass & pollinator flowers
  useEffect(() => {
    if (grassRef.current) {
      grasses.forEach((g, i) => {
        dummy.position.set(g.x, 0.28 * g.scale, g.z);
        dummy.rotation.set(0, g.rotY, 0);
        dummy.scale.set(g.scale, g.scale, g.scale);
        dummy.updateMatrix();
        grassRef.current!.setMatrixAt(i, dummy.matrix);
      });
      grassRef.current.instanceMatrix.needsUpdate = true;
    }

    if (flowerRef.current) {
      const color = new THREE.Color();
      const palette = ['#F28C18', '#F7A834', '#E86A17', '#F4D35E', '#A890C4'];
      flowers.forEach((f, i) => {
        dummy.position.set(f.x, 0.24 * f.scale, f.z);
        dummy.rotation.set(0, f.rotY, 0);
        dummy.scale.set(f.scale, f.scale, f.scale);
        dummy.updateMatrix();
        flowerRef.current!.setMatrixAt(i, dummy.matrix);
        color.set(palette[i % palette.length]);
        flowerRef.current!.setColorAt(i, color);
      });
      flowerRef.current.instanceMatrix.needsUpdate = true;
      if (flowerRef.current.instanceColor) {
        flowerRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [grasses, flowers, dummy]);

  // Smooth gentle California bay-breeze wind sway in useFrame (throttled every 2nd frame for 60fps)
  const frameCounter = useRef(0);
  useFrame(({ clock }) => {
    frameCounter.current++;
    if (frameCounter.current % 2 !== 0) return;
    const t = clock.getElapsedTime();

    if (grassRef.current) {
      for (let i = 0; i < grasses.length; i++) {
        const g = grasses[i];
        const sway = Math.sin(t * 1.6 + g.phase) * 0.11;
        dummy.position.set(g.x, 0.28 * g.scale, g.z);
        dummy.rotation.set(sway, g.rotY, sway * 0.6);
        dummy.scale.set(g.scale, g.scale, g.scale);
        dummy.updateMatrix();
        grassRef.current.setMatrixAt(i, dummy.matrix);
      }
      grassRef.current.instanceMatrix.needsUpdate = true;
    }

    if (flowerRef.current) {
      for (let i = 0; i < flowers.length; i++) {
        const f = flowers[i];
        const sway = Math.sin(t * 1.9 + f.phase) * 0.14;
        dummy.position.set(f.x, 0.24 * f.scale, f.z);
        dummy.rotation.set(sway, f.rotY, -sway * 0.5);
        dummy.scale.set(f.scale, f.scale, f.scale);
        dummy.updateMatrix();
        flowerRef.current.setMatrixAt(i, dummy.matrix);
      }
      flowerRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  // Landscaped perimeter earth berms
  const berms = useMemo(
    () => [
      { pos: [-58, -0.4, -30] as [number, number, number], scale: [14, 2.2, 18] as [number, number, number] },
      { pos: [0, -0.5, -48] as [number, number, number], scale: [34, 2.6, 12] as [number, number, number] },
      { pos: [58, -0.4, -18] as [number, number, number], scale: [14, 2.1, 22] as [number, number, number] },
      { pos: [56, -0.35, 36] as [number, number, number], scale: [13, 1.8, 16] as [number, number, number] },
      { pos: [-62, -0.35, 34] as [number, number, number], scale: [12, 1.9, 18] as [number, number, number] },
      { pos: [-26, -0.45, 64] as [number, number, number], scale: [18, 1.6, 8] as [number, number, number] },
      { pos: [26, -0.45, 64] as [number, number, number], scale: [18, 1.6, 8] as [number, number, number] },
    ],
    []
  );

  return (
    <group name="native-gardens-and-trees">
      {/* === SCULPTED LANDSCAPED PERIMETER BERMS === */}
      {berms.map((b, i) => (
        <mesh
          key={`berm-${i}`}
          position={b.pos}
          scale={b.scale}
          material={bermGrassMat}
          receiveShadow
        >
          <sphereGeometry args={[1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      ))}

      {/* === RAINWATER HARVESTING BIOSWALE BASIN (East Plaza Edge) === */}
      <group position={[26, 0.02, 24.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[2.3, 24]} />
          <meshStandardMaterial color="#8c8880" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.45, 24]} />
          <meshStandardMaterial
            color="#5b8ca8"
            roughness={0.14}
            metalness={0.25}
            transparent
            opacity={0.78}
          />
        </mesh>
      </group>

      {/* === MOSSY GARDEN BOULDER (Near Art Walk Oak Grove) === */}
      <mesh position={[-48.5, 0.22, 11.5]} scale={[1.2, 0.55, 0.95]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.7, 1]} />
        <meshStandardMaterial color="#7d7a72" roughness={0.92} />
      </mesh>

      {/* === INSTANCED CALIFORNIA COAST LIVE OAKS === */}
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, trees.length]}
        material={barkMat}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.24, 0.42, 3.6, 8]} />
      </instancedMesh>

      <instancedMesh
        ref={canopyMainRef}
        args={[undefined, undefined, trees.length]}
        material={oakCanopyDarkMat}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[2.3, 1]} />
      </instancedMesh>

      <instancedMesh
        ref={canopyUpperRef}
        args={[undefined, undefined, trees.length]}
        material={oakCanopyLightMat}
        castShadow
      >
        <dodecahedronGeometry args={[1.85, 1]} />
      </instancedMesh>

      {/* === INSTANCED NATIVE BUNCHGRASSES (WIND-ANIMATED) === */}
      <instancedMesh
        ref={grassRef}
        args={[undefined, undefined, grasses.length]}
        material={bunchgrassMat}
      >
        <coneGeometry args={[0.38, 0.65, 6]} />
      </instancedMesh>

      {/* === INSTANCED POLLINATOR WILDFLOWERS (WIND-ANIMATED) === */}
      <instancedMesh
        ref={flowerRef}
        args={[undefined, undefined, flowers.length]}
        material={poppyMat}
      >
        <dodecahedronGeometry args={[0.24, 0]} />
      </instancedMesh>
    </group>
  );
};
