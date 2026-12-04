import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CANOPY_BOUNDS } from '../../config/worldLayout';
import {
  createBrushedAluminumMaterial,
  createDragonscaleMaterial,
  createGlassFacadeMaterial,
  createOakWoodMaterial,
} from '../../materials/materials';
import { STRUCTURAL_COLUMN_POSITIONS } from './exteriorColliders';

/**
 * Evaluates the sweeping BIG + Heatherwick Gradient Canopy catenary surface height
 * at world coordinates (x, z) inside CANOPY_BOUNDS.
 *
 * Produces a 4 x 3 grid of pillowed tent-like dragonscale bays that sweep down
 * gracefully to ~9.5 m at the perimeter eaves and billow up to ~16.8 m crowns.
 */
export function evaluateCanopyHeight(x: number, z: number): number {
  const { minX, maxX, minZ, maxZ, eaveHeight, crownHeight } = CANOPY_BOUNDS;
  const u = (x - minX) / (maxX - minX); // 0..1 across 90 m
  const v = (z - minZ) / (maxZ - minZ); // 0..1 across 60 m

  // Smooth global envelope: zero at perimeter eaves, 1 across interior bays
  const envX = Math.pow(Math.sin(Math.PI * Math.max(0, Math.min(1, u))), 0.62);
  const envZ = Math.pow(Math.sin(Math.PI * Math.max(0, Math.min(1, v))), 0.62);
  const globalDome = envX * envZ;

  // 4 x 3 scalloped catenary bays creating the iconic tent-like undulations
  const bayWaveX = Math.abs(Math.sin(u * Math.PI * 3));
  const bayWaveZ = Math.abs(Math.sin(v * Math.PI * 2));
  const pillow = Math.pow(bayWaveX * bayWaveZ, 0.55);

  // Subtle upward flare along the south entrance overhang for a welcoming gesture
  const southGesture = Math.exp(-Math.pow((u - 0.5) / 0.24, 2)) * Math.pow(v, 3) * 1.1;

  const span = crownHeight - eaveHeight;
  return eaveHeight + span * (0.42 * globalDome + 0.58 * globalDome * (0.35 + 0.65 * pillow)) + southGesture;
}

/**
 * Builds an undulating BufferGeometry grid for either the upper dragonscale roof
 * or the lower FSC blond oak acoustic soffit.
 */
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
    const localX = pos.getX(i);
    const localZ = pos.getZ(i);
    const worldX = localX + cx;
    const worldZ = localZ + cz;
    const h = evaluateCanopyHeight(worldX, worldZ) + yOffset;
    pos.setY(i, h);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates an arched "smile-shaped" clerestory skylight rib & glazing strip
 * running along either an X-bay seam or a Z-bay seam.
 */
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

  const roofGeom = useMemo(() => buildCanopyShellGeometry(72, 48, 0.35), []);
  const soffitGeom = useMemo(() => buildCanopyShellGeometry(64, 42, -0.05), []);

  const dragonscaleMat = useMemo(() => createDragonscaleMaterial(18, 12), []);
  const oakSoffitMat = useMemo(() => {
    const mat = createOakWoodMaterial(14, 10);
    mat.side = THREE.DoubleSide;
    mat.color = new THREE.Color('#dfbe95');
    return mat;
  }, []);
  const fasciaMat = useMemo(() => createBrushedAluminumMaterial(10, 1), []);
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
    const zCenters = [-20, 4];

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

    // Secondary transverse smile clerestories along the central spine
    [-15, 15].forEach((xc, xi) => {
      [-26, -6, 14].forEach((zc, zi) => {
        const y = evaluateCanopyHeight(xc, zc);
        items.push({
          id: `smile-z-${xi}-${zi}`,
          position: [xc, y + 0.12, zc],
          rotationY: Math.PI / 2,
          span: 10.5,
          archRise: 1.15,
        });
      });
    });

    return items;
  }, []);

  // Reusable crescent skylight geometry (curved lens rib)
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

  // Perimeter fascia edge strips following the undulating canopy eave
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

    // Interior structural steel arch ribs along the 4 column lines
    const interiorRibs: THREE.TubeGeometry[] = [];
    for (const colX of [-40, -14, 14, 42]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) {
        const z = minZ + (i / 24) * (maxZ - minZ);
        pts.push(new THREE.Vector3(colX, evaluateCanopyHeight(colX, z) - 0.18, z));
      }
      interiorRibs.push(buildCurveTube(pts));
    }
    for (const colZ of [-32, -14, 10, 23]) {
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
        <mesh
          key={`eave-edge-${i}`}
          geometry={geom}
          material={fasciaMat}
          castShadow
        />
      ))}

      {/* Crisp Off-White Structural Steel Roof Ribs */}
      {perimeterRibs.interiorRibs.map((geom, i) => (
        <mesh
          key={`steel-rib-${i}`}
          geometry={geom}
          material={steelMat}
          castShadow
        />
      ))}

      {/* Smile-Shaped Clerestory Skylight Hoods & Glazing */}
      {skylights.map((sk) => (
        <group
          key={sk.id}
          position={sk.position}
          rotation={[0, sk.rotationY, 0]}
        >
          {/* Curved skylight glazing lens */}
          <mesh
            geometry={smileArchGeom}
            material={skylightGlassMat}
            scale={[sk.span, sk.archRise * 5.2, 1]}
            position={[0, -0.1, -0.07]}
          />
          {/* Top anodized frame brow */}
          <mesh
            material={mullionMat}
            position={[0, sk.archRise * 0.55, 0]}
            castShadow
          >
            <boxGeometry args={[sk.span * 0.84, 0.14, 0.42]} />
          </mesh>
          {/* Subtle glowing daylight diffuser bar underneath */}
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

      {/* Cruciform Architectural Steel Columns & 4-Way Mast Capitals */}
      {STRUCTURAL_COLUMN_POSITIONS.map(([x, z], idx) => {
        const colH = evaluateCanopyHeight(x, z) - 0.15;
        return (
          <group key={`cruciform-col-${idx}`} position={[x, 0, z]}>
            {/* Cruciform (+) steel shaft */}
            <mesh position={[0, colH / 2, 0]} material={steelMat} castShadow receiveShadow>
              <boxGeometry args={[0.48, colH, 0.16]} />
            </mesh>
            <mesh position={[0, colH / 2, 0]} material={steelMat} castShadow receiveShadow>
              <boxGeometry args={[0.16, colH, 0.48]} />
            </mesh>

            {/* Architectural base plinth collar */}
            <mesh position={[0, 0.18, 0]} material={mullionMat} receiveShadow>
              <cylinderGeometry args={[0.38, 0.42, 0.36, 8]} />
            </mesh>

            {/* 4-way splayed steel mast struts meeting the canopy ribs */}
            {[
              [0.35, 0],
              [-0.35, 0],
              [0, 0.35],
              [0, -0.35],
            ].map(([rx, rz], sIdx) => (
              <mesh
                key={sIdx}
                position={[rx * 1.4, colH - 0.95, rz * 1.4]}
                rotation={[rz * 0.85, 0, -rx * 0.85]}
                material={steelMat}
                castShadow
              >
                <cylinderGeometry args={[0.07, 0.09, 2.2, 8]} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};
