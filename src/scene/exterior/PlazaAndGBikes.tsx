import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import {
  HALO_KNOLL,
  SEAT_POINTS,
  WORLD_BOUNDS,
} from '../../config/worldLayout';
import {
  createBrushedAluminumMaterial,
  createConcreteMaterial,
  createGrassMaterial,
  createOakWoodMaterial,
  createStonePaverMaterial,
} from '../../materials/materials';
import { useAppStore } from '../../store/useAppStore';
import { SeatPoint } from '../../types/world';

const GOOGLE_BIKE_COLORS = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];

interface InteractiveBenchProps {
  seat: SeatPoint;
  length?: number;
  rotationY?: number;
  oakMat: THREE.Material;
  concreteMat: THREE.Material;
}

const InteractiveTimberBench: React.FC<InteractiveBenchProps> = ({
  seat,
  length = 5.4,
  rotationY = 0,
  oakMat,
  concreteMat,
}) => {
  const [hovered, setHovered] = useState(false);

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    useAppStore.getState().sitAt(seat);
  };

  return (
    <group
      position={[seat.position[0], 0, seat.position[2]]}
      rotation={[0, rotationY, 0]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {[-length * 0.36, 0, length * 0.36].map((ox, i) => (
        <mesh key={i} position={[ox, 0.24, 0]} material={concreteMat} castShadow receiveShadow>
          <boxGeometry args={[0.4, 0.48, 1.3]} />
        </mesh>
      ))}
      <mesh position={[0, 0.5, 0.12]} material={oakMat} castShadow receiveShadow>
        <boxGeometry args={[length, 0.1, 0.9]} />
      </mesh>
      <mesh position={[0, 0.84, -0.34]} material={oakMat} castShadow receiveShadow>
        <boxGeometry args={[length, 0.1, 0.44]} />
      </mesh>
      {hovered && (
        <mesh position={[0, 0.56, 0.12]}>
          <boxGeometry args={[length + 0.04, 0.02, 0.92]} />
          <meshStandardMaterial
            color="#4285F4"
            emissive="#4285F4"
            emissiveIntensity={0.65}
            transparent
            opacity={0.5}
          />
        </mesh>
      )}
    </group>
  );
};

interface GBikeProps {
  position: [number, number, number];
  color: string;
  metalMat: THREE.Material;
  tireMat: THREE.Material;
}

const GBike: React.FC<GBikeProps> = ({ position, color, metalMat, tireMat }) => {
  const frameMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.32,
        metalness: 0.22,
      }),
    [color]
  );

  return (
    <group position={position}>
      {[-0.52, 0.52].map((wx, idx) => (
        <group key={idx} position={[wx, 0.34, 0]}>
          <mesh material={tireMat} castShadow>
            <torusGeometry args={[0.31, 0.035, 8, 20]} />
          </mesh>
          <mesh material={metalMat}>
            <torusGeometry args={[0.27, 0.014, 6, 16]} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={metalMat}>
            <cylinderGeometry args={[0.03, 0.03, 0.08, 8]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.46, 0]} rotation={[0, 0, 0.18]} material={frameMat} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 0.92, 8]} />
      </mesh>
      <mesh position={[-0.24, 0.64, 0]} rotation={[0, 0, 0.22]} material={frameMat} castShadow>
        <cylinderGeometry args={[0.022, 0.024, 0.56, 8]} />
      </mesh>
      <mesh position={[0.42, 0.62, 0]} rotation={[0, 0, -0.22]} material={frameMat} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.62, 8]} />
      </mesh>
      <mesh position={[-0.31, 0.92, 0]} material={tireMat} castShadow>
        <boxGeometry args={[0.24, 0.06, 0.14]} />
      </mesh>
      <mesh position={[0.34, 0.94, 0]} rotation={[Math.PI / 2, 0, 0]} material={metalMat}>
        <cylinderGeometry args={[0.016, 0.016, 0.52, 8]} />
      </mesh>
      <mesh position={[0.56, 0.82, 0]} material={metalMat} castShadow>
        <boxGeometry args={[0.28, 0.22, 0.34]} />
      </mesh>
    </group>
  );
};

/**
 * Builds the exact +0.80 m radial cosine-dome grassy knoll for Halo at (30, 52),
 * matching getGroundHeightAt(x, z) so Halo and walking visitors sit flush with zero clipping.
 */
function buildHaloKnollGeometry(): THREE.BufferGeometry {
  const radius = HALO_KNOLL.radius;
  const height = HALO_KNOLL.height;
  const geom = new THREE.PlaneGeometry(radius * 2, radius * 2, 36, 36);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    if (dist < radius) {
      const y = height * (0.5 + 0.5 * Math.cos((Math.PI * dist) / radius));
      pos.setY(i, y);
    } else {
      pos.setY(i, -0.02);
    }
  }
  geom.computeVertexNormals();
  return geom;
}

export const PlazaAndGBikes: React.FC = () => {
  const timeOfDay = useAppStore((s) => s.timeOfDay);
  const isEvening =
    timeOfDay === 'night' || timeOfDay === 'sunset' || timeOfDay === 'golden-hour';

  const grassMat = useMemo(() => createGrassMaterial(26, 22), []);
  const knollGrassMat = useMemo(() => createGrassMaterial(4, 4), []);
  const paverMat = useMemo(() => createStonePaverMaterial(16, 12), []);
  const concreteMat = useMemo(() => createConcreteMaterial(8, 6), []);
  const oakMat = useMemo(() => createOakWoodMaterial(3, 1), []);
  const metalMat = useMemo(() => createBrushedAluminumMaterial(1, 1), []);
  const haloKnollGeom = useMemo(() => buildHaloKnollGeometry(), []);

  const darkMetalMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2c3035',
        roughness: 0.45,
        metalness: 0.72,
      }),
    []
  );

  const tireMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#232528',
        roughness: 0.88,
        metalness: 0.05,
      }),
    []
  );

  const greenLoopMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#c4beb2',
        roughness: 0.82,
        metalness: 0.02,
      }),
    []
  );

  // Curved North Bayshore Green Loop sweeping south of Charleston Park & Art Plaza
  const greenLoopGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-64, 0.015, 28),
      new THREE.Vector3(-56, 0.015, 52),
      new THREE.Vector3(-34, 0.015, 68),
      new THREE.Vector3(0, 0.015, 70),
      new THREE.Vector3(36, 0.015, 68),
      new THREE.Vector3(56, 0.015, 50),
      new THREE.Vector3(62, 0.015, 28),
    ]);

    const divisions = 84;
    const halfW = 1.85;
    const pts = curve.getPoints(divisions);
    const positions: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= divisions; i++) {
      const p = pts[i];
      const tangent = curve.getTangent(i / divisions).normalize();
      const sideX = -tangent.z;
      const sideZ = tangent.x;
      positions.push(p.x - sideX * halfW, 0.015, p.z - sideZ * halfW);
      positions.push(p.x + sideX * halfW, 0.015, p.z + sideZ * halfW);
      normals.push(0, 1, 0, 0, 1, 0);
      if (i < divisions) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geom.setIndex(indices);
    return geom;
  }, []);

  const plazaWestSeat = SEAT_POINTS.find((s) => s.id === 'seat-plaza-west');
  const plazaEastSeat = SEAT_POINTS.find((s) => s.id === 'seat-plaza-east');
  const artWalkSeat = SEAT_POINTS.find((s) => s.id === 'seat-garden-oak');

  const bollardPositions: [number, number][] = useMemo(
    () => [
      // North sidewalk framing stairs & crosswalks
      [-30, 9.6],
      [-16, 9.6],
      [-7, 9.6],
      [7, 9.6],
      [16, 9.6],
      [30, 9.6],
      // South sidewalk & Art Plaza arrival
      [-28, 25.4],
      [-18, 25.4],
      [-5, 25.4],
      [5, 25.4],
      [18, 25.4],
      [28, 25.4],
      // Art Plaza pathways
      [-22, 42],
      [2, 46],
      [18, 42],
      [-26, 56],
    ],
    []
  );

  const worldW = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
  const worldCX = (WORLD_BOUNDS.minX + WORLD_BOUNDS.maxX) / 2;

  // Split base grass north & south of Joaquin Road corridor (z = 9.5..25.5) so
  // the recessed asphalt roadway (ROAD_Y = -0.06) and bike lanes are never occluded.
  const northGrassMinZ = WORLD_BOUNDS.minZ - 12;
  const northGrassMaxZ = 9.5;
  const southGrassMinZ = 25.5;
  const southGrassMaxZ = WORLD_BOUNDS.maxZ + 12;

  return (
    <group name="plaza-and-gbikes">
      {/* === BASE CAMPUS TERRAIN (SPLIT NORTH & SOUTH OF JOAQUIN RD) === */}
      <mesh
        position={[worldCX, -0.02, (northGrassMinZ + northGrassMaxZ) / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={grassMat}
        receiveShadow
      >
        <planeGeometry args={[worldW + 24, northGrassMaxZ - northGrassMinZ]} />
      </mesh>
      <mesh
        position={[worldCX, -0.02, (southGrassMinZ + southGrassMaxZ) / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={grassMat}
        receiveShadow
      >
        <planeGeometry args={[worldW + 24, southGrassMaxZ - southGrassMinZ]} />
      </mesh>

      {/* === OUTDOOR ART PLAZA STONE PAVERS ACROSS JOAQUIN RD (z = 26..64) === */}
      {/* Main Central & West Art Plaza Deck (hosts The Orb, Go, Rockspinner) */}
      <mesh
        position={[-8, 0.005, 43]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={paverMat}
        receiveShadow
      >
        <planeGeometry args={[56, 34]} />
      </mesh>

      {/* Southwest Sculpture Promenade (links Go, Curious, Quantum Meditation II) */}
      <mesh
        position={[-24, 0.006, 54]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={concreteMat}
        receiveShadow
      >
        <planeGeometry args={[28, 16]} />
      </mesh>

      {/* East Plaza Walkway Leading from Café Crosswalk to Halo's Grassy Knoll */}
      <mesh
        position={[23, 0.006, 34]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={concreteMat}
        receiveShadow
      >
        <planeGeometry args={[12, 16]} />
      </mesh>

      {/* === SCULPTED +0.80 m GRASSY KNOLL FOR HALO AT (30, 52) === */}
      <mesh
        geometry={haloKnollGeom}
        material={knollGrassMat}
        position={[HALO_KNOLL.centerX, 0, HALO_KNOLL.centerZ]}
        receiveShadow
      />

      {/* === NORTH BAYSHORE GREEN LOOP PERIMETER PATH === */}
      <mesh geometry={greenLoopGeom} material={greenLoopMat} receiveShadow />

      {/* === CLICKABLE PLAZA TIMBER BENCHES (v2 SEAT_POINTS) === */}
      {plazaWestSeat && (
        <InteractiveTimberBench
          seat={plazaWestSeat}
          length={5.4}
          rotationY={0.25}
          oakMat={oakMat}
          concreteMat={concreteMat}
        />
      )}
      {plazaEastSeat && (
        <InteractiveTimberBench
          seat={plazaEastSeat}
          length={5.4}
          rotationY={Math.PI - 0.2}
          oakMat={oakMat}
          concreteMat={concreteMat}
        />
      )}
      {artWalkSeat && (
        <InteractiveTimberBench
          seat={artWalkSeat}
          length={4.4}
          rotationY={Math.PI / 2}
          oakMat={oakMat}
          concreteMat={concreteMat}
        />
      )}

      {/* === ARCHITECTURAL LIGHTING BOLLARDS === */}
      {bollardPositions.map(([bx, bz], idx) => (
        <group key={`bollard-${idx}`} position={[bx, 0, bz]}>
          <mesh position={[0, 0.45, 0]} material={darkMetalMat} castShadow>
            <cylinderGeometry args={[0.085, 0.095, 0.9, 10]} />
          </mesh>
          <mesh position={[0, 0.84, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.12, 10]} />
            <meshStandardMaterial
              color="#fff3d6"
              emissive="#ffcf7d"
              emissiveIntensity={isEvening ? 2.4 : 0.35}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0.94, 0]} material={darkMetalMat}>
            <cylinderGeometry args={[0.09, 0.09, 0.08, 10]} />
          </mesh>
        </group>
      ))}

      {/* === NORTH SIDEWALK GBIKE DOCKING STATION (x = -43, z = 10.0) === */}
      <group position={[-43, 0, 10.0]} name="gbike-docking-station">
        <mesh position={[0, 0.02, 0]} material={concreteMat} receiveShadow>
          <boxGeometry args={[6.2, 0.04, 1.8]} />
        </mesh>
        <mesh position={[0, 0.28, -0.65]} material={metalMat} castShadow>
          <boxGeometry args={[5.8, 0.07, 0.07]} />
        </mesh>
        {Array.from({ length: 6 }).map((_, idx) => {
          const offsetX = -2.3 + idx * 0.92;
          const color = GOOGLE_BIKE_COLORS[idx % GOOGLE_BIKE_COLORS.length];
          return (
            <group key={idx} position={[offsetX, 0.04, 0]} rotation={[0, Math.PI / 2, 0]}>
              <mesh position={[0.55, 0.2, 0]} material={metalMat}>
                <torusGeometry args={[0.2, 0.02, 6, 12, Math.PI]} />
              </mesh>
              <GBike
                position={[0, 0, 0]}
                color={color}
                metalMat={metalMat}
                tireMat={tireMat}
              />
            </group>
          );
        })}
      </group>
    </group>
  );
};
