import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type {
  CameraMode,
  LocationId,
  MoveControlDirection,
  SeatSpot,
  SurfaceType,
  Vec3Tuple,
} from '../types/world';
import {
  CAMPUS_BOUNDS,
  CINEMATIC_LAUNCH_KEYFRAMES,
  GUIDED_TOUR_STOPS,
  LOCATIONS,
  STAIR_RAMPS,
  TERRACE_BOUNDS,
  TERRACE_Y,
  getSurfaceTypeAt,
} from '../scene/siteLayout';
import type { CollisionSystem } from './collision';
import type { VisitorAvatar } from './avatarBuilder';

export interface CameraControllerCallbacks {
  onModeChange: (mode: CameraMode) => void;
  onCinematicComplete: () => void;
  onPointerLockChange: (locked: boolean) => void;
  onFootstep: (surface: SurfaceType, sprinting: boolean) => void;
  onGuidedTourStopChange: (index: number) => void;
  onGuidedTourComplete: () => void;
  onStandUp: () => void;
  onInteractKey: () => void;
  isInputBlocked: () => boolean;
}

interface TransitionState {
  active: boolean;
  elapsed: number;
  duration: number;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startLook: THREE.Vector3;
  endLook: THREE.Vector3;
  targetMode: CameraMode;
  targetYaw: number;
  targetPitch: number;
}

const EYE_HEIGHT = 1.66;
const WALK_SPEED = 5.4;
const AUTO_WALK_SPEED = 4.2;
const SPRINT_SPEED = 9.4;
const ARROW_TURN_SPEED = 1.85;
const DRONE_SPEED = 17.0;
const DRONE_BOOST_SPEED = 32.0;
const MAX_SCROLL_WALK_SPEED = 7.6;
const SCROLL_WALK_DECAY = 4.2;
const SCROLL_YAW_DECAY = 7.5;
const MAX_DRONE_SCROLL_SPEED = 22.0;
const DRONE_SCROLL_DECAY = 4.5;
const DRAG_CLICK_THRESHOLD_PX = 6;

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function yawPitchFromDirection(dir: THREE.Vector3): { yaw: number; pitch: number } {
  const norm = dir.clone().normalize();
  const yaw = Math.atan2(-norm.x, -norm.z);
  const pitch = Math.asin(THREE.MathUtils.clamp(norm.y, -0.98, 0.98));
  return { yaw, pitch };
}

export class CameraController {
  public readonly camera: THREE.PerspectiveCamera;
  public readonly playerPosition = new THREE.Vector3(...LOCATIONS.entrance.position);
  public playerYaw = 0;

  private readonly domElement: HTMLElement;
  private readonly collision: CollisionSystem;
  private readonly avatar: VisitorAvatar;
  private readonly callbacks: CameraControllerCallbacks;
  private readonly orbitControls: OrbitControls;

  private mode: CameraMode = 'cinematic';
  private previousWalkMode: 'first-person' | 'third-person' = 'first-person';

  private yaw = 0;
  private pitch = -0.05;
  private dronePosition = new THREE.Vector3(24, 18, 42);
  private velocity = new THREE.Vector3();
  private thirdPersonDist = 4.6;
  private headBobPhase = 0;
  private stepAccum = 0;

  // Input tracking
  private keys = new Set<string>();
  private readonly moveControls: Record<MoveControlDirection, boolean> = {
    forward: false,
    backward: false,
    turnLeft: false,
    turnRight: false,
  };
  private isDragging = false;
  private pointerDownPos = { x: 0, y: 0 };
  private lastPointerPos = { x: 0, y: 0 };
  private dragDistance = 0;
  private dragResetTimer: number | null = null;
  private pointerLocked = false;

  // Scroll-to-walk & click-on-ground locomotion state
  private scrollForwardVel = 0;
  private scrollYawVel = 0;
  private droneScrollVel = 0;
  private walkTarget: THREE.Vector3 | null = null;
  private walkWaypoints: THREE.Vector3[] = [];
  private walkStuckTime = 0;
  private walkElapsed = 0;
  private smoothedGroundY = 0;

  // Launch cinematic spline
  private cinematicPosCurve: THREE.CatmullRomCurve3;
  private cinematicLookCurve: THREE.CatmullRomCurve3;
  private cinematicElapsed = 0;
  private readonly cinematicDuration = 7.8;

  // Seated state
  private activeSeat: SeatSpot | null = null;
  private seatLerp = 0;
  private seatBaseYaw = 0;

  // Guided tour state
  private tourStopIndex = 0;
  private tourStopElapsed = 0;
  private tourPaused = false;
  private tourFromPos = new THREE.Vector3();
  private tourFromLook = new THREE.Vector3();
  private currentLookTarget = new THREE.Vector3(...LOCATIONS.entrance.lookAt);

  // Smooth teleport transition
  private transition: TransitionState = {
    active: false,
    elapsed: 0,
    duration: 0.65,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    startLook: new THREE.Vector3(),
    endLook: new THREE.Vector3(),
    targetMode: 'first-person',
    targetYaw: 0,
    targetPitch: 0,
  };

  private readonly tmpVecA = new THREE.Vector3();
  private readonly tmpVecB = new THREE.Vector3();
  private readonly tmpForward = new THREE.Vector3();
  private readonly tmpRight = new THREE.Vector3();
  private readonly tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(
    camera: THREE.PerspectiveCamera,
    domElement: HTMLElement,
    collision: CollisionSystem,
    avatar: VisitorAvatar,
    callbacks: CameraControllerCallbacks,
  ) {
    this.camera = camera;
    this.domElement = domElement;
    this.collision = collision;
    this.avatar = avatar;
    this.callbacks = callbacks;

    // Initialize entrance elevation & orientation
    const initGroundY = this.collision.getGroundHeight(
      LOCATIONS.entrance.position[0],
      LOCATIONS.entrance.position[2],
    );
    this.playerPosition.set(
      LOCATIONS.entrance.position[0],
      initGroundY,
      LOCATIONS.entrance.position[2],
    );
    this.smoothedGroundY = initGroundY;

    const initDir = new THREE.Vector3(...LOCATIONS.entrance.lookAt).sub(
      new THREE.Vector3(
        LOCATIONS.entrance.position[0],
        initGroundY + EYE_HEIGHT,
        LOCATIONS.entrance.position[2],
      ),
    );
    const { yaw, pitch } = yawPitchFromDirection(initDir);
    this.yaw = yaw;
    this.pitch = pitch;
    this.playerYaw = yaw + Math.PI;

    // Cinematic flyover curves
    this.cinematicPosCurve = new THREE.CatmullRomCurve3(
      CINEMATIC_LAUNCH_KEYFRAMES.map((k) => new THREE.Vector3(...k.position)),
    );
    this.cinematicLookCurve = new THREE.CatmullRomCurve3(
      CINEMATIC_LAUNCH_KEYFRAMES.map((k) => new THREE.Vector3(...k.lookAt)),
    );

    // Damped architectural OrbitControls
    this.orbitControls = new OrbitControls(this.camera, this.domElement);
    this.orbitControls.enableDamping = true;
    this.orbitControls.dampingFactor = 0.065;
    this.orbitControls.minDistance = 12;
    this.orbitControls.maxDistance = 135;
    this.orbitControls.maxPolarAngle = Math.PI * 0.475;
    this.orbitControls.minPolarAngle = 0.14;
    this.orbitControls.target.set(0, 7, -10);
    this.orbitControls.enabled = false;

    // Place initial camera at cinematic start
    const startP = this.cinematicPosCurve.getPoint(0);
    const startL = this.cinematicLookCurve.getPoint(0);
    this.camera.position.copy(startP);
    this.camera.lookAt(startL);
    this.currentLookTarget.copy(startL);

    this.avatar.root.position.copy(this.playerPosition);
    this.avatar.setVisible(false);

    this.bindEvents();
  }

  public getMode(): CameraMode {
    return this.mode;
  }

  public wasRecentDrag(): boolean {
    return this.dragDistance >= DRAG_CLICK_THRESHOLD_PX;
  }

  public isDraggingNow(): boolean {
    return this.isDragging && this.dragDistance >= DRAG_CLICK_THRESHOLD_PX;
  }

  public getWalkTarget(): THREE.Vector3 | null {
    return this.walkTarget;
  }

  public cancelWalkTarget(): void {
    this.walkTarget = null;
    this.walkWaypoints = [];
    this.walkStuckTime = 0;
    this.walkElapsed = 0;
  }

  public walkTo(x: number, z: number): boolean {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;

    if (this.mode === 'cinematic') {
      this.skipCinematic();
    } else if (this.mode === 'seated') {
      this.standUp();
    } else if (this.mode !== 'first-person' && this.mode !== 'third-person') {
      this.setMode(this.previousWalkMode);
    }

    this.transition.active = false;
    this.scrollForwardVel = 0;

    const pad = this.collision.playerRadius + 0.25;
    const clampedX = THREE.MathUtils.clamp(x, CAMPUS_BOUNDS.minX + pad, CAMPUS_BOUNDS.maxX - pad);
    const clampedZ = THREE.MathUtils.clamp(z, CAMPUS_BOUNDS.minZ + pad, CAMPUS_BOUNDS.maxZ - pad);
    const groundY = this.collision.getGroundHeight(clampedX, clampedZ);

    const dist = Math.hypot(clampedX - this.playerPosition.x, clampedZ - this.playerPosition.z);
    if (dist < 0.22) {
      this.cancelWalkTarget();
      return true;
    }

    const finalTarget = new THREE.Vector3(clampedX, groundY, clampedZ);
    this.walkTarget = finalTarget;
    this.walkWaypoints = this.buildElevationAwareWaypoints(this.playerPosition, finalTarget);
    this.walkStuckTime = 0;
    this.walkElapsed = 0;
    return true;
  }

  /**
   * Builds a clean waypoint list for click-to-walk. When crossing between the lower
   * street/Art Plaza (y = 0) and the elevated Visitor Terrace (y = TERRACE_Y),
   * automatically routes through the nearest stairway or West ADA ramp whenever the
   * straight line would otherwise hit a concrete retaining wall.
   */
  private buildElevationAwareWaypoints(
    start: THREE.Vector3,
    goal: THREE.Vector3,
  ): THREE.Vector3[] {
    const startY = this.collision.getGroundHeight(start.x, start.z);
    const goalY = goal.y;

    // Same level (both low or both high) -> walk directly
    if (Math.abs(goalY - startY) < 0.45) {
      return [goal.clone()];
    }

    // Check if the direct line already passes cleanly through one of the STAIR_RAMPS openings at Z = 15.9
    const retainingZ = 15.9;
    const dz = goal.z - start.z;
    if (Math.abs(dz) > 0.05) {
      const tCross = (retainingZ - start.z) / dz;
      if (tCross >= 0 && tCross <= 1) {
        const crossX = start.x + (goal.x - start.x) * tCross;
        const hitsOpenStair = STAIR_RAMPS.some(
          (sr) => crossX >= sr.minX + 0.45 && crossX <= sr.maxX - 0.45,
        );
        const insideTerraceSpan =
          start.x >= TERRACE_BOUNDS.minX &&
          start.x <= TERRACE_BOUNDS.maxX &&
          goal.x >= TERRACE_BOUNDS.minX &&
          goal.x <= TERRACE_BOUNDS.maxX;
        if (hitsOpenStair && insideTerraceSpan) {
          return [goal.clone()];
        }
      }
    }

    // Pick the shortest stair or ADA ramp route connecting start -> entry -> exit -> goal
    const climbingUp = goalY > startY;
    let bestCost = Infinity;
    let bestEntry: THREE.Vector3 | null = null;
    let bestExit: THREE.Vector3 | null = null;

    for (const sr of STAIR_RAMPS) {
      const midX = (sr.minX + sr.maxX) * 0.5;
      const lowPt = new THREE.Vector3(midX, 0, sr.bottomZ + 0.55);
      const highPt = new THREE.Vector3(
        midX,
        TERRACE_Y,
        sr.kind === 'ramp' ? sr.topZ - 0.8 : sr.topZ - 0.65,
      );

      const entry = climbingUp ? lowPt : highPt;
      const exit = climbingUp ? highPt : lowPt;
      const cost =
        Math.hypot(entry.x - start.x, entry.z - start.z) +
        Math.hypot(exit.x - entry.x, exit.z - entry.z) +
        Math.hypot(goal.x - exit.x, goal.z - exit.z);

      if (cost < bestCost) {
        bestCost = cost;
        bestEntry = entry;
        bestExit = exit;
      }
    }

    if (!bestEntry || !bestExit) {
      return [goal.clone()];
    }

    const waypoints: THREE.Vector3[] = [];
    if (Math.hypot(bestEntry.x - start.x, bestEntry.z - start.z) > 0.6) {
      waypoints.push(bestEntry);
    }
    if (Math.hypot(bestExit.x - goal.x, bestExit.z - goal.z) > 0.6) {
      waypoints.push(bestExit);
    }
    waypoints.push(goal.clone());
    return waypoints;
  }

  public scrollWalk(delta: number, deltaX = 0): void {
    if (!Number.isFinite(delta)) return;

    if (this.mode === 'cinematic') {
      this.skipCinematic();
    } else if (this.mode === 'seated') {
      this.standUp();
    }

    // Allow both step-unit values (e.g. 1..12) and pixel-unit wheel deltas (e.g. 120)
    const scaledForward =
      Math.abs(delta) > 0 && Math.abs(delta) <= 12 ? delta * 100 : delta;
    const scaledYaw =
      Math.abs(deltaX) > 0 && Math.abs(deltaX) <= 12 ? deltaX * 100 : deltaX;

    this.applyWalkScrollImpulse(scaledForward, scaledYaw);
  }

  public setMoveControl(direction: MoveControlDirection, active: boolean): void {
    this.moveControls[direction] = active;
    if (active) {
      this.cancelWalkTarget();
      if (direction === 'forward' || direction === 'backward') {
        this.scrollForwardVel = 0;
      }
      if (this.mode === 'cinematic') {
        this.skipCinematic();
      } else if (this.mode === 'seated') {
        this.standUp();
      }
    }
  }

  public clearMoveControls(): void {
    this.moveControls.forward = false;
    this.moveControls.backward = false;
    this.moveControls.turnLeft = false;
    this.moveControls.turnRight = false;
  }

  private applyWalkScrollImpulse(forwardPx: number, yawPx: number): void {
    const absX = Math.abs(yawPx);
    const absY = Math.abs(forwardPx);

    if (absX > absY * 1.15 && absX > 1.5) {
      this.cancelWalkTarget();
      this.scrollYawVel = THREE.MathUtils.clamp(
        this.scrollYawVel - yawPx * 0.014,
        -2.6,
        2.6,
      );
      return;
    }

    if (absY <= 0.25) return;

    this.cancelWalkTarget();
    if (this.mode === 'drone') {
      this.droneScrollVel = THREE.MathUtils.clamp(
        this.droneScrollVel + forwardPx * 0.14,
        -MAX_DRONE_SCROLL_SPEED,
        MAX_DRONE_SCROLL_SPEED,
      );
    } else if (this.mode === 'first-person' || this.mode === 'third-person') {
      this.scrollForwardVel = THREE.MathUtils.clamp(
        this.scrollForwardVel + forwardPx * 0.068,
        -MAX_SCROLL_WALK_SPEED,
        MAX_SCROLL_WALK_SPEED,
      );
    }
  }

  private blurFocusedButton(): void {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.tagName === 'BUTTON') {
      active.blur();
    }
  }

  public getActiveSeat(): SeatSpot | null {
    return this.activeSeat;
  }

  public setMode(nextMode: CameraMode, silent = false): void {
    if (this.mode === nextMode) return;

    if (this.mode === 'orbit' && nextMode !== 'orbit') {
      this.orbitControls.enabled = false;
    }

    if (nextMode === 'first-person' || nextMode === 'third-person') {
      this.previousWalkMode = nextMode;
    }

    // Release pointer lock when switching into orbit / guided-tour / cinematic
    if (
      (nextMode === 'orbit' || nextMode === 'guided-tour' || nextMode === 'cinematic') &&
      document.pointerLockElement === this.domElement
    ) {
      document.exitPointerLock();
    }

    if (nextMode === 'drone') {
      this.dronePosition.copy(this.camera.position);
      if (this.dronePosition.y < 3.0) {
        this.dronePosition.y = 6.5;
      }
    }

    if (nextMode === 'orbit') {
      this.orbitControls.enabled = true;
      if (this.camera.position.y < 8) {
        this.camera.position.set(
          this.playerPosition.x + 28,
          24,
          this.playerPosition.z + 36,
        );
        this.orbitControls.target.set(0, 7, -10);
      }
      this.orbitControls.update();
    }

    if (nextMode !== 'seated') {
      this.activeSeat = null;
    }

    this.mode = nextMode;
    this.velocity.set(0, 0, 0);
    this.scrollForwardVel = 0;
    this.scrollYawVel = 0;
    this.droneScrollVel = 0;
    this.cancelWalkTarget();
    this.avatar.setVisible(nextMode === 'third-person' || nextMode === 'seated' || nextMode === 'orbit' || nextMode === 'drone');

    if (!silent) {
      this.callbacks.onModeChange(nextMode);
    }
  }

  public skipCinematic(): void {
    if (this.mode !== 'cinematic') return;
    this.blurFocusedButton();
    const entrance = LOCATIONS.entrance;
    this.teleportTo(entrance.position, entrance.lookAt, 'first-person', true);
    this.callbacks.onCinematicComplete();
  }

  public teleportToLocation(locationId: LocationId, instant = false): boolean {
    const preset = LOCATIONS[locationId];
    if (!preset) return false;
    const targetMode: CameraMode =
      preset.preferredMode === 'orbit'
        ? 'orbit'
        : this.mode === 'third-person'
          ? 'third-person'
          : 'first-person';
    this.teleportTo(preset.position, preset.lookAt, targetMode, instant);
    return true;
  }

  public teleportTo(
    position: Vec3Tuple,
    lookAt: Vec3Tuple,
    targetMode?: CameraMode,
    instant = false,
  ): void {
    const resolvedMode: CameraMode =
      targetMode ??
      (this.mode === 'cinematic' || this.mode === 'guided-tour' || this.mode === 'seated'
        ? this.previousWalkMode
        : this.mode);

    const endPos = new THREE.Vector3(...position);
    const endLook = new THREE.Vector3(...lookAt);
    const isAerial = resolvedMode === 'orbit' || resolvedMode === 'drone';

    const eyeStart = isAerial
      ? endPos.clone()
      : new THREE.Vector3(endPos.x, this.collision.getGroundHeight(endPos.x, endPos.z) + EYE_HEIGHT, endPos.z);

    const dir = endLook.clone().sub(eyeStart);
    const { yaw, pitch } = yawPitchFromDirection(dir);

    if (instant) {
      this.transition.active = false;
      this.activeSeat = null;
      this.cancelWalkTarget();
      this.scrollForwardVel = 0;
      this.scrollYawVel = 0;
      this.droneScrollVel = 0;
      if (isAerial) {
        this.dronePosition.copy(endPos);
        this.yaw = yaw;
        this.pitch = pitch;
        this.camera.position.copy(endPos);
        this.camera.lookAt(endLook);
        this.orbitControls.target.copy(endLook);
      } else {
        const destGroundY = this.collision.getGroundHeight(endPos.x, endPos.z);
        this.playerPosition.set(endPos.x, destGroundY, endPos.z);
        this.smoothedGroundY = destGroundY;
        this.yaw = yaw;
        this.pitch = pitch;
        this.playerYaw = yaw + Math.PI;
        this.avatar.root.position.copy(this.playerPosition);
        this.avatar.root.rotation.y = this.playerYaw;
        this.applyPlayerCameraImmediate();
      }
      this.currentLookTarget.copy(endLook);
      this.setMode(resolvedMode);
      return;
    }

    this.activeSeat = null;
    this.cancelWalkTarget();
    this.scrollForwardVel = 0;
    this.scrollYawVel = 0;
    this.droneScrollVel = 0;
    this.orbitControls.enabled = false;
    this.transition = {
      active: true,
      elapsed: 0,
      duration: 0.62,
      startPos: this.camera.position.clone(),
      endPos: eyeStart,
      startLook: this.currentLookTarget.clone(),
      endLook,
      targetMode: resolvedMode,
      targetYaw: yaw,
      targetPitch: pitch,
    };

    if (!isAerial) {
      const destGroundY = this.collision.getGroundHeight(endPos.x, endPos.z);
      this.playerPosition.set(endPos.x, destGroundY, endPos.z);
      this.smoothedGroundY = destGroundY;
      this.playerYaw = yaw + Math.PI;
      this.avatar.root.position.copy(this.playerPosition);
      this.avatar.root.rotation.y = this.playerYaw;
    }
  }

  public sitAt(seat: SeatSpot): void {
    this.transition.active = false;
    this.cancelWalkTarget();
    this.scrollForwardVel = 0;
    this.scrollYawVel = 0;
    this.activeSeat = seat;
    this.seatLerp = 0;

    const seatPos = new THREE.Vector3(...seat.position);
    const lookPos = new THREE.Vector3(...seat.lookAt);
    const dir = lookPos.clone().sub(new THREE.Vector3(seatPos.x, seatPos.y + 1.18, seatPos.z));
    const { yaw, pitch } = yawPitchFromDirection(dir);
    this.seatBaseYaw = yaw;
    this.yaw = yaw;
    this.pitch = THREE.MathUtils.clamp(pitch, -0.4, 0.45);
    this.playerYaw = yaw + Math.PI;

    this.playerPosition.copy(seatPos);
    this.smoothedGroundY = seatPos.y;
    this.avatar.root.position.copy(seatPos);
    this.avatar.root.rotation.y = this.playerYaw;

    this.setMode('seated');
  }

  public standUp(): void {
    if (this.mode !== 'seated' || !this.activeSeat) return;
    const stand = this.activeSeat.standPosition;
    const groundY = this.collision.getGroundHeight(stand[0], stand[2]);
    this.playerPosition.set(stand[0], groundY, stand[2]);
    this.smoothedGroundY = groundY;
    this.avatar.root.position.copy(this.playerPosition);
    this.activeSeat = null;
    this.setMode(this.previousWalkMode);
    this.callbacks.onStandUp();
  }

  public startGuidedTour(startIndex = 0): void {
    this.transition.active = false;
    this.cancelWalkTarget();
    this.scrollForwardVel = 0;
    this.scrollYawVel = 0;
    this.droneScrollVel = 0;
    this.tourStopIndex = Math.max(0, Math.min(GUIDED_TOUR_STOPS.length - 1, startIndex));
    this.tourStopElapsed = 0;
    this.tourPaused = false;
    this.tourFromPos.copy(this.camera.position);
    this.tourFromLook.copy(this.currentLookTarget);
    this.setMode('guided-tour', true);
    this.callbacks.onGuidedTourStopChange(this.tourStopIndex);
  }

  public jumpGuidedTourStop(index: number): void {
    const clamped = Math.max(0, Math.min(GUIDED_TOUR_STOPS.length - 1, index));
    if (this.tourStopIndex === clamped && this.tourStopElapsed === 0) return;
    this.tourStopIndex = clamped;
    this.tourStopElapsed = 0;
    this.tourFromPos.copy(this.camera.position);
    this.tourFromLook.copy(this.currentLookTarget);
    this.callbacks.onGuidedTourStopChange(clamped);
  }

  public setGuidedTourPaused(paused: boolean): void {
    this.tourPaused = paused;
  }

  public stopGuidedTour(): void {
    if (this.mode !== 'guided-tour') return;
    this.setMode(this.previousWalkMode);
  }

  public requestPointerLock(): void {
    if (this.mode === 'orbit' || this.mode === 'cinematic' || this.mode === 'guided-tour') return;
    if (document.pointerLockElement !== this.domElement) {
      this.domElement.requestPointerLock?.();
    }
  }

  public update(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);

    // 1. Active smooth teleport transition
    if (this.transition.active) {
      this.updateTransition(clampedDt);
      this.avatar.update(clampedDt, 0, false);
      return;
    }

    // 2. Mode-specific update
    switch (this.mode) {
      case 'cinematic':
        this.updateCinematic(clampedDt);
        break;
      case 'first-person':
      case 'third-person':
        this.updateWalkMode(clampedDt);
        break;
      case 'drone':
        this.updateDroneMode(clampedDt);
        break;
      case 'orbit':
        this.orbitControls.update();
        this.currentLookTarget.copy(this.orbitControls.target);
        this.avatar.update(clampedDt, 0, false);
        break;
      case 'seated':
        this.updateSeatedMode(clampedDt);
        break;
      case 'guided-tour':
        this.updateGuidedTour(clampedDt);
        break;
    }
  }

  private updateTransition(dt: number): void {
    this.transition.elapsed += dt;
    const rawT = Math.min(1, this.transition.elapsed / this.transition.duration);
    const t = smoothstep(rawT);

    this.camera.position.lerpVectors(this.transition.startPos, this.transition.endPos, t);
    this.currentLookTarget.lerpVectors(this.transition.startLook, this.transition.endLook, t);
    this.camera.lookAt(this.currentLookTarget);

    if (rawT >= 1) {
      this.transition.active = false;
      this.yaw = this.transition.targetYaw;
      this.pitch = this.transition.targetPitch;
      if (this.transition.targetMode === 'orbit') {
        this.orbitControls.target.copy(this.transition.endLook);
        this.orbitControls.enabled = true;
        this.orbitControls.update();
      } else if (this.transition.targetMode === 'drone') {
        this.dronePosition.copy(this.transition.endPos);
      }
      this.setMode(this.transition.targetMode);
      if (this.mode === 'first-person' || this.mode === 'third-person') {
        this.applyPlayerCameraImmediate();
      }
    }
  }

  private updateCinematic(dt: number): void {
    this.cinematicElapsed += dt;
    const rawT = Math.min(1, this.cinematicElapsed / this.cinematicDuration);
    const t = smoothstep(rawT);

    const pos = this.cinematicPosCurve.getPoint(t);
    const look = this.cinematicLookCurve.getPoint(t);
    this.camera.position.copy(pos);
    this.currentLookTarget.copy(look);
    this.camera.lookAt(look);
    this.avatar.update(dt, 0, false);

    if (rawT >= 1) {
      const entrance = LOCATIONS.entrance;
      const entranceY = this.collision.getGroundHeight(entrance.position[0], entrance.position[2]);
      this.playerPosition.set(entrance.position[0], entranceY, entrance.position[2]);
      this.smoothedGroundY = entranceY;
      const dir = new THREE.Vector3(...entrance.lookAt).sub(
        new THREE.Vector3(entrance.position[0], entranceY + EYE_HEIGHT, entrance.position[2]),
      );
      const { yaw, pitch } = yawPitchFromDirection(dir);
      this.yaw = yaw;
      this.pitch = pitch;
      this.playerYaw = yaw + Math.PI;
      this.avatar.root.position.copy(this.playerPosition);
      this.avatar.root.rotation.y = this.playerYaw;
      this.blurFocusedButton();
      this.setMode('first-person');
      this.callbacks.onCinematicComplete();
    }
  }

  private updateWalkMode(dt: number): void {
    const blocked = this.callbacks.isInputBlocked();

    if (blocked) {
      this.cancelWalkTarget();
      this.scrollForwardVel = 0;
      this.scrollYawVel = 0;
      this.clearMoveControls();
    }

    // Smooth horizontal two-finger trackpad yaw momentum
    if (!blocked && Math.abs(this.scrollYawVel) > 0.005) {
      this.yaw += this.scrollYawVel * dt;
      this.scrollYawVel *= Math.exp(-SCROLL_YAW_DECAY * dt);
    } else {
      this.scrollYawVel = 0;
    }

    let moveForward = 0;
    let moveRight = 0;
    let turnInput = 0;

    if (!blocked) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.moveControls.forward) {
        moveForward += 1;
      }
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.moveControls.backward) {
        moveForward -= 1;
      }
      if (this.keys.has('KeyD')) moveRight += 1;
      if (this.keys.has('KeyA')) moveRight -= 1;

      // ArrowLeft / ArrowRight & on-screen turn buttons steer gently for one-hand navigation
      if (this.keys.has('ArrowLeft') || this.moveControls.turnLeft) turnInput += 1;
      if (this.keys.has('ArrowRight') || this.moveControls.turnRight) turnInput -= 1;

      if (turnInput !== 0) {
        this.yaw += turnInput * ARROW_TURN_SPEED * dt;
      }

      // Optional Q/E gentle yaw turn for keyboard-only navigation
      if (this.keys.has('KeyQ')) this.yaw += 1.65 * dt;
      if (this.keys.has('KeyE') && this.keys.has('AltLeft')) this.yaw -= 1.65 * dt;
    }

    const hasManualMove = moveForward !== 0 || moveRight !== 0;
    if (hasManualMove || turnInput !== 0) {
      this.cancelWalkTarget();
    }
    if (hasManualMove) {
      this.scrollForwardVel = 0;
    }

    const sprinting = !blocked && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'));
    const maxSpeed = sprinting ? SPRINT_SPEED : WALK_SPEED;

    this.tmpForward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.tmpRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    let usingScrollMomentum = false;

    if (hasManualMove) {
      this.tmpVecA
        .set(0, 0, 0)
        .addScaledVector(this.tmpForward, moveForward)
        .addScaledVector(this.tmpRight, moveRight);

      if (this.tmpVecA.lengthSq() > 0.001) {
        this.tmpVecA.normalize().multiplyScalar(maxSpeed);
      }
    } else if (this.walkTarget && !blocked) {
      // Advance through intermediate stair/ramp waypoints smoothly before arriving at final target
      while (this.walkWaypoints.length > 1) {
        const nextWp = this.walkWaypoints[0];
        if (Math.hypot(nextWp.x - this.playerPosition.x, nextWp.z - this.playerPosition.z) < 0.65) {
          this.walkWaypoints.shift();
        } else {
          break;
        }
      }

      const activeGoal = this.walkWaypoints[0] ?? this.walkTarget;
      const isFinalLeg = this.walkWaypoints.length <= 1;
      const dx = activeGoal.x - this.playerPosition.x;
      const dz = activeGoal.z - this.playerPosition.z;
      const dist = Math.hypot(dx, dz);
      this.walkElapsed += dt;

      if ((isFinalLeg && dist < 0.18) || this.walkElapsed > 32) {
        this.cancelWalkTarget();
        this.tmpVecA.set(0, 0, 0);
      } else {
        // Gently orient look toward active waypoint / clicked destination while leaving short arrivals steady
        if (dist > 0.55) {
          const desiredYaw = Math.atan2(-dx, -dz);
          let yawDiff = desiredYaw - this.yaw;
          while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
          while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          this.yaw += yawDiff * Math.min(1, dt * 3.2);
        }

        const easeSpeed =
          isFinalLeg && dist < 1.2
            ? Math.max(1.1, AUTO_WALK_SPEED * (dist / 1.2))
            : AUTO_WALK_SPEED;
        this.tmpVecA.set((dx / dist) * easeSpeed, 0, (dz / dist) * easeSpeed);
      }
    } else if (!blocked && Math.abs(this.scrollForwardVel) > 0.04) {
      usingScrollMomentum = true;
      this.tmpVecA.copy(this.tmpForward).multiplyScalar(this.scrollForwardVel);
      this.scrollForwardVel *= Math.exp(-SCROLL_WALK_DECAY * dt);
      if (Math.abs(this.scrollForwardVel) < 0.04) {
        this.scrollForwardVel = 0;
      }
    } else {
      this.tmpVecA.set(0, 0, 0);
    }

    const accel = usingScrollMomentum ? 18 : this.tmpVecA.lengthSq() > 0.01 ? 14 : 11;
    this.velocity.lerp(this.tmpVecA, Math.min(1, dt * accel));

    const desiredSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    let actualSpeed = 0;

    if (desiredSpeed > 0.02) {
      const prevX = this.playerPosition.x;
      const prevZ = this.playerPosition.z;
      this.tmpVecB.copy(this.playerPosition);
      this.tmpVecB.x += this.velocity.x * dt;
      this.tmpVecB.z += this.velocity.z * dt;
      const resolved = this.collision.resolveHorizontalMove(this.playerPosition, this.tmpVecB);
      this.playerPosition.copy(resolved);

      const movedX = resolved.x - prevX;
      const movedZ = resolved.z - prevZ;
      const movedDist = Math.hypot(movedX, movedZ);
      actualSpeed = dt > 0.0001 ? movedDist / dt : 0;

      if (this.walkTarget) {
        const expectedDist = desiredSpeed * dt;
        if (expectedDist > 0.01 && movedDist < expectedDist * 0.35) {
          this.walkStuckTime += dt;
          if (this.walkStuckTime > 0.42) {
            this.cancelWalkTarget();
            this.velocity.set(0, 0, 0);
          }
        } else {
          this.walkStuckTime = Math.max(0, this.walkStuckTime - dt * 2);
        }
      }

      if (Math.abs(this.scrollForwardVel) > 0.2 && actualSpeed < desiredSpeed * 0.25) {
        this.scrollForwardVel *= Math.exp(-14 * dt);
      }

      if (actualSpeed > 0.08) {
        // Smoothly face movement direction for 3rd-person avatar
        const desiredAvatarYaw = Math.atan2(movedX, movedZ);
        let deltaAngle = desiredAvatarYaw - this.playerYaw;
        while (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
        while (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;
        this.playerYaw += deltaAngle * Math.min(1, dt * 11);

        // Head-bob & footstep cadence
        const stepStride = sprinting ? 2.15 : 1.55;
        this.stepAccum += movedDist;
        this.headBobPhase += movedDist * 2.25;
        if (this.stepAccum >= stepStride) {
          this.stepAccum = 0;
          const surface = getSurfaceTypeAt(this.playerPosition.x, this.playerPosition.z);
          this.callbacks.onFootstep(surface, sprinting);
        }
      }
    } else {
      this.headBobPhase = THREE.MathUtils.lerp(
        this.headBobPhase,
        Math.round(this.headBobPhase / Math.PI) * Math.PI,
        Math.min(1, dt * 6),
      );
    }

    // Smoothly track continuous elevation across stairs, ADA ramp, terrace & interiors
    const targetGroundY = this.collision.getGroundHeight(
      this.playerPosition.x,
      this.playerPosition.z,
    );
    this.playerPosition.y = targetGroundY;
    const ySmoothAlpha = 1 - Math.exp(-14 * dt);
    this.smoothedGroundY = THREE.MathUtils.lerp(
      this.smoothedGroundY,
      targetGroundY,
      ySmoothAlpha,
    );
    if (Math.abs(this.smoothedGroundY - targetGroundY) < 0.001) {
      this.smoothedGroundY = targetGroundY;
    }

    this.avatar.root.position.set(
      this.playerPosition.x,
      this.smoothedGroundY,
      this.playerPosition.z,
    );
    this.avatar.root.rotation.y = this.playerYaw;
    this.avatar.update(dt, actualSpeed, false);

    if (this.mode === 'first-person') {
      const bobY = actualSpeed > 0.2 ? Math.sin(this.headBobPhase * 2) * (sprinting ? 0.045 : 0.028) : 0;
      this.camera.position.set(
        this.playerPosition.x,
        this.smoothedGroundY + EYE_HEIGHT + bobY,
        this.playerPosition.z,
      );
      this.tmpEuler.set(this.pitch, this.yaw, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(this.tmpEuler);

      // Keep currentLookTarget updated for smooth transitions
      this.tmpVecA.set(0, 0, -10).applyQuaternion(this.camera.quaternion);
      this.currentLookTarget.copy(this.camera.position).add(this.tmpVecA);
    } else {
      // Third-person trailing camera with collision pull-in & elevation-aware ground clearance
      const pivot = this.tmpVecA.set(
        this.playerPosition.x,
        this.smoothedGroundY + 1.55,
        this.playerPosition.z,
      );

      const cosP = Math.cos(this.pitch);
      const offsetX = Math.sin(this.yaw) * cosP * this.thirdPersonDist;
      const offsetY = -Math.sin(this.pitch) * this.thirdPersonDist + 0.55;
      const offsetZ = Math.cos(this.yaw) * cosP * this.thirdPersonDist;

      const camX = pivot.x + offsetX;
      const camZ = pivot.z + offsetZ;
      const camGroundY = this.collision.getGroundHeight(camX, camZ);
      const idealCamPos = this.tmpVecB.set(
        camX,
        Math.max(this.smoothedGroundY + 0.55, camGroundY + 0.55, pivot.y + offsetY),
        camZ,
      );

      const rayT = this.collision.castCameraRay(pivot, idealCamPos, 0.25);
      const targetCamPos = pivot.clone().lerp(idealCamPos, rayT);

      this.camera.position.lerp(targetCamPos, Math.min(1, dt * 15));
      this.currentLookTarget.copy(pivot);
      this.camera.lookAt(pivot);
    }
  }

  private updateDroneMode(dt: number): void {
    const blocked = this.callbacks.isInputBlocked();

    if (blocked) {
      this.droneScrollVel = 0;
      this.scrollYawVel = 0;
      this.clearMoveControls();
    } else {
      if (Math.abs(this.scrollYawVel) > 0.005) {
        this.yaw += this.scrollYawVel * dt;
        this.scrollYawVel *= Math.exp(-SCROLL_YAW_DECAY * dt);
      } else {
        this.scrollYawVel = 0;
      }

      if (this.keys.has('ArrowLeft') || this.moveControls.turnLeft) {
        this.yaw += ARROW_TURN_SPEED * dt;
      }
      if (this.keys.has('ArrowRight') || this.moveControls.turnRight) {
        this.yaw -= ARROW_TURN_SPEED * dt;
      }
    }

    this.tmpEuler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this.tmpEuler);

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0);

    const move = this.tmpVecA.set(0, 0, 0);
    let hasManualDroneMove = false;
    if (!blocked) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.moveControls.forward) {
        move.add(forward);
        hasManualDroneMove = true;
      }
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.moveControls.backward) {
        move.sub(forward);
        hasManualDroneMove = true;
      }
      if (this.keys.has('KeyD')) {
        move.add(right);
        hasManualDroneMove = true;
      }
      if (this.keys.has('KeyA')) {
        move.sub(right);
        hasManualDroneMove = true;
      }
      if (this.keys.has('Space') || this.keys.has('KeyE')) {
        move.add(up);
        hasManualDroneMove = true;
      }
      if (this.keys.has('KeyQ') || this.keys.has('KeyC')) {
        move.sub(up);
        hasManualDroneMove = true;
      }
    }

    const boost = !blocked && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'));
    const speed = boost ? DRONE_BOOST_SPEED : DRONE_SPEED;
    if (hasManualDroneMove) {
      this.droneScrollVel = 0;
      if (move.lengthSq() > 0.001) {
        move.normalize().multiplyScalar(speed);
      }
    } else if (!blocked && Math.abs(this.droneScrollVel) > 0.06) {
      // Smooth scroll-to-glide along the 3D view ray
      move.copy(forward).multiplyScalar(this.droneScrollVel);
      this.droneScrollVel *= Math.exp(-DRONE_SCROLL_DECAY * dt);
      if (Math.abs(this.droneScrollVel) < 0.06) {
        this.droneScrollVel = 0;
      }
    }

    this.velocity.lerp(move, Math.min(1, dt * (hasManualDroneMove ? 7.5 : 12)));
    const nextPos = this.dronePosition.clone().addScaledVector(this.velocity, dt);
    this.dronePosition.copy(this.collision.resolveDroneMove(nextPos));
    this.camera.position.copy(this.dronePosition);

    const lookDir = new THREE.Vector3(0, 0, -14).applyQuaternion(this.camera.quaternion);
    this.currentLookTarget.copy(this.camera.position).add(lookDir);
    this.avatar.update(dt, 0, false);
  }

  private updateSeatedMode(dt: number): void {
    if (!this.activeSeat) {
      this.setMode(this.previousWalkMode);
      return;
    }

    const blocked = this.callbacks.isInputBlocked();
    // Stand up smoothly if user presses movement keys, arrows, move pad, or Space
    if (
      !blocked &&
      (this.keys.has('KeyW') ||
        this.keys.has('KeyS') ||
        this.keys.has('KeyA') ||
        this.keys.has('KeyD') ||
        this.keys.has('ArrowUp') ||
        this.keys.has('ArrowDown') ||
        this.keys.has('ArrowLeft') ||
        this.keys.has('ArrowRight') ||
        this.keys.has('Space') ||
        this.moveControls.forward ||
        this.moveControls.backward)
    ) {
      this.standUp();
      return;
    }

    this.seatLerp = Math.min(1, this.seatLerp + dt * 4.5);
    const seatEyeY = (this.activeSeat.seatHeight ?? 0.48) + 0.82;
    const seatPos = this.tmpVecA.set(
      this.activeSeat.position[0],
      this.activeSeat.position[1] + seatEyeY,
      this.activeSeat.position[2],
    );

    // Clamp seated look within natural comfortable neck/torso swivel (±1.25 rad)
    let yawDelta = this.yaw - this.seatBaseYaw;
    while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
    while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
    yawDelta = THREE.MathUtils.clamp(yawDelta, -1.25, 1.25);
    this.yaw = this.seatBaseYaw + yawDelta;

    // Slight elevated seated over-shoulder view so visitor sees the cozy spot & scenery
    const offsetBack = new THREE.Vector3(
      Math.sin(this.yaw) * 1.15,
      0.24,
      Math.cos(this.yaw) * 1.15,
    );
    const desiredCam = seatPos.clone().add(offsetBack);
    this.camera.position.lerp(desiredCam, Math.min(1, dt * 8));

    this.tmpEuler.set(this.pitch, this.yaw, 0, 'YXZ');
    const lookDir = new THREE.Vector3(0, 0, -8).applyEuler(this.tmpEuler);
    this.currentLookTarget.copy(seatPos).add(lookDir);
    this.camera.lookAt(this.currentLookTarget);
    this.avatar.update(dt, 0, true);
  }

  private updateGuidedTour(dt: number): void {
    const stop = GUIDED_TOUR_STOPS[this.tourStopIndex];
    if (!stop) {
      this.callbacks.onGuidedTourComplete();
      this.setMode(this.previousWalkMode);
      return;
    }

    if (!this.tourPaused) {
      this.tourStopElapsed += dt;
    }

    const glideDuration = Math.min(3.0, stop.durationSec * 0.42);
    const t = smoothstep(Math.min(1, this.tourStopElapsed / glideDuration));

    const targetPos = this.tmpVecA.set(...stop.cameraPosition);
    const targetLook = this.tmpVecB.set(...stop.lookAt);

    // Gentle subtle cinema drift once arrived at a stop
    const driftPhase = Math.max(0, this.tourStopElapsed - glideDuration) * 0.35;
    const driftX = Math.sin(driftPhase) * 0.85;
    const driftY = Math.cos(driftPhase * 0.7) * 0.22;

    this.camera.position.lerpVectors(this.tourFromPos, targetPos, t);
    this.camera.position.x += driftX * t;
    this.camera.position.y += driftY * t;

    this.currentLookTarget.lerpVectors(this.tourFromLook, targetLook, t);
    this.camera.lookAt(this.currentLookTarget);
    this.avatar.update(dt, 0, false);

    if (!this.tourPaused && this.tourStopElapsed >= stop.durationSec) {
      if (this.tourStopIndex + 1 < GUIDED_TOUR_STOPS.length) {
        this.jumpGuidedTourStop(this.tourStopIndex + 1);
      } else {
        // Tour completed -> settle visitor cleanly at entrance
        const entrance = LOCATIONS.entrance;
        this.teleportTo(entrance.position, entrance.lookAt, this.previousWalkMode, false);
        this.callbacks.onGuidedTourComplete();
      }
    }
  }

  private applyPlayerCameraImmediate(): void {
    this.smoothedGroundY = this.playerPosition.y;
    if (this.mode === 'first-person') {
      this.camera.position.set(
        this.playerPosition.x,
        this.playerPosition.y + EYE_HEIGHT,
        this.playerPosition.z,
      );
      this.tmpEuler.set(this.pitch, this.yaw, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(this.tmpEuler);
    } else if (this.mode === 'third-person') {
      const pivot = new THREE.Vector3(
        this.playerPosition.x,
        this.playerPosition.y + 1.55,
        this.playerPosition.z,
      );
      const cosP = Math.cos(this.pitch);
      const camX = pivot.x + Math.sin(this.yaw) * cosP * this.thirdPersonDist;
      const camZ = pivot.z + Math.cos(this.yaw) * cosP * this.thirdPersonDist;
      const camGroundY = this.collision.getGroundHeight(camX, camZ);
      this.camera.position.set(
        camX,
        Math.max(
          this.playerPosition.y + 0.55,
          camGroundY + 0.55,
          pivot.y - Math.sin(this.pitch) * this.thirdPersonDist + 0.55,
        ),
        camZ,
      );
      this.camera.lookAt(pivot);
    }
  }

  // ============================================================================
  // DOM INPUT HANDLERS
  // ============================================================================

  private onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    this.keys.add(e.code);

    if (this.mode === 'cinematic') {
      if (
        e.code === 'Space' ||
        e.code === 'Escape' ||
        e.code === 'KeyW' ||
        e.code === 'KeyS' ||
        e.code === 'KeyA' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        if (e.code.startsWith('Arrow') || e.code === 'Space') {
          e.preventDefault();
        }
        this.skipCinematic();
      }
      return;
    }

    if (this.callbacks.isInputBlocked()) return;

    // Prevent browser page scroll or focused HUD button re-triggering on arrow/space navigation
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
      this.blurFocusedButton();
    } else if (
      e.code === 'KeyW' ||
      e.code === 'KeyA' ||
      e.code === 'KeyS' ||
      e.code === 'KeyD'
    ) {
      this.blurFocusedButton();
    } else if (e.code === 'Space' && (this.mode === 'drone' || this.mode === 'seated')) {
      e.preventDefault();
      this.blurFocusedButton();
    }

    if (e.code === 'KeyE' && this.mode !== 'drone') {
      this.callbacks.onInteractKey();
    } else if (e.code === 'Digit1') {
      this.setMode('first-person');
    } else if (e.code === 'Digit2') {
      this.setMode('third-person');
    } else if (e.code === 'Digit3') {
      this.setMode('drone');
    } else if (e.code === 'Digit4') {
      this.setMode('orbit');
    } else if (e.code === 'KeyL') {
      if (document.pointerLockElement === this.domElement) {
        document.exitPointerLock();
      } else {
        this.requestPointerLock();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.clearMoveControls();
    this.isDragging = false;
    this.scrollForwardVel = 0;
    this.scrollYawVel = 0;
    this.droneScrollVel = 0;
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    if (this.dragResetTimer !== null) {
      window.clearTimeout(this.dragResetTimer);
      this.dragResetTimer = null;
    }
    this.dragDistance = 0;

    if (this.callbacks.isInputBlocked()) return;
    if (this.mode === 'orbit' || this.mode === 'cinematic' || this.mode === 'guided-tour') return;
    this.blurFocusedButton();
    this.isDragging = true;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.lastPointerPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.callbacks.isInputBlocked()) return;
    if (this.mode === 'orbit' || this.mode === 'cinematic' || this.mode === 'guided-tour') return;

    if (this.pointerLocked) {
      const sensitivity = 0.0022;
      this.yaw -= e.movementX * sensitivity;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - e.movementY * sensitivity,
        -1.38,
        1.38,
      );
      return;
    }

    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointerPos.x;
    const dy = e.clientY - this.lastPointerPos.y;
    this.lastPointerPos = { x: e.clientX, y: e.clientY };
    this.dragDistance += Math.hypot(dx, dy);

    if (this.dragDistance >= DRAG_CLICK_THRESHOLD_PX) {
      this.cancelWalkTarget();
      this.domElement.style.cursor = 'grabbing';
    }

    const sensitivity = 0.0038;
    this.yaw -= dx * sensitivity;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch - dy * sensitivity,
      this.mode === 'third-person' ? -0.95 : -1.36,
      this.mode === 'third-person' ? 0.65 : 1.36,
    );
  };

  private onPointerUp = (): void => {
    const wasDragging = this.isDragging;
    this.isDragging = false;
    void this.pointerDownPos;
    if (wasDragging) {
      this.domElement.style.cursor = 'grab';
      // Keep dragDistance readable by the synchronous click event, then reset cleanly
      this.dragResetTimer = window.setTimeout(() => {
        this.dragResetTimer = null;
        if (!this.isDragging) {
          this.dragDistance = 0;
        }
      }, 0);
    }
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.callbacks.isInputBlocked()) return;

    // Never hijack scrolling inside HUD popovers, modals, or scrollable interactive UI
    const target = e.target as HTMLElement | null;
    if (
      target &&
      target !== this.domElement &&
      Boolean(target.closest('.pointer-events-auto, [data-hud-interactive="true"], [role="dialog"]'))
    ) {
      return;
    }
    if (e.isTrusted && (e.clientX !== 0 || e.clientY !== 0)) {
      const elAtPoint = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      if (
        elAtPoint &&
        elAtPoint !== this.domElement &&
        Boolean(elAtPoint.closest('.pointer-events-auto, [data-hud-interactive="true"], [role="dialog"]'))
      ) {
        return;
      }
    }

    // Orbit mode uses Three.js OrbitControls wheel zoom natively
    if (this.mode === 'orbit' || this.mode === 'guided-tour' || this.mode === 'cinematic') {
      return;
    }

    // Normalize line/page wheel modes to pixel units
    const scale = e.deltaMode === 1 ? 28 : e.deltaMode === 2 ? 320 : 1;
    const dx = e.deltaX * scale;
    const dy = e.deltaY * scale;

    // Optional trackpad pinch (ctrlKey) adjusts 3rd-person follow distance without interfering with walk
    if (this.mode === 'third-person' && e.ctrlKey) {
      e.preventDefault();
      this.thirdPersonDist = THREE.MathUtils.clamp(
        this.thirdPersonDist + dy * 0.012,
        2.5,
        8.5,
      );
      return;
    }

    // Seated mode: scrolling forward smoothly stands up and begins walking so visitor never feels stuck
    if (this.mode === 'seated') {
      if (Math.abs(dy) > 4) {
        e.preventDefault();
        this.standUp();
        if (dy < 0) {
          this.applyWalkScrollImpulse(-dy, 0);
        }
      }
      return;
    }

    // First-person, Third-person, and Drone modes: prevent browser bounce / back-swipe and walk smoothly
    e.preventDefault();
    // Scrolling up (deltaY < 0) walks forward (+); scrolling down (deltaY > 0) walks backward (-)
    this.applyWalkScrollImpulse(-dy, dx);
  };

  private onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.domElement;
    this.callbacks.onPointerLockChange(this.pointerLocked);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.domElement.addEventListener('wheel', this.onWheel, { passive: false });
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  public dispose(): void {
    if (this.dragResetTimer !== null) {
      window.clearTimeout(this.dragResetTimer);
      this.dragResetTimer = null;
    }
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.domElement.removeEventListener('wheel', this.onWheel);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.orbitControls.dispose();
  }
}
