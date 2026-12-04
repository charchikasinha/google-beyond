import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createBrushedAluminumMaterial, createOakWoodMaterial } from '../../materials/materials';
import { useAppStore } from '../../store/useAppStore';
import { InteractiveTarget, Vec3 } from '../../types/world';
import {
  DISCOVERY_KIOSKS,
  INDOOR_EASTER_EGGS,
  INDOOR_MURALS,
  getMuralTexture,
  getSignTexture,
} from './interiorData';
import { InteractiveTrigger } from './InteractiveTrigger';

const FLOOR_Y = 0.04;

/**
 * Renders:
 * 1. The 4 indoor Google Artist-in-Residence murals with clickable info plaques
 * 2. The 5 sleek Google Discovery interactive kiosks in the central atrium
 * 3. The 3 hidden collectible indoor Google-colored Easter eggs
 */
export const MuralsDiscoveryAndEggs: React.FC = () => {
  const oakMat = useMemo(() => createOakWoodMaterial(2, 2), []);
  const alumMat = useMemo(() => createBrushedAluminumMaterial(1, 1), []);
  const collectedEggs = useAppStore((s) => s.discoveryProgress.collectedEggs);

  // Mural textures
  const farmTex = useMemo(() => getMuralTexture('mural-farm-to-table'), []);
  const optimistTex = useMemo(() => getMuralTexture('mural-the-optimist'), []);
  const wovenTex = useMemo(() => getMuralTexture('mural-woven-abstractions'), []);
  const regionalTex = useMemo(() => getMuralTexture('mural-regional-stories'), []);

  // Kiosk screen textures
  const timelineTex = useMemo(
    () => getSignTexture('kiosk-timeline', 'Google History', '1998 – Present · Interactive Timeline', '#4285F4', true),
    []
  );
  const doodlesTex = useMemo(
    () => getSignTexture('kiosk-doodles', 'Google Doodles', 'Interactive Archive & Stories', '#EA4335', true),
    []
  );
  const dinoTex = useMemo(
    () => getSignTexture('kiosk-dino', 'Chrome Dino', 'Playable Arcade Mini-Game', '#34A853', true),
    []
  );

  return (
    <group name="murals-discovery-and-eggs">
      {/* ================================================================= */}
      {/* 1. FOUR INDOOR ARTIST-IN-RESIDENCE MURALS                         */}
      {/* ================================================================= */}
      <IndoorMural
        target={INDOOR_MURALS['mural-farm-to-table']}
        texture={farmTex}
        position={[17, FLOOR_Y + 2.45, -13.65]}
        rotation={[0, 0, 0]}
        width={6.4}
        height={3.0}
        oakMat={oakMat}
      />
      <IndoorMural
        target={INDOOR_MURALS['mural-the-optimist']}
        texture={optimistTex}
        position={[-17.65, FLOOR_Y + 2.45, -22]}
        rotation={[0, Math.PI / 2, 0]}
        width={6.2}
        height={3.0}
        oakMat={oakMat}
      />
      <IndoorMural
        target={INDOOR_MURALS['mural-woven-abstractions']}
        texture={wovenTex}
        position={[29.65, FLOOR_Y + 2.35, 16]}
        rotation={[0, -Math.PI / 2, 0]}
        width={5.6}
        height={2.8}
        oakMat={oakMat}
      />
      <IndoorMural
        target={INDOOR_MURALS['mural-regional-stories']}
        texture={regionalTex}
        position={[-11.5, FLOOR_Y + 2.4, 11.72]}
        rotation={[0, 0, 0]}
        width={4.6}
        height={2.5}
        oakMat={oakMat}
      />

      {/* ================================================================= */}
      {/* 2. FIVE SLEEK GOOGLE DISCOVERY INTERACTIVE KIOSKS                 */}
      {/* ================================================================= */}
      {/* A. Google History Timeline Wall */}
      <InteractiveTrigger
        target={DISCOVERY_KIOSKS['history-timeline']}
        position={[-6.4, FLOOR_Y, 14.5]}
        rotation={[0, 0.35, 0]}
        highlightRadius={0.95}
      >
        <DiscoveryKioskStand alumMat={alumMat} screenTex={timelineTex} accent="#4285F4" />
      </InteractiveTrigger>

      {/* B. Google Doodles Gallery */}
      <InteractiveTrigger
        target={DISCOVERY_KIOSKS['doodles-archive']}
        position={[6.4, FLOOR_Y, 14.5]}
        rotation={[0, -0.35, 0]}
        highlightRadius={0.95}
      >
        <DiscoveryKioskStand alumMat={alumMat} screenTex={doodlesTex} accent="#EA4335" />
      </InteractiveTrigger>

      {/* C. Playable Chrome Dinosaur Arcade Kiosk */}
      <InteractiveTrigger
        target={DISCOVERY_KIOSKS['chrome-dino']}
        position={[-6.4, FLOOR_Y, 5.2]}
        rotation={[0, 0.5, 0]}
        highlightRadius={0.9}
      >
        <ChromeDinoArcade alumMat={alumMat} screenTex={dinoTex} />
      </InteractiveTrigger>

      {/* D. Gemini AI Interactive Pedestal (floating glowing star/sparkle prism) */}
      <InteractiveTrigger
        target={DISCOVERY_KIOSKS['gemini-demo']}
        position={[0, FLOOR_Y, 6.8]}
        highlightRadius={1.05}
      >
        <GeminiPrismPedestal alumMat={alumMat} />
      </InteractiveTrigger>

      {/* E. 3D Android Bugdroid Mascot Sculpture Display */}
      <InteractiveTrigger
        target={DISCOVERY_KIOSKS['android-mascot']}
        position={[6.4, FLOOR_Y, 5.2]}
        rotation={[0, -0.5, 0]}
        highlightRadius={0.9}
      >
        <AndroidMascotDisplay alumMat={alumMat} />
      </InteractiveTrigger>

      {/* ================================================================= */}
      {/* 3. THREE COLLECTIBLE INDOOR GOOGLE-COLORED EASTER EGGS            */}
      {/* ================================================================= */}
      {INDOOR_EASTER_EGGS.map((egg) => (
        <CollectibleEgg
          key={egg.id}
          target={egg}
          collected={collectedEggs.includes(egg.id)}
        />
      ))}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

const IndoorMural: React.FC<{
  target: InteractiveTarget;
  texture: THREE.CanvasTexture;
  position: Vec3;
  rotation: Vec3;
  width: number;
  height: number;
  oakMat: THREE.Material;
}> = ({ target, texture, position, rotation, width, height, oakMat }) => (
  <InteractiveTrigger target={target} position={position} rotation={rotation} showRing={false}>
    {/* Warm oak gallery frame */}
    <mesh castShadow>
      <boxGeometry args={[width + 0.18, height + 0.18, 0.08]} />
      <meshStandardMaterial color="#c89e6e" roughness={0.55} />
    </mesh>
    {/* Canvas artwork */}
    <mesh position={[0, 0, 0.05]}>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial map={texture} roughness={0.65} />
    </mesh>
    {/* Gallery top light bar */}
    <mesh position={[0, height / 2 + 0.22, 0.25]} material={oakMat}>
      <boxGeometry args={[width * 0.45, 0.06, 0.08]} />
    </mesh>
    {/* Clickable museum info plaque beside mural */}
    <mesh position={[width / 2 + 0.42, -height / 2 + 0.45, 0.03]}>
      <boxGeometry args={[0.46, 0.34, 0.03]} />
      <meshStandardMaterial color="#202124" roughness={0.35} />
    </mesh>
    <mesh position={[width / 2 + 0.42, -height / 2 + 0.45, 0.05]}>
      <planeGeometry args={[0.38, 0.26]} />
      <meshStandardMaterial
        color="#f8f6f1"
        emissive={target.accentColor ?? '#4285F4'}
        emissiveIntensity={0.25}
      />
    </mesh>
  </InteractiveTrigger>
);

const DiscoveryKioskStand: React.FC<{
  alumMat: THREE.Material;
  screenTex: THREE.CanvasTexture;
  accent: string;
}> = ({ alumMat, screenTex, accent }) => (
  <group>
    {/* Brushed aluminum base plinth */}
    <mesh position={[0, 0.12, 0]} material={alumMat} castShadow receiveShadow>
      <cylinderGeometry args={[0.58, 0.64, 0.24, 24]} />
    </mesh>
    {/* Glowing accent collar */}
    <mesh position={[0, 0.25, 0]}>
      <cylinderGeometry args={[0.56, 0.56, 0.04, 24]} />
      <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.1} />
    </mesh>
    {/* Twin sleek aluminum uprights */}
    <mesh position={[0, 1.05, -0.08]} material={alumMat} castShadow>
      <boxGeometry args={[0.26, 1.65, 0.12]} />
    </mesh>
    {/* Tilted interactive glass display */}
    <group position={[0, 1.55, 0.05]} rotation={[-0.18, 0, 0]}>
      <mesh castShadow>
        <boxGeometry args={[1.55, 0.92, 0.08]} />
        <meshStandardMaterial color="#1f2329" roughness={0.25} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[1.44, 0.82]} />
        <meshStandardMaterial
          map={screenTex}
          emissive="#ffffff"
          emissiveMap={screenTex}
          emissiveIntensity={0.45}
          roughness={0.2}
        />
      </mesh>
    </group>
  </group>
);

const ChromeDinoArcade: React.FC<{
  alumMat: THREE.Material;
  screenTex: THREE.CanvasTexture;
}> = ({ alumMat, screenTex }) => (
  <group>
    {/* Lower arcade cabinet */}
    <mesh position={[0, 0.52, 0]} material={alumMat} castShadow receiveShadow>
      <boxGeometry args={[0.92, 1.04, 0.78]} />
    </mesh>
    {/* Control deck */}
    <mesh position={[0, 1.06, 0.18]} castShadow>
      <boxGeometry args={[0.92, 0.1, 0.44]} />
      <meshStandardMaterial color="#202124" roughness={0.4} />
    </mesh>
    {/* Joystick & colorful arcade buttons */}
    <mesh position={[-0.22, 1.17, 0.2]}>
      <cylinderGeometry args={[0.02, 0.02, 0.14, 10]} />
      <meshStandardMaterial color="#cfd5dc" metalness={0.8} roughness={0.2} />
    </mesh>
    <mesh position={[-0.22, 1.25, 0.2]}>
      <sphereGeometry args={[0.045, 12, 12]} />
      <meshStandardMaterial color="#EA4335" roughness={0.25} />
    </mesh>
    {[
      { x: 0.1, c: '#4285F4' },
      { x: 0.22, c: '#34A853' },
      { x: 0.34, c: '#FBBC04' },
    ].map((btn, i) => (
      <mesh key={i} position={[btn.x, 1.12, 0.2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.04, 12]} />
        <meshStandardMaterial color={btn.c} emissive={btn.c} emissiveIntensity={0.4} />
      </mesh>
    ))}
    {/* Upper CRT/LCD screen hood */}
    <mesh position={[0, 1.56, -0.06]} material={alumMat} castShadow>
      <boxGeometry args={[0.92, 0.96, 0.62]} />
    </mesh>
    <mesh position={[0, 1.54, 0.26]} rotation={[-0.12, 0, 0]}>
      <planeGeometry args={[0.78, 0.52]} />
      <meshStandardMaterial
        map={screenTex}
        emissive="#ffffff"
        emissiveMap={screenTex}
        emissiveIntensity={0.55}
      />
    </mesh>
    {/* Marquee header bar */}
    <mesh position={[0, 1.98, 0.26]}>
      <boxGeometry args={[0.84, 0.14, 0.04]} />
      <meshStandardMaterial color="#34A853" emissive="#34A853" emissiveIntensity={0.9} />
    </mesh>
  </group>
);

const GeminiPrismPedestal: React.FC<{ alumMat: THREE.Material }> = ({ alumMat }) => {
  const starRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!starRef.current) return;
    const t = clock.getElapsedTime();
    starRef.current.rotation.y = t * 0.75;
    starRef.current.position.y = 1.68 + Math.sin(t * 2.1) * 0.09;
  });

  return (
    <group>
      {/* Sleek tapered cylindrical pedestal */}
      <mesh position={[0, 0.56, 0]} material={alumMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.46, 0.62, 1.12, 28]} />
      </mesh>
      {/* Glowing Gemini blue-violet halo ring */}
      <mesh position={[0, 1.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.035, 12, 32]} />
        <meshStandardMaterial
          color="#6c8cff"
          emissive="#4285F4"
          emissiveIntensity={1.6}
        />
      </mesh>
      {/* Floating glowing 4-point Gemini Sparkle Prism */}
      <group ref={starRef} position={[0, 1.68, 0]}>
        {/* Vertical elongated octahedron */}
        <mesh scale={[0.24, 0.62, 0.24]} castShadow>
          <octahedronGeometry args={[0.72, 0]} />
          <meshPhysicalMaterial
            color="#8ab4f8"
            emissive="#4285F4"
            emissiveIntensity={0.85}
            roughness={0.08}
            metalness={0.25}
            clearcoat={1}
          />
        </mesh>
        {/* Horizontal elongated octahedron */}
        <mesh scale={[0.62, 0.24, 0.24]} castShadow>
          <octahedronGeometry args={[0.72, 0]} />
          <meshPhysicalMaterial
            color="#c58af9"
            emissive="#8e63f4"
            emissiveIntensity={0.8}
            roughness={0.08}
            metalness={0.25}
            clearcoat={1}
          />
        </mesh>
        {/* Depth axis octahedron */}
        <mesh scale={[0.24, 0.24, 0.62]} castShadow>
          <octahedronGeometry args={[0.72, 0]} />
          <meshPhysicalMaterial
            color="#78d9ec"
            emissive="#34A853"
            emissiveIntensity={0.65}
            roughness={0.08}
            metalness={0.25}
            clearcoat={1}
          />
        </mesh>
      </group>
    </group>
  );
};

const AndroidMascotDisplay: React.FC<{ alumMat: THREE.Material }> = ({ alumMat }) => {
  const botRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!botRef.current) return;
    const t = clock.getElapsedTime();
    botRef.current.rotation.y = Math.sin(t * 0.9) * 0.22;
  });

  const androidGreen = '#3DDC84';

  return (
    <group>
      {/* Illuminated white & brushed aluminum plinth */}
      <mesh position={[0, 0.36, 0]} material={alumMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.56, 0.64, 0.72, 24]} />
      </mesh>
      <mesh position={[0, 0.74, 0]}>
        <cylinderGeometry args={[0.54, 0.54, 0.04, 24]} />
        <meshStandardMaterial color={androidGreen} emissive={androidGreen} emissiveIntensity={0.95} />
      </mesh>

      {/* 3D Bugdroid Sculpture */}
      <group ref={botRef} position={[0, 0.76, 0]}>
        {/* Legs */}
        {[-0.14, 0.14].map((lx, i) => (
          <mesh key={i} position={[lx, 0.16, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.16, 8, 12]} />
            <meshStandardMaterial color={androidGreen} roughness={0.25} metalness={0.1} />
          </mesh>
        ))}
        {/* Torso */}
        <mesh position={[0, 0.54, 0]} castShadow>
          <cylinderGeometry args={[0.31, 0.31, 0.56, 24]} />
          <meshStandardMaterial color={androidGreen} roughness={0.25} metalness={0.1} />
        </mesh>
        {/* Arms */}
        {[-0.41, 0.41].map((ax, i) => (
          <mesh key={i} position={[ax, 0.58, 0]} rotation={[0, 0, i === 0 ? 0.14 : -0.14]} castShadow>
            <capsuleGeometry args={[0.075, 0.32, 8, 12]} />
            <meshStandardMaterial color={androidGreen} roughness={0.25} metalness={0.1} />
          </mesh>
        ))}
        {/* Domed Head */}
        <mesh position={[0, 0.86, 0]} castShadow>
          <sphereGeometry args={[0.31, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={androidGreen} roughness={0.25} metalness={0.1} />
        </mesh>
        {/* White Eyes */}
        {[-0.12, 0.12].map((ex, i) => (
          <mesh key={i} position={[ex, 0.99, 0.25]}>
            <sphereGeometry args={[0.036, 12, 12]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.35} />
          </mesh>
        ))}
        {/* Twin Antennae */}
        {[-0.14, 0.14].map((tx, i) => (
          <mesh key={i} position={[tx, 1.2, 0]} rotation={[0, 0, i === 0 ? 0.42 : -0.42]}>
            <capsuleGeometry args={[0.018, 0.14, 6, 8]} />
            <meshStandardMaterial color={androidGreen} roughness={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

const CollectibleEgg: React.FC<{ target: InteractiveTarget; collected: boolean }> = ({
  target,
  collected,
}) => {
  const eggRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!eggRef.current) return;
    const t = clock.getElapsedTime();
    eggRef.current.rotation.y = t * 1.4;
    eggRef.current.position.y = Math.sin(t * 2.6) * 0.08;
  });

  const color = target.accentColor ?? '#FBBC04';

  return (
    <InteractiveTrigger
      target={target}
      position={target.position}
      highlightRadius={0.42}
      showRing={!collected}
    >
      <group ref={eggRef}>
        <mesh scale={[0.82, 1.15, 0.82]} castShadow={!collected}>
          <sphereGeometry args={[0.22, 20, 16]} />
          <meshPhysicalMaterial
            color={collected ? '#e8eaed' : color}
            emissive={color}
            emissiveIntensity={collected ? 0.15 : 0.65}
            roughness={0.14}
            clearcoat={1}
            transparent={collected}
            opacity={collected ? 0.3 : 1}
          />
        </mesh>
        {/* Google accent equatorial stripe */}
        {!collected && (
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.185, 0.024, 10, 24]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
          </mesh>
        )}
      </group>
    </InteractiveTrigger>
  );
};
