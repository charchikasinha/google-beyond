import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  AABBCollider,
  ActivityMode,
  CameraMode,
  GraphicsQuality,
  Hotspot,
  Interactable,
  InteractableSummary,
  LocationId,
  ModalExperienceType,
  MoveControlDirection,
  SceneModuleContext,
  SceneModuleResult,
  SeatSpot,
  TimeOfDay,
  Vec3Tuple,
  WorldControllerHandle,
  WorldDebugAPI,
  WorldDebugStats,
  WorldFrameState,
} from '../types/world';
import { useWorldStore } from '../state/useWorldStore';
import {
  CAMPUS_BOUNDS,
  INTERIOR_FLOOR_Y,
  LOCATION_ORDER,
  PINWHEEL_ANCHORS,
  STAIR_RAMPS,
  STRUCTURAL_COLUMNS,
  TERRACE_Y,
  buildArchitecturalWallColliders,
  getZoneAtPosition,
} from '../scene/siteLayout';
import { createProceduralTextureLibrary } from './proceduralTextures';
import { CollisionSystem } from './collision';
import { VisitorAvatar } from './avatarBuilder';
import { ProceduralAudioEngine } from './audioEngine';
import { CameraController } from './cameraController';

// Wave 2 scene module entry points
import { buildArchitectureModule } from '../scene/architecture';
import { buildInteriorsModule } from '../scene/interiors';
import { buildPlazaModule } from '../scene/plaza';
import { buildAtmosphereModule } from '../scene/atmosphere';
import { buildLifeModule } from '../scene/life';

function toSummary(item: Interactable): InteractableSummary {
  const defaultPrompts: Record<Interactable['kind'], string> = {
    product: `Inspect ${item.label}`,
    art: `Explore ${item.label}`,
    'cafe-counter': 'Order at Café @ Mountain View',
    'huddle-board': 'View Community Events',
    'popup-booth': `Browse ${item.label}`,
    hotspot: `Learn about ${item.label}`,
    seat: `Sit at ${item.label}`,
    'easter-egg': `Inspect ${item.label}`,
    'history-wall': 'Explore Google History Timeline',
    'doodle-gallery': 'Browse Iconic Google Doodles',
    gbike: 'Inspect Campus GBike',
    'info-kiosk': 'Visitor Information & Map',
  };
  return {
    id: item.id,
    kind: item.kind,
    label: item.label,
    subtitle: item.subtitle,
    promptText: item.promptText ?? defaultPrompts[item.kind],
    zone: item.zone,
    position: item.position,
    modalType: item.modalType,
    payloadId: item.payloadId,
    seatId: item.seatId,
  };
}

export class WorldApp implements WorldControllerHandle {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private defaultEnvRT: THREE.WebGLRenderTarget | null = null;

  private readonly textures = createProceduralTextureLibrary();
  private readonly collision = new CollisionSystem();
  private readonly avatar: VisitorAvatar;
  private readonly audio: ProceduralAudioEngine;
  private readonly cameraController: CameraController;

  private readonly modules: SceneModuleResult[] = [];
  private readonly interactables = new Map<string, Interactable>();
  private readonly seats = new Map<string, SeatSpot>();
  private readonly hotspots = new Map<string, Hotspot>();
  private readonly meshToInteractable = new WeakMap<THREE.Object3D, Interactable>();

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2(0, 0);
  private readonly centerNdc = new THREE.Vector2(0, 0);
  private readonly tmpGroundHit = new THREE.Vector3();
  private pointerInsideCanvas = false;
  private hoveredId: string | null = null;
  private groundHoverActive = false;
  private highlightRing: THREE.Mesh;
  private groundTargetGroup: THREE.Group;
  private groundOuterRing: THREE.Mesh;
  private groundHaloRing: THREE.Mesh;
  private groundInnerDot: THREE.Mesh;
  private walkDestGroup: THREE.Group;
  private walkDestRing: THREE.Mesh;
  private walkDestPulseRing: THREE.Mesh;
  private walkDestDot: THREE.Mesh;

  private rafId: number | null = null;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private telemetryAccum = 0;
  private raycastAccum = 0;
  private shadowAccum = 0;
  private shadowBoostTimer = 0;
  private fpsFrames = 0;
  private fpsAccum = 0;
  private currentFps = 60;
  private lastReportedFps = -1;
  private lastTelemetryX = NaN;
  private lastTelemetryY = NaN;
  private lastTelemetryZ = NaN;
  private lastTelemetryYaw = NaN;
  private lastZone: LocationId = 'entrance';
  private readonly raycastTargets: THREE.Object3D[] = [];
  private ready = false;
  private pausedForVisibility = false;
  private pausedForModal = false;
  private disposed = false;

  private readonly runtimeErrors: string[] = [];
  private unsubscribeStore: (() => void) | null = null;

  constructor(
    container: HTMLElement,
    onLoadProgress?: (progress: number, label: string) => void,
  ) {
    this.container = container;
    const store = useWorldStore.getState();

    // 1. WebGLRenderer setup with ACESFilmic & hardware-accelerated PCFShadowMap
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = store.graphicsQuality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.applyGraphicsQuality(store.graphicsQuality);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.outline = 'none';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // 2. Scene & PMREM reflections
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#c8dff2');
    this.scene.fog = new THREE.FogExp2('#d5e6f5', 0.0042);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    this.defaultEnvRT = this.pmremGenerator.fromScene(roomEnv, 0.04);
    this.scene.environment = this.defaultEnvRT.texture;
    roomEnv.dispose();

    // 3. Camera
    this.camera = new THREE.PerspectiveCamera(56, w / h, 0.12, 420);

    // 4. Avatar & Audio
    this.avatar = new VisitorAvatar(store.avatarConfig);
    this.scene.add(this.avatar.root);

    this.audio = new ProceduralAudioEngine(store.audio);

    // 5. CameraController
    this.cameraController = new CameraController(
      this.camera,
      this.renderer.domElement,
      this.collision,
      this.avatar,
      {
        onModeChange: (mode) => {
          if (useWorldStore.getState().cameraMode !== mode) {
            useWorldStore.getState().setCameraMode(mode);
          }
        },
        onCinematicComplete: () => {
          useWorldStore.getState().setCinematicDone(true);
        },
        onPointerLockChange: (locked) => {
          useWorldStore.getState().setPointerLocked(locked);
        },
        onFootstep: (surface, sprinting) => {
          this.audio.playFootstep(surface, sprinting);
        },
        onGuidedTourStopChange: (idx) => {
          useWorldStore.getState().setGuidedTourStopIndex(idx);
        },
        onGuidedTourComplete: () => {
          useWorldStore.getState().stopGuidedTour();
        },
        onStandUp: () => {
          useWorldStore.getState().setActiveSeatId(null);
        },
        onInteractKey: () => {
          if (this.hoveredId) {
            this.triggerInteractable(this.hoveredId);
          }
        },
        isInputBlocked: () => Boolean(useWorldStore.getState().activeModal),
      },
    );

    // 6. Subtle glowing hover indicator ring (Interactables)
    const ringGeo = new THREE.RingGeometry(0.45, 0.58, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#4285F4',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.highlightRing = new THREE.Mesh(ringGeo, ringMat);
    this.highlightRing.visible = false;
    this.highlightRing.renderOrder = 10;
    this.scene.add(this.highlightRing);

    // 6b. Street-View / Matterport style Google-blue glowing ground hover ring
    this.groundTargetGroup = new THREE.Group();
    this.groundTargetGroup.visible = false;

    const gOuterGeo = new THREE.RingGeometry(0.32, 0.4, 48);
    gOuterGeo.rotateX(-Math.PI / 2);
    const gOuterMat = new THREE.MeshBasicMaterial({
      color: '#4285F4',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.groundOuterRing = new THREE.Mesh(gOuterGeo, gOuterMat);
    this.groundOuterRing.renderOrder = 9;

    const gHaloGeo = new THREE.RingGeometry(0.4, 0.54, 48);
    gHaloGeo.rotateX(-Math.PI / 2);
    const gHaloMat = new THREE.MeshBasicMaterial({
      color: '#8ab4f8',
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.groundHaloRing = new THREE.Mesh(gHaloGeo, gHaloMat);
    this.groundHaloRing.renderOrder = 8;

    const gDotGeo = new THREE.CircleGeometry(0.085, 24);
    gDotGeo.rotateX(-Math.PI / 2);
    const gDotMat = new THREE.MeshBasicMaterial({
      color: '#4285F4',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.groundInnerDot = new THREE.Mesh(gDotGeo, gDotMat);
    this.groundInnerDot.renderOrder = 10;

    this.groundTargetGroup.add(this.groundHaloRing, this.groundOuterRing, this.groundInnerDot);
    this.scene.add(this.groundTargetGroup);

    // 6c. Active click-to-walk destination beacon & ripple ring
    this.walkDestGroup = new THREE.Group();
    this.walkDestGroup.visible = false;

    const dRingGeo = new THREE.RingGeometry(0.28, 0.36, 48);
    dRingGeo.rotateX(-Math.PI / 2);
    const dRingMat = new THREE.MeshBasicMaterial({
      color: '#1a73e8',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.walkDestRing = new THREE.Mesh(dRingGeo, dRingMat);
    this.walkDestRing.renderOrder = 9;

    const dPulseGeo = new THREE.RingGeometry(0.34, 0.42, 48);
    dPulseGeo.rotateX(-Math.PI / 2);
    const dPulseMat = new THREE.MeshBasicMaterial({
      color: '#4285F4',
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.walkDestPulseRing = new THREE.Mesh(dPulseGeo, dPulseMat);
    this.walkDestPulseRing.renderOrder = 8;

    const dDotGeo = new THREE.CircleGeometry(0.09, 24);
    dDotGeo.rotateX(-Math.PI / 2);
    const dDotMat = new THREE.MeshBasicMaterial({
      color: '#8ab4f8',
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.walkDestDot = new THREE.Mesh(dDotGeo, dDotMat);
    this.walkDestDot.renderOrder = 10;

    this.walkDestGroup.add(this.walkDestPulseRing, this.walkDestRing, this.walkDestDot);
    this.scene.add(this.walkDestGroup);

    // 7. Register baseline structural colliders from siteLayout.ts
    this.collision.addColliders(buildArchitecturalWallColliders());
    for (const col of STRUCTURAL_COLUMNS) {
      this.collision.addCollider({
        type: 'cylinder',
        id: col.id,
        x: col.x,
        z: col.z,
        radius: col.radius,
        minY: 0,
        maxY: 15,
        tag: 'structural-column',
      });
    }
    for (const pw of PINWHEEL_ANCHORS) {
      this.collision.addCollider({
        type: 'cylinder',
        id: pw.id,
        x: pw.position[0],
        z: pw.position[2],
        radius: pw.poleRadius,
        minY: pw.position[1],
        maxY: pw.position[1] + pw.poleHeight,
        tag: 'pinwheel-pole',
      });
    }

    // 8. Bind events, store subscription, and window.__GVE__ debug API
    this.bindEvents();
    this.bindStore();
    this.installDebugAPI();

    // 9. Progressively mount Wave 2 SceneModules across frames so the browser never hangs on load
    void this.mountSceneModulesAsync(onLoadProgress);
  }

  private yieldFrame(): Promise<void> {
    return new Promise((resolve) => {
      requestAnimationFrame(() => resolve());
    });
  }

  private async mountSceneModulesAsync(
    onLoadProgress?: (progress: number, label: string) => void,
  ): Promise<void> {
    const ctx: SceneModuleContext = {
      scene: this.scene,
      renderer: this.renderer,
      textures: this.textures,
      getTimeOfDay: () => useWorldStore.getState().timeOfDay,
      getActivityMode: () => useWorldStore.getState().activityMode,
      getGraphicsQuality: () => useWorldStore.getState().graphicsQuality,
      getDiscoveryMode: () => useWorldStore.getState().discoveryMode,
    };

    const stages: Array<{
      label: string;
      progress: number;
      build: (c: SceneModuleContext) => SceneModuleResult;
    }> = [
      { label: 'Setting up Mountain View sky & lighting…', progress: 0.16, build: buildAtmosphereModule },
      { label: 'Raising the Dragonscale Solar Canopy…', progress: 0.36, build: buildArchitectureModule },
      { label: 'Furnishing Google Store, Café & The Huddle…', progress: 0.58, build: buildInteriorsModule },
      { label: 'Sculpting Public Art & Native Plaza…', progress: 0.78, build: buildPlazaModule },
      { label: 'Bringing campus visitors & GBikes online…', progress: 0.9, build: buildLifeModule },
    ];

    for (const stage of stages) {
      if (this.disposed) return;
      onLoadProgress?.(stage.progress, stage.label);
      await this.yieldFrame();
      if (this.disposed) return;

      try {
        const mod = stage.build(ctx);
        this.modules.push(mod);
        this.scene.add(mod.group);

        if (mod.colliders?.length) {
          this.collision.addColliders(mod.colliders);
        }
        if (mod.seats?.length) {
          for (const seat of mod.seats) {
            this.seats.set(seat.id, seat);
          }
        }
        if (mod.hotspots?.length) {
          for (const hs of mod.hotspots) {
            this.hotspots.set(hs.id, hs);
          }
        }
        if (mod.interactables?.length) {
          for (const item of mod.interactables) {
            this.registerInteractable(item);
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        this.runtimeErrors.push(`Module build error: ${message}`);
        console.error('[WorldApp] Scene module failed to mount:', err);
      }
    }

    if (this.disposed) return;

    // Apply initial store state across all mounted modules
    const state = useWorldStore.getState();
    this.notifyTimeOfDay(state.timeOfDay);
    this.notifyActivityMode(state.activityMode);
    this.notifyGraphicsQuality(state.graphicsQuality);
    this.notifyDiscoveryMode(state.discoveryMode);

    onLoadProgress?.(0.96, 'Warming up graphics shaders…');
    await this.yieldFrame();
    if (this.disposed) return;

    // Warm first frame + initial shadow map before fading out loading screen
    this.renderer.shadowMap.needsUpdate = true;
    this.cameraController.update(0.016);
    this.renderer.render(this.scene, this.camera);

    this.ready = true;
    this.pausedForVisibility = document.hidden;
    this.pausedForModal = Boolean(useWorldStore.getState().activeModal);
    onLoadProgress?.(1, 'Ready');

    this.clock.start();
    this.startLoop();
  }

  private startLoop(): void {
    if (this.disposed || !this.ready || this.pausedForVisibility || this.pausedForModal) return;
    if (this.rafId !== null) return;
    this.clock.getDelta();
    this.rafId = requestAnimationFrame(this.animate);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private registerInteractable(item: Interactable): void {
    this.interactables.set(item.id, item);
    item.mesh.traverse((child) => {
      this.meshToInteractable.set(child, item);
    });
  }

  // ============================================================================
  // PUBLIC CONTROLLER HANDLE METHODS
  // ============================================================================

  public teleportToLocation(locationId: LocationId, instant = false): boolean {
    const ok = this.cameraController.teleportToLocation(locationId, instant);
    if (ok) {
      useWorldStore.getState().setCinematicDone(true);
      this.audio.playUiChime('click');
    }
    return ok;
  }

  public teleportTo(
    position: Vec3Tuple,
    lookAt: Vec3Tuple,
    targetMode?: CameraMode,
    instant = false,
  ): void {
    this.cameraController.teleportTo(position, lookAt, targetMode, instant);
    useWorldStore.getState().setCinematicDone(true);
  }

  public walkTo(x: number, z: number): boolean {
    const ok = this.cameraController.walkTo(x, z);
    if (ok) {
      useWorldStore.getState().setCinematicDone(true);
    }
    return ok;
  }

  public scrollWalk(delta: number, deltaX = 0): void {
    this.cameraController.scrollWalk(delta, deltaX);
    if (delta !== 0 || deltaX !== 0) {
      useWorldStore.getState().setCinematicDone(true);
    }
  }

  public setMoveControl(direction: MoveControlDirection, active: boolean): void {
    this.cameraController.setMoveControl(direction, active);
    if (active) {
      useWorldStore.getState().setCinematicDone(true);
    }
  }

  public clearMoveControls(): void {
    this.cameraController.clearMoveControls();
  }

  public sitAt(seatId: string): boolean {
    const seat = this.seats.get(seatId);
    if (!seat) return false;
    this.cameraController.sitAt(seat);
    useWorldStore.getState().setActiveSeatId(seatId);
    this.audio.playUiChime('click');
    return true;
  }

  public standUp(): void {
    this.cameraController.standUp();
    useWorldStore.getState().setActiveSeatId(null);
  }

  public capturePhoto(): string {
    const prevRingVis = this.highlightRing.visible;
    const prevGroundVis = this.groundTargetGroup.visible;
    const prevDestVis = this.walkDestGroup.visible;
    this.highlightRing.visible = false;
    this.groundTargetGroup.visible = false;
    this.walkDestGroup.visible = false;
    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');
    this.highlightRing.visible = prevRingVis;
    this.groundTargetGroup.visible = prevGroundVis;
    this.walkDestGroup.visible = prevDestVis;
    this.audio.playUiChime('click');
    return dataUrl;
  }

  public skipCinematic(): void {
    this.cameraController.skipCinematic();
  }

  public unlockAudio(): void {
    if (!this.audio.isUnlocked()) {
      const ok = this.audio.unlock();
      if (ok) {
        useWorldStore.getState().setAudioUnlocked(true);
      }
    }
  }

  public playUiChime(kind: 'click' | 'open' | 'discover' | 'order' = 'click'): void {
    this.audio.playUiChime(kind);
  }

  public getPlayerPose(): { position: Vec3Tuple; yaw: number; cameraPosition: Vec3Tuple } {
    const pp = this.cameraController.playerPosition;
    const cp = this.camera.position;
    return {
      position: [pp.x, pp.y, pp.z],
      yaw: this.cameraController.playerYaw,
      cameraPosition: [cp.x, cp.y, cp.z],
    };
  }

  public triggerInteractable(id: string): boolean {
    const item = this.interactables.get(id);
    if (!item) return false;

    const store = useWorldStore.getState();
    store.setSelectedInteractable(toSummary(item));

    if (item.onInteract) {
      item.onInteract();
    }

    if (item.kind === 'seat' && item.seatId) {
      return this.sitAt(item.seatId);
    }

    if (item.kind === 'easter-egg') {
      store.collectEasterEgg(item.payloadId ?? item.id, item.label);
      this.audio.playUiChime('discover');
      if (item.modalType) {
        store.openModal(item.modalType, item.payloadId ?? item.id);
      }
      return true;
    }

    if (item.kind === 'hotspot') {
      store.markHotspotDiscovered(item.payloadId ?? item.id, item.label);
      this.audio.playUiChime('discover');
      store.openModal(item.modalType ?? 'architecture-hotspot', item.payloadId ?? item.id);
      return true;
    }

    if (item.kind === 'art') {
      store.markArtInspected(item.payloadId ?? item.id);
      this.audio.playUiChime('open');
      store.openModal(item.modalType ?? 'art-detail', item.payloadId ?? item.id);
      return true;
    }

    if (item.modalType) {
      this.audio.playUiChime('open');
      store.openModal(item.modalType, item.payloadId ?? item.id);
      return true;
    }

    this.audio.playUiChime('click');
    return true;
  }

  // ============================================================================
  // RENDER LOOP & RAYCASTING
  // ============================================================================

  private animate = (): void => {
    this.rafId = null;
    if (this.disposed || this.pausedForVisibility || this.pausedForModal) return;
    this.rafId = requestAnimationFrame(this.animate);

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    // 1. Update camera & avatar
    this.cameraController.update(dt);

    // 2. Resolve current zone
    const state = useWorldStore.getState();
    const pos =
      state.cameraMode === 'drone' || state.cameraMode === 'orbit' || state.cameraMode === 'guided-tour'
        ? this.camera.position
        : this.cameraController.playerPosition;
    const zone = getZoneAtPosition(pos.x, pos.y, pos.z);

    // 3. Update all Wave 2 scene modules
    const frameState: WorldFrameState = {
      playerPosition: this.cameraController.playerPosition,
      cameraPosition: this.camera.position,
      cameraMode: this.cameraController.getMode(),
      timeOfDay: state.timeOfDay,
      activityMode: state.activityMode,
      graphicsQuality: state.graphicsQuality,
      discoveryMode: state.discoveryMode,
      currentZone: zone,
    };

    for (let i = 0; i < this.modules.length; i++) {
      this.modules[i].update?.(dt, this.elapsed, frameState);
    }

    // 4. Update procedural spatial audio
    this.audio.update(
      dt,
      [this.camera.position.x, this.camera.position.y, this.camera.position.z],
      state.timeOfDay,
      state.activityMode,
    );

    // 5. Throttled raycast hover check (~12 Hz)
    this.raycastAccum += dt;
    if (this.raycastAccum >= 0.082) {
      this.raycastAccum = 0;
      this.updateHoverRaycast();
    }

    // Gentle hover ring animation
    if (this.highlightRing.visible) {
      const s = 1 + Math.sin(this.elapsed * 5.0) * 0.07;
      this.highlightRing.scale.set(s, s, s);
    }

    // Smooth walkable ground hover target ring & active destination beacon
    this.updateGroundTargetVisuals(dt, state);

    // 6. Throttled store telemetry (~6 Hz, dirty-checked so standing still triggers 0 React updates)
    this.telemetryAccum += dt;
    if (this.telemetryAccum >= 0.16) {
      this.telemetryAccum = 0;
      const pp = this.cameraController.playerPosition;
      const rx = Number(pp.x.toFixed(2));
      const ry = Number(pp.y.toFixed(2));
      const rz = Number(pp.z.toFixed(2));
      const ryaw = Number(this.cameraController.playerYaw.toFixed(3));
      if (
        rx !== this.lastTelemetryX ||
        ry !== this.lastTelemetryY ||
        rz !== this.lastTelemetryZ ||
        ryaw !== this.lastTelemetryYaw ||
        zone !== this.lastZone
      ) {
        this.lastTelemetryX = rx;
        this.lastTelemetryY = ry;
        this.lastTelemetryZ = rz;
        this.lastTelemetryYaw = ryaw;
        this.lastZone = zone;
        state.setPlayerTelemetry([rx, ry, rz], this.cameraController.playerYaw, zone);
      }
    }

    this.fpsFrames += 1;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsFrames = 0;
      this.fpsAccum = 0;
      if (this.currentFps !== this.lastReportedFps) {
        this.lastReportedFps = this.currentFps;
        state.setFps(this.currentFps);
      }
    }

    // 7. Throttled shadow map refresh (~8 Hz steady state, ~30 Hz during sun transitions)
    if (this.renderer.shadowMap.enabled) {
      this.shadowAccum += dt;
      const interval = this.shadowBoostTimer > 0 ? 0.033 : 0.125;
      if (this.shadowBoostTimer > 0) {
        this.shadowBoostTimer = Math.max(0, this.shadowBoostTimer - dt);
      }
      if (this.shadowAccum >= interval) {
        this.shadowAccum = 0;
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    // 8. Render frame
    this.renderer.render(this.scene, this.camera);
  };

  private updateGroundTargetVisuals(
    dt: number,
    state: ReturnType<typeof useWorldStore.getState>,
  ): void {
    const mode = this.cameraController.getMode();
    const isWalkMode = mode === 'first-person' || mode === 'third-person';
    const isDragging = this.cameraController.isDraggingNow();

    // 1. Hover ground target ring (hidden when hovering an interactable/seat, dragging, or modal open)
    if (
      isWalkMode &&
      !state.activeModal &&
      !this.hoveredId &&
      this.pointerInsideCanvas &&
      !state.pointerLocked &&
      !isDragging
    ) {
      const pt = this.computeWalkableGroundPoint(this.pointerNdc);
      if (pt) {
        const targetY = pt.y + 0.028;
        if (!this.groundTargetGroup.visible) {
          this.groundTargetGroup.position.set(pt.x, targetY, pt.z);
          this.groundTargetGroup.visible = true;
        } else {
          const lerpAlpha = Math.min(1, dt * 28);
          this.groundTargetGroup.position.x = THREE.MathUtils.lerp(
            this.groundTargetGroup.position.x,
            pt.x,
            lerpAlpha,
          );
          this.groundTargetGroup.position.y = THREE.MathUtils.lerp(
            this.groundTargetGroup.position.y,
            targetY,
            lerpAlpha,
          );
          this.groundTargetGroup.position.z = THREE.MathUtils.lerp(
            this.groundTargetGroup.position.z,
            pt.z,
            lerpAlpha,
          );
        }

        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 4.4);
        const dotScale = 0.85 + pulse * 0.32;
        this.groundInnerDot.scale.set(dotScale, dotScale, dotScale);
        (this.groundInnerDot.material as THREE.MeshBasicMaterial).opacity = 0.65 + pulse * 0.3;
        const haloScale = 0.96 + pulse * 0.1;
        this.groundHaloRing.scale.set(haloScale, haloScale, haloScale);
        (this.groundHaloRing.material as THREE.MeshBasicMaterial).opacity = 0.16 + pulse * 0.14;

        this.groundHoverActive = true;
        this.renderer.domElement.style.cursor = 'pointer';
      } else {
        this.groundTargetGroup.visible = false;
        if (this.groundHoverActive) {
          this.groundHoverActive = false;
          this.renderer.domElement.style.cursor = 'grab';
        }
      }
    } else {
      this.groundTargetGroup.visible = false;
      if (this.groundHoverActive) {
        this.groundHoverActive = false;
        if (!this.hoveredId && !isDragging) {
          this.renderer.domElement.style.cursor = 'grab';
        }
      }
    }

    // 2. Active click-to-walk destination marker & expanding ripple
    const dest = this.cameraController.getWalkTarget();
    if (dest && isWalkMode && !state.activeModal) {
      this.walkDestGroup.visible = true;
      this.walkDestGroup.position.set(dest.x, dest.y + 0.032, dest.z);
      const wave = (this.elapsed * 1.35) % 1;
      const rippleScale = 0.85 + wave * 1.05;
      this.walkDestPulseRing.scale.set(rippleScale, rippleScale, rippleScale);
      (this.walkDestPulseRing.material as THREE.MeshBasicMaterial).opacity = (1 - wave) * 0.58;
      const beaconScale = 0.9 + Math.sin(this.elapsed * 6.0) * 0.14;
      this.walkDestDot.scale.set(beaconScale, beaconScale, beaconScale);
    } else {
      this.walkDestGroup.visible = false;
    }
  }

  private computeWalkableGroundPoint(ndc: THREE.Vector2): THREE.Vector3 | null {
    this.raycaster.setFromCamera(ndc, this.camera);
    const ray = this.raycaster.ray;
    const ox = ray.origin.x;
    const oy = ray.origin.y;
    const oz = ray.origin.z;
    const dx = ray.direction.x;
    const dy = ray.direction.y;
    const dz = ray.direction.z;

    // Must look downward (or gently across toward an elevated stair/terrace surface)
    if (dy >= -0.012) return null;

    let bestT = Infinity;
    let bestX = 0;
    let bestY = 0;
    let bestZ = 0;

    // 1. Exact analytic intersections with every inclined stairway & West ADA ramp plane
    for (let i = 0; i < STAIR_RAMPS.length; i++) {
      const sr = STAIR_RAMPS[i];
      const span = sr.bottomZ - sr.topZ;
      if (span <= 1e-4) continue;
      // Plane equation: y = slope * z + intercept
      const slope = (sr.lowY - sr.highY) / span;
      const intercept = sr.highY - slope * sr.topZ;
      const denom = dy - slope * dz;
      if (Math.abs(denom) < 1e-5) continue;

      const t = (slope * oz + intercept - oy) / denom;
      if (t <= 0.35 || t > 55 || t >= bestT) continue;

      const hx = ox + dx * t;
      const hz = oz + dz * t;
      if (hx >= sr.minX && hx <= sr.maxX && hz >= sr.minZ && hz <= sr.maxZ) {
        bestT = t;
        bestX = hx;
        bestZ = hz;
        bestY = this.collision.getGroundHeight(hx, hz);
      }
    }

    // 2. Elevated horizontal planes (interiors / Café Deck at 0.98m, concrete terrace at 0.96m) & lower datum (0.0m)
    const horizontalPlanes = [INTERIOR_FLOOR_Y, TERRACE_Y, 0];
    for (let p = 0; p < horizontalPlanes.length; p++) {
      const planeY = horizontalPlanes[p];
      if (oy <= planeY + 0.02) continue;
      const t = (planeY - oy) / dy;
      if (t <= 0.35 || t > 55 || t >= bestT) continue;

      const hx = ox + dx * t;
      const hz = oz + dz * t;
      const actualY = this.collision.getGroundHeight(hx, hz);
      if (Math.abs(actualY - planeY) <= 0.03) {
        bestT = t;
        bestX = hx;
        bestZ = hz;
        bestY = actualY;
      }
    }

    if (!Number.isFinite(bestT)) return null;

    const x = bestX;
    const z = bestZ;
    const groundY = bestY;

    // Must lie within CAMPUS_BOUNDS with comfortable player clearance
    const pad = this.collision.playerRadius + 0.35;
    if (
      x < CAMPUS_BOUNDS.minX + pad ||
      x > CAMPUS_BOUNDS.maxX - pad ||
      z < CAMPUS_BOUNDS.minZ + pad ||
      z > CAMPUS_BOUNDS.maxZ - pad
    ) {
      return null;
    }

    // Ignore clicks directly underfoot or excessively far toward horizon
    const pp = this.cameraController.playerPosition;
    const distFromPlayer = Math.hypot(x - pp.x, z - pp.z);
    if (distFromPlayer < 0.55 || distFromPlayer > 48) return null;

    const segDirX = x - ox;
    const segDirY = groundY + 0.05 - oy;
    const segDirZ = z - oz;
    const rayMinY = Math.min(oy, groundY);
    const rayMaxY = Math.max(oy, groundY);

    const colliders = this.collision.getAll();
    const footMargin = this.collision.playerRadius * 0.9;

    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];

      const blocksStandingFootprint =
        col.maxY > groundY + 0.18 && col.minY < groundY + 2.4;

      if (col.type === 'aabb') {
        if (
          blocksStandingFootprint &&
          x >= col.minX - footMargin &&
          x <= col.maxX + footMargin &&
          z >= col.minZ - footMargin &&
          z <= col.maxZ + footMargin
        ) {
          return null;
        }
        if (
          col.maxY - col.minY > 0.38 &&
          col.maxY > rayMinY + 0.08 &&
          col.minY < rayMaxY + 0.2 &&
          this.raySegmentHitsAABB(ray.origin, segDirX, segDirY, segDirZ, col)
        ) {
          return null;
        }
      } else if (blocksStandingFootprint) {
        const cdx = x - col.x;
        const cdz = z - col.z;
        const r = col.radius + footMargin;
        if (cdx * cdx + cdz * cdz < r * r) {
          return null;
        }
      }
    }

    return this.tmpGroundHit.set(x, groundY, z);
  }

  private raySegmentHitsAABB(
    origin: THREE.Vector3,
    dx: number,
    dy: number,
    dz: number,
    box: AABBCollider,
  ): boolean {
    let tMin = 0.01;
    let tMax = 0.985;

    if (Math.abs(dx) < 1e-6) {
      if (origin.x < box.minX || origin.x > box.maxX) return false;
    } else {
      let t1 = (box.minX - origin.x) / dx;
      let t2 = (box.maxX - origin.x) / dx;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return false;
    }

    if (Math.abs(dy) < 1e-6) {
      if (origin.y < box.minY || origin.y > box.maxY) return false;
    } else {
      let t1 = (box.minY - origin.y) / dy;
      let t2 = (box.maxY - origin.y) / dy;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return false;
    }

    if (Math.abs(dz) < 1e-6) {
      if (origin.z < box.minZ || origin.z > box.maxZ) return false;
    } else {
      let t1 = (box.minZ - origin.z) / dz;
      let t2 = (box.maxZ - origin.z) / dz;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return false;
    }

    return tMin <= tMax;
  }

  private updateHoverRaycast(): void {
    const state = useWorldStore.getState();
    if (
      state.activeModal ||
      state.cameraMode === 'cinematic' ||
      (!this.pointerInsideCanvas && !state.pointerLocked) ||
      this.interactables.size === 0
    ) {
      if (this.hoveredId !== null) {
        this.hoveredId = null;
        this.highlightRing.visible = false;
        if (!this.groundHoverActive && !this.cameraController.isDraggingNow()) {
          this.renderer.domElement.style.cursor = 'grab';
        }
        state.setHoveredInteractable(null);
      }
      return;
    }

    const targets = this.raycastTargets;
    targets.length = 0;
    const cx = this.camera.position.x;
    const cy = this.camera.position.y;
    const cz = this.camera.position.z;
    this.interactables.forEach((item) => {
      if (!item.mesh.visible) return;
      if (item.kind === 'hotspot' && !state.discoveryMode) return;
      const maxRange = item.radius ?? (item.kind === 'hotspot' ? 75 : 16);
      const cullRange = maxRange + 12;
      const dx = item.position[0] - cx;
      const dy = item.position[1] - cy;
      const dz = item.position[2] - cz;
      if (dx * dx + dy * dy + dz * dz > cullRange * cullRange) return;
      targets.push(item.mesh);
    });

    if (targets.length === 0) {
      if (this.hoveredId !== null) {
        this.hoveredId = null;
        this.highlightRing.visible = false;
        if (!this.groundHoverActive && !this.cameraController.isDraggingNow()) {
          this.renderer.domElement.style.cursor = 'grab';
        }
        state.setHoveredInteractable(null);
      }
      return;
    }

    const coords = state.pointerLocked ? this.centerNdc : this.pointerNdc;
    this.raycaster.setFromCamera(coords, this.camera);
    const hits = this.raycaster.intersectObjects(targets, true);

    let matched: Interactable | null = null;
    for (const hit of hits) {
      const candidate = this.findInteractableForObject(hit.object);
      if (!candidate) continue;
      const maxRange =
        candidate.radius ?? (candidate.kind === 'hotspot' ? 75 : 16);
      if (hit.distance <= maxRange) {
        matched = candidate;
        break;
      }
    }

    const nextId = matched?.id ?? null;
    if (nextId !== this.hoveredId) {
      this.hoveredId = nextId;
      if (matched) {
        this.groundTargetGroup.visible = false;
        this.groundHoverActive = false;
        this.renderer.domElement.style.cursor = 'pointer';
        this.highlightRing.visible = true;
        this.highlightRing.position.set(
          matched.position[0],
          Math.max(0.05, matched.position[1] + 0.04),
          matched.position[2],
        );
        state.setHoveredInteractable(toSummary(matched));
      } else {
        this.highlightRing.visible = false;
        if (!this.cameraController.isDraggingNow()) {
          this.renderer.domElement.style.cursor = this.groundHoverActive ? 'pointer' : 'grab';
        }
        state.setHoveredInteractable(null);
      }
    }
  }

  private findInteractableForObject(obj: THREE.Object3D | null): Interactable | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const found = this.meshToInteractable.get(cur);
      if (found) return found;
      cur = cur.parent;
    }
    return null;
  }

  // ============================================================================
  // MODULE STATE SYNCHRONIZATION
  // ============================================================================

  private applyGraphicsQuality(quality: GraphicsQuality): void {
    const maxDpr = quality === 'high' ? 1.5 : quality === 'medium' ? 1.25 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = quality !== 'low';
    this.renderer.shadowMap.needsUpdate = true;
  }

  private notifyTimeOfDay(time: TimeOfDay): void {
    const exposureMap: Record<TimeOfDay, number> = {
      morning: 1.08,
      afternoon: 1.1,
      'golden-hour': 1.06,
      sunset: 1.0,
      night: 0.92,
    };
    this.renderer.toneMappingExposure = exposureMap[time];
    this.shadowBoostTimer = 1.8;
    this.renderer.shadowMap.needsUpdate = true;
    for (const mod of this.modules) {
      mod.onTimeOfDayChange?.(time);
    }
  }

  private notifyActivityMode(mode: ActivityMode): void {
    for (const mod of this.modules) {
      mod.onActivityModeChange?.(mode);
    }
  }

  private notifyGraphicsQuality(quality: GraphicsQuality): void {
    this.applyGraphicsQuality(quality);
    for (const mod of this.modules) {
      mod.onGraphicsQualityChange?.(quality);
    }
  }

  private notifyDiscoveryMode(enabled: boolean): void {
    for (const mod of this.modules) {
      mod.onDiscoveryModeChange?.(enabled);
    }
  }

  private bindStore(): void {
    let prev = useWorldStore.getState();
    this.unsubscribeStore = useWorldStore.subscribe((next) => {
      // Advance `prev` BEFORE running side effects so any synchronous store updates
      // triggered by CameraController callbacks cannot re-enter with stale state.
      const previous = prev;
      prev = next;

      let startedTourThisTick = false;
      if (next.cameraMode !== previous.cameraMode) {
        if (next.cameraMode === 'guided-tour') {
          this.cameraController.startGuidedTour(next.guidedTourStopIndex);
          startedTourThisTick = true;
        } else {
          this.cameraController.setMode(next.cameraMode, true);
        }
      }

      if (
        !startedTourThisTick &&
        next.guidedTourActive &&
        next.guidedTourStopIndex !== previous.guidedTourStopIndex
      ) {
        this.cameraController.jumpGuidedTourStop(next.guidedTourStopIndex);
      }
      if (next.guidedTourPaused !== previous.guidedTourPaused) {
        this.cameraController.setGuidedTourPaused(next.guidedTourPaused);
      }

      if (next.timeOfDay !== previous.timeOfDay) {
        this.notifyTimeOfDay(next.timeOfDay);
      }
      if (next.activityMode !== previous.activityMode) {
        this.notifyActivityMode(next.activityMode);
      }
      if (next.graphicsQuality !== previous.graphicsQuality) {
        this.notifyGraphicsQuality(next.graphicsQuality);
      }
      if (next.discoveryMode !== previous.discoveryMode) {
        this.notifyDiscoveryMode(next.discoveryMode);
      }
      if (next.avatarConfig !== previous.avatarConfig) {
        this.avatar.applyConfig(next.avatarConfig);
      }
      if (next.activeModal && !previous.activeModal) {
        if (document.pointerLockElement) {
          document.exitPointerLock?.();
        }
        // Pause background campus rendering while modal is open so 3D modals don't fight the GPU
        this.pausedForModal = true;
        this.stopLoop();
      } else if (!next.activeModal && previous.activeModal) {
        this.pausedForModal = false;
        this.startLoop();
      }

      if (next.audio !== previous.audio) {
        this.audio.updateSettings(next.audio);
      }

      if (
        next.teleportRequest &&
        next.teleportRequest.nonce !== previous.teleportRequest?.nonce
      ) {
        const req = next.teleportRequest;
        if (req.locationId) {
          this.teleportToLocation(req.locationId, req.instant ?? false);
        } else {
          this.teleportTo(req.position, req.lookAt, req.targetMode, req.instant ?? false);
        }
        useWorldStore.getState().clearTeleportRequest();
      }
    });
  }

  // ============================================================================
  // DOM EVENTS & WINDOW.__GVE__ VERIFICATION API
  // ============================================================================

  private onResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerInsideCanvas = true;
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  private onPointerLeave = (): void => {
    this.pointerInsideCanvas = false;
  };

  private onCanvasClick = (e: MouseEvent): void => {
    this.unlockAudio();
    if (this.cameraController.wasRecentDrag()) return;
    if (useWorldStore.getState().activeModal) return;

    if (this.cameraController.getMode() === 'cinematic') {
      this.skipCinematic();
      return;
    }

    // Refresh NDC from click coordinates so fast/synthetic clicks resolve accurately
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.pointerInsideCanvas = true;
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    // 1. Highest priority: Interactables & SeatSpots
    this.updateHoverRaycast();
    if (this.hoveredId) {
      this.cameraController.cancelWalkTarget();
      this.triggerInteractable(this.hoveredId);
      return;
    }

    // 2. Street-View / Matterport Click-on-Ground to Walk in 1P / 3P
    const mode = this.cameraController.getMode();
    if (mode === 'first-person' || mode === 'third-person') {
      const coords = useWorldStore.getState().pointerLocked ? this.centerNdc : this.pointerNdc;
      const groundPt = this.computeWalkableGroundPoint(coords);
      if (groundPt) {
        this.walkTo(groundPt.x, groundPt.z);
      }
    }
  };

  private onFirstGesture = (): void => {
    this.unlockAudio();
  };

  private onWindowError = (event: ErrorEvent): void => {
    this.runtimeErrors.push(event.message || 'Unknown window error');
  };

  private onUnhandledRejection = (event: PromiseRejectionEvent): void => {
    this.runtimeErrors.push(String(event.reason ?? 'Unhandled promise rejection'));
  };

  private onVisibilityChange = (): void => {
    this.pausedForVisibility = document.hidden;
    if (this.pausedForVisibility) {
      this.stopLoop();
    } else {
      this.startLoop();
    }
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('keydown', this.onFirstGesture, { once: true });
    window.addEventListener('error', this.onWindowError);
    window.addEventListener('unhandledrejection', this.onUnhandledRejection);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerleave', this.onPointerLeave);
    this.renderer.domElement.addEventListener('click', this.onCanvasClick);
  }

  private installDebugAPI(): void {
    const api: WorldDebugAPI = {
      getStats: (): WorldDebugStats => {
        const s = useWorldStore.getState();
        const pp = this.cameraController.playerPosition;
        const cp = this.camera.position;
        return {
          fps: this.currentFps,
          drawCalls: this.renderer.info.render.calls,
          triangles: this.renderer.info.render.triangles,
          cameraMode: this.cameraController.getMode(),
          zone: s.currentZone,
          playerPosition: [
            Number(pp.x.toFixed(2)),
            Number(pp.y.toFixed(2)),
            Number(pp.z.toFixed(2)),
          ],
          cameraPosition: [
            Number(cp.x.toFixed(2)),
            Number(cp.y.toFixed(2)),
            Number(cp.z.toFixed(2)),
          ],
          timeOfDay: s.timeOfDay,
          activityMode: s.activityMode,
          graphicsQuality: s.graphicsQuality,
          discoveryMode: s.discoveryMode,
          interactableCount: this.interactables.size,
          colliderCount: this.collision.getCount(),
          seatCount: this.seats.size,
          hotspotCount: this.hotspots.size,
          discoveredCount: s.discoveredHotspots.length + s.collectedEggs.length,
          errors: [...this.runtimeErrors],
        };
      },
      teleport: (locationId: LocationId, instant = true) =>
        this.teleportToLocation(locationId, instant),
      teleportTo: (pos: Vec3Tuple, lookAt: Vec3Tuple, instant = true) =>
        this.teleportTo(pos, lookAt, undefined, instant),
      setCameraMode: (mode: CameraMode) => {
        useWorldStore.getState().setCinematicDone(true);
        useWorldStore.getState().setCameraMode(mode);
      },
      setTimeOfDay: (time: TimeOfDay) => useWorldStore.getState().setTimeOfDay(time),
      setActivityMode: (mode: ActivityMode) => useWorldStore.getState().setActivityMode(mode),
      setGraphicsQuality: (quality: GraphicsQuality) =>
        useWorldStore.getState().setGraphicsQuality(quality),
      setDiscoveryMode: (enabled: boolean) =>
        useWorldStore.getState().setDiscoveryMode(enabled),
      startGuidedTour: () => useWorldStore.getState().startGuidedTour(0),
      stopGuidedTour: () => useWorldStore.getState().stopGuidedTour(),
      sitAt: (seatId: string) => this.sitAt(seatId),
      standUp: () => this.standUp(),
      openModal: (type: ModalExperienceType, payloadId?: string) =>
        useWorldStore.getState().openModal(type, payloadId),
      closeModal: () => useWorldStore.getState().closeModal(),
      interact: (id: string) => this.triggerInteractable(id),
      listLocations: () => [...LOCATION_ORDER],
      listInteractables: () =>
        Array.from(this.interactables.values()).map((i) => ({
          id: i.id,
          kind: i.kind,
          label: i.label,
          zone: i.zone,
          position: i.position,
        })),
      listSeats: () =>
        Array.from(this.seats.values()).map((seat) => ({
          id: seat.id,
          label: seat.label,
          zone: seat.zone,
        })),
      capturePhoto: () => this.capturePhoto(),
      skipCinematic: () => this.skipCinematic(),
      walkTo: (x: number, z: number) => this.walkTo(x, z),
      scrollWalk: (delta: number) => this.scrollWalk(delta),
    };

    window.__GVE__ = api;
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.unsubscribeStore?.();
    this.unsubscribeStore = null;

    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('keydown', this.onFirstGesture);
    window.removeEventListener('error', this.onWindowError);
    window.removeEventListener('unhandledrejection', this.onUnhandledRejection);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerleave', this.onPointerLeave);
    this.renderer.domElement.removeEventListener('click', this.onCanvasClick);

    for (const mod of this.modules) {
      mod.dispose?.();
      this.scene.remove(mod.group);
    }
    this.modules.length = 0;

    this.highlightRing.geometry.dispose();
    (this.highlightRing.material as THREE.Material).dispose();

    for (const mesh of [
      this.groundOuterRing,
      this.groundHaloRing,
      this.groundInnerDot,
      this.walkDestRing,
      this.walkDestPulseRing,
      this.walkDestDot,
    ]) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    this.scene.remove(this.groundTargetGroup);
    this.scene.remove(this.walkDestGroup);

    this.cameraController.dispose();
    this.avatar.dispose();
    this.audio.dispose();
    this.textures.dispose();
    this.defaultEnvRT?.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }

    if (window.__GVE__) {
      delete window.__GVE__;
    }
  }
}
