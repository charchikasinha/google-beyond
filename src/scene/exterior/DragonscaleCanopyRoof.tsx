import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CANOPY_BOUNDS, PODIUM_ELEVATION } from '../../config/worldLayout';
import {
  createBrushedAluminumMaterial,
  createDragonscaleMaterial,
  createGlassFacadeMaterial,
  createOakWoodMaterial,
} from '../../materials/materials';
import { STRUCTURAL_COLUMN_POSITIONS } from './exteriorColliders';

/**
 * Evaluates the sweeping BIG + Heatherwick Gradient Canopy catenary surface height
 * at world coordinates (x, z) inside v2 CANOPY_BOUNDS (x: -48..48, z: -30..5.5).
 *
 * Sweeps from eaveHeight (~8.2 m above ground / 6.4 m above the 1.8 m podium)
 * up to billowing dragonscale crowns at ~18.5 m.
 */
export function evaluateCanopyHeight(x: number, z: number): number {
  const { minX, maxX, minZ, maxZ, eaveHeight, crownHeight } = CANOPY_BOUNDS;
  const u = (x - minX) / (maxX - minX); // 0..1 across 96 m
  const v = (z - minZ) / (maxZ - minZ); // 0..1 across 35.5 m

  const envX = Math.pow(Math.sin(Math.PI * Math.max(0, Math.min(1, u))), 0.58);
  const envZ = Math.pow(Math.sin(Math.PI * Math.max(0, Math.min(1, v))), 0.58);
  const globalDome = envX * envZ;

  // 4 x 2 scalloped catenary dragonscale bays
  const bayWaveX = Math.abs(Math.sin(u * Math.PI * 3));
  const bayWaveZ = Math.abs(Math.sin(v * Math.PI * 2));
  const pillow = Math.pow(bayWaveX * bayWaveZ, 0.52);

  // Subtle welcoming upward flare along the south promenade overhang
  const southFlare = Math.exp(-Math.pow((u - 0.5) / 0.28, 2)) * Math.pow(v, 3) * 0.9;

  const span = crownHeight - eaveHeight;
  return (
    eaveHeight +
    span * (0.4 * globalDome + 0.6 * globalDome * (0.35 + 0.65 * pillow)) +
    southFlare
  );
}

function buildCanopyShellGeometry(
  segX: number,
  segZ: number,
  yOffset: number
): THREE.BufferGeometry {
  const { minX, maxX, minZ, maxZ } = CANOPY_BOUNDS;
  const width = maxX - minX;
  const depth = maxZ - minZ;

  const geom = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position as THREE.BufferAttribute;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;

  for (let i = 0; i < pos.count; i++) {
    const worldX = pos.getX(i) + cx;
    const worldZ = pos.getZ(i) + cz;
    const h = evaluateCanopyHeight(worldX, worldZ) + yOffset;
    pos.setY(i, h);
  }

  geom.computeVertexNormals();
  return geom;
}

interface SkylightSpec {
  id: string;
  position: [number, number, number];
  rotationY: number;
  span: number;
  archRise: number;
}

export const DragonscaleCanopyRoof: React.FC = () => {
  const { minX, maxX, minZ, maxZ } = CANOPY_BOUNDS;
  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;

  const roofGeom = useMemo(() => buildCanopyShellGeometry(72, 42, 0.36), []);
  const soffitGeom = useMemo(() => buildCanopyShellGeometry(64, 36, -0.05), []);

  const dragonscaleMat = useMemo(() => createDragonscaleMaterial(20, 10), []);
  const oakSoffitMat = useMemo(() => {
    const mat = createOakWoodMaterial(16, 8);
    mat.side = THREE.DoubleSide;
    mat.color = new THREE.Color('#dfbe95');
    return mat;
  }, []);
  const fasciaMat = useMemo(() => createBrushedAluminumMaterial(12, 1), []);
  const skylightGlassMat = useMemo(() => createGlassFacadeMaterial(0.36), []);

  const steelMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#EDEBE6',
        roughness: 0.45,
        metalness: 0.18,
      }),
    []
  );

  const mullionMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#34373B',
        roughness: 0.38,
        metalness: 0.72,
      }),
    []
  );

  // Smile-shaped clerestory skylights arrayed across the canopy bays
  const skylights = useMemo<SkylightSpec[]>(() => {
    const items: SkylightSpec[] = [];
    const xCenters = [-30, 0, 30];
    const zCenters = [-20, -6];

    xCenters.forEach((xc, xi) => {
      zCenters.forEach((zc, zi) => {
        const y = evaluateCanopyHeight(xc, zc);
        items.push({
          id: `smile-x-${xi}-${zi}`,
          position: [xc, y + 0.15, zc],
          rotationY: 0,
          span: 13.5,
          archRise: 1.45,
        });
      });
    });

    [-15, 15].forEach((xc, xi) => {
      [-22, -11, -1].forEach((zc, zi) => {
        const y = evaluateCanopyHeight(xc, zc);
        items.push({
          id: `smile-z-${xi}-${zi}`,
          position: [xc, y + 0.12, zc],
          rotationY: Math.PI / 2,
          span: 9.0,
          archRise: 1.1,
        });
      });
    });

    return items;
  }, []);

  const smileArchGeom = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.5, 0);
    shape.quadraticCurveTo(0, 0.22, 0.5, 0);
    shape.quadraticCurveTo(0, -0.04, -0.5, 0);
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: false,
      curveSegments: 16,
    });
  }, []);

  // Perimeter fascia edge strips & interior structural steel roof ribs
  const perimeterRibs = useMemo(() => {
    const buildCurveTube = (points: THREE.Vector3[]) => {
      const curve = new THREE.CatmullRomCurve3(points);
      return new THREE.TubeGeometry(curve, 48, 0.24, 8, false);
    };

    const southPts: THREE.Vector3[] = [];
    const northPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      const x = minX + (i / 32) * (maxX - minX);
      southPts.push(new THREE.Vector3(x, evaluateCanopyHeight(x, maxZ) + 0.16, maxZ));
      northPts.push(new THREE.Vector3(x, evaluateCanopyHeight(x, minZ) + 0.16, minZ));
    }

    const westPts: THREE.Vector3[] = [];
    const eastPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const z = minZ + (i / 24) * (maxZ - minZ);
      westPts.push(new THREE.Vector3(minX, evaluateCanopyHeight(minX, z) + 0.16, z));
      eastPts.push(new THREE.Vector3(maxX, evaluateCanopyHeight(maxX, z) + 0.16, z));
    }

    const interiorRibs: THREE.TubeGeometry[] = [];
    for (const colX of [-44, -14, 14, 44]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) {
        const z = minZ + (i / 24) * (maxZ - minZ);
        pts.push(new THREE.Vector3(colX, evaluateCanopyHeight(colX, z) - 0.18, z));
      }
      interiorRibs.push(buildCurveTube(pts));
    }
    for (const colZ of [-24, -14, -4, 3.2]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 32; i++) {
        const x = minX + (i / 32) * (maxX - minX);
        pts.push(new THREE.Vector3(x, evaluateCanopyHeight(x, colZ) - 0.18, colZ));
      }
      interiorRibs.push(buildCurveTube(pts));
    }

    return {
      edges: [
        buildCurveTube(southPts),
        buildCurveTube(northPts),
        buildCurveTube(westPts),
        buildCurveTube(eastPts),
      ],
      interiorRibs,
    };
  }, [minX, maxX, minZ, maxZ]);

  return (
    <group name="dragonscale-canopy-roof">
      {/* Upper Prismatic Silver-Gray Dragonscale Solar Shingle Canopy */}
      <mesh
        geometry={roofGeom}
        material={dragonscaleMat}
        position={[centerX, 0, centerZ]}
        castShadow
        receiveShadow
      />

      {/* Underside Warm FSC Blond Oak Acoustic Timber Soffit */}
      <mesh
        geometry={soffitGeom}
        material={oakSoffitMat}
        position={[centerX, 0, centerZ]}
        receiveShadow
      />

      {/* Brushed Aluminum Perimeter Eave Fascia */}
      {perimeterRibs.edges.map((geom, i) => (
        <mesh key={`eave-edge-${i}`} geometry={geom} material={fasciaMat} castShadow />
      ))}

      {/* Crisp Off-White Structural Steel Roof Ribs */}
      {perimeterRibs.interiorRibs.map((geom, i) => (
        <mesh key={`steel-rib-${i}`} geometry={geom} material={steelMat} castShadow />
      ))}

      {/* Smile-Shaped Clerestory Skylight Hoods & Glazing */}
      {skylights.map((sk) => (
        <group key={sk.id} position={sk.position} rotation={[0, sk.rotationY, 0]}>
          <mesh
            geometry={smileArchGeom}
            material={skylightGlassMat}
            scale={[sk.span, sk.archRise * 5.2, 1]}
            position={[0, -0.1, -0.07]}
          />
          <mesh material={mullionMat} position={[0, sk.archRise * 0.55, 0]} castShadow>
            <boxGeometry args={[sk.span * 0.84, 0.14, 0.42]} />
          </mesh>
          <mesh position={[0, -0.18, 0]}>
            <boxGeometry args={[sk.span * 0.78, 0.06, 0.65]} />
            <meshStandardMaterial
              color="#fffcf5"
              emissive="#fff6e0"
              emissiveIntensity={0.35}
              roughness={0.4}
            />
          </mesh>
        </group>
      ))}

      {/* Cruciform Architectural Steel Columns Rising from the Elevated Podium (Y = 1.8 m) */}
      {STRUCTURAL_COLUMN_POSITIONS.map(([x, z], idx) => {
        const topY = evaluateCanopyHeight(x, z) - 0.15;
        const colH = Math.max(4.0, topY - PODIUM_ELEVATION);
        return (
          <group key={`cruciform-col-${idx}`} position={[x, PODIUM_ELEVATION, z]}>
            <mesh position={[0, colH / 2, 0]} material={steelMat} castShadow receiveShadow>
              <boxGeometry args={[0.46, colH, 0.15]} />
            </mesh>
            <mesh position={[0, colH / 2, 0]} material={steelMat} castShadow receiveShadow>
              <boxGeometry args={[0.15, colH, 0.46]} />
            </mesh>
            <mesh position={[0, 0.16, 0]} material={mullionMat} receiveShadow>
              <cylinderGeometry args={[0.36, 0.4, 0.32, 8]} />
            </mesh>
            {[
              [0.35, 0],
              [-0.35, 0],
              [0, 0.35],
              [0, -0.35],
            ].map(([rx, rz], sIdx) => (
              <mesh
                key={sIdx}
                position={[rx * 1.35, colH - 0.9, rz * 1.35]}
                rotation={[rz * 0.85, 0, -rx * 0.85]}
                material={steelMat}
                castShadow
              >
                <cylinderGeometry args={[0.065, 0.085, 2.1, 8]} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};
