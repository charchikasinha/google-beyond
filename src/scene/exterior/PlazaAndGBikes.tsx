import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import {
  CAFE_PATIO_BOUNDS,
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
  length = 6.0,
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
      {/* Architectural concrete base supports */}
      {[-length * 0.36, 0, length * 0.36].map((ox, i) => (
        <mesh key={i} position={[ox, 0.24, 0]} material={concreteMat} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.48, 1.35]} />
        </mesh>
      ))}

      {/* Lower timber bench tier */}
      <mesh position={[0, 0.5, 0.12]} material={oakMat} castShadow receiveShadow>
        <boxGeometry args={[length, 0.1, 0.92]} />
      </mesh>

      {/* Upper tiered timber backrest / perch */}
      <mesh position={[0, 0.84, -0.34]} material={oakMat} castShadow receiveShadow>
        <boxGeometry args={[length, 0.1, 0.46]} />
      </mesh>

      {/* Subtle hover highlight glow strip */}
      {hovered && (
        <mesh position={[0, 0.56, 0.12]}>
          <boxGeometry args={[length + 0.04, 0.02, 0.94]} />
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
      {/* Rear & Front Wheels */}
      {[-0.52, 0.52].map((wx, idx) => (
        <group key={idx} position={[wx, 0.34, 0]}>
          <mesh material={tireMat} castShadow>
            <torusGeometry args={[0.31, 0.035, 8, 20]} />
          </mesh>
          <mesh material={metalMat}>
            <torusGeometry args={[0.27, 0.014, 6, 16]} />
          </mesh>
          {/* Hub */}
          <mesh rotation={[Math.PI / 2, 0, 0]} material={metalMat}>
            <cylinderGeometry args={[0.03, 0.03, 0.08, 8]} />
          </mesh>
        </group>
      ))}

      {/* Step-through main tube */}
      <mesh position={[0, 0.46, 0]} rotation={[0, 0, 0.18]} material={frameMat} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 0.92, 8]} />
      </mesh>
      {/* Seat post */}
      <mesh position={[-0.24, 0.64, 0]} rotation={[0, 0, 0.22]} material={frameMat} castShadow>
        <cylinderGeometry args={[0.022, 0.024, 0.56, 8]} />
      </mesh>
      {/* Head tube & fork */}
      <mesh position={[0.42, 0.62, 0]} rotation={[0, 0, -0.22]} material={frameMat} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.62, 8]} />
      </mesh>

      {/* Saddle */}
      <mesh position={[-0.31, 0.92, 0]} material={tireMat} castShadow>
        <boxGeometry args={[0.24, 0.06, 0.14]} />
      </mesh>

      {/* Handlebars */}
      <mesh position={[0.34, 0.94, 0]} rotation={[Math.PI / 2, 0, 0]} material={metalMat}>
        <cylinderGeometry args={[0.016, 0.016, 0.52, 8]} />
      </mesh>

      {/* Iconic GBike Front Wire Basket */}
      <mesh position={[0.56, 0.82, 0]} material={metalMat} castShadow>
        <boxGeometry args={[0.28, 0.22, 0.34]} />
      </mesh>
    </group>
  );
};

export const PlazaAndGBikes: React.FC = () => {
  const timeOfDay = useAppStore((s) => s.timeOfDay);
  const isEvening =
    timeOfDay === 'night' || timeOfDay === 'sunset' || timeOfDay === 'golden-hour';

  const grassMat = useMemo(() => createGrassMaterial(26, 22), []);
  const paverMat = useMemo(() => createStonePaverMaterial(16, 12), []);
  const patioPaverMat = useMemo(() => createStonePaverMaterial(5, 8), []);
  const concreteMat = useMemo(() => createConcreteMaterial(8, 6), []);
  const oakMat = useMemo(() => createOakWoodMaterial(3, 1), []);
  const metalMat = useMemo(() => createBrushedAluminumMaterial(1, 1), []);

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

  const soilMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#6E5540',
        roughness: 0.94,
        metalness: 0.0,
      }),
    []
  );

  // North Bayshore Green Loop perimeter path segments
  const greenLoopMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#c4beb2',
        roughness: 0.82,
        metalness: 0.02,
      }),
    []
  );

  // Curved Green Loop Ribbon Path sweeping along south, west, and east perimeter
  const greenLoopGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-58, 0.015, -36),
      new THREE.Vector3(-56, 0.015, 0),
      new THREE.Vector3(-54, 0.015, 36),
      new THREE.Vector3(-42, 0.015, 55),
      new THREE.Vector3(0, 0.015, 57),
      new THREE.Vector3(42, 0.015, 54),
      new THREE.Vector3(54, 0.015, 32),
      new THREE.Vector3(56, 0.015, -4),
      new THREE.Vector3(54, 0.015, -38),
    ]);

    // Build a flat 3.6 m wide walkway ribbon along the curve
    const divisions = 96;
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
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geom.setIndex(indices);
    return geom;
  }, []);

  // Plaza seats matched to SEAT_POINTS
  const plazaWestSeat = SEAT_POINTS.find((s) => s.id === 'seat-plaza-west')!;
  const plazaEastSeat = SEAT_POINTS.find((s) => s.id === 'seat-plaza-east')!;
  const artWalkSeat = SEAT_POINTS.find((s) => s.id === 'seat-garden-oak')!;

  // Architectural lighting bollards lining the plaza approach & Art Walk
  const bollardPositions: [number, number][] = useMemo(
    () => [
      [-8, 25],
      [8, 25],
      [-8, 35],
      [8, 35],
      [-8, 46],
      [8, 46],
      [-24, 34],
      [24, 34],
      [-36, 18],
      [-36, 38],
      [38, 22],
      [38, 38],
      [-46, 28],
      [46, 26],
    ],
    []
  );

  const worldW = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
  const worldD = WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ;
  const worldCX = (WORLD_BOUNDS.minX + WORLD_BOUNDS.maxX) / 2;
  const worldCZ = (WORLD_BOUNDS.minZ + WORLD_BOUNDS.maxZ) / 2;

  const patioW = CAFE_PATIO_BOUNDS.maxX - CAFE_PATIO_BOUNDS.minX;
  const patioD = CAFE_PATIO_BOUNDS.maxZ - CAFE_PATIO_BOUNDS.minZ;
  const patioCX = (CAFE_PATIO_BOUNDS.minX + CAFE_PATIO_BOUNDS.maxX) / 2;
  const patioCZ = (CAFE_PATIO_BOUNDS.minZ + CAFE_PATIO_BOUNDS.maxZ) / 2;

  return (
    <group name="plaza-and-gbikes">
      {/* === BASE CAMPUS TERRAIN === */}
      <mesh
        position={[worldCX, -0.02, worldCZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={grassMat}
        receiveShadow
      >
        <planeGeometry args={[worldW + 20, worldD + 20]} />
      </mesh>

      {/* === OUTDOOR PLAZA ARCHITECTURAL STONE PAVERS === */}
      <mesh
        position={[0, 0.005, 37]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={paverMat}
        receiveShadow
      >
        <planeGeometry args={[84, 30]} />
      </mesh>

      {/* Covered South & West Canopy Promenade Pavers */}
      <mesh
        position={[-2, 0.01, 16]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={concreteMat}
        receiveShadow
      >
        <planeGeometry args={[72, 13]} />
      </mesh>

      {/* Public Art Walk Promenade Deck */}
      <mesh
        position={[-41, 0.008, 27]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={paverMat}
        receiveShadow
      >
        <planeGeometry args={[18, 38]} />
      </mesh>

      {/* Café Outdoor Patio Hardscape Terrace */}
      <mesh
        position={[patioCX, CAFE_PATIO_BOUNDS.floorY, patioCZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={patioPaverMat}
        receiveShadow
      >
        <planeGeometry args={[patioW, patioD]} />
      </mesh>

      {/* Subtle Main Entrance Threshold Accent Carpet Strip (leads visitors inside!) */}
      <mesh position={[0, 0.014, 34]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[10.5, 28]} />
        <meshStandardMaterial color="#e0dbd0" roughness={0.74} />
      </mesh>

      {/* === NORTH BAYSHORE GREEN LOOP PERIMETER PATH === */}
      <mesh geometry={greenLoopGeom} material={greenLoopMat} receiveShadow />

      {/* === CLICKABLE TIERED TIMBER & STONE PLAZA BENCHES === */}
      {plazaWestSeat && (
        <InteractiveTimberBench
          seat={plazaWestSeat}
          length={6.0}
          rotationY={0.14}
          oakMat={oakMat}
          concreteMat={concreteMat}
        />
      )}
      {plazaEastSeat && (
        <InteractiveTimberBench
          seat={plazaEastSeat}
          length={6.0}
          rotationY={-0.14}
          oakMat={oakMat}
          concreteMat={concreteMat}
        />
      )}
      {artWalkSeat && (
        <InteractiveTimberBench
          seat={artWalkSeat}
          length={4.6}
          rotationY={Math.PI / 2}
          oakMat={oakMat}
          concreteMat={concreteMat}
        />
      )}

      {/* === RAISED ARCHITECTURAL PLANTERS === */}
      {[
        [-19.5, 25.1],
        [29.5, 25.1],
      ].map(([px, pz], idx) => (
        <group key={`planter-${idx}`} position={[px, 0, pz]}>
          <mesh position={[0, 0.36, 0]} material={concreteMat} castShadow receiveShadow>
            <boxGeometry args={[6.0, 0.72, 2.2]} />
          </mesh>
          <mesh position={[0, 0.7, 0]} material={soilMat} receiveShadow>
            <boxGeometry args={[5.5, 0.08, 1.75]} />
          </mesh>
          {/* Ornamental sage & grass clumps inside planter */}
          {[-2.0, -0.7, 0.7, 2.0].map((ox, j) => (
            <mesh key={j} position={[ox, 0.95, (j % 2 === 0 ? 0.2 : -0.2)]} castShadow>
              <dodecahedronGeometry args={[0.42, 0]} />
              <meshStandardMaterial
                color={j % 2 === 0 ? '#698254' : '#9CA87C'}
                roughness={0.86}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* === ARCHITECTURAL PLAZA LIGHTING BOLLARDS === */}
      {bollardPositions.map(([bx, bz], idx) => (
        <group key={`bollard-${idx}`} position={[bx, 0, bz]}>
          <mesh position={[0, 0.45, 0]} material={darkMetalMat} castShadow>
            <cylinderGeometry args={[0.09, 0.1, 0.9, 10]} />
          </mesh>
          {/* Glowing warm LED lens ring */}
          <mesh position={[0, 0.84, 0]}>
            <cylinderGeometry args={[0.085, 0.085, 0.12, 10]} />
            <meshStandardMaterial
              color="#fff3d6"
              emissive="#ffcf7d"
              emissiveIntensity={isEvening ? 2.4 : 0.35}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0.94, 0]} material={darkMetalMat}>
            <cylinderGeometry args={[0.095, 0.095, 0.08, 10]} />
          </mesh>
        </group>
      ))}

      {/* === GBIKE DOCKING STATION & PARKED GOOGLE-COLORED BICYCLES === */}
      <group position={[-34, 0, 25]} name="gbike-docking-station">
        {/* Concrete docking pad */}
        <mesh position={[0, 0.025, 0]} material={concreteMat} receiveShadow>
          <boxGeometry args={[4.2, 0.05, 3.6]} />
        </mesh>
        {/* Steel docking rail */}
        <mesh position={[0, 0.32, -1.25]} material={metalMat} castShadow>
          <boxGeometry args={[3.8, 0.08, 0.08]} />
        </mesh>
        {/* 6 Parked Google-Colored GBikes */}
        {Array.from({ length: 6 }).map((_, idx) => {
          const offsetX = -1.55 + idx * 0.62;
          const color = GOOGLE_BIKE_COLORS[idx % GOOGLE_BIKE_COLORS.length];
          return (
            <group key={idx} position={[offsetX, 0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
              {/* Individual wheel dock loop */}
              <mesh position={[0.55, 0.2, 0]} material={metalMat}>
                <torusGeometry args={[0.22, 0.02, 6, 12, Math.PI]} />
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
