import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useAppStore } from '../../store/useAppStore';
import { ActivityMode } from '../../types/world';

/* -------------------------------------------------------------------------- */
/* Types & Palettes                                                           */
/* -------------------------------------------------------------------------- */

type PersonProp = 'none' | 'coffee' | 'camera' | 'laptop';
type PersonActivity =
  | 'walk'
  | 'photo'
  | 'browse'
  | 'cafe-seat'
  | 'chat'
  | 'huddle-audience'
  | 'huddle-presenter';

interface PersonAppearance {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  backpack?: string;
  isStaff?: boolean;
  heightScale?: number;
}

interface StaticPersonSpec {
  id: string;
  position: [number, number, number];
  rotationY: number;
  activity: PersonActivity;
  prop: PersonProp;
  appearance: PersonAppearance;
  minDensity: number; // 0..1 threshold for activityMode scaling
  phase: number;
}

interface WalkerSpec {
  id: string;
  waypoints: [number, number][];
  speed: number;
  startProgress: number;
  prop: PersonProp;
  appearance: PersonAppearance;
  minDensity: number;
}

const SKIN_TONES = ['#f5d0b5', '#e4b28a', '#c98e63', '#9d6641', '#6e4328', '#f0c4a0'];
const HAIR_COLORS = ['#1d1917', '#3b281c', '#6a4628', '#b88b4a', '#4a4a4a', '#261b16'];
const SHIRT_COLORS = [
  '#4285F4',
  '#EA4335',
  '#34A853',
  '#FBBC04',
  '#f1f3f4',
  '#5f6368',
  '#e07a5f',
  '#3d5a80',
  '#81b29a',
  '#6d597a',
  '#d4a373',
  '#2a9d8f',
];
const PANTS_COLORS = ['#2b3038', '#3e4c5e', '#4f4841', '#22252a', '#5c554d', '#343a40'];
const BACKPACK_COLORS = ['#3c4043', '#1a73e8', '#2d6a4f', '#6c584c', '#b56576'];

function makeAppearance(seed: number, isStaff = false, withBackpack = false): PersonAppearance {
  return {
    skin: SKIN_TONES[seed % SKIN_TONES.length],
    hair: HAIR_COLORS[(seed * 3) % HAIR_COLORS.length],
    shirt: isStaff ? (seed % 2 === 0 ? '#4285F4' : '#f1f3f4') : SHIRT_COLORS[(seed * 5) % SHIRT_COLORS.length],
    pants: PANTS_COLORS[(seed * 7) % PANTS_COLORS.length],
    backpack: withBackpack ? BACKPACK_COLORS[seed % BACKPACK_COLORS.length] : undefined,
    isStaff,
    heightScale: 0.94 + ((seed * 11) % 13) * 0.01,
  };
}

function getDensityForMode(mode: ActivityMode): number {
  switch (mode) {
    case 'quiet-morning':
      return 0.4;
    case 'busy-afternoon':
      return 0.85;
    case 'special-event':
      return 1.0;
  }
}

/* -------------------------------------------------------------------------- */
/* Articulated Stylized Human Figure                                          */
/* -------------------------------------------------------------------------- */

interface ArticulatedHumanProps {
  appearance: PersonAppearance;
  activity: PersonActivity;
  prop?: PersonProp;
  phase?: number;
  walkCycleRef?: React.MutableRefObject<number>;
}

const ArticulatedHuman: React.FC<ArticulatedHumanProps> = ({
  appearance,
  activity,
  prop = 'none',
  phase = 0,
  walkCycleRef,
}) => {
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const flashLightRef = useRef<THREE.PointLight>(null);

  const isSeated = activity === 'cafe-seat' || activity === 'huddle-audience';
  const scale = appearance.heightScale ?? 1.0;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + phase;

    if (activity === 'walk') {
      const cycle = walkCycleRef ? walkCycleRef.current : t * 4.2;
      const swing = Math.sin(cycle) * 0.52;
      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.72;
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = prop === 'coffee' ? -0.75 : swing * 0.72;
      }
      if (bodyRef.current) {
        bodyRef.current.position.y = Math.abs(Math.sin(cycle)) * 0.04;
      }
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 0.6) * 0.14;
      }
    } else if (activity === 'photo') {
      // Hold camera up and occasionally trigger a subtle camera flash
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -1.35 + Math.sin(t * 0.8) * 0.08;
        leftArmRef.current.rotation.z = -0.22;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -1.35 + Math.sin(t * 0.8) * 0.08;
        rightArmRef.current.rotation.z = 0.22;
      }
      if (headRef.current) {
        headRef.current.rotation.x = -0.18 + Math.sin(t * 0.7) * 0.06;
      }
      if (flashLightRef.current) {
        const flashCycle = (t * 0.22) % 1;
        flashLightRef.current.intensity = flashCycle < 0.025 ? 10 : 0;
      }
    } else if (activity === 'browse') {
      if (headRef.current) {
        headRef.current.rotation.x = 0.22 + Math.sin(t * 0.9) * 0.08;
        headRef.current.rotation.y = Math.sin(t * 0.55) * 0.32;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -0.55 + Math.sin(t * 1.4) * 0.14;
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -0.15;
      }
    } else if (activity === 'cafe-seat') {
      if (leftLegRef.current) leftLegRef.current.rotation.x = -1.42;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -1.42;
      if (prop === 'laptop') {
        if (leftArmRef.current) leftArmRef.current.rotation.x = -0.95 + Math.sin(t * 7.0) * 0.05;
        if (rightArmRef.current) rightArmRef.current.rotation.x = -0.95 + Math.cos(t * 6.5) * 0.05;
        if (headRef.current) headRef.current.rotation.x = 0.24;
      } else if (prop === 'coffee') {
        const sip = Math.max(0, Math.sin(t * 0.65) - 0.6) * 1.9;
        if (rightArmRef.current) rightArmRef.current.rotation.x = -0.82 - sip;
        if (leftArmRef.current) leftArmRef.current.rotation.x = -0.45;
        if (headRef.current) headRef.current.rotation.y = Math.sin(t * 0.5) * 0.2;
      } else {
        if (leftArmRef.current) leftArmRef.current.rotation.x = -0.5 + Math.sin(t * 1.3) * 0.12;
        if (rightArmRef.current) rightArmRef.current.rotation.x = -0.55 + Math.cos(t * 1.1) * 0.15;
      }
    } else if (activity === 'chat') {
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 0.9) * 0.22;
        headRef.current.rotation.x = Math.sin(t * 1.6) * 0.08;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -0.45 + Math.sin(t * 2.1) * 0.24;
        rightArmRef.current.rotation.z = 0.12;
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = prop === 'coffee' ? -0.78 : -0.25 + Math.cos(t * 1.7) * 0.16;
      }
    } else if (activity === 'huddle-audience') {
      if (leftLegRef.current) leftLegRef.current.rotation.x = -1.42;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -1.42;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.55;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.55;
      if (headRef.current) {
        headRef.current.rotation.x = -0.08 + Math.sin(t * 0.8) * 0.06;
        headRef.current.rotation.y = Math.sin(t * 0.35) * 0.12;
      }
    } else if (activity === 'huddle-presenter') {
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 0.85) * 0.38;
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -0.85 + Math.sin(t * 2.6) * 0.45;
        rightArmRef.current.rotation.z = 0.28 + Math.sin(t * 1.8) * 0.18;
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -0.55 + Math.cos(t * 2.0) * 0.28;
        leftArmRef.current.rotation.z = -0.18;
      }
    }
  });

  return (
    <group scale={[scale, scale, scale]}>
      <group ref={bodyRef} position={[0, isSeated ? -0.34 : 0, 0]}>
        {/* Torso */}
        <mesh position={[0, 1.08, 0]} castShadow>
          <boxGeometry args={[0.36, 0.5, 0.2]} />
          <meshStandardMaterial color={appearance.shirt} roughness={0.78} />
        </mesh>

        {/* Google staff lanyard */}
        {appearance.isStaff && (
          <mesh position={[0, 1.15, 0.106]}>
            <boxGeometry args={[0.04, 0.24, 0.01]} />
            <meshStandardMaterial color="#34A853" roughness={0.5} />
          </mesh>
        )}

        {/* Optional backpack */}
        {appearance.backpack && (
          <mesh position={[0, 1.1, -0.16]} castShadow>
            <boxGeometry args={[0.26, 0.36, 0.14]} />
            <meshStandardMaterial color={appearance.backpack} roughness={0.82} />
          </mesh>
        )}

        {/* Head & hair */}
        <group ref={headRef} position={[0, 1.48, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.135, 14, 14]} />
            <meshStandardMaterial color={appearance.skin} roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.045, -0.02]} castShadow>
            <sphereGeometry args={[0.142, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
            <meshStandardMaterial color={appearance.hair} roughness={0.85} />
          </mesh>
        </group>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.23, 1.28, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.34, 4, 8]} />
            <meshStandardMaterial color={appearance.shirt} roughness={0.78} />
          </mesh>
          <mesh position={[0, -0.44, 0]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial color={appearance.skin} roughness={0.7} />
          </mesh>
        </group>

        {/* Right Arm + handheld props */}
        <group ref={rightArmRef} position={[0.23, 1.28, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.34, 4, 8]} />
            <meshStandardMaterial color={appearance.shirt} roughness={0.78} />
          </mesh>
          <mesh position={[0, -0.44, 0]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial color={appearance.skin} roughness={0.7} />
          </mesh>

          {prop === 'coffee' && (
            <group position={[0, -0.45, 0.08]}>
              <mesh>
                <cylinderGeometry args={[0.036, 0.028, 0.11, 10]} />
                <meshStandardMaterial color="#f5f3ee" roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.058, 0]}>
                <cylinderGeometry args={[0.039, 0.039, 0.015, 10]} />
                <meshStandardMaterial color="#3c4043" roughness={0.4} />
              </mesh>
            </group>
          )}

          {prop === 'camera' && (
            <group position={[-0.18, -0.44, 0.1]}>
              <mesh>
                <boxGeometry args={[0.14, 0.085, 0.055]} />
                <meshStandardMaterial color="#202124" roughness={0.35} metalness={0.5} />
              </mesh>
              <mesh position={[0, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.026, 0.026, 0.025, 10]} />
                <meshStandardMaterial color="#111315" roughness={0.2} metalness={0.8} />
              </mesh>
              <pointLight ref={flashLightRef} position={[0, 0.02, 0.18]} color="#ffffff" intensity={0} distance={8} />
            </group>
          )}
        </group>

        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.095, 0.82, 0]}>
          <mesh position={[0, -0.34, 0]} castShadow>
            <capsuleGeometry args={[0.068, 0.56, 4, 8]} />
            <meshStandardMaterial color={appearance.pants} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.72, 0.04]} castShadow>
            <boxGeometry args={[0.1, 0.08, 0.2]} />
            <meshStandardMaterial color="#2b2d30" roughness={0.75} />
          </mesh>
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.095, 0.82, 0]}>
          <mesh position={[0, -0.34, 0]} castShadow>
            <capsuleGeometry args={[0.068, 0.56, 4, 8]} />
            <meshStandardMaterial color={appearance.pants} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.72, 0.04]} castShadow>
            <boxGeometry args={[0.1, 0.08, 0.2]} />
            <meshStandardMaterial color="#2b2d30" roughness={0.75} />
          </mesh>
        </group>

        {/* Laptop on café table in front of seated visitor */}
        {prop === 'laptop' && isSeated && (
          <group position={[0, 0.84, 0.44]}>
            <mesh>
              <boxGeometry args={[0.3, 0.015, 0.2]} />
              <meshStandardMaterial color="#cfd5db" roughness={0.3} metalness={0.75} />
            </mesh>
            <mesh position={[0, 0.1, 0.09]} rotation={[-0.25, 0, 0]}>
              <boxGeometry args={[0.3, 0.2, 0.012]} />
              <meshStandardMaterial color="#cfd5db" roughness={0.3} metalness={0.75} />
            </mesh>
            <mesh position={[0, 0.1, 0.082]} rotation={[-0.25, 0, 0]}>
              <planeGeometry args={[0.27, 0.17]} />
              <meshStandardMaterial color="#8ab4f8" emissive="#4285F4" emissiveIntensity={0.45} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/* Waypoint Walking Visitor                                                   */
/* -------------------------------------------------------------------------- */

const WalkingVisitor: React.FC<{ spec: WalkerSpec }> = ({ spec }) => {
  const groupRef = useRef<THREE.Group>(null);
  const progressRef = useRef(spec.startProgress);
  const walkCycleRef = useRef(spec.startProgress * 12);

  // Precompute segment lengths for uniform speed along waypoints
  const pathData = useMemo(() => {
    const pts = spec.waypoints;
    const lengths: number[] = [];
    let total = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      lengths.push(len);
      total += len;
    }
    return { pts, lengths, total: Math.max(total, 0.01) };
  }, [spec.waypoints]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    progressRef.current = (progressRef.current + (spec.speed * dt) / pathData.total) % 1;
    walkCycleRef.current += spec.speed * dt * 3.4;

    let dist = progressRef.current * pathData.total;
    let segIdx = 0;
    while (segIdx < pathData.lengths.length - 1 && dist > pathData.lengths[segIdx]) {
      dist -= pathData.lengths[segIdx];
      segIdx++;
    }
    const a = pathData.pts[segIdx];
    const b = pathData.pts[(segIdx + 1) % pathData.pts.length];
    const segLen = Math.max(pathData.lengths[segIdx], 0.001);
    const t = dist / segLen;

    const x = a[0] + (b[0] - a[0]) * t;
    const z = a[1] + (b[1] - a[1]) * t;
    const targetYaw = Math.atan2(b[0] - a[0], b[1] - a[1]);

    if (groupRef.current) {
      groupRef.current.position.set(x, 0.02, z);
      // Shortest-angle smooth yaw interpolation
      let diff = targetYaw - groupRef.current.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      groupRef.current.rotation.y += diff * Math.min(1, dt * 6);
    }
  });

  return (
    <group ref={groupRef}>
      <ArticulatedHuman
        appearance={spec.appearance}
        activity="walk"
        prop={spec.prop}
        walkCycleRef={walkCycleRef}
      />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/* Animated Google-Colored GBikes on the Green Loop                           */
/* -------------------------------------------------------------------------- */

interface GBikeSpec {
  id: string;
  frameColor: string;
  startProgress: number;
  speed: number;
  appearance: PersonAppearance;
}

const GREEN_LOOP_WAYPOINTS: [number, number][] = [
  [-54, 54],
  [54, 54],
  [58, 28],
  [56, -34],
  [28, -46],
  [-34, -46],
  [-56, -24],
  [-58, 28],
];

const AnimatedGBike: React.FC<{ spec: GBikeSpec }> = ({ spec }) => {
  const bikeRef = useRef<THREE.Group>(null);
  const frontWheelRef = useRef<THREE.Group>(null);
  const rearWheelRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const progressRef = useRef(spec.startProgress);
  const pedalPhaseRef = useRef(spec.startProgress * 20);

  const pathData = useMemo(() => {
    const pts = GREEN_LOOP_WAYPOINTS;
    const lengths: number[] = [];
    let total = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      lengths.push(len);
      total += len;
    }
    return { pts, lengths, total };
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    progressRef.current = (progressRef.current + (spec.speed * dt) / pathData.total) % 1;
    pedalPhaseRef.current += spec.speed * dt * 2.8;

    let dist = progressRef.current * pathData.total;
    let segIdx = 0;
    while (segIdx < pathData.lengths.length - 1 && dist > pathData.lengths[segIdx]) {
      dist -= pathData.lengths[segIdx];
      segIdx++;
    }
    const a = pathData.pts[segIdx];
    const b = pathData.pts[(segIdx + 1) % pathData.pts.length];
    const t = dist / Math.max(pathData.lengths[segIdx], 0.001);
    const x = a[0] + (b[0] - a[0]) * t;
    const z = a[1] + (b[1] - a[1]) * t;
    const targetYaw = Math.atan2(b[0] - a[0], b[1] - a[1]);

    if (bikeRef.current) {
      bikeRef.current.position.set(x, 0.02, z);
      let diff = targetYaw - bikeRef.current.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      bikeRef.current.rotation.y += diff * Math.min(1, dt * 5);
    }

    const wheelSpin = spec.speed * dt * 2.8;
    if (frontWheelRef.current) frontWheelRef.current.rotation.x += wheelSpin;
    if (rearWheelRef.current) rearWheelRef.current.rotation.x += wheelSpin;

    const p = pedalPhaseRef.current;
    if (leftLegRef.current) leftLegRef.current.rotation.x = -0.85 + Math.sin(p) * 0.45;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -0.85 - Math.sin(p) * 0.45;
  });

  return (
    <group ref={bikeRef} name={`gbike-${spec.id}`}>
      {/* Rear Wheel */}
      <group ref={rearWheelRef} position={[0, 0.34, -0.56]}>
        <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[0.32, 0.036, 8, 22]} />
          <meshStandardMaterial color="#202124" roughness={0.85} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.27, 0.015, 6, 18]} />
          <meshStandardMaterial color="#d2d6dc" roughness={0.3} metalness={0.8} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.02, 0.56, 0.02]} />
          <meshStandardMaterial color="#c4cad0" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <boxGeometry args={[0.02, 0.56, 0.02]} />
          <meshStandardMaterial color="#c4cad0" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>

      {/* Front Wheel */}
      <group ref={frontWheelRef} position={[0, 0.34, 0.56]}>
        <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[0.32, 0.036, 8, 22]} />
          <meshStandardMaterial color="#202124" roughness={0.85} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.27, 0.015, 6, 18]} />
          <meshStandardMaterial color="#d2d6dc" roughness={0.3} metalness={0.8} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.02, 0.56, 0.02]} />
          <meshStandardMaterial color="#c4cad0" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>

      {/* Primary-colored GBike step-through frame */}
      <mesh position={[0, 0.62, -0.18]} rotation={[0.35, 0, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.026, 0.72, 8]} />
        <meshStandardMaterial color={spec.frameColor} roughness={0.32} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.52, 0.16]} rotation={[-0.95, 0, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.026, 0.76, 8]} />
        <meshStandardMaterial color={spec.frameColor} roughness={0.32} metalness={0.35} />
      </mesh>
      {/* Fork & steering stem */}
      <mesh position={[0, 0.72, 0.48]} rotation={[-0.22, 0, 0]} castShadow>
        <cylinderGeometry args={[0.024, 0.024, 0.78, 8]} />
        <meshStandardMaterial color={spec.frameColor} roughness={0.32} metalness={0.35} />
      </mesh>
      {/* Handlebars */}
      <mesh position={[0, 1.06, 0.42]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, 0.52, 8]} />
        <meshStandardMaterial color="#3c4043" roughness={0.4} metalness={0.7} />
      </mesh>
      {/* Iconic front wire basket */}
      <mesh position={[0, 0.92, 0.64]} castShadow>
        <boxGeometry args={[0.3, 0.22, 0.24]} />
        <meshStandardMaterial color="#e8eaed" roughness={0.4} metalness={0.6} wireframe />
      </mesh>
      {/* Saddle */}
      <mesh position={[0, 0.94, -0.22]}>
        <boxGeometry args={[0.16, 0.05, 0.24]} />
        <meshStandardMaterial color="#202124" roughness={0.8} />
      </mesh>

      {/* Rider */}
      <group position={[0, 0.96, -0.16]}>
        {/* Torso leaning gently toward handlebars */}
        <mesh position={[0, 0.3, 0.08]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.34, 0.46, 0.18]} />
          <meshStandardMaterial color={spec.appearance.shirt} roughness={0.78} />
        </mesh>
        {/* Head + helmet */}
        <mesh position={[0, 0.66, 0.16]} castShadow>
          <sphereGeometry args={[0.125, 12, 12]} />
          <meshStandardMaterial color={spec.appearance.skin} roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.71, 0.15]} castShadow>
          <sphereGeometry args={[0.138, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color={spec.frameColor} roughness={0.35} />
        </mesh>
        {/* Arms reaching handlebars */}
        <mesh position={[-0.2, 0.26, 0.34]} rotation={[-1.08, 0, 0.06]} castShadow>
          <capsuleGeometry args={[0.045, 0.42, 4, 8]} />
          <meshStandardMaterial color={spec.appearance.shirt} roughness={0.78} />
        </mesh>
        <mesh position={[0.2, 0.26, 0.34]} rotation={[-1.08, 0, -0.06]} castShadow>
          <capsuleGeometry args={[0.045, 0.42, 4, 8]} />
          <meshStandardMaterial color={spec.appearance.shirt} roughness={0.78} />
        </mesh>
        {/* Pedaling legs */}
        <group ref={leftLegRef} position={[-0.1, 0.04, 0]}>
          <mesh position={[0, -0.26, 0.06]} castShadow>
            <capsuleGeometry args={[0.058, 0.46, 4, 8]} />
            <meshStandardMaterial color={spec.appearance.pants} roughness={0.85} />
          </mesh>
        </group>
        <group ref={rightLegRef} position={[0.1, 0.04, 0]}>
          <mesh position={[0, -0.26, 0.06]} castShadow>
            <capsuleGeometry args={[0.058, 0.46, 4, 8]} />
            <meshStandardMaterial color={spec.appearance.pants} roughness={0.85} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/* Animated Flock of Circling Birds                                           */
/* -------------------------------------------------------------------------- */

interface BirdSpec {
  id: number;
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  altitude: number;
  speed: number;
  phase: number;
  flapSpeed: number;
}

const BirdAgent: React.FC<{ spec: BirdSpec }> = ({ spec }) => {
  const birdRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Mesh>(null);
  const rightWingRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * spec.speed + spec.phase;
    const x = spec.centerX + Math.cos(t) * spec.radiusX;
    const z = spec.centerZ + Math.sin(t) * spec.radiusZ;
    const y = spec.altitude + Math.sin(t * 2.0) * 1.4;

    const dx = -Math.sin(t) * spec.radiusX;
    const dz = Math.cos(t) * spec.radiusZ;
    const yaw = Math.atan2(dx, dz);

    if (birdRef.current) {
      birdRef.current.position.set(x, y, z);
      birdRef.current.rotation.y = yaw;
      birdRef.current.rotation.z = -0.18;
    }

    const flap = Math.sin(clock.getElapsedTime() * spec.flapSpeed + spec.phase) * 0.58;
    if (leftWingRef.current) leftWingRef.current.rotation.z = flap;
    if (rightWingRef.current) rightWingRef.current.rotation.z = -flap;
  });

  return (
    <group ref={birdRef}>
      <mesh>
        <coneGeometry args={[0.07, 0.34, 6]} />
        <meshStandardMaterial color="#3c4043" roughness={0.8} />
      </mesh>
      <mesh ref={leftWingRef} position={[-0.2, 0.02, 0]}>
        <boxGeometry args={[0.38, 0.025, 0.14]} />
        <meshStandardMaterial color="#5f6368" roughness={0.8} />
      </mesh>
      <mesh ref={rightWingRef} position={[0.2, 0.02, 0]}>
        <boxGeometry args={[0.38, 0.025, 0.14]} />
        <meshStandardMaterial color="#5f6368" roughness={0.8} />
      </mesh>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/* Top-level LivingWorld Component                                            */
/* -------------------------------------------------------------------------- */

export const LivingWorld: React.FC = () => {
  const activityMode = useAppStore((s) => s.activityMode);
  const timeOfDay = useAppStore((s) => s.timeOfDay);
  const density = getDensityForMode(activityMode);

  // Walking paths across Plaza, Art Walk, Entrance, Store, and Gardens
  const walkers = useMemo<WalkerSpec[]>(
    () => [
      {
        id: 'walker-plaza-loop',
        waypoints: [
          [-6, 30],
          [8, 30],
          [10, 46],
          [-6, 46],
        ],
        speed: 1.25,
        startProgress: 0.1,
        prop: 'coffee',
        appearance: makeAppearance(1, false, true),
        minDensity: 0.1,
      },
      {
        id: 'walker-art-walk',
        waypoints: [
          [-34, 16],
          [-34, 42],
          [-46, 44],
          [-46, 16],
        ],
        speed: 1.15,
        startProgress: 0.35,
        prop: 'none',
        appearance: makeAppearance(2, false, false),
        minDensity: 0.2,
      },
      {
        id: 'walker-entrance-store',
        waypoints: [
          [0, 24],
          [-4, 16],
          [-12, 8],
          [-16, -2],
          [-10, 8],
          [2, 18],
        ],
        speed: 1.1,
        startProgress: 0.6,
        prop: 'none',
        appearance: makeAppearance(3, true, false),
        minDensity: 0.3,
      },
      {
        id: 'walker-east-patio',
        waypoints: [
          [22, 26],
          [34, 24],
          [44, 16],
          [44, 28],
          [30, 32],
        ],
        speed: 1.2,
        startProgress: 0.45,
        prop: 'coffee',
        appearance: makeAppearance(4, false, true),
        minDensity: 0.45,
      },
      {
        id: 'walker-orb-stroll',
        waypoints: [
          [-22, 26],
          [-6, 26],
          [-4, 34],
          [-22, 34],
        ],
        speed: 1.05,
        startProgress: 0.8,
        prop: 'none',
        appearance: makeAppearance(5, false, false),
        minDensity: 0.6,
      },
      {
        id: 'walker-plaza-south',
        waypoints: [
          [-26, 48],
          [24, 48],
          [24, 51],
          [-26, 51],
        ],
        speed: 1.35,
        startProgress: 0.22,
        prop: 'none',
        appearance: makeAppearance(6, false, true),
        minDensity: 0.75,
      },
      {
        id: 'walker-staff-huddle',
        waypoints: [
          [2, 14],
          [4, -8],
          [2, -14],
          [8, -8],
          [6, 14],
        ],
        speed: 1.2,
        startProgress: 0.5,
        prop: 'coffee',
        appearance: makeAppearance(7, true, false),
        minDensity: 0.85,
      },
    ],
    []
  );

  // Static / expressive activity visitors
  const staticVisitors = useMemo<StaticPersonSpec[]>(
    () => [
      // Photographers near The Orb & Halo
      {
        id: 'photo-orb',
        position: [-7.2, 0.02, 45.2],
        rotationY: -2.25,
        activity: 'photo',
        prop: 'camera',
        appearance: makeAppearance(10, false, true),
        minDensity: 0.2,
        phase: 0.4,
      },
      {
        id: 'photo-halo',
        position: [18.5, 0.02, 42.5],
        rotationY: 2.15,
        activity: 'photo',
        prop: 'camera',
        appearance: makeAppearance(11, false, false),
        minDensity: 0.55,
        phase: 2.1,
      },

      // Google Store browsers & staff
      {
        id: 'store-browse-1',
        position: [-20.5, 0.04, 3.2],
        rotationY: -1.4,
        activity: 'browse',
        prop: 'none',
        appearance: makeAppearance(12, false, true),
        minDensity: 0.25,
        phase: 0.7,
      },
      {
        id: 'store-browse-2',
        position: [-24.5, 0.04, -4.5],
        rotationY: 0.9,
        activity: 'browse',
        prop: 'none',
        appearance: makeAppearance(13, false, false),
        minDensity: 0.5,
        phase: 1.8,
      },
      {
        id: 'store-staff-1',
        position: [-18.2, 0.04, -3.0],
        rotationY: -2.1,
        activity: 'chat',
        prop: 'none',
        appearance: makeAppearance(14, true, false),
        minDensity: 0.15,
        phase: 2.5,
      },

      // Café indoor & outdoor patio guests
      {
        id: 'cafe-indoor-1',
        position: [13.5, 0.04, -4.0],
        rotationY: 1.1,
        activity: 'cafe-seat',
        prop: 'laptop',
        appearance: makeAppearance(15, false, false),
        minDensity: 0.2,
        phase: 0.3,
      },
      {
        id: 'cafe-indoor-2',
        position: [17.5, 0.04, 3.5],
        rotationY: -0.7,
        activity: 'cafe-seat',
        prop: 'coffee',
        appearance: makeAppearance(16, false, false),
        minDensity: 0.55,
        phase: 1.5,
      },
      {
        id: 'cafe-patio-1',
        position: [34.2, 0.02, 5.2],
        rotationY: -0.6,
        activity: 'cafe-seat',
        prop: 'coffee',
        appearance: makeAppearance(17, false, false),
        minDensity: 0.3,
        phase: 0.9,
      },
      {
        id: 'cafe-patio-2',
        position: [39.5, 0.02, -1.5],
        rotationY: -2.4,
        activity: 'cafe-seat',
        prop: 'laptop',
        appearance: makeAppearance(18, true, false),
        minDensity: 0.65,
        phase: 2.2,
      },
      {
        id: 'cafe-patio-3',
        position: [36.5, 0.02, 9.5],
        rotationY: 0.4,
        activity: 'cafe-seat',
        prop: 'coffee',
        appearance: makeAppearance(19, false, false),
        minDensity: 0.82,
        phase: 3.1,
      },

      // Plaza chatting clusters
      {
        id: 'plaza-chat-1a',
        position: [5.5, 0.02, 34.5],
        rotationY: 1.35,
        activity: 'chat',
        prop: 'coffee',
        appearance: makeAppearance(20, false, false),
        minDensity: 0.3,
        phase: 0.2,
      },
      {
        id: 'plaza-chat-1b',
        position: [7.1, 0.02, 34.8],
        rotationY: -1.75,
        activity: 'chat',
        prop: 'none',
        appearance: makeAppearance(21, false, true),
        minDensity: 0.3,
        phase: 1.4,
      },
      {
        id: 'plaza-chat-2a',
        position: [-19.5, 0.02, 28.5],
        rotationY: 0.8,
        activity: 'chat',
        prop: 'none',
        appearance: makeAppearance(22, true, false),
        minDensity: 0.7,
        phase: 2.6,
      },
      {
        id: 'plaza-chat-2b',
        position: [-18.0, 0.02, 29.4],
        rotationY: -2.3,
        activity: 'chat',
        prop: 'coffee',
        appearance: makeAppearance(23, false, false),
        minDensity: 0.7,
        phase: 3.3,
      },

      // The Huddle Workshop — Presenter + Seated Audience (expands in special-event)
      {
        id: 'huddle-presenter',
        position: [-2.0, 0.04, -26.2],
        rotationY: 0,
        activity: 'huddle-presenter',
        prop: 'none',
        appearance: makeAppearance(24, true, false),
        minDensity: 0.35,
        phase: 0.5,
      },
      {
        id: 'huddle-aud-1',
        position: [-5.5, 0.04, -21.2],
        rotationY: Math.PI,
        activity: 'huddle-audience',
        prop: 'none',
        appearance: makeAppearance(25, false, false),
        minDensity: 0.35,
        phase: 1.1,
      },
      {
        id: 'huddle-aud-2',
        position: [-3.2, 0.04, -21.2],
        rotationY: Math.PI,
        activity: 'huddle-audience',
        prop: 'none',
        appearance: makeAppearance(26, false, false),
        minDensity: 0.4,
        phase: 1.7,
      },
      {
        id: 'huddle-aud-3',
        position: [0.8, 0.04, -21.2],
        rotationY: Math.PI,
        activity: 'huddle-audience',
        prop: 'none',
        appearance: makeAppearance(27, false, false),
        minDensity: 0.55,
        phase: 2.3,
      },
      {
        id: 'huddle-aud-4',
        position: [3.2, 0.04, -21.2],
        rotationY: Math.PI,
        activity: 'huddle-audience',
        prop: 'none',
        appearance: makeAppearance(28, false, false),
        minDensity: 0.75,
        phase: 2.9,
      },
      {
        id: 'huddle-aud-5',
        position: [-6.5, 0.04, -18.5],
        rotationY: Math.PI,
        activity: 'huddle-audience',
        prop: 'none',
        appearance: makeAppearance(29, false, false),
        minDensity: 0.88,
        phase: 0.8,
      },
      {
        id: 'huddle-aud-6',
        position: [-1.5, 0.04, -18.5],
        rotationY: Math.PI,
        activity: 'huddle-audience',
        prop: 'none',
        appearance: makeAppearance(30, false, false),
        minDensity: 0.92,
        phase: 1.9,
      },
      {
        id: 'huddle-aud-7',
        position: [2.0, 0.04, -18.5],
        rotationY: Math.PI,
        activity: 'huddle-audience',
        prop: 'none',
        appearance: makeAppearance(31, false, false),
        minDensity: 0.95,
        phase: 2.6,
      },
    ],
    []
  );

  // 4 Google primary-colored GBikes cruising the Green Loop
  const gbikes = useMemo<GBikeSpec[]>(
    () => [
      {
        id: 'blue',
        frameColor: '#4285F4',
        startProgress: 0.02,
        speed: 4.4,
        appearance: makeAppearance(40, true),
      },
      {
        id: 'red',
        frameColor: '#EA4335',
        startProgress: 0.27,
        speed: 4.1,
        appearance: makeAppearance(41, false),
      },
      {
        id: 'yellow',
        frameColor: '#FBBC04',
        startProgress: 0.52,
        speed: 4.6,
        appearance: makeAppearance(42, false),
      },
      {
        id: 'green',
        frameColor: '#34A853',
        startProgress: 0.77,
        speed: 4.2,
        appearance: makeAppearance(43, true),
      },
    ],
    []
  );

  // Graceful circling birds above Gradient Canopy & gardens
  const birds = useMemo<BirdSpec[]>(
    () =>
      Array.from({ length: 10 }).map((_, i) => ({
        id: i,
        centerX: (i % 2 === 0 ? -10 : 14) + ((i * 7) % 12) - 6,
        centerZ: (i % 3 === 0 ? 18 : -8) + ((i * 5) % 10) - 5,
        radiusX: 16 + (i % 4) * 5.5,
        radiusZ: 14 + ((i + 2) % 4) * 4.5,
        altitude: 22 + (i % 5) * 2.4,
        speed: 0.22 + (i % 3) * 0.05,
        phase: (i / 10) * Math.PI * 2,
        flapSpeed: 5.2 + (i % 4) * 0.7,
      })),
    []
  );

  const isNight = timeOfDay === 'night';

  return (
    <group name="living-world">
      {/* Walking visitors */}
      {walkers
        .filter((w) => w.minDensity <= density)
        .map((w) => (
          <WalkingVisitor key={w.id} spec={w} />
        ))}

      {/* Stationary / interactive visitors */}
      {staticVisitors
        .filter((p) => p.minDensity <= density)
        .map((p) => (
          <group key={p.id} position={p.position} rotation={[0, p.rotationY, 0]}>
            <ArticulatedHuman
              appearance={p.appearance}
              activity={p.activity}
              prop={p.prop}
              phase={p.phase}
            />
          </group>
        ))}

      {/* 4 Animated Google-colored GBikes on the Green Loop */}
      {gbikes.map((bike) => (
        <AnimatedGBike key={bike.id} spec={bike} />
      ))}

      {/* Circling birds (roosted quietly at night) */}
      {!isNight && birds.map((bird) => <BirdAgent key={bird.id} spec={bird} />)}
    </group>
  );
};
