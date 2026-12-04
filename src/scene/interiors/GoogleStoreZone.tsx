import React, { useMemo } from 'react';
import * as THREE from 'three';
import { createOakWoodMaterial, createBrushedAluminumMaterial } from '../../materials/materials';
import { STORE_PRODUCTS, getSignTexture } from './interiorData';
import { InteractiveTrigger } from './InteractiveTrigger';

const FLOOR_Y = 0.04;

/**
 * Google Store Mountain View (west wing: x -32..-8, z -14..12)
 * Features Aidlin Darling-inspired curved blond oak display spine,
 * rounded oak product tables, recessed ceiling linear lights,
 * merch shelving, checkout counter, and 6 clickable 3D hardware pedestals.
 */
export const GoogleStoreZone: React.FC = () => {
  const oakMat = useMemo(() => createOakWoodMaterial(2, 2), []);
  const alumMat = useMemo(() => createBrushedAluminumMaterial(1, 1), []);
  const storeSignTex = useMemo(
    () => getSignTexture('google-store', 'Google Store', 'Mountain View · Hardware & Merch', '#4285F4'),
    []
  );

  // Segmented sinuous curve for the iconic blond-oak display spine
  const spineSegments = useMemo(() => {
    const count = 14;
    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const z = -11 + t * 20; // -11 to +9
      const x = -29.6 + Math.sin(t * Math.PI * 1.8) * 1.15;
      const nextT = Math.min(1, (i + 1) / (count - 1));
      const nextX = -29.6 + Math.sin(nextT * Math.PI * 1.8) * 1.15;
      const rotY = Math.atan2(nextX - x, 20 / (count - 1));
      return { x, z, rotY };
    });
  }, []);

  return (
    <group name="google-store-zone">
      {/* Overhead Store Signage facing the central atrium */}
      <group position={[-8.6, 4.3, 1.5]} rotation={[0, Math.PI / 2, 0]}>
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
      {[-26, -20, -14].map((lx) => (
        <group key={lx} position={[lx, 6.2, -1]}>
          <mesh>
            <boxGeometry args={[0.22, 0.12, 18]} />
            <meshStandardMaterial color="#eceae4" roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.07, 0]}>
            <boxGeometry args={[0.14, 0.02, 17.6]} />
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
            position={[seg.x, FLOOR_Y, seg.z]}
            rotation={[0, seg.rotY, 0]}
          >
            {/* Vertical oak spine rib */}
            <mesh position={[0, 1.65, 0]} material={oakMat} castShadow receiveShadow>
              <boxGeometry args={[0.55, 3.3, 1.68]} />
            </mesh>
            {/* Built-in display shelves on front face */}
            {[0.85, 1.65, 2.4].map((sy) => (
              <mesh
                key={sy}
                position={[0.42, sy, 0]}
                material={oakMat}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[0.42, 0.08, 1.56]} />
              </mesh>
            ))}
            {/* Warm under-shelf accent strip */}
            <mesh position={[0.35, 2.95, 0]}>
              <boxGeometry args={[0.08, 0.05, 1.5]} />
              <meshStandardMaterial
                color="#fff3d6"
                emissive="#ffe2a8"
                emissiveIntensity={0.9}
              />
            </mesh>
            {/* Merch props along spine shelves: bottles, hoodies, totes, Noogler caps */}
            {idx % 3 === 0 && (
              <group position={[0.46, 0.9, 0]}>
                {['#4285F4', '#EA4335', '#FBBC04', '#34A853'].map((c, bi) => (
                  <mesh key={bi} position={[0, 0.14, -0.45 + bi * 0.3]} castShadow>
                    <cylinderGeometry args={[0.055, 0.055, 0.28, 12]} />
                    <meshStandardMaterial color={c} roughness={0.25} metalness={0.35} />
                  </mesh>
                ))}
              </group>
            )}
            {idx % 3 === 1 && (
              <group position={[0.46, 1.72, 0]}>
                {/* Folded Google hoodies */}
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
                {/* Noogler propeller cap */}
                <mesh position={[0, 0.08, -0.25]} castShadow>
                  <sphereGeometry args={[0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <meshStandardMaterial color="#4285F4" roughness={0.7} />
                </mesh>
                <mesh position={[0, 0.22, -0.25]} rotation={[0, 0.5, 0]}>
                  <boxGeometry args={[0.18, 0.015, 0.035]} />
                  <meshStandardMaterial color="#FBBC04" roughness={0.4} />
                </mesh>
                {/* Canvas tote bag */}
                <mesh position={[0, 0.18, 0.3]} castShadow>
                  <boxGeometry args={[0.08, 0.34, 0.32]} />
                  <meshStandardMaterial color="#f2efe9" roughness={0.85} />
                </mesh>
              </group>
            )}
          </group>
        ))}
      </group>

      {/* Checkout & Pixel Repair Counter (north wall of Store) */}
      <group position={[-15.5, FLOOR_Y, -12.0]}>
        <mesh position={[0, 0.52, 0]} material={oakMat} castShadow receiveShadow>
          <boxGeometry args={[6.2, 1.04, 1.2]} />
        </mesh>
        {/* Honed stone countertop */}
        <mesh position={[0, 1.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.3, 0.08, 1.28]} />
          <meshStandardMaterial color="#f4f2ee" roughness={0.22} />
        </mesh>
        {/* Two sleek POS checkout terminals */}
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

      {/* 1. PIXEL 9 PRO — Oak Demo Table & Sculpted Phone with Camera Visor */}
      <InteractiveTrigger
        target={STORE_PRODUCTS['pixel-9-pro']}
        position={[-20, FLOOR_Y, 4]}
        highlightRadius={1.25}
      >
        <OakProductTable oakMat={oakMat} />
        {/* Two Pixel 9 Pro units on angled aluminum cradles */}
        {[
          { x: -0.55, color: '#f2efe9', screen: '#4285F4' },
          { x: 0.55, color: '#202124', screen: '#34A853' },
        ].map((unit, idx) => (
          <group key={idx} position={[unit.x, 1.08, 0]} rotation={[-0.35, idx === 0 ? 0.15 : -0.15, 0]}>
            {/* Phone body */}
            <mesh castShadow>
              <boxGeometry args={[0.34, 0.68, 0.036]} />
              <meshStandardMaterial color={unit.color} roughness={0.28} metalness={0.4} />
            </mesh>
            {/* Glowing Super Actua OLED screen */}
            <mesh position={[0, 0, 0.02]}>
              <planeGeometry args={[0.31, 0.64]} />
              <meshStandardMaterial
                color={unit.screen}
                emissive={unit.screen}
                emissiveIntensity={0.65}
                roughness={0.1}
              />
            </mesh>
            {/* Signature horizontal Pixel 9 Pro camera visor on back */}
            <mesh position={[0, 0.18, -0.028]} material={alumMat}>
              <boxGeometry args={[0.29, 0.1, 0.03]} />
            </mesh>
            {/* Triple camera lenses */}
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
        position={[-20, FLOOR_Y, -2]}
        highlightRadius={1.25}
      >
        <OakProductTable oakMat={oakMat} />
        {[
          { x: -0.5, band: '#202124', ring: '#34A853' },
          { x: 0.5, band: '#e7c6c8', ring: '#4285F4' },
        ].map((w, idx) => (
          <group key={idx} position={[w.x, 1.05, 0]}>
            {/* Display cradle */}
            <mesh position={[0, -0.05, 0]} material={alumMat}>
              <cylinderGeometry args={[0.14, 0.18, 0.12, 20]} />
            </mesh>
            {/* Curved watch strap loop */}
            <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.19, 0.045, 12, 28]} />
              <meshStandardMaterial color={w.band} roughness={0.6} />
            </mesh>
            {/* Circular watch case */}
            <mesh position={[0, 0.18, 0]} rotation={[0.45, 0, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.15, 0.06, 28]} />
              <meshStandardMaterial color="#cfd5dc" roughness={0.2} metalness={0.85} />
            </mesh>
            {/* Domed Actua glass face */}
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
        position={[-20, FLOOR_Y, -8]}
        highlightRadius={1.25}
      >
        <OakProductTable oakMat={oakMat} />
        <group position={[0, 1.0, 0]}>
          {/* Matte porcelain pebble charging case */}
          <mesh position={[-0.3, 0.12, 0]} scale={[1.15, 0.85, 0.72]} castShadow>
            <sphereGeometry args={[0.24, 24, 20]} />
            <meshStandardMaterial color="#f4f2ee" roughness={0.35} />
          </mesh>
          {/* Open lid accent */}
          <mesh position={[-0.3, 0.34, -0.08]} rotation={[-0.6, 0, 0]} scale={[1.1, 0.5, 0.68]}>
            <sphereGeometry args={[0.22, 20, 14]} />
            <meshStandardMaterial color="#f4f2ee" roughness={0.35} />
          </mesh>
          {/* Two sculpted earbuds on plinth */}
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

      {/* 4. NEST LEARNING THERMOSTAT (4TH GEN) — Borderless Curved Glass */}
      <InteractiveTrigger
        target={STORE_PRODUCTS['nest-thermostat']}
        position={[-26.5, FLOOR_Y, -6.5]}
        highlightRadius={0.85}
      >
        <OakPedestal oakMat={oakMat} />
        <group position={[0, 1.24, 0]} rotation={[-0.35, Math.PI / 2, 0]}>
          {/* Brushed metallic ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.26, 0.26, 0.09, 32]} />
            <meshStandardMaterial color="#c9b182" roughness={0.22} metalness={0.88} />
          </mesh>
          {/* Borderless curved domed dark crystal display */}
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

      {/* 5. NEST HUB (2ND GEN) — Fabric Base + Floating Display */}
      <InteractiveTrigger
        target={STORE_PRODUCTS['nest-hub']}
        position={[-26.5, FLOOR_Y, 0.5]}
        highlightRadius={0.85}
      >
        <OakPedestal oakMat={oakMat} />
        <group position={[0, 1.06, 0]} rotation={[0, Math.PI / 2, 0]}>
          {/* Soft fabric speaker base */}
          <mesh position={[0, 0.1, -0.1]} castShadow>
            <boxGeometry args={[0.42, 0.2, 0.22]} />
            <meshStandardMaterial color="#efece6" roughness={0.9} />
          </mesh>
          {/* Floating 7-inch smart display */}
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
        position={[-26.5, FLOOR_Y, 7]}
        highlightRadius={1.1}
      >
        {/* Oak A-frame garment & collectible rack */}
        <group>
          <mesh position={[0, 0.18, 0]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.36, 0.9]} />
          </mesh>
          {[-0.72, 0.72].map((rx) => (
            <mesh key={rx} position={[rx, 1.05, 0]} material={oakMat} castShadow>
              <boxGeometry args={[0.08, 1.7, 0.08]} />
            </mesh>
          ))}
          {/* Brushed steel hanging bar */}
          <mesh position={[0, 1.82, 0]} rotation={[0, 0, Math.PI / 2]} material={alumMat}>
            <cylinderGeometry args={[0.025, 0.025, 1.5, 12]} />
          </mesh>
          {/* Hanging Google-colored hoodies / tees */}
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
          {/* Campus mugs & totes on lower shelf */}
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
    {/* Rounded-feel oak tabletop */}
    <mesh position={[0, 0.9, 0]} material={oakMat} castShadow receiveShadow>
      <boxGeometry args={[2.2, 0.1, 1.25]} />
    </mesh>
    {/* Tapered oak legs */}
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
