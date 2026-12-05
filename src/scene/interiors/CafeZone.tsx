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
 * Authentic v2 Café @ Mountain View (east storefront: x 14..38, z -24..-4)
 * + Elevated Outdoor Café Patio (south terrace x 14..44, z -4..4 + east deck x 38..46, z -16..4)
 *
 * Signature real-world architectural features:
 * - Double-height airy blond-oak slat canopy ceiling with suspended greenery planter troughs
 * - Long fluted blond-oak & honed white Carrara marble espresso + food-hall counter
 * - Gleaming La Marzocco-style stainless dual-group espresso machine + burr grinders
 * - Illuminated glass pastry vitrine + built-in grab-and-go beverage/salad cooler
 * - Warm milk-glass globe & drum pendants on brass rods
 * - Modern round oak bistro tables with curved-back Wishbone café chairs & ceramic bud vases
 * - Cozy sage-green banquette lounge at `seat-cafe-indoor`
 */
export const CafeZone: React.FC = () => {
  const oakMat = useMemo(() => createOakWoodMaterial(2, 2), []);
  const alumMat = useMemo(() => createBrushedAluminumMaterial(1, 1), []);
  const brassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#c9a96e',
        roughness: 0.28,
        metalness: 0.78,
      }),
    []
  );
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
      {/* ================================================================= */}
      {/* AIRY WOOD-SLAT CEILING & SUSPENDED GREENERY PLANTER TROUGHS       */}
      {/* ================================================================= */}
      <group name="cafe-ceiling-and-greenery">
        {Array.from({ length: 17 }, (_, i) => (
          <mesh key={i} position={[15.4 + i * 1.32, 5.75, -14.0]} material={oakMat}>
            <boxGeometry args={[0.14, 0.34, 18.8]} />
          </mesh>
        ))}

        {/* Two suspended oak greenery troughs over the dining room & bar */}
        {[
          { x: 23.0, z: -12.0, len: 9.5 },
          { x: 32.8, z: -15.5, len: 8.6 },
        ].map((trough, ti) => (
          <group key={ti} position={[trough.x, 4.35, trough.z]}>
            {/* Suspension cables */}
            {[-trough.len * 0.4, trough.len * 0.4].map((cz, ci) => (
              <mesh key={ci} position={[0, 0.72, cz]} material={brassMat}>
                <cylinderGeometry args={[0.014, 0.014, 1.44, 8]} />
              </mesh>
            ))}
            {/* Oak planter trough */}
            <mesh material={oakMat} castShadow>
              <boxGeometry args={[0.56, 0.34, trough.len]} />
            </mesh>
            {/* Lush trailing ivy & fern clusters spilling over edges */}
            {Array.from({ length: 9 }, (_, fi) => {
              const fz = -trough.len * 0.44 + (fi / 8) * trough.len * 0.88;
              return (
                <group key={fi} position={[0, 0.2, fz]}>
                  <mesh castShadow>
                    <dodecahedronGeometry args={[0.26 + (fi % 2) * 0.07, 0]} />
                    <meshStandardMaterial
                      color={fi % 2 === 0 ? '#4d7244' : '#6c9158'}
                      roughness={0.86}
                    />
                  </mesh>
                  {/* Trailing vine drape */}
                  <mesh position={[fi % 2 === 0 ? 0.26 : -0.26, -0.38, 0]}>
                    <cylinderGeometry args={[0.03, 0.015, 0.56, 6]} />
                    <meshStandardMaterial color="#587d4a" roughness={0.88} />
                  </mesh>
                </group>
              );
            })}
          </group>
        ))}
      </group>

      {/* Overhead Café Signage just inside dedicated glass door (x = 24, z = -4.55) */}
      <group position={[24, 4.35, -4.55]}>
        <mesh castShadow>
          <boxGeometry args={[4.4, 1.12, 0.14]} />
          <meshStandardMaterial color="#f5f3ee" roughness={0.32} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <planeGeometry args={[4.15, 0.96]} />
          <meshStandardMaterial map={cafeSignTex} roughness={0.28} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* ESPRESSO BAR, FOOD-HALL COUNTER, PASTRY VITRINE & GRAB-AND-GO     */}
      {/* ================================================================= */}
      <group name="espresso-bar">
        {/* Glazed ceramic subway-tile backsplash wall */}
        <mesh position={[36.2, LOCAL_FLOOR_Y + 2.1, -15.5]} castShadow receiveShadow>
          <boxGeometry args={[0.35, 4.2, 11.4]} />
          <meshStandardMaterial color="#f7f5f0" roughness={0.18} />
        </mesh>
        {/* Sage ceramic glazed accent band */}
        <mesh position={[36.0, LOCAL_FLOOR_Y + 1.35, -15.5]}>
          <boxGeometry args={[0.06, 0.28, 11.2]} />
          <meshStandardMaterial color="#8fa394" roughness={0.22} />
        </mesh>

        {/* Floating warm oak back-bar shelves with ceramic canisters & trailing plants */}
        {[1.7, 2.35].map((sy, si) => (
          <group key={si} position={[35.85, LOCAL_FLOOR_Y + sy, -19.2]}>
            <mesh material={oakMat} castShadow>
              <boxGeometry args={[0.38, 0.06, 3.2]} />
            </mesh>
            {[-1.1, -0.45, 0.25, 0.95].map((cz, ci) => (
              <mesh key={ci} position={[0, 0.14, cz]} castShadow>
                <cylinderGeometry args={[0.08, 0.09, 0.24, 12]} />
                <meshStandardMaterial
                  color={['#f4f2ee', '#8fa394', '#d4944a', '#4285F4'][(ci + si) % 4]}
                  roughness={0.3}
                />
              </mesh>
            ))}
          </group>
        ))}

        {/* Curated Grab-and-Go Refrigerated Beverage & Salad Cooler (north-east corner) */}
        <group position={[34.8, LOCAL_FLOOR_Y, -22.6]}>
          <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.2, 2.3, 0.92]} />
            <meshStandardMaterial color="#2b2d30" roughness={0.35} metalness={0.5} />
          </mesh>
          {/* Illuminated chilled interior */}
          <mesh position={[0, 1.2, 0.42]}>
            <boxGeometry args={[1.95, 1.85, 0.08]} />
            <meshStandardMaterial
              color="#eef6f9"
              emissive="#dceef8"
              emissiveIntensity={0.45}
            />
          </mesh>
          {/* Colorful bottled juices & salad bowls on 3 shelves */}
          {[0.65, 1.2, 1.75].map((sy, si) => (
            <group key={si} position={[0, sy, 0.48]}>
              {[-0.7, -0.35, 0, 0.35, 0.7].map((bx, bi) => (
                <mesh key={bi} position={[bx, 0.1, 0]}>
                  <cylinderGeometry args={[0.06, 0.06, 0.2, 10]} />
                  <meshStandardMaterial
                    color={['#34A853', '#FBBC04', '#EA4335', '#4285F4', '#f28c18'][(bi + si) % 5]}
                    roughness={0.25}
                  />
                </mesh>
              ))}
            </group>
          ))}
        </group>

        {/* Main Fluted Blond-Oak & Honed Carrara Marble Counter */}
        <mesh position={[32.8, LOCAL_FLOOR_Y + 0.52, -15.5]} material={oakMat} castShadow receiveShadow>
          <boxGeometry args={[1.28, 1.04, 10.6]} />
        </mesh>
        {/* Vertical fluted oak slats along front face of counter */}
        {Array.from({ length: 34 }, (_, i) => (
          <mesh
            key={i}
            position={[32.14, LOCAL_FLOOR_Y + 0.52, -20.5 + i * 0.3]}
            material={oakMat}
          >
            <cylinderGeometry args={[0.045, 0.045, 1.0, 8]} />
          </mesh>
        ))}
        {/* Honed Carrara white marble countertop */}
        <mesh position={[32.8, LOCAL_FLOOR_Y + 1.08, -15.5]} castShadow receiveShadow>
          <boxGeometry args={[1.42, 0.09, 10.75]} />
          <meshStandardMaterial color="#f4f2ee" roughness={0.18} />
        </mesh>

        {/* Gleaming La Marzocco-style Dual-Group Stainless Espresso Machine + Grinder */}
        <group position={[32.8, LOCAL_FLOOR_Y + 1.13, -17.5]}>
          <mesh position={[0, 0.28, 0]} material={alumMat} castShadow>
            <boxGeometry args={[0.72, 0.56, 1.32]} />
          </mesh>
          {/* Matte sage-charcoal side cheeks */}
          {[-0.68, 0.68].map((sz, i) => (
            <mesh key={i} position={[0, 0.28, sz]}>
              <boxGeometry args={[0.7, 0.54, 0.05]} />
              <meshStandardMaterial color="#2b3136" roughness={0.35} />
            </mesh>
          ))}
          {/* Chrome brew groups & wooden-handled portafilters */}
          {[-0.28, 0.28].map((pz) => (
            <group key={pz} position={[-0.4, 0.24, pz]}>
              <mesh rotation={[0, 0, Math.PI / 2]} material={alumMat}>
                <cylinderGeometry args={[0.045, 0.045, 0.14, 12]} />
              </mesh>
              <mesh position={[-0.14, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} material={oakMat}>
                <cylinderGeometry args={[0.022, 0.028, 0.22, 10]} />
              </mesh>
            </group>
          ))}
          {/* Porcelain cup warmer stack on top */}
          {[-0.36, 0, 0.36].map((cz) => (
            <mesh key={cz} position={[0, 0.62, cz]}>
              <cylinderGeometry args={[0.055, 0.045, 0.11, 12]} />
              <meshStandardMaterial color="#f5f3ee" roughness={0.2} />
            </mesh>
          ))}
          {/* Espresso bean grinder with clear hopper beside machine */}
          <group position={[0, 0, -1.05]}>
            <mesh position={[0, 0.18, 0]} castShadow>
              <boxGeometry args={[0.24, 0.36, 0.28]} />
              <meshStandardMaterial color="#202124" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.48, 0]}>
              <cylinderGeometry args={[0.14, 0.07, 0.26, 14]} />
              <meshPhysicalMaterial color="#5c3d28" transparent opacity={0.75} roughness={0.12} />
            </mesh>
          </group>
        </group>

        {/* Illuminated Glass Pastry Vitrine */}
        <group position={[32.8, LOCAL_FLOOR_Y + 1.13, -13.1]}>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[0.82, 0.7, 2.1]} />
            <meshPhysicalMaterial
              color="#e6f2f8"
              transparent
              opacity={0.3}
              roughness={0.06}
              clearcoat={1}
            />
          </mesh>
          {/* Warm internal showcase LED strip */}
          <mesh position={[0, 0.68, 0]}>
            <boxGeometry args={[0.12, 0.02, 1.9]} />
            <meshStandardMaterial color="#fff6e0" emissive="#ffe1a8" emissiveIntensity={1.5} />
          </mesh>
          {[0.14, 0.42].map((ty, ti) => (
            <group key={ti} position={[0, ty, 0]}>
              <mesh material={oakMat}>
                <boxGeometry args={[0.64, 0.03, 1.88]} />
              </mesh>
              {[-0.65, -0.22, 0.22, 0.65].map((pz, pi) => (
                <mesh key={pi} position={[0, 0.075, pz]} castShadow>
                  <sphereGeometry args={[0.085, 12, 10]} />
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
                    roughness={0.68}
                  />
                </mesh>
              ))}
            </group>
          ))}
        </group>

        {/* Warm Hanging Milk-Glass Globe & Brass Pendants above Bar */}
        {[-18.8, -15.5, -12.2].map((lz) => (
          <group key={lz} position={[32.8, 3.55, lz]}>
            <mesh position={[0, 1.05, 0]} material={brassMat}>
              <cylinderGeometry args={[0.015, 0.015, 2.1, 8]} />
            </mesh>
            {/* Brass dome collar */}
            <mesh position={[0, 0.16, 0]} material={brassMat}>
              <coneGeometry args={[0.22, 0.14, 20]} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.22, 20, 16]} />
              <meshStandardMaterial
                color="#fff6e0"
                emissive="#ffd58a"
                emissiveIntensity={1.45}
                roughness={0.18}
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
              emissiveIntensity={0.44}
              roughness={0.22}
            />
          </mesh>
        </InteractiveTrigger>
      </group>

      {/* ================================================================= */}
      {/* INDOOR DINING ROOM: BANQUETTE BOOTH & WISHBONE BISTRO TABLES      */}
      {/* ================================================================= */}
      {/* Cozy Sage Banquette Lounge at exact SEAT_POINTS['seat-cafe-indoor'] ([20, P+0.9, -15]) */}
      {indoorSeat && (
        <group>
          <ClickableSeat
            seat={indoorSeat}
            position={[indoorSeat.position[0], LOCAL_FLOOR_Y, indoorSeat.position[2]]}
            rotation={[0, Math.PI / 2 - 0.18, 0]}
          >
            <WishboneCafeChair oakMat={oakMat} cushionColor="#7b9682" />
          </ClickableSeat>
          <IndoorCafeTable position={[21.9, LOCAL_FLOOR_Y, -15.5]} oakMat={oakMat} includeWestChair={false} />
        </group>
      )}

      {/* Additional Indoor Wooden Bistro Tables & Wishbone Chairs */}
      <IndoorCafeTable position={[18.5, LOCAL_FLOOR_Y, -8.5]} oakMat={oakMat} vaseColor="#EA4335" />
      <IndoorCafeTable position={[28.5, LOCAL_FLOOR_Y, -8.5]} oakMat={oakMat} vaseColor="#4285F4" />
      <IndoorCafeTable position={[27.2, LOCAL_FLOOR_Y, -14.8]} oakMat={oakMat} vaseColor="#FBBC04" />
      <IndoorCafeTable position={[18.5, LOCAL_FLOOR_Y, -20.2]} oakMat={oakMat} vaseColor="#34A853" />

      {/* ================================================================= */}
      {/* ELEVATED OUTDOOR CAFÉ PATIO (Y = PODIUM_ELEVATION = 1.8m)         */}
      {/* ================================================================= */}
      <group name="cafe-outdoor-patio">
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

        <PatioUmbrellaTable position={[18.5, LOCAL_FLOOR_Y, 0.4]} umbrellaColor="#f4efe4" oakMat={oakMat} />
        <PatioUmbrellaTable position={[29.5, LOCAL_FLOOR_Y, 0.5]} umbrellaColor="#8fa394" oakMat={oakMat} />
        <PatioUmbrellaTable position={[41.8, LOCAL_FLOOR_Y, -1.2]} umbrellaColor="#f4efe4" oakMat={oakMat} />
        <PatioUmbrellaTable position={[41.8, LOCAL_FLOOR_Y, -12.6]} umbrellaColor="#8fa394" oakMat={oakMat} />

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

/**
 * Modern blond-oak Wishbone-inspired café chair with curved steam-bent backrest arc.
 */
const WishboneCafeChair: React.FC<{ oakMat: THREE.Material; cushionColor?: string }> = ({
  oakMat,
  cushionColor = '#dfd5c3',
}) => (
  <group>
    {/* Woven cord / cushioned seat */}
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.25, 0.24, 0.055, 18]} />
      <meshStandardMaterial color={cushionColor} roughness={0.82} />
    </mesh>
    {/* Steam-bent curved oak backrest & armrest arc */}
    <mesh position={[0, 0.74, 0]} rotation={[Math.PI / 2, 0, Math.PI]} material={oakMat} castShadow>
      <torusGeometry args={[0.24, 0.026, 10, 20, Math.PI]} />
    </mesh>
    {/* Y-splat center back support */}
    <mesh position={[0, 0.59, -0.23]} material={oakMat} castShadow>
      <boxGeometry args={[0.07, 0.28, 0.028]} />
    </mesh>
    {/* Tapered legs */}
    {[
      [-0.17, -0.17],
      [0.17, -0.17],
      [-0.17, 0.17],
      [0.17, 0.17],
    ].map(([lx, lz], i) => (
      <mesh key={i} position={[lx, 0.22, lz]} material={oakMat} castShadow>
        <cylinderGeometry args={[0.022, 0.016, 0.44, 8]} />
      </mesh>
    ))}
  </group>
);

const IndoorCafeTable: React.FC<{
  position: [number, number, number];
  oakMat: THREE.Material;
  includeWestChair?: boolean;
  vaseColor?: string;
}> = ({ position, oakMat, includeWestChair = true, vaseColor = '#8fa394' }) => (
  <group position={position}>
    <mesh position={[0, 0.74, 0]} material={oakMat} castShadow receiveShadow>
      <cylinderGeometry args={[0.74, 0.72, 0.055, 28]} />
    </mesh>
    <mesh position={[0, 0.37, 0]} castShadow>
      <cylinderGeometry args={[0.055, 0.075, 0.72, 12]} />
      <meshStandardMaterial color="#34373b" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.02, 0]}>
      <cylinderGeometry args={[0.32, 0.34, 0.04, 18]} />
      <meshStandardMaterial color="#34373b" metalness={0.6} roughness={0.4} />
    </mesh>
    {/* Colorful ceramic bud vase + ceramic coffee cup */}
    <mesh position={[-0.08, 0.84, 0.04]} castShadow>
      <cylinderGeometry args={[0.032, 0.05, 0.15, 12]} />
      <meshStandardMaterial color={vaseColor} roughness={0.25} />
    </mesh>
    <mesh position={[-0.08, 0.96, 0.04]}>
      <dodecahedronGeometry args={[0.055, 0]} />
      <meshStandardMaterial color="#587d4a" roughness={0.85} />
    </mesh>
    <mesh position={[0.22, 0.82, -0.14]}>
      <cylinderGeometry args={[0.045, 0.038, 0.1, 12]} />
      <meshStandardMaterial color="#f5f3ee" roughness={0.22} />
    </mesh>
    <group position={[0, 0, -0.96]}>
      <WishboneCafeChair oakMat={oakMat} />
    </group>
    <group position={[0, 0, 0.96]} rotation={[0, Math.PI, 0]}>
      <WishboneCafeChair oakMat={oakMat} />
    </group>
    {includeWestChair && (
      <group position={[-0.96, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <WishboneCafeChair oakMat={oakMat} />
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
