import React, { useMemo } from 'react';
import * as THREE from 'three';
import { createOakWoodMaterial, createBrushedAluminumMaterial } from '../../materials/materials';
import { STORE_PRODUCTS, getSignTexture } from './interiorData';
import { InteractiveTrigger } from './InteractiveTrigger';

const LOCAL_FLOOR_Y = 0.015;

/**
 * Authentic v2 Google Store Mountain View (Aidlin Darling Design)
 * West storefront: x -38..-14, z -24..-4 (dedicated door at x = -23, z = -4).
 *
 * Signature real-world architectural features:
 * - Undulating ribbed blond-oak timber ceiling baffles with warm recessed cove lighting
 * - Iconic S-shaped "Cabinet of Curiosities" oak display spine made of stacked,
 *   slightly askew oak cubby modules with pastel/Google-accented illuminated niches
 *   and cantilevered cornice
 * - Rounded / pill-shaped blond-oak product tables with recessed brass/steel cable
 *   channels and tapered cylindrical legs
 * - Living biophilic moss & plant wall accent + perimeter grab-and-go merch wall
 * - Fluted oak & honed terrazzo checkout / Pixel repair counter
 */
export const GoogleStoreZone: React.FC = () => {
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
  const storeSignTex = useMemo(
    () => getSignTexture('google-store', 'Google Store', 'Mountain View · Hardware & Merch', '#4285F4'),
    []
  );

  // Iconic Aidlin Darling S-shaped "Cabinet of Curiosities" stacked askew oak cubbies
  const spineModules = useMemo(() => {
    const count = 13;
    const nicheColors = ['#e8f0fe', '#fce8e6', '#fef7e0', '#e6f4ea', '#f3e8fd', '#e4f7fb'];
    const accentBars = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const z = -22.0 + t * 16.2; // -22.0 to -5.8
      // Distinct S-curve snaking through west wing
      const x = -35.4 + Math.sin(t * Math.PI * 2.0) * 1.15;
      const nextT = Math.min(1, (i + 1) / (count - 1));
      const nextX = -35.4 + Math.sin(nextT * Math.PI * 2.0) * 1.15;
      const rotY = Math.atan2(nextX - x, 16.2 / (count - 1));
      // Slight architectural askew rotation on middle & upper cubbies
      const midTwist = (i % 2 === 0 ? 1 : -1) * 0.06;
      const topTwist = (i % 2 === 0 ? -1 : 1) * 0.08;
      return {
        x,
        z,
        rotY,
        midTwist,
        topTwist,
        nicheColor: nicheColors[i % nicheColors.length],
        accentColor: accentBars[i % accentBars.length],
      };
    });
  }, []);

  // Undulating ribbed blond-oak timber ceiling baffles
  const ceilingBaffles = useMemo(() => {
    const count = 19;
    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const x = -36.8 + t * 21.6; // spans store width
      const waveY = 5.65 + Math.sin(t * Math.PI * 2.4) * 0.24;
      const depthH = 0.42 + Math.cos(t * Math.PI * 2.4) * 0.1;
      return { x, waveY, depthH };
    });
  }, []);

  return (
    <group name="google-store-zone">
      {/* ================================================================= */}
      {/* UNDULATING RIBBED BLOND-OAK CEILING BAFFLES & LINEAR COVE LIGHTS  */}
      {/* ================================================================= */}
      <group name="store-oak-ceiling">
        {ceilingBaffles.map((b, i) => (
          <mesh key={i} position={[b.x, b.waveY, -14.0]} material={oakMat}>
            <boxGeometry args={[0.14, b.depthH, 18.8]} />
          </mesh>
        ))}
        {/* Warm recessed linear architectural LED strips nestled between oak ribs */}
        {[-32.5, -26.0, -19.5].map((lx) => (
          <mesh key={lx} position={[lx, 5.48, -14.0]}>
            <boxGeometry args={[0.12, 0.04, 17.8]} />
            <meshStandardMaterial
              color="#fff9ec"
              emissive="#ffefd1"
              emissiveIntensity={1.65}
            />
          </mesh>
        ))}
      </group>

      {/* Crisp Overhead Google Store Sign just inside dedicated glass door (x=-23, z=-4.5) */}
      <group position={[-23, 4.35, -4.55]}>
        <mesh castShadow>
          <boxGeometry args={[4.4, 1.12, 0.14]} />
          <meshStandardMaterial color="#f5f3ee" roughness={0.32} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <planeGeometry args={[4.15, 0.96]} />
          <meshStandardMaterial map={storeSignTex} roughness={0.28} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* ICONIC S-SHAPED "CABINET OF CURIOSITIES" OAK DISPLAY SPINE        */}
      {/* ================================================================= */}
      <group name="curved-oak-spine">
        {spineModules.map((mod, idx) => (
          <group
            key={idx}
            position={[mod.x, LOCAL_FLOOR_Y, mod.z]}
            rotation={[0, mod.rotY, 0]}
          >
            {/* Base storage plinth */}
            <mesh position={[0, 0.42, 0]} material={oakMat} castShadow receiveShadow>
              <boxGeometry args={[0.88, 0.84, 1.42]} />
            </mesh>
            {/* Middle interactive niche box (slightly askew like Aidlin Darling design) */}
            <group position={[0.04, 1.45, 0]} rotation={[0, mod.midTwist, 0]}>
              {/* Oak outer frame */}
              <mesh position={[-0.24, 0, 0]} material={oakMat} castShadow receiveShadow>
                <boxGeometry args={[0.42, 1.18, 1.44]} />
              </mesh>
              {/* Top & bottom niche shelves */}
              <mesh position={[0.14, -0.55, 0]} material={oakMat} castShadow>
                <boxGeometry args={[0.68, 0.08, 1.44]} />
              </mesh>
              <mesh position={[0.14, 0.55, 0]} material={oakMat} castShadow>
                <boxGeometry args={[0.68, 0.08, 1.44]} />
              </mesh>
              {/* Glowing pastel feature niche backplate */}
              <mesh position={[0.0, 0, 0]}>
                <boxGeometry args={[0.06, 1.02, 1.3]} />
                <meshStandardMaterial
                  color={mod.nicheColor}
                  emissive={mod.nicheColor}
                  emissiveIntensity={0.35}
                  roughness={0.4}
                />
              </mesh>
              {/* Warm concealed cove LED bar at top of niche */}
              <mesh position={[0.24, 0.49, 0]}>
                <boxGeometry args={[0.08, 0.03, 1.24]} />
                <meshStandardMaterial
                  color="#fff5df"
                  emissive="#ffe4b5"
                  emissiveIntensity={1.4}
                />
              </mesh>
              {/* Colorful hardware / merch display items inside niche */}
              {idx % 3 === 0 && (
                <group position={[0.26, -0.45, 0]}>
                  {['#4285F4', '#EA4335', '#FBBC04', '#34A853'].map((c, bi) => (
                    <mesh key={bi} position={[0, 0.14, -0.42 + bi * 0.28]} castShadow>
                      <cylinderGeometry args={[0.055, 0.055, 0.28, 12]} />
                      <meshStandardMaterial color={c} roughness={0.22} metalness={0.35} />
                    </mesh>
                  ))}
                </group>
              )}
              {idx % 3 === 1 && (
                <group position={[0.26, -0.42, 0]}>
                  {['#3c4043', '#4285F4', '#f2efe9'].map((c, hi) => (
                    <mesh key={hi} position={[0, hi * 0.09, 0]} castShadow>
                      <boxGeometry args={[0.3, 0.08, 0.44]} />
                      <meshStandardMaterial color={c} roughness={0.85} />
                    </mesh>
                  ))}
                </group>
              )}
              {idx % 3 === 2 && (
                <group position={[0.26, -0.42, 0]}>
                  <mesh position={[0, 0.09, -0.26]} castShadow>
                    <sphereGeometry args={[0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
                    <meshStandardMaterial color="#4285F4" roughness={0.68} />
                  </mesh>
                  <mesh position={[0, 0.23, -0.26]} rotation={[0, 0.5, 0]}>
                    <boxGeometry args={[0.18, 0.015, 0.035]} />
                    <meshStandardMaterial color="#FBBC04" roughness={0.35} />
                  </mesh>
                  <mesh position={[0, 0.19, 0.26]} castShadow>
                    <boxGeometry args={[0.09, 0.34, 0.32]} />
                    <meshStandardMaterial color="#f2efe9" roughness={0.85} />
                  </mesh>
                </group>
              )}
            </group>

            {/* Upper display cubby + cantilevering architectural oak cornice */}
            <group position={[0.08, 2.55, 0]} rotation={[0, mod.topTwist, 0]}>
              <mesh position={[0, 0, 0]} material={oakMat} castShadow receiveShadow>
                <boxGeometry args={[0.92, 0.86, 1.46]} />
              </mesh>
              <mesh position={[0.22, 0.5, 0]} material={oakMat} castShadow>
                <boxGeometry args={[1.25, 0.14, 1.54]} />
              </mesh>
              {/* Subtle Google color accent inlay */}
              <mesh position={[0.47, 0.0, 0]}>
                <boxGeometry args={[0.03, 0.16, 0.9]} />
                <meshStandardMaterial
                  color={mod.accentColor}
                  emissive={mod.accentColor}
                  emissiveIntensity={0.35}
                />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* LIVING BIOPHILIC MOSS & PLANT WALL ACCENT (west-north corner)     */}
      {/* ================================================================= */}
      <group position={[-31.2, LOCAL_FLOOR_Y + 2.2, -23.6]}>
        <mesh material={oakMat} castShadow>
          <boxGeometry args={[4.4, 3.6, 0.18]} />
        </mesh>
        <mesh position={[0, 0, 0.1]}>
          <boxGeometry args={[4.0, 3.2, 0.08]} />
          <meshStandardMaterial color="#3c5a38" roughness={0.94} />
        </mesh>
        {/* Textured moss & fern clusters */}
        {Array.from({ length: 15 }, (_, i) => {
          const col = i % 5;
          const row = Math.floor(i / 5);
          return (
            <mesh
              key={i}
              position={[-1.5 + col * 0.75, -0.95 + row * 0.95, 0.18]}
              castShadow
            >
              <dodecahedronGeometry args={[0.26 + (i % 3) * 0.06, 0]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#4f7344' : '#6b8e55'}
                roughness={0.9}
              />
            </mesh>
          );
        })}
      </group>

      {/* ================================================================= */}
      {/* FLUTED OAK CHECKOUT & PIXEL REPAIR COUNTER (north wall)           */}
      {/* ================================================================= */}
      <group position={[-23.5, LOCAL_FLOOR_Y, -22.2]}>
        {/* Main counter body */}
        <mesh position={[0, 0.52, 0]} material={oakMat} castShadow receiveShadow>
          <boxGeometry args={[6.2, 1.04, 1.2]} />
        </mesh>
        {/* Architectural vertical wood fluting along front face */}
        {Array.from({ length: 24 }, (_, i) => (
          <mesh key={i} position={[-2.88 + i * 0.25, 0.52, 0.62]} material={oakMat}>
            <cylinderGeometry args={[0.04, 0.04, 1.0, 8]} />
          </mesh>
        ))}
        {/* Honed terrazzo countertop */}
        <mesh position={[0, 1.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.35, 0.08, 1.3]} />
          <meshStandardMaterial color="#f4f2ee" roughness={0.2} />
        </mesh>
        {/* Sleek POS terminals */}
        {[-1.5, 1.5].map((px) => (
          <group key={px} position={[px, 1.12, 0.08]}>
            <mesh position={[0, 0.14, 0]} material={alumMat}>
              <boxGeometry args={[0.07, 0.28, 0.07]} />
            </mesh>
            <mesh position={[0, 0.3, 0.04]} rotation={[-0.25, 0, 0]}>
              <boxGeometry args={[0.42, 0.28, 0.03]} />
              <meshStandardMaterial color="#202124" roughness={0.2} metalness={0.5} />
            </mesh>
          </group>
        ))}
        {/* Warm frosted glass pendant globes above checkout */}
        {[-1.8, 0, 1.8].map((px) => (
          <group key={px} position={[px, 3.55, 0]}>
            <mesh position={[0, 0.95, 0]} material={brassMat}>
              <cylinderGeometry args={[0.012, 0.012, 1.9, 8]} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.2, 18, 14]} />
              <meshStandardMaterial
                color="#fff8eb"
                emissive="#ffdfa6"
                emissiveIntensity={1.25}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================================================================= */}
      {/* SIX CLICKABLE 3D HARDWARE & MERCH DISPLAYS                        */}
      {/* ================================================================= */}

      {/* 1. PIXEL 9 PRO — Curved-Edge Oak Table with Brass Cable Channel */}
      <InteractiveTrigger
        target={STORE_PRODUCTS['pixel-9-pro']}
        position={[-18.5, LOCAL_FLOOR_Y, -9.5]}
        highlightRadius={1.3}
      >
        <RoundedOakProductTable oakMat={oakMat} brassMat={brassMat} />
        {[
          { x: -0.58, color: '#f2efe9', screen: '#4285F4' },
          { x: 0.0, color: '#e7c6c8', screen: '#EA4335' },
          { x: 0.58, color: '#202124', screen: '#34A853' },
        ].map((unit, idx) => (
          <group
            key={idx}
            position={[unit.x, 1.08, 0]}
            rotation={[-0.36, idx === 0 ? 0.14 : idx === 2 ? -0.14 : 0, 0]}
          >
            <mesh castShadow>
              <boxGeometry args={[0.3, 0.62, 0.034]} />
              <meshStandardMaterial color={unit.color} roughness={0.26} metalness={0.42} />
            </mesh>
            <mesh position={[0, 0, 0.019]}>
              <planeGeometry args={[0.27, 0.58]} />
              <meshStandardMaterial
                color={unit.screen}
                emissive={unit.screen}
                emissiveIntensity={0.68}
                roughness={0.08}
              />
            </mesh>
            {/* Signature horizontal pill Pixel 9 Pro camera visor */}
            <mesh position={[0, 0.16, -0.026]} material={alumMat}>
              <boxGeometry args={[0.26, 0.09, 0.028]} />
            </mesh>
            {[-0.07, 0, 0.07].map((cx) => (
              <mesh key={cx} position={[cx, 0.16, -0.042]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.023, 0.023, 0.012, 14]} />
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
        highlightRadius={1.3}
      >
        <RoundedOakProductTable oakMat={oakMat} brassMat={brassMat} />
        {[
          { x: -0.52, band: '#202124', ring: '#34A853' },
          { x: 0.52, band: '#e7c6c8', ring: '#4285F4' },
        ].map((w, idx) => (
          <group key={idx} position={[w.x, 1.05, 0]}>
            <mesh position={[0, -0.05, 0]} material={alumMat}>
              <cylinderGeometry args={[0.14, 0.18, 0.12, 20]} />
            </mesh>
            <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.19, 0.045, 12, 28]} />
              <meshStandardMaterial color={w.band} roughness={0.58} />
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
                emissiveIntensity={0.5}
                roughness={0.06}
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
        highlightRadius={1.3}
      >
        <RoundedOakProductTable oakMat={oakMat} brassMat={brassMat} />
        <group position={[0, 1.0, 0]}>
          <mesh position={[-0.32, 0.12, 0]} scale={[1.15, 0.85, 0.72]} castShadow>
            <sphereGeometry args={[0.24, 24, 20]} />
            <meshStandardMaterial color="#f4f2ee" roughness={0.32} />
          </mesh>
          <mesh position={[-0.32, 0.34, -0.08]} rotation={[-0.6, 0, 0]} scale={[1.1, 0.5, 0.68]}>
            <sphereGeometry args={[0.22, 20, 14]} />
            <meshStandardMaterial color="#f4f2ee" roughness={0.32} />
          </mesh>
          {[-0.08, 0.38].map((ex, i) => (
            <group key={i} position={[ex + 0.22, 0.14, 0.06]}>
              <mesh castShadow>
                <sphereGeometry args={[0.1, 18, 16]} />
                <meshStandardMaterial
                  color={i === 0 ? '#b7d6c4' : '#e87ea1'}
                  roughness={0.26}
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
        <FlutedOakPedestal oakMat={oakMat} brassMat={brassMat} />
        <group position={[0, 1.26, 0]} rotation={[-0.35, Math.PI / 2, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.26, 0.26, 0.09, 32]} />
            <meshStandardMaterial color="#c9b182" roughness={0.2} metalness={0.88} />
          </mesh>
          <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <sphereGeometry args={[0.25, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.4]} />
            <meshPhysicalMaterial
              color="#10151c"
              emissive="#EA4335"
              emissiveIntensity={0.48}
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
        <FlutedOakPedestal oakMat={oakMat} brassMat={brassMat} />
        <group position={[0, 1.08, 0]} rotation={[0, Math.PI / 2, 0]}>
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
              emissiveIntensity={0.58}
              roughness={0.12}
            />
          </mesh>
        </group>
      </InteractiveTrigger>

      {/* 6. GOOGLE MERCH DISPLAY RACK */}
      <InteractiveTrigger
        target={STORE_PRODUCTS['google-merch']}
        position={[-29.5, LOCAL_FLOOR_Y, -8.0]}
        highlightRadius={1.15}
      >
        <group>
          <mesh position={[0, 0.18, 0]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[1.65, 0.36, 0.92]} />
          </mesh>
          {[-0.74, 0.74].map((rx) => (
            <mesh key={rx} position={[rx, 1.05, 0]} material={oakMat} castShadow>
              <cylinderGeometry args={[0.04, 0.045, 1.72, 12]} />
            </mesh>
          ))}
          <mesh position={[0, 1.84, 0]} rotation={[0, 0, Math.PI / 2]} material={brassMat}>
            <cylinderGeometry args={[0.025, 0.025, 1.54, 12]} />
          </mesh>
          {[
            { x: -0.46, color: '#4285F4' },
            { x: -0.15, color: '#EA4335' },
            { x: 0.16, color: '#FBBC04' },
            { x: 0.47, color: '#34A853' },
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

/**
 * Pill-shaped curved blond-oak display table with recessed brass cable channel
 * (matching the real Mountain View Google Store demo tables).
 */
const RoundedOakProductTable: React.FC<{
  oakMat: THREE.Material;
  brassMat: THREE.Material;
}> = ({ oakMat, brassMat }) => (
  <group>
    {/* Center slab + rounded end-caps forming a smooth pill silhouette */}
    <mesh position={[0, 0.9, 0]} material={oakMat} castShadow receiveShadow>
      <boxGeometry args={[1.4, 0.1, 1.24]} />
    </mesh>
    {[-0.7, 0.7].map((ex, i) => (
      <mesh key={i} position={[ex, 0.9, 0]} material={oakMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.62, 0.1, 24]} />
      </mesh>
    ))}
    {/* Recessed brushed-brass center cable-routing channel */}
    <mesh position={[0, 0.955, 0]} material={brassMat}>
      <boxGeometry args={[1.75, 0.015, 0.12]} />
    </mesh>
    {/* Sculpted tapered cylindrical oak legs */}
    {[
      [-0.75, -0.34],
      [0.75, -0.34],
      [-0.75, 0.34],
      [0.75, 0.34],
    ].map(([lx, lz], i) => (
      <mesh key={i} position={[lx, 0.44, lz]} material={oakMat} castShadow>
        <cylinderGeometry args={[0.055, 0.038, 0.88, 14]} />
      </mesh>
    ))}
  </group>
);

const FlutedOakPedestal: React.FC<{
  oakMat: THREE.Material;
  brassMat: THREE.Material;
}> = ({ oakMat, brassMat }) => (
  <group>
    <mesh position={[0, 0.52, 0]} material={oakMat} castShadow receiveShadow>
      <cylinderGeometry args={[0.44, 0.48, 1.04, 24]} />
    </mesh>
    <mesh position={[0, 1.045, 0]} material={brassMat}>
      <cylinderGeometry args={[0.45, 0.45, 0.02, 24]} />
    </mesh>
  </group>
);
