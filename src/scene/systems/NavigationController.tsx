import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore';
import {
  INITIAL_SPAWN,
  PODIUM_ELEVATION,
  WORLD_BOUNDS,
  getGroundHeightAt,
  getLocationAtPosition,
} from '../../config/worldLayout';
import { resolveMovement } from '../../systems/collision';
import { LocationId, Vec3 } from '../../types/world';
import { VisitorAvatar } from './VisitorAvatar';

const EYE_HEIGHT = 1.65;
const WALK_SPEED = 4.8;
const SPRINT_SPEED = 8.4;
const DRONE_SPEED = 14.5;
const DRONE_BOOST_SPEED = 26.0;
const PLAYER_RADIUS = 0.45;
const INTRO_DURATION = 9.5;
const TOUR_DURATION = 46.0;

interface TourStop {
  position: Vec3;
  lookAt: Vec3;
  zone: LocationId;
}

const GUIDED_TOUR_STOPS: TourStop[] = [
  // 1. Aerial Overview (Dragonscale Canopy + Joaquin Rd + Outdoor Art Plaza)
  { position: [44, 24, 44], lookAt: [0, 6.5, 4], zone: 'plaza' },
  // 2. Outdoor Art Plaza & The Orb across Joaquin Road
  { position: [-16, 3.2, 46], lookAt: [-10, 4.5, 36], zone: 'art-walk' },
  // 3. Elevated Promenade & Grand Stairs Overlook
  { position: [0, PODIUM_ELEVATION + 2.4, 3.5], lookAt: [0, 3.0, 26], zone: 'entrance' },
  // 4. Google Store (West Wing)
  { position: [-23, PODIUM_ELEVATION + 2.1, -6], lookAt: [-26, PODIUM_ELEVATION + 1.8, -18], zone: 'store' },
  // 5. Pop-Up Shop & The Huddle (Center Wings)
  { position: [4, PODIUM_ELEVATION + 2.2, -7], lookAt: [6, PODIUM_ELEVATION + 2.4, -22], zone: 'huddle' },
  // 6. Café @ Mountain View & Elevated Patio (East Wing)
  { position: [24, PODIUM_ELEVATION + 2.2, -6], lookAt: [28, PODIUM_ELEVATION + 1.8, -16], zone: 'cafe' },
  // 7. Charleston Park & Halo Knoll Overlook
  { position: [18, 9.5, 60], lookAt: [30, 3.5, 52], zone: 'gardens' },
];

const INTRO_POS_POINTS = [
  new THREE.Vector3(48, 28, 38),
  new THREE.Vector3(24, 19, 22),
  new THREE.Vector3(-20, 12, 46),
  new THREE.Vector3(-6, 4.6, 36),
  new THREE.Vector3(...INITIAL_SPAWN.position),
];

const INTRO_LOOK_POINTS = [
  new THREE.Vector3(0, 7.5, -4),
  new THREE.Vector3(-4, 5.5, 4),
  new THREE.Vector3(0, 5.5, 8),
  new THREE.Vector3(0, 4.8, 2),
  new THREE.Vector3(...INITIAL_SPAWN.lookAt),
];

function computeYawPitch(from: THREE.Vector3, to: THREE.Vector3): { yaw: number; pitch: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const horiz = Math.sqrt(dx * dx + dz * dz);
  const yaw = Math.atan2(-dx, -dz);
  const pitch = Math.atan2(dy, Math.max(horiz, 1e-4));
  return { yaw, pitch };
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function isTypingInFormField(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || (el as HTMLElement).isContentEditable;
}

export const NavigationController: React.FC = () => {
  const { camera, gl, scene } = useThree();

  const cameraMode = useAppStore((s) => s.cameraMode);
  const previousCameraMode = useAppStore((s) => s.previousCameraMode);
  const seatedAt = useAppStore((s) => s.seatedAt);
  const avatarConfig = useAppStore((s) => s.avatarConfig);
  const guidedTourActive = useAppStore((s) => s.guidedTourActive);
  const teleportTarget = useAppStore((s) => s.teleportTarget);

  const orbitRef = useRef<OrbitControlsImpl>(null);
  const avatarGroupRef = useRef<THREE.Group>(null);
  const avatarSpeedRef = useRef(0);
  const walkRingGroupRef = useRef<THREE.Group>(null);
  const walkRingOuterRef = useRef<THREE.Mesh>(null);
  const walkRingInnerRef = useRef<THREE.Mesh>(null);

  // Initial yaw/pitch facing Gradient Canopy from INITIAL_SPAWN
  const initialOrientation = useMemo(
    () => computeYawPitch(new THREE.Vector3(...INITIAL_SPAWN.position), new THREE.Vector3(...INITIAL_SPAWN.lookAt)),
    []
  );

  // Persistent navigation refs (zero React re-renders per frame)
  const groundYRef = useRef(getGroundHeightAt(INITIAL_SPAWN.position[0], INITIAL_SPAWN.position[2]));
  const playerPosRef = useRef(
    new THREE.Vector3(
      INITIAL_SPAWN.position[0],
      groundYRef.current + EYE_HEIGHT,
      INITIAL_SPAWN.position[2]
    )
  );
  const yawRef = useRef(initialOrientation.yaw);
  const pitchRef = useRef(THREE.MathUtils.clamp(initialOrientation.pitch, -1.1, 1.1));
  const avatarYawRef = useRef(initialOrientation.yaw + Math.PI);

  // Third-person camera orbit offset
  const thirdPersonDistRef = useRef(5.2);
  const thirdPersonPitchRef = useRef(0.28);

  // Drone state
  const dronePosRef = useRef(new THREE.Vector3(0, 18, 42));
  const droneYawRef = useRef(initialOrientation.yaw);
  const dronePitchRef = useRef(-0.28);

  // Seated look-around base yaw & relative offset
  const seatBaseYawRef = useRef(0);
  const seatYawOffsetRef = useRef(0);
  const seatPitchRef = useRef(0.05);

  // Walking head-bob phase
  const bobPhaseRef = useRef(0);
  const bobAmpRef = useRef(0);

  // Intro & Guided Tour timers
  const introElapsedRef = useRef(0);
  const introDoneRef = useRef(false);
  const tourElapsedRef = useRef(0);

  // Smooth teleport transition
  const teleportAnimRef = useRef<{
    active: boolean;
    elapsed: number;
    duration: number;
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startLook: THREE.Vector3;
    endLook: THREE.Vector3;
  }>({
    active: false,
    elapsed: 0,
    duration: 0.75,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    startLook: new THREE.Vector3(),
    endLook: new THREE.Vector3(),
  });

  // Input state
  const keysRef = useRef<Set<string>>(new Set());
  const draggingRef = useRef(false);
  const hasDraggedRef = useRef(false);
  const pointerDownPosRef = useRef({ x: 0, y: 0 });
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const lastStoreSyncRef = useRef(0);
  const lastLocationRef = useRef<LocationId>('plaza');
  const prevModeRef = useRef(cameraMode);

  // Scroll-to-walk velocity & Street-View click-to-walk target
  const scrollVelocityRef = useRef(0);
  const walkTargetRef = useRef<THREE.Vector3 | null>(null);
  const walkStuckTimeRef = useRef(0);
  const walkRingOpacityRef = useRef(0);
  const raycasterRef = useRef(new THREE.Raycaster());
  const ndcVecRef = useRef(new THREE.Vector2());
  const tmpNormalMatrix = useMemo(() => new THREE.Matrix3(), []);
  const tmpWorldNormal = useMemo(() => new THREE.Vector3(), []);

  // Curves for Cinematic Intro & Guided Tour
  const introPosCurve = useMemo(() => new THREE.CatmullRomCurve3(INTRO_POS_POINTS, false, 'catmullrom', 0.45), []);
  const introLookCurve = useMemo(() => new THREE.CatmullRomCurve3(INTRO_LOOK_POINTS, false, 'catmullrom', 0.45), []);

  const tourPosCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        GUIDED_TOUR_STOPS.map((s) => new THREE.Vector3(...s.position)),
        false,
        'catmullrom',
        0.5
      ),
    []
  );
  const tourLookCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        GUIDED_TOUR_STOPS.map((s) => new THREE.Vector3(...s.lookAt)),
        false,
        'catmullrom',
        0.5
      ),
    []
  );

  // Reusable scratch vectors
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLook = useMemo(() => new THREE.Vector3(), []);
  const tmpForward = useMemo(() => new THREE.Vector3(), []);
  const tmpRight = useMemo(() => new THREE.Vector3(), []);
  const tmpMove = useMemo(() => new THREE.Vector3(), []);
  const tmpEuler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);

  // Handle mode switches cleanly
  useEffect(() => {
    const prev = prevModeRef.current;
    prevModeRef.current = cameraMode;

    if (cameraMode !== 'first-person' && cameraMode !== 'third-person') {
      walkTargetRef.current = null;
      scrollVelocityRef.current = 0;
    }

    if (cameraMode === 'drone' && prev !== 'drone') {
      dronePosRef.current.set(
        playerPosRef.current.x,
        Math.max(14, playerPosRef.current.y + 10),
        playerPosRef.current.z + 8
      );
      droneYawRef.current = yawRef.current;
      dronePitchRef.current = -0.26;
    }

    if (cameraMode === 'orbit' && prev !== 'orbit') {
      // Position camera at a flattering architectural overview if it was indoors/eye-level
      if (camera.position.y < 10) {
        camera.position.set(48, 30, 58);
      }
      if (orbitRef.current) {
        orbitRef.current.target.set(0, 4.5, 10);
        orbitRef.current.update();
      }
    }

    if (cameraMode === 'seated' && seatedAt) {
      const seatPos = new THREE.Vector3(...seatedAt.position);
      const seatLook = new THREE.Vector3(...seatedAt.lookAt);
      const { yaw, pitch } = computeYawPitch(seatPos, seatLook);
      seatBaseYawRef.current = yaw;
      seatYawOffsetRef.current = 0;
      seatPitchRef.current = THREE.MathUtils.clamp(pitch, -0.45, 0.55);
      avatarYawRef.current = yaw + Math.PI;
    }

    if (cameraMode !== 'first-person' && document.pointerLockElement === gl.domElement) {
      document.exitPointerLock?.();
    }
  }, [cameraMode, seatedAt, camera, gl]);

  // Reset tour progress when guided tour is activated
  useEffect(() => {
    if (guidedTourActive) {
      tourElapsedRef.current = 0;
      teleportAnimRef.current.active = false;
    }
  }, [guidedTourActive]);

  // Consume teleportTarget from store and launch smooth transition
  useEffect(() => {
    if (!teleportTarget) return;

    walkTargetRef.current = null;
    scrollVelocityRef.current = 0;

    const anim = teleportAnimRef.current;
    anim.active = true;
    anim.elapsed = 0;
    anim.duration = 0.72;
    anim.startPos.copy(camera.position);

    // Current look target ~10m ahead of camera
    tmpForward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    anim.startLook.copy(camera.position).addScaledVector(tmpForward, 10);

    const destPos = new THREE.Vector3(...teleportTarget.position);
    const destLook = new THREE.Vector3(...teleportTarget.lookAt);
    const destGroundY = getGroundHeightAt(destPos.x, destPos.z);

    if (cameraMode === 'drone') {
      anim.endPos.set(destPos.x, Math.max(15, destGroundY + 13), destPos.z + 10);
      anim.endLook.copy(destLook);
      dronePosRef.current.copy(anim.endPos);
      const { yaw, pitch } = computeYawPitch(anim.endPos, destLook);
      droneYawRef.current = yaw;
      dronePitchRef.current = THREE.MathUtils.clamp(pitch, -1.2, 0.9);
    } else if (cameraMode === 'seated') {
      anim.endPos.set(destPos.x, destPos.y + 0.55, destPos.z);
      anim.endLook.copy(destLook);
      groundYRef.current = destGroundY;
      playerPosRef.current.set(destPos.x, destGroundY + EYE_HEIGHT, destPos.z);
      const { yaw, pitch } = computeYawPitch(anim.endPos, destLook);
      seatBaseYawRef.current = yaw;
      seatYawOffsetRef.current = 0;
      seatPitchRef.current = THREE.MathUtils.clamp(pitch, -0.45, 0.55);
      avatarYawRef.current = yaw + Math.PI;
    } else {
      groundYRef.current = destGroundY;
      const eyeY = destGroundY + EYE_HEIGHT;
      playerPosRef.current.set(destPos.x, eyeY, destPos.z);
      const { yaw, pitch } = computeYawPitch(playerPosRef.current, destLook);
      yawRef.current = yaw;
      pitchRef.current = THREE.MathUtils.clamp(pitch, -1.1, 1.1);
      avatarYawRef.current = yaw + Math.PI;

      if (cameraMode === 'third-person') {
        const dist = thirdPersonDistRef.current;
        const p = thirdPersonPitchRef.current;
        anim.endPos.set(
          destPos.x + Math.sin(yaw) * Math.cos(p) * dist,
          Math.max(destGroundY + 1.2, destGroundY + 1.4 + Math.sin(p) * dist),
          destPos.z + Math.cos(yaw) * Math.cos(p) * dist
        );
        anim.endLook.set(destPos.x, destGroundY + 1.35, destPos.z);
      } else {
        anim.endPos.copy(playerPosRef.current);
        anim.endLook.copy(destLook);
      }
    }

    if (teleportTarget.locationId) {
      lastLocationRef.current = teleportTarget.locationId;
    }
    useAppStore.getState().setPlayerPosition([destPos.x, destGroundY + EYE_HEIGHT, destPos.z]);
    useAppStore.getState().clearTeleportTarget();
  }, [teleportTarget, camera, cameraMode, tmpForward]);

  // Keyboard & Mouse Listeners
  useEffect(() => {
    const dom = gl.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      const store = useAppStore.getState();

      // Always allow Escape to stand up or cancel tour
      if (e.code === 'Escape') {
        if (store.seatedAt) {
          store.standUp();
        } else if (store.guidedTourActive) {
          store.setGuidedTourActive(false);
          store.setCameraMode('first-person');
        } else if (store.cameraMode === 'cinematic') {
          introDoneRef.current = true;
          store.setCameraMode('first-person');
        }
        return;
      }

      // Pause movement when modal is open or user is typing in an input
      if (store.selectedInteractive || isTypingInFormField()) {
        return;
      }

      const moveCodes = [
        'KeyW', 'KeyA', 'KeyS', 'KeyD',
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'ShiftLeft', 'ShiftRight',
        'Space', 'KeyE', 'KeyQ', 'KeyC',
      ];
      if (!moveCodes.includes(e.code)) return;

      // Skip cinematic intro or stop guided tour on movement key
      if (store.cameraMode === 'cinematic') {
        if (store.guidedTourActive) {
          store.setGuidedTourActive(false);
        }
        introDoneRef.current = true;
        store.setCameraMode('first-person');
      }

      // Stand up from seat on WASD / Arrow press
      if (
        store.cameraMode === 'seated' &&
        (e.code.startsWith('KeyW') ||
          e.code.startsWith('KeyA') ||
          e.code.startsWith('KeyS') ||
          e.code.startsWith('KeyD') ||
          e.code.startsWith('Arrow'))
      ) {
        store.standUp();
      }

      if (e.code === 'Space' && store.cameraMode === 'drone') {
        e.preventDefault();
      }

      keysRef.current.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
      draggingRef.current = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const mode = useAppStore.getState().cameraMode;
      if (mode === 'orbit' || mode === 'cinematic') return;
      draggingRef.current = true;
      hasDraggedRef.current = false;
      pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const store = useAppStore.getState();
      if (store.selectedInteractive) return;
      const mode = store.cameraMode;
      if (mode === 'orbit' || mode === 'cinematic') return;

      const isLocked = document.pointerLockElement === dom;
      if (!draggingRef.current && !isLocked) return;

      if (draggingRef.current && !hasDraggedRef.current) {
        const moveDist = Math.hypot(
          e.clientX - pointerDownPosRef.current.x,
          e.clientY - pointerDownPosRef.current.y
        );
        if (moveDist > 6) {
          hasDraggedRef.current = true;
        }
      }

      const dx = isLocked ? e.movementX : e.clientX - lastPointerRef.current.x;
      const dy = isLocked ? e.movementY : e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      const sensitivity = isLocked ? 0.0022 : 0.0038;

      if (mode === 'first-person') {
        yawRef.current -= dx * sensitivity;
        pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - dy * sensitivity, -1.25, 1.25);
      } else if (mode === 'third-person') {
        yawRef.current -= dx * sensitivity;
        thirdPersonPitchRef.current = THREE.MathUtils.clamp(
          thirdPersonPitchRef.current + dy * sensitivity,
          0.05,
          1.15
        );
      } else if (mode === 'drone') {
        droneYawRef.current -= dx * sensitivity;
        dronePitchRef.current = THREE.MathUtils.clamp(dronePitchRef.current - dy * sensitivity, -1.4, 1.1);
      } else if (mode === 'seated') {
        seatYawOffsetRef.current = THREE.MathUtils.clamp(
          seatYawOffsetRef.current - dx * sensitivity,
          -1.25,
          1.25
        );
        seatPitchRef.current = THREE.MathUtils.clamp(seatPitchRef.current - dy * sensitivity, -0.5, 0.72);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasDragging = draggingRef.current;
      const didDrag = hasDraggedRef.current;
      draggingRef.current = false;
      hasDraggedRef.current = false;

      // Street-View style click-on-ground to walk (only on clean click, not drag, and not on interactive objects)
      if (!wasDragging || didDrag || e.button !== 0) return;
      if (document.pointerLockElement === dom) return;

      const store = useAppStore.getState();
      if (store.selectedInteractive || store.hoveredInteractive) return;
      const mode = store.cameraMode;
      if (mode !== 'first-person' && mode !== 'third-person') return;

      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      ndcVecRef.current.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycasterRef.current.setFromCamera(ndcVecRef.current, camera);
      const hits = raycasterRef.current.intersectObjects(scene.children, true);

      for (const hit of hits) {
        if (!hit.object.visible) continue;
        // Skip sky dome, starfield, avatar, and ground ring itself
        let skip = false;
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (
            obj.name === 'procedural-sky-dome' ||
            obj.name === 'night-starfield' ||
            obj.name === 'visitor-avatar' ||
            obj.name === 'walk-target-ring'
          ) {
            skip = true;
            break;
          }
          obj = obj.parent;
        }
        if (skip) continue;

        // Require an upward-facing walkable surface (ground, road, crosswalk, stairs, ramp, floor)
        if (hit.face) {
          tmpNormalMatrix.getNormalMatrix(hit.object.matrixWorld);
          tmpWorldNormal.copy(hit.face.normal).applyMatrix3(tmpNormalMatrix).normalize();
          if (tmpWorldNormal.y < 0.65) {
            // Hit a wall/sculpture/vertical surface first — don't walk through it
            break;
          }
        }

        const tx = THREE.MathUtils.clamp(hit.point.x, WORLD_BOUNDS.minX + 2.5, WORLD_BOUNDS.maxX - 2.5);
        const tz = THREE.MathUtils.clamp(hit.point.z, WORLD_BOUNDS.minZ + 2.5, WORLD_BOUNDS.maxZ - 2.5);
        const dist = Math.hypot(tx - playerPosRef.current.x, tz - playerPosRef.current.z);
        if (dist > 0.6 && dist < 58) {
          const ty = getGroundHeightAt(tx, tz);
          walkTargetRef.current = new THREE.Vector3(tx, ty, tz);
          walkStuckTimeRef.current = 0;
          scrollVelocityRef.current = 0;
        }
        break;
      }
    };

    const onDoubleClick = () => {
      const store = useAppStore.getState();
      if (store.cameraMode === 'first-person' && !store.selectedInteractive) {
        if (document.pointerLockElement !== dom) {
          dom.requestPointerLock?.();
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      const store = useAppStore.getState();
      if (store.selectedInteractive) return;
      const mode = store.cameraMode;

      // Orbit mode uses OrbitControls zoom; Drone mode keeps free flight
      if (mode === 'orbit' || mode === 'drone') return;

      e.preventDefault();

      // Pinch-to-zoom (ctrlKey) in third-person still adjusts camera distance
      if (mode === 'third-person' && (e.ctrlKey || e.metaKey)) {
        thirdPersonDistRef.current = THREE.MathUtils.clamp(
          thirdPersonDistRef.current + e.deltaY * 0.015,
          3.0,
          9.5
        );
        return;
      }

      // Immediately exit cinematic intro / guided tour or stand up on scroll
      if (mode === 'cinematic') {
        if (store.guidedTourActive) {
          store.setGuidedTourActive(false);
        }
        introDoneRef.current = true;
        store.setCameraMode('first-person');
      } else if (mode === 'seated') {
        store.standUp();
      }

      // Smooth Scroll-to-Walk forward/backward impulse
      walkTargetRef.current = null;
      const impulse = THREE.MathUtils.clamp(-e.deltaY * 0.025, -4.8, 4.8);
      scrollVelocityRef.current = THREE.MathUtils.clamp(
        scrollVelocityRef.current + impulse,
        -7.5,
        7.5
      );
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('dblclick', onDoubleClick);
    dom.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('dblclick', onDoubleClick);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl, camera, scene, tmpNormalMatrix, tmpWorldNormal]);

    // Clear stuck keys & active walk target when modal opens
  useEffect(() => {
    const unsub = useAppStore.subscribe((state, prev) => {
      if (state.selectedInteractive && !prev.selectedInteractive) {
        keysRef.current.clear();
        draggingRef.current = false;
        walkTargetRef.current = null;
        scrollVelocityRef.current = 0;
      }
    });
    return unsub;
  }, []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.08);
    const store = useAppStore.getState();
    const mode = store.cameraMode;
    const modalOpen = store.selectedInteractive !== null;

    // 0. Active Smooth Teleport Transition
    const anim = teleportAnimRef.current;
    if (anim.active) {
      anim.elapsed += delta;
      const t = Math.min(1, anim.elapsed / anim.duration);
      const eased = easeInOutCubic(t);
      camera.position.lerpVectors(anim.startPos, anim.endPos, eased);
      tmpLook.lerpVectors(anim.startLook, anim.endLook, eased);
      camera.lookAt(tmpLook);

      if (avatarGroupRef.current && (mode === 'third-person' || mode === 'seated')) {
        avatarGroupRef.current.position.set(
          playerPosRef.current.x,
          groundYRef.current,
          playerPosRef.current.z
        );
        avatarGroupRef.current.rotation.y = avatarYawRef.current;
      }

      if (t >= 1) {
        anim.active = false;
      }
      return;
    }

    // Helper to sync player position & zone to Zustand at ~10Hz
    const syncLocation = (x: number, y: number, z: number, forceZone?: LocationId) => {
      const now = state.clock.elapsedTime;
      const zone = forceZone ?? getLocationAtPosition(x, z);
      if (zone !== lastLocationRef.current) {
        lastLocationRef.current = zone;
        store.setCurrentLocation(zone);
      }
      if (now - lastStoreSyncRef.current > 0.1) {
        lastStoreSyncRef.current = now;
        store.setPlayerPosition([x, y, z]);
      }
    };

    // 1. Guided Tour Mode
    if (store.guidedTourActive) {
      tourElapsedRef.current += delta;
      const rawT = Math.min(1, tourElapsedRef.current / TOUR_DURATION);
      const t = THREE.MathUtils.smoothstep(rawT, 0, 1);

      tourPosCurve.getPointAt(t, tmpPos);
      tourLookCurve.getPointAt(t, tmpLook);

      camera.position.lerp(tmpPos, 1 - Math.exp(-delta * 6));
      camera.lookAt(tmpLook);

      const stopIdx = Math.min(
        GUIDED_TOUR_STOPS.length - 1,
        Math.floor(rawT * GUIDED_TOUR_STOPS.length)
      );
      syncLocation(camera.position.x, camera.position.y, camera.position.z, GUIDED_TOUR_STOPS[stopIdx].zone);

      if (rawT >= 1) {
        store.setGuidedTourActive(false);
        groundYRef.current = getGroundHeightAt(INITIAL_SPAWN.position[0], INITIAL_SPAWN.position[2]);
        playerPosRef.current.set(
          INITIAL_SPAWN.position[0],
          groundYRef.current + EYE_HEIGHT,
          INITIAL_SPAWN.position[2]
        );
        yawRef.current = initialOrientation.yaw;
        pitchRef.current = initialOrientation.pitch;
        store.setCameraMode('first-person');
      }
      return;
    }

    // 2. Cinematic Launch Intro
    if (mode === 'cinematic') {
      if (introDoneRef.current) {
        store.setCameraMode('first-person');
        return;
      }
      introElapsedRef.current += delta;
      const rawT = Math.min(1, introElapsedRef.current / INTRO_DURATION);
      const t = easeInOutCubic(rawT);

      introPosCurve.getPointAt(t, tmpPos);
      introLookCurve.getPointAt(t, tmpLook);

      camera.position.copy(tmpPos);
      camera.lookAt(tmpLook);

      if (rawT >= 1) {
        introDoneRef.current = true;
        groundYRef.current = getGroundHeightAt(INITIAL_SPAWN.position[0], INITIAL_SPAWN.position[2]);
        playerPosRef.current.set(
          INITIAL_SPAWN.position[0],
          groundYRef.current + EYE_HEIGHT,
          INITIAL_SPAWN.position[2]
        );
        yawRef.current = initialOrientation.yaw;
        pitchRef.current = initialOrientation.pitch;
        store.setCameraMode('first-person');
      }
      return;
    }

    // 3. Architectural Orbit Mode (handled by <OrbitControls>)
    if (mode === 'orbit') {
      avatarSpeedRef.current = 0;
      return;
    }

    // 4. Seated Mode
    if (mode === 'seated' && store.seatedAt) {
      avatarSpeedRef.current = 0;
      const seat = store.seatedAt;
      const isThirdPersonSeat = store.previousCameraMode === 'third-person';

      if (avatarGroupRef.current) {
        avatarGroupRef.current.position.set(seat.position[0], Math.max(0, seat.position[1] - 0.52), seat.position[2]);
        avatarGroupRef.current.rotation.y = seatBaseYawRef.current + Math.PI;
      }

      const lookYaw = seatBaseYawRef.current + seatYawOffsetRef.current;
      const lookPitch = seatPitchRef.current;

      if (isThirdPersonSeat) {
        const dist = 3.2;
        tmpPos.set(
          seat.position[0] + Math.sin(lookYaw) * dist,
          seat.position[1] + 1.35,
          seat.position[2] + Math.cos(lookYaw) * dist
        );
        camera.position.lerp(tmpPos, 1 - Math.exp(-delta * 8));
        tmpLook.set(seat.position[0], seat.position[1] + 0.45, seat.position[2]);
        camera.lookAt(tmpLook);
      } else {
        tmpPos.set(seat.position[0], seat.position[1] + 0.55, seat.position[2]);
        camera.position.lerp(tmpPos, 1 - Math.exp(-delta * 10));
        tmpEuler.set(lookPitch, lookYaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(tmpEuler);
      }

      syncLocation(seat.position[0], seat.position[1], seat.position[2], seat.zone);
      return;
    }

    // Read movement axes
    const keys = keysRef.current;
    let forwardInput = 0;
    let rightInput = 0;
    let verticalInput = 0;
    const isSprinting = !modalOpen && (keys.has('ShiftLeft') || keys.has('ShiftRight'));

    if (!modalOpen) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) forwardInput += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) forwardInput -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) rightInput += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) rightInput -= 1;
      if (keys.has('Space') || keys.has('KeyE')) verticalInput += 1;
      if (keys.has('KeyQ') || keys.has('KeyC')) verticalInput -= 1;
    }

    // 5. Drone Mode
    if (mode === 'drone') {
      avatarSpeedRef.current = 0;
      const speed = isSprinting ? DRONE_BOOST_SPEED : DRONE_SPEED;
      const yaw = droneYawRef.current;

      tmpForward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      tmpRight.set(Math.cos(yaw), 0, -Math.sin(yaw));
      tmpMove.set(0, 0, 0);
      tmpMove.addScaledVector(tmpForward, forwardInput);
      tmpMove.addScaledVector(tmpRight, rightInput);
      if (tmpMove.lengthSq() > 1) tmpMove.normalize();

      dronePosRef.current.x = THREE.MathUtils.clamp(
        dronePosRef.current.x + tmpMove.x * speed * delta,
        WORLD_BOUNDS.minX + 3,
        WORLD_BOUNDS.maxX - 3
      );
      dronePosRef.current.z = THREE.MathUtils.clamp(
        dronePosRef.current.z + tmpMove.z * speed * delta,
        WORLD_BOUNDS.minZ + 3,
        WORLD_BOUNDS.maxZ - 3
      );
      dronePosRef.current.y = THREE.MathUtils.clamp(
        dronePosRef.current.y + verticalInput * speed * 0.72 * delta,
        2.0,
        75.0
      );

      camera.position.lerp(dronePosRef.current, 1 - Math.exp(-delta * 10));
      tmpEuler.set(dronePitchRef.current, droneYawRef.current, 0, 'YXZ');
      camera.quaternion.setFromEuler(tmpEuler);

      syncLocation(dronePosRef.current.x, dronePosRef.current.y, dronePosRef.current.z);
      return;
    }

    // 6. First-Person & Third-Person Ground Locomotion (WASD + Scroll-to-Walk + Street-View Click-to-Walk)
    const yaw = yawRef.current;
    tmpForward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    tmpRight.set(Math.cos(yaw), 0, -Math.sin(yaw));
    tmpMove.set(0, 0, 0);
    tmpMove.addScaledVector(tmpForward, forwardInput);
    tmpMove.addScaledVector(tmpRight, rightInput);

    const hasKeyInput = tmpMove.lengthSq() > 1e-4;
    if (hasKeyInput) {
      walkTargetRef.current = null;
      scrollVelocityRef.current = 0;
    }

    // Apply Scroll-to-Walk smooth velocity
    let moveSpeed = isSprinting ? SPRINT_SPEED : WALK_SPEED;
    let isAutoWalking = false;

    if (!hasKeyInput && !modalOpen && Math.abs(scrollVelocityRef.current) > 0.03) {
      tmpMove.copy(tmpForward).multiplyScalar(Math.sign(scrollVelocityRef.current));
      moveSpeed = Math.abs(scrollVelocityRef.current);
      scrollVelocityRef.current *= Math.exp(-delta * 6.0);
      if (Math.abs(scrollVelocityRef.current) < 0.03) {
        scrollVelocityRef.current = 0;
      }
    } else if (!hasKeyInput && !modalOpen && walkTargetRef.current) {
      const dx = walkTargetRef.current.x - playerPosRef.current.x;
      const dz = walkTargetRef.current.z - playerPosRef.current.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.45) {
        walkTargetRef.current = null;
      } else {
        tmpMove.set(dx / dist, 0, dz / dist);
        // Ease down smoothly when approaching the click-to-walk target
        moveSpeed = dist < 1.8 ? THREE.MathUtils.lerp(1.8, WALK_SPEED, dist / 1.8) : WALK_SPEED * 1.1;
        isAutoWalking = true;
      }
    }

    const hasMovement = tmpMove.lengthSq() > 1e-4;
    if (hasMovement) {
      tmpMove.normalize();
      const curPos: Vec3 = [
        playerPosRef.current.x,
        groundYRef.current + EYE_HEIGHT,
        playerPosRef.current.z,
      ];
      const nextX = curPos[0] + tmpMove.x * moveSpeed * delta;
      const nextZ = curPos[2] + tmpMove.z * moveSpeed * delta;
      const nextGroundY = getGroundHeightAt(nextX, nextZ);
      const nextPos: Vec3 = [nextX, nextGroundY + EYE_HEIGHT, nextZ];

      const resolved = resolveMovement(curPos, nextPos, PLAYER_RADIUS);
      const movedDist = Math.hypot(resolved[0] - curPos[0], resolved[2] - curPos[2]);
      const resolvedGroundY = getGroundHeightAt(resolved[0], resolved[2]);
      groundYRef.current = THREE.MathUtils.lerp(
        groundYRef.current,
        resolvedGroundY,
        1 - Math.exp(-delta * 14)
      );
      playerPosRef.current.set(resolved[0], groundYRef.current + EYE_HEIGHT, resolved[2]);

      // Stop click-to-walk cleanly if blocked by a collider
      if (isAutoWalking) {
        if (movedDist < 0.004) {
          walkStuckTimeRef.current += delta;
          if (walkStuckTimeRef.current > 0.25) {
            walkTargetRef.current = null;
            walkStuckTimeRef.current = 0;
          }
        } else {
          walkStuckTimeRef.current = 0;
        }
      }

      const normalizedSpeed = Math.min(1.4, movedDist / Math.max(WALK_SPEED * delta, 1e-4));
      avatarSpeedRef.current = THREE.MathUtils.lerp(avatarSpeedRef.current, normalizedSpeed, 1 - Math.exp(-delta * 12));

      // Turn avatar smoothly toward movement direction
      const targetAvatarYaw = Math.atan2(tmpMove.x, tmpMove.z);
      let angleDiff = targetAvatarYaw - avatarYawRef.current;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      avatarYawRef.current += angleDiff * (1 - Math.exp(-delta * 11));
    } else {
      // Smoothly settle vertical height if standing on a transition edge
      const targetGroundY = getGroundHeightAt(playerPosRef.current.x, playerPosRef.current.z);
      groundYRef.current = THREE.MathUtils.lerp(
        groundYRef.current,
        targetGroundY,
        1 - Math.exp(-delta * 14)
      );
      playerPosRef.current.y = groundYRef.current + EYE_HEIGHT;
      avatarSpeedRef.current = THREE.MathUtils.lerp(avatarSpeedRef.current, 0, 1 - Math.exp(-delta * 10));
    }

    // Animate Street-View ground ring marker
    const ringTargetOpacity = walkTargetRef.current ? 1 : 0;
    walkRingOpacityRef.current = THREE.MathUtils.lerp(
      walkRingOpacityRef.current,
      ringTargetOpacity,
      1 - Math.exp(-delta * 12)
    );
    if (walkRingGroupRef.current) {
      walkRingGroupRef.current.visible = walkRingOpacityRef.current > 0.02;
      if (walkTargetRef.current) {
        walkRingGroupRef.current.position.set(
          walkTargetRef.current.x,
          walkTargetRef.current.y + 0.045,
          walkTargetRef.current.z
        );
      }
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 5.2) * 0.1;
      if (walkRingOuterRef.current) {
        walkRingOuterRef.current.scale.setScalar(pulse);
        const mat = walkRingOuterRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = walkRingOpacityRef.current * 0.85;
      }
      if (walkRingInnerRef.current) {
        const mat = walkRingInnerRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = walkRingOpacityRef.current * 0.42;
      }
    }

    if (mode === 'first-person') {
      // Subtle walking head-bob
      const speedNorm = avatarSpeedRef.current;
      if (speedNorm > 0.08) {
        bobPhaseRef.current += delta * (isSprinting ? 11.5 : 8.5);
      }
      bobAmpRef.current = THREE.MathUtils.lerp(
        bobAmpRef.current,
        speedNorm > 0.08 ? (isSprinting ? 0.06 : 0.038) : 0,
        1 - Math.exp(-delta * 10)
      );

      const bobY = Math.sin(bobPhaseRef.current) * bobAmpRef.current;
      camera.position.set(
        playerPosRef.current.x,
        groundYRef.current + EYE_HEIGHT + bobY,
        playerPosRef.current.z
      );
      tmpEuler.set(pitchRef.current, yawRef.current, 0, 'YXZ');
      camera.quaternion.setFromEuler(tmpEuler);
    } else if (mode === 'third-person') {
      // Update avatar transform with feet planted cleanly on groundY
      if (avatarGroupRef.current) {
        avatarGroupRef.current.position.set(
          playerPosRef.current.x,
          groundYRef.current,
          playerPosRef.current.z
        );
        avatarGroupRef.current.rotation.y = avatarYawRef.current;
      }

      // Smooth behind-the-shoulder follow camera
      const dist = thirdPersonDistRef.current;
      const pitch = thirdPersonPitchRef.current;
      const camX = playerPosRef.current.x + Math.sin(yaw) * Math.cos(pitch) * dist;
      const camY = Math.max(
        groundYRef.current + 0.75,
        groundYRef.current + 1.45 + Math.sin(pitch) * dist
      );
      const camZ = playerPosRef.current.z + Math.cos(yaw) * Math.cos(pitch) * dist;

      tmpPos.set(camX, camY, camZ);
      camera.position.lerp(tmpPos, 1 - Math.exp(-delta * 10));
      tmpLook.set(playerPosRef.current.x, groundYRef.current + 1.38, playerPosRef.current.z);
      camera.lookAt(tmpLook);
    }

    syncLocation(playerPosRef.current.x, groundYRef.current + EYE_HEIGHT, playerPosRef.current.z);
  });

  const showAvatar =
    cameraMode === 'third-person' ||
    (cameraMode === 'seated' && previousCameraMode === 'third-person');

  return (
    <group name="navigation-controller">
      {/* Customizable Visitor Avatar (visible in Third-Person & Third-Person Seated) */}
      <group ref={avatarGroupRef} position={[INITIAL_SPAWN.position[0], 0, INITIAL_SPAWN.position[2]]}>
        <VisitorAvatar
          config={avatarConfig}
          speedRef={avatarSpeedRef}
          seated={cameraMode === 'seated'}
          visible={showAvatar}
        />
      </group>

      {/* Street-View style Click-to-Walk ground target ring */}
      <group ref={walkRingGroupRef} name="walk-target-ring" visible={false}>
        <mesh ref={walkRingOuterRef} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.36, 0.46, 32]} />
          <meshBasicMaterial
            color="#4285F4"
            transparent
            opacity={0}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh ref={walkRingInnerRef} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.34, 32]} />
          <meshBasicMaterial
            color="#ffffff"
            transparent
            opacity={0}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Architectural Inspection OrbitControls */}
      {cameraMode === 'orbit' && (
        <OrbitControls
          ref={orbitRef}
          makeDefault
          enableDamping
          dampingFactor={0.06}
          target={[0, 4.5, 10]}
          minDistance={12}
          maxDistance={145}
          maxPolarAngle={Math.PI * 0.485}
          minPolarAngle={0.12}
        />
      )}
    </group>
  );
};

export default NavigationController;
