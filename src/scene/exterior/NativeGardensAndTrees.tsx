import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { HALO_KNOLL } from '../../config/worldLayout';
import { createBarkMaterial, createGrassMaterial } from '../../materials/materials';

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

/**
 * Ensures trees, bunchgrasses, and pollinator flowers stay clear of:
 * - Elevated Gradient Canopy podium, stairs, ramps (x: -50..50, z: -32..9)
 * - Joaquin Road & both sidewalks (z: 8.5..26.5)
 * - Outdoor Art Plaza paved zones & sculptures (x: -42..26, z: 26..63)
 * - Halo's grassy knoll crown (within 9.5 m of (30, 52))
 * - South Green Loop path (z: 66..73)
 */
function isOutsideHardscape(x: number, z: number): boolean {
  if (x > -50 && x < 50 && z > -32 && z < 9.5) return false;
  if (z >= 8.5 && z <= 26.8) return false;
  if (x > -42 && x < 26 && z > 25.5 && z < 63.5) return false;
  if (Math.hypot(x - HALO_KNOLL.centerX, z - HALO_KNOLL.centerZ) < 9.5) return false;
  if (z > 66 && z < 73 && x > -58 && x < 58) return false;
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

  const trees = useMemo<TreePlacement[]>(() => {
    const rand = seededRandom(4209);
    const list: TreePlacement[] = [];

    const heroCoords: [number, number, number][] = [
      // North woodland backdrop behind Gradient Canopy
      [-36, -38, 1.25],
      [-16, -39, 1.35],
      [4, -38, 1.4],
      [24, -39, 1.3],
      [42, -37, 1.2],
      // West oak border flanking Google Store & Art Walk
      [-58, -18, 1.25],
      [-58, 0, 1.3],
      [-54, 34, 1.25],
      [-56, 52, 1.35],
      [-46, 62, 1.2],
      // East oak grove framing Elevated Café Patio & Halo's Knoll
      [56, -16, 1.25],
      [58, 2, 1.3],
      [52, 34, 1.25],
      [50, 50, 1.35],
      [46, 64, 1.25],
      // Charleston Park South Woodland beyond Green Loop
      [-32, 75, 1.3],
      [-10, 76, 1.25],
      [12, 75, 1.35],
      [34, 75, 1.25],
    ];

    for (const [x, z, scale] of heroCoords) {
      list.push({ x, z, scale, rotY: rand() * Math.PI * 2 });
    }

    let attempts = 0;
    while (list.length < 44 && attempts < 600) {
      attempts++;
      const x = -70 + rand() * 140;
      const z = -42 + rand() * 118;
      if (!isOutsideHardscape(x, z)) continue;
      if (list.some((t) => Math.hypot(t.x - x, t.z - z) < 7.5)) continue;
      list.push({
        x,
        z,
        scale: 0.85 + rand() * 0.55,
        rotY: rand() * Math.PI * 2,
      });
    }

    return list;
  }, []);

  const grasses = useMemo<GrassPlacement[]>(() => {
    const rand = seededRandom(8893);
    const list: GrassPlacement[] = [];
    let attempts = 0;
    while (list.length < 300 && attempts < 2200) {
      attempts++;
      const x = -70 + rand() * 140;
      const z = -42 + rand() * 118;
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

  const flowers = useMemo<GrassPlacement[]>(() => {
    const rand = seededRandom(31417);
    const list: GrassPlacement[] = [];

    const bedCenters: [number, number, number][] = [
      [44, 42, 7],
      [44, 58, 7],
      [38, 34, 5],
      [-48, 42, 6],
      [-48, 56, 6],
      [-22, 68, 7],
      [18, 68, 7],
      [0, -36, 8],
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

  useEffect(() => {
    if (!trunkRef.current || !canopyMainRef.current || !canopyUpperRef.current) return;

    trees.forEach((t, i) => {
      dummy.position.set(t.x, 1.8 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0.04);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      trunkRef.current!.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 4.3 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.scale * 1.45, t.scale * 0.92, t.scale * 1.35);
      dummy.updateMatrix();
      canopyMainRef.current!.setMatrixAt(i, dummy.matrix);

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

  const berms = useMemo(
    () => [
      { pos: [-60, -0.4, -20] as [number, number, number], scale: [12, 2.0, 16] as [number, number, number] },
      { pos: [0, -0.5, -40] as [number, number, number], scale: [36, 2.4, 9] as [number, number, number] },
      { pos: [60, -0.4, -14] as [number, number, number], scale: [12, 2.0, 18] as [number, number, number] },
      { pos: [58, -0.35, 48] as [number, number, number], scale: [13, 1.9, 16] as [number, number, number] },
      { pos: [-58, -0.35, 48] as [number, number, number], scale: [12, 1.9, 18] as [number, number, number] },
      { pos: [-26, -0.45, 76] as [number, number, number], scale: [20, 1.7, 7] as [number, number, number] },
      { pos: [26, -0.45, 76] as [number, number, number], scale: [20, 1.7, 7] as [number, number, number] },
    ],
    []
  );

  return (
    <group name="native-gardens-and-trees">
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

      {/* Mossy Garden Boulder near Southwest Art Walk Oak Grove (hosts Golden Chrome Dino) */}
      <mesh position={[-44.5, 0.22, 48.0]} scale={[1.2, 0.55, 0.95]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.7, 1]} />
        <meshStandardMaterial color="#7d7a72" roughness={0.92} />
      </mesh>

      {/* Instanced California Coast Live Oaks */}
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

      {/* Instanced Native Bunchgrasses (Wind-Animated) */}
      <instancedMesh
        ref={grassRef}
        args={[undefined, undefined, grasses.length]}
        material={bunchgrassMat}
      >
        <coneGeometry args={[0.38, 0.65, 6]} />
      </instancedMesh>

      {/* Instanced Pollinator Wildflowers (Wind-Animated) */}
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
