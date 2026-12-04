import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AvatarConfig } from '../../types/world';

interface VisitorAvatarProps {
  config: AvatarConfig;
  speedRef: React.MutableRefObject<number>;
  seated?: boolean;
  visible?: boolean;
}

/**
 * Clean, articulated, customizable 3D Visitor Avatar for Third-Person & Seated modes.
 * Height ~1.72m with feet planted at local y = 0.
 */
export const VisitorAvatar: React.FC<VisitorAvatarProps> = ({
  config,
  speedRef,
  seated = false,
  visible = true,
}) => {
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const propellerRef = useRef<THREE.Group>(null);

  const walkCycleRef = useRef(0);

  useFrame((state, rawDelta) => {
    if (!visible) return;
    const delta = Math.min(rawDelta, 0.08);
    const speed = seated ? 0 : speedRef.current; // 0..1+
    const isMoving = speed > 0.04;
    const damp = 1 - Math.exp(-delta * 12);

    if (isMoving) {
      walkCycleRef.current += delta * (6.2 + speed * 4.5);
    }

    const swing = isMoving ? Math.sin(walkCycleRef.current) * Math.min(0.72, 0.35 + speed * 0.38) : 0;
    const bob = isMoving ? Math.abs(Math.sin(walkCycleRef.current)) * 0.055 : Math.sin(state.clock.elapsedTime * 2.1) * 0.012;

    // Body height / posture
    if (bodyRef.current) {
      const targetY = seated ? -0.32 : bob;
      const targetLean = seated ? -0.05 : isMoving ? Math.min(0.12, speed * 0.08) : 0;
      bodyRef.current.position.y = THREE.MathUtils.lerp(bodyRef.current.position.y, targetY, damp);
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, targetLean, damp);
    }

    // Legs
    if (leftLegRef.current && rightLegRef.current) {
      const leftTargetX = seated ? -Math.PI * 0.48 : swing;
      const rightTargetX = seated ? -Math.PI * 0.48 : -swing;
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, leftTargetX, damp);
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, rightTargetX, damp);
    }

    // Arms
    if (leftArmRef.current && rightArmRef.current) {
      const leftArmX = seated ? -0.55 : -swing * 0.82;
      const rightArmX = seated ? -0.55 : swing * 0.82;
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, leftArmX, damp);
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, rightArmX, damp);
    }

    // Gentle idle head look
    if (headRef.current) {
      const targetHeadYaw = isMoving ? 0 : Math.sin(state.clock.elapsedTime * 0.7) * 0.08;
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetHeadYaw, damp * 0.5);
    }

    // Spin Noogler cap propeller gently
    if (propellerRef.current) {
      propellerRef.current.rotation.y += delta * (isMoving ? 10 : 3.2);
    }
  });

  if (!visible) return null;

  return (
    <group name="visitor-avatar">
      {/* Ground contact shadow disc */}
      {!seated && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.36, 20]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.22} depthWrite={false} />
        </mesh>
      )}

      <group ref={bodyRef}>
        {/* Hips / Pelvis */}
        <mesh position={[0, 0.82, 0]} castShadow>
          <boxGeometry args={[0.36, 0.14, 0.22]} />
          <meshStandardMaterial color={config.pantsColor} roughness={0.78} />
        </mesh>

        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.1, 0.78, 0]}>
          <mesh position={[0, -0.34, 0]} castShadow>
            <capsuleGeometry args={[0.078, 0.52, 6, 12]} />
            <meshStandardMaterial color={config.pantsColor} roughness={0.8} />
          </mesh>
          {/* Sneaker */}
          <mesh position={[0, -0.71, 0.05]} castShadow>
            <boxGeometry args={[0.13, 0.1, 0.24]} />
            <meshStandardMaterial color="#f5f6f8" roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.76, 0.05]}>
            <boxGeometry args={[0.135, 0.03, 0.25]} />
            <meshStandardMaterial color="#4285F4" roughness={0.5} />
          </mesh>
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.1, 0.78, 0]}>
          <mesh position={[0, -0.34, 0]} castShadow>
            <capsuleGeometry args={[0.078, 0.52, 6, 12]} />
            <meshStandardMaterial color={config.pantsColor} roughness={0.8} />
          </mesh>
          {/* Sneaker */}
          <mesh position={[0, -0.71, 0.05]} castShadow>
            <boxGeometry args={[0.13, 0.1, 0.24]} />
            <meshStandardMaterial color="#f5f6f8" roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.76, 0.05]}>
            <boxGeometry args={[0.135, 0.03, 0.25]} />
            <meshStandardMaterial color="#34A853" roughness={0.5} />
          </mesh>
        </group>

        {/* Torso / Shirt */}
        <mesh position={[0, 1.12, 0]} castShadow>
          <capsuleGeometry args={[0.19, 0.28, 8, 16]} />
          <meshStandardMaterial color={config.shirtColor} roughness={0.72} />
        </mesh>

        {/* Neck */}
        <mesh position={[0, 1.39, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.075, 0.1, 12]} />
          <meshStandardMaterial color={config.skinTone} roughness={0.65} />
        </mesh>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.25, 1.3, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.36, 6, 10]} />
            <meshStandardMaterial color={config.shirtColor} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.45, 0]} castShadow>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color={config.skinTone} roughness={0.65} />
          </mesh>
        </group>

        {/* Right Arm */}
        <group ref={rightArmRef} position={[0.25, 1.3, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.36, 6, 10]} />
            <meshStandardMaterial color={config.shirtColor} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.45, 0]} castShadow>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color={config.skinTone} roughness={0.65} />
          </mesh>
        </group>

        {/* Accessory: Visitor Badge Lanyard */}
        {config.accessory === 'lanyard' && (
          <group position={[0, 1.23, 0.185]}>
            {/* Strap */}
            <mesh position={[-0.045, 0.08, -0.02]} rotation={[0.15, 0, -0.35]}>
              <boxGeometry args={[0.018, 0.22, 0.008]} />
              <meshStandardMaterial color="#4285F4" roughness={0.5} />
            </mesh>
            <mesh position={[0.045, 0.08, -0.02]} rotation={[0.15, 0, 0.35]}>
              <boxGeometry args={[0.018, 0.22, 0.008]} />
              <meshStandardMaterial color="#EA4335" roughness={0.5} />
            </mesh>
            {/* Badge Card */}
            <mesh position={[0, -0.04, 0.01]}>
              <boxGeometry args={[0.085, 0.115, 0.01]} />
              <meshStandardMaterial color="#ffffff" roughness={0.35} />
            </mesh>
            {/* Google color stripe on badge */}
            <mesh position={[0, -0.005, 0.016]}>
              <boxGeometry args={[0.075, 0.016, 0.002]} />
              <meshStandardMaterial color="#34A853" roughness={0.4} />
            </mesh>
          </group>
        )}

        {/* Accessory: Backpack */}
        {config.accessory === 'backpack' && (
          <group position={[0, 1.13, -0.22]}>
            <mesh castShadow>
              <boxGeometry args={[0.3, 0.38, 0.16]} />
              <meshStandardMaterial color="#2f3640" roughness={0.75} />
            </mesh>
            {/* Front pocket */}
            <mesh position={[0, -0.06, -0.085]} castShadow>
              <boxGeometry args={[0.24, 0.18, 0.04]} />
              <meshStandardMaterial color="#4285F4" roughness={0.65} />
            </mesh>
            {/* Top handle */}
            <mesh position={[0, 0.21, 0]}>
              <torusGeometry args={[0.045, 0.012, 8, 16, Math.PI]} />
              <meshStandardMaterial color="#22262e" roughness={0.8} />
            </mesh>
          </group>
        )}

        {/* Head */}
        <group ref={headRef} position={[0, 1.56, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.155, 18, 18]} />
            <meshStandardMaterial color={config.skinTone} roughness={0.62} />
          </mesh>

          {/* Hair */}
          <mesh position={[0, 0.035, -0.015]} castShadow>
            <sphereGeometry args={[0.162, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color={config.hairColor} roughness={0.85} />
          </mesh>

          {/* Eyes */}
          <mesh position={[-0.052, 0.015, 0.138]}>
            <sphereGeometry args={[0.016, 8, 8]} />
            <meshStandardMaterial color="#1f2328" roughness={0.2} />
          </mesh>
          <mesh position={[0.052, 0.015, 0.138]}>
            <sphereGeometry args={[0.016, 8, 8]} />
            <meshStandardMaterial color="#1f2328" roughness={0.2} />
          </mesh>

          {/* Accessory: Sunglasses / Glasses */}
          {config.accessory === 'glasses' && (
            <group position={[0, 0.02, 0.145]}>
              <mesh position={[-0.055, 0, 0]}>
                <boxGeometry args={[0.08, 0.045, 0.018]} />
                <meshStandardMaterial color="#1a1d24" metalness={0.5} roughness={0.2} />
              </mesh>
              <mesh position={[0.055, 0, 0]}>
                <boxGeometry args={[0.08, 0.045, 0.018]} />
                <meshStandardMaterial color="#1a1d24" metalness={0.5} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0.008, 0]}>
                <boxGeometry args={[0.04, 0.012, 0.014]} />
                <meshStandardMaterial color="#1a1d24" metalness={0.5} roughness={0.3} />
              </mesh>
            </group>
          )}

          {/* Accessory: Google Noogler Propeller Cap */}
          {config.accessory === 'cap' && (
            <group position={[0, 0.09, 0]}>
              {/* Four-color crown panels */}
              <mesh position={[0, 0, 0]} castShadow>
                <sphereGeometry args={[0.166, 16, 10, 0, Math.PI / 2, 0, Math.PI * 0.48]} />
                <meshStandardMaterial color="#4285F4" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0, 0]} castShadow>
                <sphereGeometry args={[0.166, 16, 10, Math.PI / 2, Math.PI / 2, 0, Math.PI * 0.48]} />
                <meshStandardMaterial color="#EA4335" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0, 0]} castShadow>
                <sphereGeometry args={[0.166, 16, 10, Math.PI, Math.PI / 2, 0, Math.PI * 0.48]} />
                <meshStandardMaterial color="#FBBC05" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0, 0]} castShadow>
                <sphereGeometry args={[0.166, 16, 10, Math.PI * 1.5, Math.PI / 2, 0, Math.PI * 0.48]} />
                <meshStandardMaterial color="#34A853" roughness={0.6} />
              </mesh>
              {/* Visor brim */}
              <mesh position={[0, 0.005, 0.14]} rotation={[0.14, 0, 0]} castShadow>
                <boxGeometry args={[0.2, 0.018, 0.14]} />
                <meshStandardMaterial color="#4285F4" roughness={0.55} />
              </mesh>
              {/* Spinning Propeller */}
              <group ref={propellerRef} position={[0, 0.185, 0]}>
                <mesh position={[0, -0.015, 0]}>
                  <cylinderGeometry args={[0.012, 0.012, 0.03, 8]} />
                  <meshStandardMaterial color="#FBBC05" metalness={0.4} roughness={0.3} />
                </mesh>
                <mesh>
                  <boxGeometry args={[0.16, 0.008, 0.026]} />
                  <meshStandardMaterial color="#EA4335" roughness={0.4} />
                </mesh>
              </group>
            </group>
          )}
        </group>
      </group>
    </group>
  );
};

export default VisitorAvatar;
