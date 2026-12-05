import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  createOakWoodMaterial,
  createBrushedAluminumMaterial,
} from '../../materials/materials';
import { SEAT_POINTS } from '../../config/worldLayout';
import { CAFE_MENU_TARGET, getCafeMenuBoardTexture, getSignTexture } from './interiorData';
import { ClickableSeat, InteractiveTrigger } from './InteractiveTrigger';

const LOCAL_FLOOR_Y = 0.015;

/**
 * v2 Café @ Mountain View (east storefront: x 14..38, z -24..-4)
 * + Elevated Outdoor Café Patio (south terrace x 14..44, z -4..4 + east deck x 38..46, z -16..4)
 * Rendered in local podium coordinates (parent group sits at Y = PODIUM_ELEVATION = 1.8m).
 * Dedicated entrance door at x = 24, z = -4.
 */
export const CafeZone: React.FC = () => {
  const oakMat = useMemo(() => createOakWoodMaterial(2, 2), []);
  const alumMat = useMemo(() => createBrushedAluminumMaterial(1, 1), []);
  const menuTex = useMemo(() => getCafeMenuBoardTexture(), []);
  const cafeSignTex = useMemo(
    () => getSignTexture('cafe-mv', 'Café @ Mountain View', 'Espresso Bar · California Fare', '#FBBC04'),
    []
  );

  const indoorSeat = SEAT_POINTS.find((s) => s.id === 'seat-cafe-indoor');
  const patioSeat1 = SEAT_POINTS.find((s) => s.id === 'seat-cafe-patio-1');
  const patioSeat2 = SEAT_POINTS.find((s) => s.id === 'seat-cafe-patio-2');

  return (
    <group name="cafe-and-patio-zone">
      {/* Overhead Café Signage just inside dedicated front door (x = 24, z = -4.6) */}
      <group position={[24, 4.3, -4.6]}>
        <mesh castShadow>
          <boxGeometry args={[4.4, 1.15, 0.14]} />
          <meshStandardMaterial color="#f5f3ee" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <planeGeometry args={[4.1, 0.98]} />
          <meshStandardMaterial map={cafeSignTex} roughness={0.3} />
        </mesh>
      </group>

      {/* Espresso Bar Counter & Subway-Tile Backsplash Wall (east side of Café) */}
      <group name="espresso-bar">
        <mesh position={[36.2, LOCAL_FLOOR_Y + 2.1, -15.5]} castShadow receiveShadow>
          <boxGeometry args={[0.35, 4.2, 11.4]} />
          <meshStandardMaterial color="#f7f5f0" roughness={0.2} />
        </mesh>
        <mesh position={[36.0, LOCAL_FLOOR_Y + 1.35, -15.5]}>
          <boxGeometry args={[0.06, 0.25, 11.2]} />
          <meshStandardMaterial color="#8fa394" roughness={0.25} />
        </mesh>

        {/* Main oak & Carrara marble ordering counter */}
        <mesh position={[32.8, LOCAL_FLOOR_Y + 0.52, -15.5]} material={oakMat} castShadow receiveShadow>
          <boxGeometry args={[1.25, 1.04, 10.5]} />
        </mesh>
        <mesh position={[32.8, LOCAL_FLOOR_Y + 1.08, -15.5]} castShadow receiveShadow>
          <boxGeometry args={[1.38, 0.09, 10.65]} />
          <meshStandardMaterial color="#f4f2ee" roughness={0.22} />
        </mesh>

        {/* Stainless Dual-Group Espresso Machine */}
        <group position={[32.8, LOCAL_FLOOR_Y + 1.13, -17.5]}>
          <mesh position={[0, 0.28, 0]} material={alumMat} castShadow>
            <boxGeometry args={[0.68, 0.56, 1.25]} />
          </mesh>
          <mesh position={[0, 0.28, 0.64]}>
            <boxGeometry args={[0.66, 0.52, 0.04]} />
            <meshStandardMaterial color="#2b2d30" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.28, -0.64]}>
            <boxGeometry args={[0.66, 0.52, 0.04]} />
            <meshStandardMaterial color="#2b2d30" roughness={0.4} />
          </mesh>
          {[-0.25, 0.25].map((pz) => (
            <mesh key={pz} position={[-0.4, 0.22, pz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.03, 0.025, 0.26, 10]} />
              <meshStandardMaterial color="#1f2124" roughness={0.45} />
            </mesh>
          ))}
          {[-0.35, 0, 0.35].map((cz) => (
            <mesh key={cz} position={[0, 0.62, cz]}>
              <cylinderGeometry args={[0.055, 0.045, 0.11, 12]} />
              <meshStandardMaterial color="#f5f3ee" roughness={0.2} />
            </mesh>
          ))}
        </group>

        {/* Glass Pastry Display Case */}
        <group position={[32.8, LOCAL_FLOOR_Y + 1.13, -13.2]}>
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
        {[-18.8, -15.5, -12.2].map((lz) => (
          <group key={lz} position={[32.8, 3.65, lz]}>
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
          position={[35.95, LOCAL_FLOOR_Y + 2.75, -15.5]}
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

      {/* Indoor Lounge Booth at exact SEAT_POINTS['seat-cafe-indoor'] ([20, P+0.9, -15]) */}
      {indoorSeat && (
        <group>
          <ClickableSeat
            seat={indoorSeat}
            position={[indoorSeat.position[0], LOCAL_FLOOR_Y, indoorSeat.position[2]]}
            rotation={[0, Math.PI / 2 - 0.25, 0]}
          >
            <CafeChair oakMat={oakMat} cushionColor="#8fa394" />
          </ClickableSeat>
          <IndoorCafeTable position={[21.9, LOCAL_FLOOR_Y, -15.5]} oakMat={oakMat} includeWestChair={false} />
        </group>
      )}

      {/* Additional Indoor Wooden Dining Tables & Chairs (keeping x=24, z=-4 entry clear) */}
      <IndoorCafeTable position={[18.5, LOCAL_FLOOR_Y, -8.5]} oakMat={oakMat} />
      <IndoorCafeTable position={[28.5, LOCAL_FLOOR_Y, -8.5]} oakMat={oakMat} />
      <IndoorCafeTable position={[27.2, LOCAL_FLOOR_Y, -14.8]} oakMat={oakMat} />
      <IndoorCafeTable position={[18.5, LOCAL_FLOOR_Y, -20.2]} oakMat={oakMat} />

      {/* ================================================================= */}
      {/* ELEVATED OUTDOOR CAFÉ PATIO (Y = PODIUM_ELEVATION = 1.8m)         */}
      {/* South terrace (x: 14..44, z: -4..4) + East deck (x: 38..46, z: -16..4) */}
      {/* ================================================================= */}
      <group name="cafe-outdoor-patio">
        {/* Patio Umbrella Table 1 + Clickable seat-cafe-patio-1 at [34, P+0.9, 1.0] */}
        <PatioUmbrellaTable
          position={[34.0, LOCAL_FLOOR_Y, -0.5]}
          umbrellaColor="#f4efe4"
          oakMat={oakMat}
        />
        {patioSeat1 && (
          <ClickableSeat
            seat={patioSeat1}
            position={[patioSeat1.position[0], LOCAL_FLOOR_Y, patioSeat1.position[2]]}
            rotation={[0, Math.PI, 0]}
          >
            <PatioChair accentColor="#4285F4" />
          </ClickableSeat>
        )}

        {/* Patio Umbrella Table 2 + Clickable seat-cafe-patio-2 at [41, P+0.9, -6.0] */}
        <PatioUmbrellaTable
          position={[41.0, LOCAL_FLOOR_Y, -7.5]}
          umbrellaColor="#8fa394"
          oakMat={oakMat}
        />
        {patioSeat2 && (
          <ClickableSeat
            seat={patioSeat2}
            position={[patioSeat2.position[0], LOCAL_FLOOR_Y, patioSeat2.position[2]]}
            rotation={[0, -Math.PI * 0.75, 0]}
          >
            <PatioChair accentColor="#34A853" />
          </ClickableSeat>
        )}

        {/* Additional Elevated Patio Umbrella Tables (keeping [24, 1.0] Café entry clear) */}
        <PatioUmbrellaTable position={[18.5, LOCAL_FLOOR_Y, 0.4]} umbrellaColor="#f4efe4" oakMat={oakMat} />
        <PatioUmbrellaTable position={[29.5, LOCAL_FLOOR_Y, 0.5]} umbrellaColor="#8fa394" oakMat={oakMat} />
        <PatioUmbrellaTable position={[41.8, LOCAL_FLOOR_Y, -1.2]} umbrellaColor="#f4efe4" oakMat={oakMat} />
        <PatioUmbrellaTable position={[41.8, LOCAL_FLOOR_Y, -12.6]} umbrellaColor="#8fa394" oakMat={oakMat} />

        {/* Native California Planter Boxes framing East Patio Terrace */}
        {[
          { pos: [45.1, LOCAL_FLOOR_Y, -10.5] as [number, number, number], size: [1.0, 0.72, 8.2] as [number, number, number] },
          { pos: [45.1, LOCAL_FLOOR_Y, -1.2] as [number, number, number], size: [1.0, 0.72, 7.6] as [number, number, number] },
          { pos: [41.8, LOCAL_FLOOR_Y, -15.4] as [number, number, number], size: [6.8, 0.72, 1.0] as [number, number, number] },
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
    <mesh position={[0.18, 0.82, -0.12]}>
      <cylinderGeometry args={[0.045, 0.038, 0.1, 12]} />
      <meshStandardMaterial color="#f5f3ee" roughness={0.25} />
    </mesh>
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
    <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.78, 0.78, 0.05, 24]} />
      <meshStandardMaterial color="#e8e4dc" roughness={0.5} />
    </mesh>
    <mesh position={[0, 1.38, 0]} material={oakMat} castShadow>
      <cylinderGeometry args={[0.035, 0.04, 2.75, 12]} />
    </mesh>
    <mesh position={[0, 2.55, 0]} castShadow>
      <coneGeometry args={[1.65, 0.52, 8]} />
      <meshStandardMaterial color={umbrellaColor} roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
    <group position={[0.98, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
      <PatioChair />
    </group>
    <group position={[-0.98, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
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
  const bushCount = isLongZ ? 5 : 4;
  const span = (isLongZ ? size[2] : size[0]) - 1.0;

  return (
    <group position={position}>
      <mesh position={[0, size[1] / 2, 0]} material={oakMat} castShadow receiveShadow>
        <boxGeometry args={size} />
      </mesh>
      <mesh position={[0, size[1] + 0.01, 0]}>
        <boxGeometry args={[size[0] - 0.14, 0.03, size[2] - 0.14]} />
        <meshStandardMaterial color="#6e5540" roughness={0.92} />
      </mesh>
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
