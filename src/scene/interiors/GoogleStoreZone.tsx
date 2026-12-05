import React, { useMemo } from 'react';
import * as THREE from 'three';
import { createOakWoodMaterial, createBrushedAluminumMaterial } from '../../materials/materials';
import { STORE_PRODUCTS, getSignTexture } from './interiorData';
import { InteractiveTrigger } from './InteractiveTrigger';

const LOCAL_FLOOR_Y = 0.015;

/**
 * v2 Google Store Mountain View (west storefront: x -38..-14, z -24..-4)
 * Rendered in local podium coordinates (parent group sits at Y = PODIUM_ELEVATION = 1.8m).
 * Dedicated front entrance door at x = -23, z = -4.
 */
export const GoogleStoreZone: React.FC = () => {
  const oakMat = useMemo(() => createOakWoodMaterial(2, 2), []);
  const alumMat = useMemo(() => createBrushedAluminumMaterial(1, 1), []);
  const storeSignTex = useMemo(
    () => getSignTexture('google-store', 'Google Store', 'Mountain View · Hardware & Merch', '#4285F4'),
    []
  );

  // Segmented sinuous curve for the iconic blond-oak display spine along west wall
  const spineSegments = useMemo(() => {
    const count = 12;
    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const z = -22 + t * 16; // -22 to -6
      const x = -35.6 + Math.sin(t * Math.PI * 1.8) * 1.05;
      const nextT = Math.min(1, (i + 1) / (count - 1));
      const nextX = -35.6 + Math.sin(nextT * Math.PI * 1.8) * 1.05;
      const rotY = Math.atan2(nextX - x, 16 / (count - 1));
      return { x, z, rotY };
    });
  }, []);

  return (
    <group name="google-store-zone">
      {/* Interior Overhead Store Signage just inside front door (x = -23, z = -4.6) */}
      <group position={[-23, 4.3, -4.6]}>
        <mesh castShadow>
          <boxGeometry args={[4.4, 1.15, 0.14]} />
          <meshStandardMaterial color="#f5f3ee" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <planeGeometry args={[4.1, 0.98]} />
          <meshStandardMaterial map={storeSignTex} roughness={0.3} />
        </mesh>
      </group>

      {/* Recessed Linear Ceiling LED Light Bars */}
      {[-31, -24, -17].map((lx) => (
        <group key={lx} position={[lx, 5.8, -14]}>
          <mesh>
            <boxGeometry args={[0.22, 0.12, 16]} />
            <meshStandardMaterial color="#eceae4" roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.07, 0]}>
            <boxGeometry args={[0.14, 0.02, 15.6]} />
            <meshStandardMaterial
              color="#fff9ec"
              emissive="#fff2d6"
              emissiveIntensity={1.6}
            />
          </mesh>
        </group>
      ))}

      {/* Curved Warm Blond Oak Display Spine (Aidlin Darling inspired) */}
      <group name="curved-oak-spine">
        {spineSegments.map((seg, idx) => (
          <group
            key={idx}
            position={[seg.x, LOCAL_FLOOR_Y, seg.z]}
            rotation={[0, seg.rotY, 0]}
          >
            <mesh position={[0, 1.65, 0]} material={oakMat} castShadow receiveShadow>
              <boxGeometry args={[0.55, 3.3, 1.56]} />
            </mesh>
            {[0.85, 1.65, 2.4].map((sy) => (
              <mesh
                key={sy}
                position={[0.42, sy, 0]}
                material={oakMat}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[0.42, 0.08, 1.44]} />
              </mesh>
            ))}
            <mesh position={[0.35, 2.95, 0]}>
              <boxGeometry args={[0.08, 0.05, 1.4]} />
              <meshStandardMaterial
                color="#fff3d6"
                emissive="#ffe2a8"
                emissiveIntensity={0.9}
              />
            </mesh>
            {idx % 3 === 0 && (
              <group position={[0.46, 0.9, 0]}>
                {['#4285F4', '#EA4335', '#FBBC04', '#34A853'].map((c, bi) => (
                  <mesh key={bi} position={[0, 0.14, -0.42 + bi * 0.28]} castShadow>
                    <cylinderGeometry args={[0.055, 0.055, 0.28, 12]} />
                    <meshStandardMaterial color={c} roughness={0.25} metalness={0.35} />
                  </mesh>
                ))}
              </group>
            )}
            {idx % 3 === 1 && (
              <group position={[0.46, 1.72, 0]}>
                {['#3c4043', '#4285F4', '#e8eaed'].map((c, hi) => (
                  <mesh key={hi} position={[0, hi * 0.085, 0]} castShadow>
                    <boxGeometry args={[0.28, 0.075, 0.42]} />
                    <meshStandardMaterial color={c} roughness={0.85} />
                  </mesh>
                ))}
              </group>
            )}
            {idx % 3 === 2 && (
              <group position={[0.46, 1.72, 0]}>
                <mesh position={[0, 0.08, -0.25]} castShadow>
                  <sphereGeometry args={[0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <meshStandardMaterial color="#4285F4" roughness={0.7} />
                </mesh>
                <mesh position={[0, 0.22, -0.25]} rotation={[0, 0.5, 0]}>
                  <boxGeometry args={[0.18, 0.015, 0.035]} />
                  <meshStandardMaterial color="#FBBC04" roughness={0.4} />
                </mesh>
                <mesh position={[0, 0.18, 0.28]} castShadow>
                  <boxGeometry args={[0.08, 0.34, 0.32]} />
                  <meshStandardMaterial color="#f2efe9" roughness={0.85} />
                </mesh>
              </group>
            )}
          </group>
        ))}
      </group>

      {/* Checkout & Pixel Repair Counter (north wall of Store, centered at x = -23.5) */}
      <group position={[-23.5, LOCAL_FLOOR_Y, -22.2]}>
        <mesh position={[0, 0.52, 0]} material={oakMat} castShadow receiveShadow>
          <boxGeometry args={[6.2, 1.04, 1.2]} />
        </mesh>
        <mesh position={[0, 1.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.3, 0.08, 1.28]} />
          <meshStandardMaterial color="#f4f2ee" roughness={0.22} />
        </mesh>
        {[-1.5, 1.5].map((px) => (
          <group key={px} position={[px, 1.12, 0.1]}>
            <mesh position={[0, 0.14, 0]} material={alumMat}>
              <boxGeometry args={[0.08, 0.28, 0.08]} />
            </mesh>
            <mesh position={[0, 0.3, 0.04]} rotation={[-0.25, 0, 0]}>
              <boxGeometry args={[0.42, 0.28, 0.03]} />
              <meshStandardMaterial color="#202124" roughness={0.2} metalness={0.5} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 1. PIXEL 9 PRO — Oak Demo Table */}
      <InteractiveTrigger
        target={STORE_PRODUCTS['pixel-9-pro']}
        position={[-18.5, LOCAL_FLOOR_Y, -9.5]}
        highlightRadius={1.25}
      >
        <OakProductTable oakMat={oakMat} />
        {[
          { x: -0.55, color: '#f2efe9', screen: '#4285F4' },
          { x: 0.55, color: '#202124', screen: '#34A853' },
        ].map((unit, idx) => (
          <group key={idx} position={[unit.x, 1.08, 0]} rotation={[-0.35, idx === 0 ? 0.15 : -0.15, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.34, 0.68, 0.036]} />
              <meshStandardMaterial color={unit.color} roughness={0.28} metalness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0.02]}>
              <planeGeometry args={[0.31, 0.64]} />
              <meshStandardMaterial
                color={unit.screen}
                emissive={unit.screen}
                emissiveIntensity={0.65}
                roughness={0.1}
              />
            </mesh>
            <mesh position={[0, 0.18, -0.028]} material={alumMat}>
              <boxGeometry args={[0.29, 0.1, 0.03]} />
            </mesh>
            {[-0.08, 0, 0.08].map((cx) => (
              <mesh key={cx} position={[cx, 0.18, -0.045]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.026, 0.026, 0.012, 14]} />
                <meshStandardMaterial color="#111316" roughness={0.1} metalness={0.85} />
              </mesh>
            ))}
          </group>
        ))}
      </InteractiveTrigger>

      {/* 2. PIXEL WATCH 3 — Domed Circular Glass Watch */}
      <InteractiveTrigger
        target={STORE_PRODUCTS['pixel-watch-3']}
        position={[-18.5, LOCAL_FLOOR_Y, -14.5]}
        highlightRadius={1.25}
      >
        <OakProductTable oakMat={oakMat} />
        {[
          { x: -0.5, band: '#202124', ring: '#34A853' },
          { x: 0.5, band: '#e7c6c8', ring: '#4285F4' },
        ].map((w, idx) => (
          <group key={idx} position={[w.x, 1.05, 0]}>
            <mesh position={[0, -0.05, 0]} material={alumMat}>
              <cylinderGeometry args={[0.14, 0.18, 0.12, 20]} />
            </mesh>
            <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.19, 0.045, 12, 28]} />
              <meshStandardMaterial color={w.band} roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.18, 0]} rotation={[0.45, 0, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.15, 0.06, 28]} />
              <meshStandardMaterial color="#cfd5dc" roughness={0.2} metalness={0.85} />
            </mesh>
            <mesh position={[0, 0.21, 0.01]} rotation={[0.45, 0, 0]}>
              <sphereGeometry args={[0.15, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
              <meshPhysicalMaterial
                color="#14181d"
                emissive={w.ring}
                emissiveIntensity={0.45}
                roughness={0.08}
                clearcoat={1}
              />
            </mesh>
          </group>
        ))}
      </InteractiveTrigger>

      {/* 3. PIXEL BUDS PRO 2 — Pebble Case & Sculpted Earbuds */}
      <InteractiveTrigger
        target={STORE_PRODUCTS['pixel-buds-pro-2']}
        position={[-18.5, LOCAL_FLOOR_Y, -19.5]}
        highlightRadius={1.25}
      >
        <OakProductTable oakMat={oakMat} />
        <group position={[0, 1.0, 0]}>
          <mesh position={[-0.3, 0.12, 0]} scale={[1.15, 0.85, 0.72]} castShadow>
            <sphereGeometry args={[0.24, 24, 20]} />
            <meshStandardMaterial color="#f4f2ee" roughness={0.35} />
          </mesh>
          <mesh position={[-0.3, 0.34, -0.08]} rotation={[-0.6, 0, 0]} scale={[1.1, 0.5, 0.68]}>
            <sphereGeometry args={[0.22, 20, 14]} />
            <meshStandardMaterial color="#f4f2ee" roughness={0.35} />
          </mesh>
          {[-0.08, 0.36].map((ex, i) => (
            <group key={i} position={[ex + 0.22, 0.14, 0.06]}>
              <mesh castShadow>
                <sphereGeometry args={[0.1, 18, 16]} />
                <meshStandardMaterial
                  color={i === 0 ? '#b7d6c4' : '#e87ea1'}
                  roughness={0.28}
                />
              </mesh>
              <mesh position={[0, -0.06, 0.06]}>
                <cylinderGeometry args={[0.04, 0.05, 0.09, 12]} />
                <meshStandardMaterial color="#202124" roughness={0.5} />
              </mesh>
            </group>
          ))}
        </group>
      </InteractiveTrigger>

      {/* 4. NEST LEARNING THERMOSTAT (4TH GEN) */}
      <InteractiveTrigger
        target={STORE_PRODUCTS['nest-thermostat']}
        position={[-29.5, LOCAL_FLOOR_Y, -19.0]}
        highlightRadius={0.85}
      >
        <OakPedestal oakMat={oakMat} />
        <group position={[0, 1.24, 0]} rotation={[-0.35, Math.PI / 2, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.26, 0.26, 0.09, 32]} />
            <meshStandardMaterial color="#c9b182" roughness={0.22} metalness={0.88} />
          </mesh>
          <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <sphereGeometry args={[0.25, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.4]} />
            <meshPhysicalMaterial
              color="#10151c"
              emissive="#EA4335"
              emissiveIntensity={0.45}
              roughness={0.05}
              clearcoat={1}
            />
          </mesh>
        </group>
      </InteractiveTrigger>

      {/* 5. NEST HUB (2ND GEN) */}
      <InteractiveTrigger
        target={STORE_PRODUCTS['nest-hub']}
        position={[-29.5, LOCAL_FLOOR_Y, -13.5]}
        highlightRadius={0.85}
      >
        <OakPedestal oakMat={oakMat} />
        <group position={[0, 1.06, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh position={[0, 0.1, -0.1]} castShadow>
            <boxGeometry args={[0.42, 0.2, 0.22]} />
            <meshStandardMaterial color="#efece6" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.26, 0.04]} rotation={[-0.22, 0, 0]} castShadow>
            <boxGeometry args={[0.62, 0.4, 0.035]} />
            <meshStandardMaterial color="#f5f3ee" roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.26, 0.06]} rotation={[-0.22, 0, 0]}>
            <planeGeometry args={[0.56, 0.34]} />
            <meshStandardMaterial
              color="#1e293b"
              emissive="#4285F4"
              emissiveIntensity={0.55}
              roughness={0.12}
            />
          </mesh>
        </group>
      </InteractiveTrigger>

      {/* 6. GOOGLE MERCH DISPLAY RACK */}
      <InteractiveTrigger
        target={STORE_PRODUCTS['google-merch']}
        position={[-29.5, LOCAL_FLOOR_Y, -8.0]}
        highlightRadius={1.1}
      >
        <group>
          <mesh position={[0, 0.18, 0]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.36, 0.9]} />
          </mesh>
          {[-0.72, 0.72].map((rx) => (
            <mesh key={rx} position={[rx, 1.05, 0]} material={oakMat} castShadow>
              <boxGeometry args={[0.08, 1.7, 0.08]} />
            </mesh>
          ))}
          <mesh position={[0, 1.82, 0]} rotation={[0, 0, Math.PI / 2]} material={alumMat}>
            <cylinderGeometry args={[0.025, 0.025, 1.5, 12]} />
          </mesh>
          {[
            { x: -0.45, color: '#4285F4' },
            { x: -0.15, color: '#EA4335' },
            { x: 0.15, color: '#FBBC04' },
            { x: 0.45, color: '#34A853' },
          ].map((shirt, i) => (
            <mesh key={i} position={[shirt.x, 1.38, 0]} castShadow>
              <boxGeometry args={[0.22, 0.72, 0.34]} />
              <meshStandardMaterial color={shirt.color} roughness={0.82} />
            </mesh>
          ))}
          {[-0.45, 0, 0.45].map((mx, i) => (
            <mesh key={i} position={[mx, 0.46, 0.22]} castShadow>
              <cylinderGeometry args={[0.08, 0.075, 0.18, 14]} />
              <meshStandardMaterial
                color={i === 1 ? '#f4f2ee' : i === 0 ? '#4285F4' : '#34A853'}
                roughness={0.25}
              />
            </mesh>
          ))}
        </group>
      </InteractiveTrigger>
    </group>
  );
};

const OakProductTable: React.FC<{ oakMat: THREE.Material }> = ({ oakMat }) => (
  <group>
    <mesh position={[0, 0.9, 0]} material={oakMat} castShadow receiveShadow>
      <boxGeometry args={[2.2, 0.1, 1.25]} />
    </mesh>
    {[
      [-0.92, -0.46],
      [0.92, -0.46],
      [-0.92, 0.46],
      [0.92, 0.46],
    ].map(([lx, lz], i) => (
      <mesh key={i} position={[lx, 0.44, lz]} material={oakMat} castShadow>
        <cylinderGeometry args={[0.045, 0.035, 0.88, 12]} />
      </mesh>
    ))}
  </group>
);

const OakPedestal: React.FC<{ oakMat: THREE.Material }> = ({ oakMat }) => (
  <mesh position={[0, 0.52, 0]} material={oakMat} castShadow receiveShadow>
    <cylinderGeometry args={[0.42, 0.48, 1.04, 24]} />
  </mesh>
);
