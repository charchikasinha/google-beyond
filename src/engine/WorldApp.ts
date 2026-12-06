import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  ActivityMode,
  CameraMode,
  GraphicsQuality,
  Hotspot,
  Interactable,
  InteractableSummary,
  LocationId,
  ModalExperienceType,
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
  LOCATION_ORDER,
  STRUCTURAL_COLUMNS,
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
  private pointerInsideCanvas = false;
  private hoveredId: string | null = null;
  private highlightRing: THREE.Mesh;

  private rafId: number | null = null;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private telemetryAccum = 0;
  private raycastAccum = 0;
  private fpsFrames = 0;
  private fpsAccum = 0;
  private currentFps = 60;
  private lastZone: LocationId = 'entrance';
  private disposed = false;

  private readonly runtimeErrors: string[] = [];
  private unsubscribeStore: (() => void) | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    const store = useWorldStore.getState();

    // 1. WebGLRenderer setup with ACESFilmic & PCFSoftShadowMap
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyGraphicsQuality(store.graphicsQuality);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.outline = 'none';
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

    // 6. Subtle glowing hover indicator ring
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
        maxY: 14,
        tag: 'structural-column',
      });
    }

    // 8. Build and mount all Wave 2 modular SceneModules
    this.mountSceneModules();

    // 9. Bind events, store subscription, and window.__GVE__ debug API
    this.bindEvents();
    this.bindStore();
    this.installDebugAPI();

    // 10. Start main loop
    this.clock.start();
    this.animate();
  }

  private mountSceneModules(): void {
    const ctx: SceneModuleContext = {
      scene: this.scene,
      renderer: this.renderer,
      textures: this.textures,
      getTimeOfDay: () => useWorldStore.getState().timeOfDay,
      getActivityMode: () => useWorldStore.getState().activityMode,
      getGraphicsQuality: () => useWorldStore.getState().graphicsQuality,
      getDiscoveryMode: () => useWorldStore.getState().discoveryMode,
    };

    const builders = [
      buildAtmosphereModule,
      buildArchitectureModule,
      buildInteriorsModule,
      buildPlazaModule,
      buildLifeModule,
    ];

    for (const build of builders) {
      try {
        const mod = build(ctx);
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

    // Apply initial store state across all mounted modules
    const state = useWorldStore.getState();
    this.notifyTimeOfDay(state.timeOfDay);
    this.notifyActivityMode(state.activityMode);
    this.notifyGraphicsQuality(state.graphicsQuality);
    this.notifyDiscoveryMode(state.discoveryMode);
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
    this.highlightRing.visible = false;
    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');
    this.highlightRing.visible = prevRingVis;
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
    if (this.disposed) return;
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

    // 5. Throttled raycast hover check (~15 Hz)
    this.raycastAccum += dt;
    if (this.raycastAccum >= 0.066) {
      this.raycastAccum = 0;
      this.updateHoverRaycast();
    }

    // Gentle hover ring animation
    if (this.highlightRing.visible) {
      const s = 1 + Math.sin(this.elapsed * 5.0) * 0.07;
      this.highlightRing.scale.set(s, s, s);
    }

    // 6. Throttled store telemetry (~6 Hz) & FPS (~2 Hz)
    this.telemetryAccum += dt;
    if (this.telemetryAccum >= 0.16) {
      this.telemetryAccum = 0;
      const pp = this.cameraController.playerPosition;
      state.setPlayerTelemetry(
        [Number(pp.x.toFixed(2)), Number(pp.y.toFixed(2)), Number(pp.z.toFixed(2))],
        this.cameraController.playerYaw,
        zone,
      );
      if (zone !== this.lastZone) {
        this.lastZone = zone;
      }
    }

    this.fpsFrames += 1;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsFrames = 0;
      this.fpsAccum = 0;
      state.setFps(this.currentFps);
    }

    // 7. Render frame
    this.renderer.render(this.scene, this.camera);
  };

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
        this.renderer.domElement.style.cursor = 'grab';
        state.setHoveredInteractable(null);
      }
      return;
    }

    const targets: THREE.Object3D[] = [];
    this.interactables.forEach((item) => {
      if (!item.mesh.visible) return;
      if (item.kind === 'hotspot' && !state.discoveryMode) return;
      targets.push(item.mesh);
    });

    if (targets.length === 0) return;

    const coords = state.pointerLocked ? new THREE.Vector2(0, 0) : this.pointerNdc;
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
        this.renderer.domElement.style.cursor = 'pointer';
        this.highlightRing.visible = true;
        this.highlightRing.position.set(
          matched.position[0],
          Math.max(0.05, matched.position[1] + 0.04),
          matched.position[2],
        );
        state.setHoveredInteractable(toSummary(matched));
      } else {
        this.renderer.domElement.style.cursor = 'grab';
        this.highlightRing.visible = false;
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
    const maxDpr = quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1;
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
      if (next.activeModal && !previous.activeModal && document.pointerLockElement) {
        document.exitPointerLock?.();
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

  private onCanvasClick = (): void => {
    this.unlockAudio();
    if (this.cameraController.wasRecentDrag()) return;
    if (useWorldStore.getState().activeModal) return;

    if (this.cameraController.getMode() === 'cinematic') {
      this.skipCinematic();
      return;
    }

    // Immediate fresh raycast on click so fast clicks always register
    this.updateHoverRaycast();
    if (this.hoveredId) {
      this.triggerInteractable(this.hoveredId);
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

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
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
