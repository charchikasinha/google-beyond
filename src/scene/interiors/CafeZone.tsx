import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  createOakWoodMaterial,
  createBrushedAluminumMaterial,
  createConcreteMaterial,
} from '../../materials/materials';
import { CAFE_PATIO_BOUNDS, SEAT_POINTS } from '../../config/worldLayout';
import { CAFE_MENU_TARGET, getCafeMenuBoardTexture, getSignTexture } from './interiorData';
import { ClickableSeat, InteractiveTrigger } from './InteractiveTrigger';

const FLOOR_Y = 0.04;
const PATIO_Y = CAFE_PATIO_BOUNDS.floorY;

/**
 * Café @ Mountain View (east wing: x 8..30, z -14..10)
 * + Outdoor Café Patio (x 30..44, z -12..14)
 */
export const CafeZone: React.FC = () => {
  const oakMat = useMemo(() => createOakWoodMaterial(2, 2), []);
  const alumMat = useMemo(() => createBrushedAluminumMaterial(1, 1), []);
  const patioConcreteMat = useMemo(() => createConcreteMaterial(5, 8), []);
  const menuTex = useMemo(() => getCafeMenuBoardTexture(), []);
  const cafeSignTex = useMemo(
    () => getSignTexture('cafe-mv', 'Café @ Mountain View', 'Espresso Bar · California Fare', '#FBBC04'),
    []
  );

  const indoorSeat = SEAT_POINTS.find((s) => s.id === 'seat-cafe-indoor');
  const patioSeat1 = SEAT_POINTS.find((s) => s.id === 'seat-cafe-patio-1');
  const patioSeat2 = SEAT_POINTS.find((s) => s.id === 'seat-cafe-patio-2');

  const patioWidth = CAFE_PATIO_BOUNDS.maxX - CAFE_PATIO_BOUNDS.minX;
  const patioDepth = CAFE_PATIO_BOUNDS.maxZ - CAFE_PATIO_BOUNDS.minZ;
  const patioCenterX = (CAFE_PATIO_BOUNDS.minX + CAFE_PATIO_BOUNDS.maxX) / 2;
  const patioCenterZ = (CAFE_PATIO_BOUNDS.minZ + CAFE_PATIO_BOUNDS.maxZ) / 2;

  return (
    <group name="cafe-and-patio-zone">
      {/* Overhead Café Signage facing central atrium */}
      <group position={[8.6, 4.3, 1.0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[4.4, 1.15, 0.14]} />
          <meshStandardMaterial color="#f5f3ee" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <planeGeometry args={[4.1, 0.98]} />
          <meshStandardMaterial map={cafeSignTex} roughness={0.3} />
        </mesh>
      </group>

      {/* Espresso Bar Counter & Subway-Tile Backsplash Wall */}
      <group name="espresso-bar">
        {/* Glazed ceramic subway-tile backsplash wall behind bar */}
        <mesh position={[28.4, FLOOR_Y + 2.1, -5.2]} castShadow receiveShadow>
          <boxGeometry args={[0.35, 4.2, 11.4]} />
          <meshStandardMaterial color="#f7f5f0" roughness={0.2} />
        </mesh>
        {/* Sage ceramic trim accent band */}
        <mesh position={[28.2, FLOOR_Y + 1.35, -5.2]}>
          <boxGeometry args={[0.06, 0.25, 11.2]} />
          <meshStandardMaterial color="#8fa394" roughness={0.25} />
        </mesh>

        {/* Main oak & Carrara marble ordering counter */}
        <mesh position={[24.6, FLOOR_Y + 0.52, -5.2]} material={oakMat} castShadow receiveShadow>
          <boxGeometry args={[1.25, 1.04, 10.6]} />
        </mesh>
        <mesh position={[24.6, FLOOR_Y + 1.08, -5.2]} castShadow receiveShadow>
          <boxGeometry args={[1.38, 0.09, 10.75]} />
          <meshStandardMaterial color="#f4f2ee" roughness={0.22} />
        </mesh>

        {/* Stainless Dual-Group Espresso Machine */}
        <group position={[24.6, FLOOR_Y + 1.13, -7.2]}>
          <mesh position={[0, 0.28, 0]} material={alumMat} castShadow>
            <boxGeometry args={[0.68, 0.56, 1.25]} />
          </mesh>
          {/* Matte dark side panels */}
          <mesh position={[0, 0.28, 0.64]}>
            <boxGeometry args={[0.66, 0.52, 0.04]} />
            <meshStandardMaterial color="#2b2d30" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.28, -0.64]}>
            <boxGeometry args={[0.66, 0.52, 0.04]} />
            <meshStandardMaterial color="#2b2d30" roughness={0.4} />
          </mesh>
          {/* Portafilters */}
          {[-0.25, 0.25].map((pz) => (
            <mesh key={pz} position={[-0.4, 0.22, pz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.03, 0.025, 0.26, 10]} />
              <meshStandardMaterial color="#1f2124" roughness={0.45} />
            </mesh>
          ))}
          {/* Stacked ceramic espresso cups on top */}
          {[-0.35, 0, 0.35].map((cz) => (
            <mesh key={cz} position={[0, 0.62, cz]}>
              <cylinderGeometry args={[0.055, 0.045, 0.11, 12]} />
              <meshStandardMaterial color="#f5f3ee" roughness={0.2} />
            </mesh>
          ))}
        </group>

        {/* Glass Pastry Display Case */}
        <group position={[24.6, FLOOR_Y + 1.13, -3.0]}>
          <mesh position={[0, 0.34, 0]}>
            <boxGeometry args={[0.78, 0.68, 1.9]} />
            <meshPhysicalMaterial
              color="#e6f2f8"
              transparent
              opacity={0.32}
              roughness={0.08}
              clearcoat={1}
            />
          </mesh>
          {/* Pastry trays with croissants, cookies, and cupcakes */}
          {[0.14, 0.42].map((ty, ti) => (
            <group key={ti} position={[0, ty, 0]}>
              <mesh>
                <boxGeometry args={[0.62, 0.03, 1.72]} />
                <meshStandardMaterial color="#d4b48c" roughness={0.5} />
              </mesh>
              {[-0.55, -0.18, 0.18, 0.55].map((pz, pi) => (
                <mesh key={pi} position={[0, 0.07, pz]} castShadow>
                  <sphereGeometry args={[0.08, 12, 10]} />
                  <meshStandardMaterial
                    color={
                      ti === 0
                        ? pi % 2 === 0
                          ? '#d4944a'
                          : '#7c4e29'
                        : pi % 2 === 0
                          ? '#e67e8c'
                          : '#f2d398'
                    }
                    roughness={0.7}
                  />
                </mesh>
              ))}
            </group>
          ))}
        </group>

        {/* Warm Hanging Globe Pendant Lamps above Bar */}
        {[-8.5, -5.2, -1.9].map((lz) => (
          <group key={lz} position={[24.6, 3.65, lz]}>
            <mesh position={[0, 1.2, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 2.4, 8]} />
              <meshStandardMaterial color="#34373b" metalness={0.7} roughness={0.4} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.24, 20, 16]} />
              <meshStandardMaterial
                color="#fff6e0"
                emissive="#ffd58a"
                emissiveIntensity={1.35}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}

        {/* Clickable Digital Menu Board */}
        <InteractiveTrigger
          target={CAFE_MENU_TARGET}
          position={[28.18, FLOOR_Y + 2.75, -5.2]}
          rotation={[0, -Math.PI / 2, 0]}
          showRing={false}
        >
          <mesh castShadow>
            <boxGeometry args={[4.4, 2.15, 0.1]} />
            <meshStandardMaterial color="#202124" roughness={0.3} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.06]}>
            <planeGeometry args={[4.2, 1.98]} />
            <meshStandardMaterial
              map={menuTex}
              emissive="#ffffff"
              emissiveMap={menuTex}
              emissiveIntensity={0.42}
              roughness={0.25}
            />
          </mesh>
        </InteractiveTrigger>
      </group>

      {/* Indoor Lounge Booth at exact SEAT_POINTS['seat-cafe-indoor'] ([15, 0.9, -6]) */}
      {indoorSeat && (
        <group>
          <ClickableSeat
            seat={indoorSeat}
            position={[indoorSeat.position[0], FLOOR_Y, indoorSeat.position[2]]}
            rotation={[0, Math.PI / 2 - 0.25, 0]}
          >
            <CafeChair oakMat={oakMat} cushionColor="#8fa394" />
          </ClickableSeat>
          <IndoorCafeTable position={[16.9, FLOOR_Y, -6.5]} oakMat={oakMat} includeWestChair={false} />
        </group>
      )}

      {/* Additional Indoor Wooden Dining Tables & Chairs (keeping [14, 1] teleport clear) */}
      <IndoorCafeTable position={[12.5, FLOOR_Y, 5.5]} oakMat={oakMat} />
      <IndoorCafeTable position={[19.5, FLOOR_Y, 5.5]} oakMat={oakMat} />
      <IndoorCafeTable position={[19.8, FLOOR_Y, -1.2]} oakMat={oakMat} />
      <IndoorCafeTable position={[12.5, FLOOR_Y, -10.0]} oakMat={oakMat} />

      {/* ================================================================= */}
      {/* OUTDOOR CAFÉ PATIO (CAFE_PATIO_BOUNDS: x 30..44, z -12..14)       */}
      {/* ================================================================= */}
      <group name="cafe-outdoor-patio">
        {/* Concrete terrace floor */}
        <mesh
          position={[patioCenterX, PATIO_Y, patioCenterZ]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={patioConcreteMat}
          receiveShadow
        >
          <planeGeometry args={[patioWidth, patioDepth]} />
        </mesh>

        {/* Patio Umbrella Table 1 + Clickable seat-cafe-patio-1 at [35, 0.9, 2] */}
        <PatioUmbrellaTable
          position={[36.7, PATIO_Y, 0.7]}
          umbrellaColor="#f4efe4"
          oakMat={oakMat}
        />
        {patioSeat1 && (
          <ClickableSeat
            seat={patioSeat1}
            position={[patioSeat1.position[0], PATIO_Y, patioSeat1.position[2]]}
            rotation={[0, Math.PI * 0.75, 0]}
          >
            <PatioChair accentColor="#4285F4" />
          </ClickableSeat>
        )}

        {/* Patio Umbrella Table 2 + Clickable seat-cafe-patio-2 at [38, 0.9, -6] */}
        <PatioUmbrellaTable
          position={[36.3, PATIO_Y, -4.9]}
          umbrellaColor="#8fa394"
          oakMat={oakMat}
        />
        {patioSeat2 && (
          <ClickableSeat
            seat={patioSeat2}
            position={[patioSeat2.position[0], PATIO_Y, patioSeat2.position[2]]}
            rotation={[0, -Math.PI * 0.3, 0]}
          >
            <PatioChair accentColor="#34A853" />
          </ClickableSeat>
        )}

        {/* Additional Patio Umbrella Tables */}
        <PatioUmbrellaTable position={[34.5, PATIO_Y, 8.6]} umbrellaColor="#f4efe4" oakMat={oakMat} />
        <PatioUmbrellaTable position={[40.4, PATIO_Y, 6.4]} umbrellaColor="#8fa394" oakMat={oakMat} />
        <PatioUmbrellaTable position={[34.0, PATIO_Y, -9.2]} umbrellaColor="#f4efe4" oakMat={oakMat} />

        {/* Native California Planter Boxes framing Patio */}
        {[
          { pos: [43.2, PATIO_Y, -7.5] as [number, number, number], size: [1.1, 0.72, 6.2] as [number, number, number] },
          { pos: [43.2, PATIO_Y, 4.5] as [number, number, number], size: [1.1, 0.72, 7.2] as [number, number, number] },
          { pos: [37.0, PATIO_Y, 13.3] as [number, number, number], size: [10.5, 0.72, 1.1] as [number, number, number] },
          { pos: [37.0, PATIO_Y, -11.4] as [number, number, number], size: [10.5, 0.72, 1.1] as [number, number, number] },
        ].map((p, idx) => (
          <PatioPlanter key={idx} position={p.pos} size={p.size} oakMat={oakMat} />
        ))}
      </group>
    </group>
  );
};

const CafeChair: React.FC<{ oakMat: THREE.Material; cushionColor?: string }> = ({
  oakMat,
  cushionColor = '#d4b48c',
}) => (
  <group>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.25, 0.24, 0.06, 16]} />
      <meshStandardMaterial color={cushionColor} roughness={0.75} />
    </mesh>
    <mesh position={[0, 0.72, -0.22]} material={oakMat} castShadow>
      <boxGeometry args={[0.42, 0.44, 0.05]} />
    </mesh>
    {[
      [-0.17, -0.17],
      [0.17, -0.17],
      [-0.17, 0.17],
      [0.17, 0.17],
    ].map(([lx, lz], i) => (
      <mesh key={i} position={[lx, 0.22, lz]} material={oakMat} castShadow>
        <cylinderGeometry args={[0.022, 0.018, 0.44, 8]} />
      </mesh>
    ))}
  </group>
);

const IndoorCafeTable: React.FC<{
  position: [number, number, number];
  oakMat: THREE.Material;
  includeWestChair?: boolean;
}> = ({ position, oakMat, includeWestChair = true }) => (
  <group position={position}>
    <mesh position={[0, 0.74, 0]} material={oakMat} castShadow receiveShadow>
      <cylinderGeometry args={[0.72, 0.72, 0.06, 24]} />
    </mesh>
    <mesh position={[0, 0.37, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.08, 0.72, 12]} />
      <meshStandardMaterial color="#34373b" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.02, 0]}>
      <cylinderGeometry args={[0.32, 0.34, 0.04, 16]} />
      <meshStandardMaterial color="#34373b" metalness={0.6} roughness={0.4} />
    </mesh>
    {/* Coffee cup prop */}
    <mesh position={[0.18, 0.82, -0.12]}>
      <cylinderGeometry args={[0.045, 0.038, 0.1, 12]} />
      <meshStandardMaterial color="#f5f3ee" roughness={0.25} />
    </mesh>
    {/* Surrounding chairs */}
    <group position={[0, 0, -0.95]}>
      <CafeChair oakMat={oakMat} />
    </group>
    <group position={[0, 0, 0.95]} rotation={[0, Math.PI, 0]}>
      <CafeChair oakMat={oakMat} />
    </group>
    {includeWestChair && (
      <group position={[-0.95, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <CafeChair oakMat={oakMat} />
      </group>
    )}
  </group>
);

const PatioChair: React.FC<{ accentColor?: string }> = ({ accentColor = '#3c4043' }) => (
  <group>
    <mesh position={[0, 0.44, 0]} castShadow>
      <boxGeometry args={[0.46, 0.05, 0.46]} />
      <meshStandardMaterial color={accentColor} roughness={0.45} metalness={0.25} />
    </mesh>
    <mesh position={[0, 0.72, -0.21]} castShadow>
      <boxGeometry args={[0.44, 0.44, 0.045]} />
      <meshStandardMaterial color={accentColor} roughness={0.45} metalness={0.25} />
    </mesh>
    {[
      [-0.19, -0.19],
      [0.19, -0.19],
      [-0.19, 0.19],
      [0.19, 0.19],
    ].map(([lx, lz], i) => (
      <mesh key={i} position={[lx, 0.22, lz]}>
        <cylinderGeometry args={[0.018, 0.018, 0.44, 8]} />
        <meshStandardMaterial color="#2b2d30" metalness={0.7} roughness={0.35} />
      </mesh>
    ))}
  </group>
);

const PatioUmbrellaTable: React.FC<{
  position: [number, number, number];
  umbrellaColor: string;
  oakMat: THREE.Material;
}> = ({ position, umbrellaColor, oakMat }) => (
  <group position={position}>
    {/* Bistro tabletop */}
    <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.78, 0.78, 0.05, 24]} />
      <meshStandardMaterial color="#e8e4dc" roughness={0.5} />
    </mesh>
    {/* Umbrella pole */}
    <mesh position={[0, 1.38, 0]} material={oakMat} castShadow>
      <cylinderGeometry args={[0.035, 0.04, 2.75, 12]} />
    </mesh>
    {/* Canvas umbrella canopy */}
    <mesh position={[0, 2.55, 0]} castShadow>
      <coneGeometry args={[1.65, 0.52, 8]} />
      <meshStandardMaterial color={umbrellaColor} roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
    {/* Decorative chairs on opposite sides */}
    <group position={[0.98, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
      <PatioChair />
    </group>
    <group position={[0, 0, 0.98]} rotation={[0, Math.PI, 0]}>
      <PatioChair />
    </group>
  </group>
);

const PatioPlanter: React.FC<{
  position: [number, number, number];
  size: [number, number, number];
  oakMat: THREE.Material;
}> = ({ position, size, oakMat }) => {
  const isLongZ = size[2] > size[0];
  const bushCount = isLongZ ? 5 : 7;
  const span = (isLongZ ? size[2] : size[0]) - 1.0;

  return (
    <group position={position}>
      <mesh position={[0, size[1] / 2, 0]} material={oakMat} castShadow receiveShadow>
        <boxGeometry args={size} />
      </mesh>
      {/* Mulch top */}
      <mesh position={[0, size[1] + 0.01, 0]}>
        <boxGeometry args={[size[0] - 0.14, 0.03, size[2] - 0.14]} />
        <meshStandardMaterial color="#6e5540" roughness={0.92} />
      </mesh>
      {/* Native sage shrubs & California poppy accents */}
      {Array.from({ length: bushCount }, (_, i) => {
        const offset = -span / 2 + (i / Math.max(1, bushCount - 1)) * span;
        const bx = isLongZ ? 0 : offset;
        const bz = isLongZ ? offset : 0;
        return (
          <group key={i} position={[bx, size[1] + 0.25, bz]}>
            <mesh castShadow>
              <dodecahedronGeometry args={[0.32 + (i % 2) * 0.08, 0]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#4b6342' : '#698254'}
                roughness={0.85}
              />
            </mesh>
            {i % 2 === 1 && (
              <mesh position={[0.14, 0.22, 0.08]}>
                <sphereGeometry args={[0.07, 8, 8]} />
                <meshStandardMaterial color="#f28c18" roughness={0.7} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
};
