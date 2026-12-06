import * as THREE from 'three';
import { HUDDLE_EVENTS, type HuddleEventItem } from '../../data/siteContent';
import { useWorldStore } from '../../state/useWorldStore';
import { INTERIOR_FLOOR_Y, STANDARD_CEILING_Y } from '../siteLayout';
import {
  addAABBCollider,
  addCylinderCollider,
  buildModernChair,
  buildOakDisplayTable,
  buildPendantLight,
  createPortraitKioskTexture,
  makeCanvas2D,
  type InteriorBuildContext,
} from './shared';

interface ExternalHuddleDetail {
  id?: string;
  title?: string;
  schedule?: string;
  host?: string;
  category?: string;
  isRealProgram?: boolean;
  isReal?: boolean;
  slideIndex?: number;
  slides?: Array<{ title: string; bullets: string[]; footer?: string }>;
}

function wrapText(
  c: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (c.measureText(next).width <= maxWidth) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

function drawHuddleLedCanvas(
  c: CanvasRenderingContext2D,
  event: HuddleEventItem,
  slideIdx: number,
  progress: number,
): void {
  const W = 1024;
  const H = 512;

  // Deep architectural slate-navy canvas backdrop
  const bg = c.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#101828');
  bg.addColorStop(0.55, '#17233a');
  bg.addColorStop(1, '#1c2a42');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // Subtle decorative architectural curves on right side
  c.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  c.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.arc(920, 260, 110 + i * 52, Math.PI * 0.6, Math.PI * 1.65);
    c.stroke();
  }

  // Top Google 4-color architectural ribbon
  const ribbonColors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  ribbonColors.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(i * (W / 4), 0, W / 4, 8);
  });

  // Real Public Program vs Simulated Demo Event badge
  const isReal = event.isReal ?? event.isRealProgram;
  const badgeText = isReal ? 'REAL PUBLIC PROGRAM' : 'SIMULATED DEMO EVENT';
  const badgeBg = isReal ? '#1e5b3a' : '#7a4d0e';
  const badgeBorder = isReal ? '#34A853' : '#FBBC04';
  const badgeFg = isReal ? '#bbf7d0' : '#fef08a';

  c.fillStyle = badgeBg;
  c.fillRect(46, 34, 290, 36);
  c.strokeStyle = badgeBorder;
  c.lineWidth = 2;
  c.strokeRect(46, 34, 290, 36);

  c.fillStyle = badgeFg;
  c.font = '700 17px "Plus Jakarta Sans", Inter, sans-serif';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(badgeText, 64, 53);

  // Category & Room info top-right
  c.fillStyle = '#94a3b8';
  c.font = '600 18px Inter, sans-serif';
  c.textAlign = 'right';
  c.fillText(`THE HUDDLE · ${event.category.toUpperCase()} · UP TO 80 GUESTS`, W - 46, 53);

  const slides = event.slides?.length
    ? event.slides
    : [
        {
          title: event.title,
          bullets: [event.description],
          footer: `${event.host} · ${event.schedule}`,
        },
      ];
  const safeIdx = ((slideIdx % slides.length) + slides.length) % slides.length;
  const slide = slides[safeIdx];

  // Event main title (smaller kicker) + Slide title (hero headline)
  c.textAlign = 'left';
  c.fillStyle = '#93c5fd';
  c.font = '600 21px Inter, sans-serif';
  c.fillText(event.title, 46, 102);

  c.fillStyle = '#ffffff';
  c.font = '700 38px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  const headlineLines = wrapText(c, slide.title, W - 110, 2);
  headlineLines.forEach((ln, idx) => {
    c.fillText(ln, 46, 150 + idx * 44);
  });

  // Slide bullet points
  const bulletStartY = 166 + headlineLines.length * 44 + 18;
  slide.bullets.slice(0, 3).forEach((b, idx) => {
    const by = bulletStartY + idx * 62;
    c.fillStyle = ribbonColors[idx % ribbonColors.length];
    c.beginPath();
    c.arc(58, by, 7, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#e2e8f0';
    c.font = '500 22px Inter, sans-serif';
    const bLines = wrapText(c, b, W - 140, 2);
    bLines.forEach((bl, li) => {
      c.fillText(bl, 80, by + li * 26);
    });
  });

  // Footer strip: Host + Schedule + Slide Dots
  c.fillStyle = 'rgba(15, 23, 42, 0.72)';
  c.fillRect(0, H - 64, W, 64);

  c.fillStyle = '#cbd5e1';
  c.font = '500 18px Inter, sans-serif';
  c.textAlign = 'left';
  c.fillText(slide.footer ?? `${event.host} · ${event.schedule}`, 46, H - 32);

  // Slide pagination dots
  for (let d = 0; d < slides.length; d++) {
    c.fillStyle = d === safeIdx ? '#4285F4' : 'rgba(255,255,255,0.28)';
    c.beginPath();
    c.arc(W - 54 - (slides.length - 1 - d) * 24, H - 32, d === safeIdx ? 7 : 5, 0, Math.PI * 2);
    c.fill();
  }

  // Animated progress bar along bottom edge
  c.fillStyle = 'rgba(255,255,255,0.12)';
  c.fillRect(0, H - 6, W, 6);
  c.fillStyle = isReal ? '#34A853' : '#FBBC04';
  c.fillRect(0, H - 6, W * Math.max(0, Math.min(1, progress)), 6);
}

function registerHuddleSeat(
  ctx: InteriorBuildContext,
  parent: THREE.Object3D,
  id: string,
  label: string,
  pos: [number, number, number],
  lookAt: [number, number, number],
  standPos: [number, number, number],
  seatHeight = 0.47,
): void {
  ctx.seats.push({
    id,
    label,
    zone: 'huddle',
    position: pos,
    lookAt,
    standPosition: standPos,
    seatHeight,
  });

  const hit = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.84, 0.52, 0.72)),
    ctx.registry.trackMat(
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    ),
  );
  hit.position.set(pos[0], pos[1] + 0.34, pos[2]);
  parent.add(hit);

  ctx.interactables.push({
    id: `interact-${id}`,
    kind: 'seat',
    label,
    promptText: `Sit at ${label}`,
    zone: 'huddle',
    position: [pos[0], pos[1] + 0.48, pos[2]],
    mesh: hit,
    radius: 9,
    seatId: id,
  });
}

/**
 * Builds The Huddle (X:[20,42], Z:[-14,4]):
 * - Acoustic slatted Douglas fir timber walls
 * - Interactive dynamic CanvasTexture LED presentation wall synced with store & events
 * - Sleek presenter podium & community events kiosk
 * - Tiered timber bleacher steps + flexible modular seating (8 clickable SeatSpots)
 */
export function buildTheHuddle(ctx: InteriorBuildContext): () => void {
  const huddleGroup = new THREE.Group();
  huddleGroup.name = 'venue-the-huddle';
  ctx.root.add(huddleGroup);

  // =========================================================================
  // 1. ACOUSTIC SLATTED DOUGLAS FIR TIMBER WALLS (offset cleanly inside WALL_SPECS)
  // =========================================================================
  const slatPanels: Array<{
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
  }> = [
    // West partition north & south segments (X = 20.22, skipping portal Z:[-8.5,-2.5])
    { x: 20.22, z: -11.2, w: 0.12, h: 5.2, d: 4.9 },
    { x: 20.22, z: 0.8, w: 0.12, h: 5.2, d: 5.8 },
    // North-West solid spine wall (Z = -13.74, X:[20.4, 27.6], skipping portal X:[28,34])
    { x: 24.0, z: -13.74, w: 7.2, h: 5.2, d: 0.12 },
    // North-East solid spine wall (Z = -13.74, X:[34.4, 41.6])
    { x: 38.0, z: -13.74, w: 7.2, h: 5.2, d: 0.12 },
    // East-North solid glass mullion acoustic backing (X = 41.72, Z:[-13.5,-8.5])
    { x: 41.72, z: -11.0, w: 0.12, h: 5.2, d: 4.9 },
  ];

  for (const sp of slatPanels) {
    const wall = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(sp.w, sp.h, sp.d)),
      ctx.materials.acousticSlats,
    );
    wall.position.set(sp.x, INTERIOR_FLOOR_Y + sp.h * 0.5, sp.z);
    wall.receiveShadow = true;
    huddleGroup.add(wall);
  }

  // Architectural room header signage along NW timber wall
  const huddleSignTex = ctx.textures.createSignageTexture({
    title: 'The Huddle · Community Hub',
    subtitle: 'Free Mountain View Workshops · Nonprofit Gatherings · Capacity 80',
    badge: 'Acoustic Mass Timber · Red List Free',
    bgColor: '#f6f0e6',
    textColor: '#202124',
    accentColor: '#34A853',
    googleDots: true,
    width: 1024,
    height: 256,
  });
  const huddleHeader = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(4.4, 1.08)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: huddleSignTex, roughness: 0.48 })),
  );
  huddleHeader.position.set(24.0, 4.15, -13.65);
  huddleGroup.add(huddleHeader);

  // =========================================================================
  // 2. LARGE INTERACTIVE LED PRESENTATION WALL (NE Focal Feature Corner)
  // Centered at (37.8, 2.38, -11.65), angled -28° to face SW across the entire Huddle
  // Completely clear of Concourse doorway (X:[28,34]) and East Garden doorway (Z:[-8,-2])!
  // =========================================================================
  const stageGroup = new THREE.Group();
  stageGroup.name = 'huddle-led-stage';
  stageGroup.position.set(37.8, INTERIOR_FLOOR_Y, -11.65);
  stageGroup.rotation.y = -0.48;
  huddleGroup.add(stageGroup);

  // Sculpted Douglas fir timber surround framing the LED display
  const mediaWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(5.6, 3.6, 0.28)),
    ctx.materials.douglasFir,
  );
  mediaWall.position.set(0, 2.25, -0.06);
  mediaWall.castShadow = true;
  mediaWall.receiveShadow = true;
  stageGroup.add(mediaWall);

  // Sleek anodized matte-black bezel
  const ledBezel = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.86, 2.52, 0.08)),
    ctx.materials.matteBlackMetal,
  );
  ledBezel.position.set(0, 2.35, 0.11);
  stageGroup.add(ledBezel);

  // Live dynamic CanvasTexture LED presentation surface
  const [ledCanvas, ledCtx] = makeCanvas2D(1024, 512);
  const ledTexture = new THREE.CanvasTexture(ledCanvas);
  ledTexture.colorSpace = THREE.SRGBColorSpace;
  ledTexture.anisotropy = 8;
  ctx.registry.trackTex(ledTexture);

  const ledMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      map: ledTexture,
      emissiveMap: ledTexture,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.06,
    }),
  );
  ctx.emissives.push({ material: ledMat, dayIntensity: 0.58, nightIntensity: 1.05 });

  const ledScreen = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(4.7, 2.35)), ledMat);
  ledScreen.position.set(0, 2.35, 0.156);
  ledScreen.userData.noMerge = true;
  stageGroup.add(ledScreen);

  // Low timber stage credenza beneath LED wall
  const credenza = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.9, 0.54, 0.56)),
    ctx.materials.flutedOak,
  );
  credenza.position.set(0, 0.27, 0.26);
  credenza.castShadow = true;
  stageGroup.add(credenza);

  addAABBCollider(ctx, 'huddle-led-wall', 37.8, -11.65, 4.9, 1.8, 3.6, 'huddle-stage');

  ctx.interactables.push({
    id: 'huddle-led-wall',
    kind: 'huddle-board',
    label: 'The Huddle Live Presentation Wall',
    subtitle: 'Switch active workshops, community talks & slide decks live',
    promptText: 'Open The Huddle Events & Workshops',
    zone: 'huddle',
    position: [37.5, INTERIOR_FLOOR_Y + 2.2, -11.2],
    mesh: stageGroup,
    radius: 16,
    modalType: 'huddle-events',
    payloadId: 'led-wall',
  });

  // Live slide controller synced to BOTH useWorldStore.activeHuddleEventId AND window 'gve:huddle-event'
  const fallbackEvents: HuddleEventItem[] = HUDDLE_EVENTS.length
    ? HUDDLE_EVENTS
    : [
        {
          id: 'huddle-default',
          title: 'The Huddle · Mountain View Community Hub',
          schedule: 'Daily Public Access',
          host: 'Google Visitor Experience',
          category: 'Community',
          description: 'Free community workshops, sustainability talks & local nonprofit events.',
          isRealProgram: true,
          isReal: true,
          slides: [
            {
              title: 'Welcome to The Huddle',
              bullets: [
                'Acoustic FSC Douglas fir community hub welcoming up to 80 neighbors',
                'Click the Podium or LED screen to choose a workshop or presentation',
              ],
              footer: '2000 N. Shoreline Blvd · Mountain View, CA',
            },
          ],
        },
      ];

  let activeEvent: HuddleEventItem = fallbackEvents[0];
  let slideIdx = 0;
  let slideTimer = 0;
  let redrawAccum = 0;
  let lastStoreEventId: string | null = null;
  let autoCycleEventIdx = 0;
  const SLIDE_DURATION = 7.5;

  const syncFromEventDetail = (detail: ExternalHuddleDetail | undefined): void => {
    if (!detail) return;
    if (detail.id) {
      const matched = fallbackEvents.find((e) => e.id === detail.id);
      if (matched) {
        activeEvent = matched;
        slideIdx = detail.slideIndex ?? 0;
        slideTimer = 0;
        drawHuddleLedCanvas(ledCtx, activeEvent, slideIdx, 0);
        ledTexture.needsUpdate = true;
        return;
      }
    }
    if (detail.title) {
      activeEvent = {
        id: detail.id ?? 'custom-event',
        title: detail.title,
        schedule: detail.schedule ?? 'Live Presentation',
        host: detail.host ?? 'The Huddle',
        category: detail.category ?? 'Community',
        description: detail.title,
        isRealProgram: Boolean(detail.isRealProgram ?? detail.isReal),
        isReal: Boolean(detail.isReal ?? detail.isRealProgram),
        slides: detail.slides?.length
          ? detail.slides
          : [
              {
                title: detail.title,
                bullets: [detail.schedule ?? 'Live Community Program'],
                footer: detail.host ?? 'The Huddle · Mountain View',
              },
            ],
      };
      slideIdx = detail.slideIndex ?? 0;
      slideTimer = 0;
      drawHuddleLedCanvas(ledCtx, activeEvent, slideIdx, 0);
      ledTexture.needsUpdate = true;
    }
  };

  const onCustomHuddleEvent = (ev: Event): void => {
    const customEv = ev as CustomEvent<ExternalHuddleDetail>;
    syncFromEventDetail(customEv.detail);
  };
  window.addEventListener('gve:huddle-event', onCustomHuddleEvent);

  // Initial render
  drawHuddleLedCanvas(ledCtx, activeEvent, 0, 0);
  ledTexture.needsUpdate = true;

  ctx.updatables.push((dt) => {
    // Check Zustand store activeHuddleEventId for instant sync with ExperienceModal
    const storeEventId = useWorldStore.getState().activeHuddleEventId;
    if (storeEventId !== lastStoreEventId) {
      lastStoreEventId = storeEventId;
      if (storeEventId) {
        const found = fallbackEvents.find((e) => e.id === storeEventId);
        if (found) {
          activeEvent = found;
          slideIdx = 0;
          slideTimer = 0;
          drawHuddleLedCanvas(ledCtx, activeEvent, slideIdx, 0);
          ledTexture.needsUpdate = true;
        }
      }
    }

    slideTimer += dt;
    redrawAccum += dt;
    if (slideTimer >= SLIDE_DURATION) {
      slideTimer = 0;
      const slideCount = activeEvent.slides?.length ?? 1;
      if (slideIdx + 1 < slideCount) {
        slideIdx += 1;
      } else if (!lastStoreEventId) {
        // Automatically cycle smoothly across programs when visitor hasn't pinned a specific one
        autoCycleEventIdx = (autoCycleEventIdx + 1) % fallbackEvents.length;
        activeEvent = fallbackEvents[autoCycleEventIdx];
        slideIdx = 0;
      } else {
        slideIdx = 0;
      }
      redrawAccum = 1;
    }

    // Smoothly redraw progress bar at ~4 Hz so GPU upload overhead stays negligible
    if (redrawAccum >= 0.25) {
      redrawAccum = 0;
      drawHuddleLedCanvas(ledCtx, activeEvent, slideIdx, slideTimer / SLIDE_DURATION);
      ledTexture.needsUpdate = true;
    }
  });

  // =========================================================================
  // 3. SLEEK PRESENTER PODIUM & COMMUNITY EVENTS KIOSK
  // =========================================================================
  const podiumGroup = new THREE.Group();
  podiumGroup.name = 'huddle-presenter-podium';
  podiumGroup.position.set(35.35, INTERIOR_FLOOR_Y, -9.85);
  podiumGroup.rotation.y = -0.58;
  huddleGroup.add(podiumGroup);

  const podBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.62, 1.12, 0.46)),
    ctx.materials.flutedOak,
  );
  podBase.position.y = 0.56;
  podBase.castShadow = true;
  podiumGroup.add(podBase);

  const podTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.72, 0.05, 0.56)),
    ctx.materials.douglasFir,
  );
  podTop.position.set(0, 1.15, 0.02);
  podTop.rotation.x = 0.22;
  podiumGroup.add(podTop);

  // Glowing presenter tablet + slender condenser mic
  const notesTablet = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.32, 0.015, 0.22)),
    ctx.materials.accentBlueGlow,
  );
  notesTablet.position.set(0, 1.18, 0.02);
  notesTablet.rotation.x = 0.22;
  podiumGroup.add(notesTablet);

  const micStem = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.006, 0.008, 0.28, 8)),
    ctx.materials.matteBlackMetal,
  );
  micStem.position.set(0.22, 1.3, -0.1);
  micStem.rotation.x = 0.35;
  podiumGroup.add(micStem);

  addAABBCollider(ctx, 'huddle-podium', 35.35, -9.85, 0.78, 0.68, 1.3, 'huddle-podium');
  ctx.interactables.push({
    id: 'huddle-podium',
    kind: 'huddle-board',
    label: 'The Huddle Presenter Podium',
    subtitle: 'Select a community talk or simulated workshop for the LED screen',
    promptText: 'Select Huddle Workshop / Event',
    zone: 'huddle',
    position: [35.35, INTERIOR_FLOOR_Y + 1.15, -9.85],
    mesh: podiumGroup,
    radius: 10,
    modalType: 'huddle-events',
    payloadId: 'podium',
  });

  // Community Events & Nonprofit Kiosk beside the North-West archway (27.0, -13.0)
  const kioskGroup = new THREE.Group();
  kioskGroup.name = 'huddle-events-kiosk';
  kioskGroup.position.set(26.9, INTERIOR_FLOOR_Y, -12.95);
  huddleGroup.add(kioskGroup);

  const kStand = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.72, 1.65, 0.34)),
    ctx.materials.douglasFir,
  );
  kStand.position.y = 0.825;
  kStand.castShadow = true;
  kioskGroup.add(kStand);

  const kTex = createPortraitKioskTexture(ctx, {
    badge: 'The Huddle · Capacity 80',
    titleLines: ['Events &', 'Workshops'],
    subtitle: 'Free community programs & sample demos in Mountain View',
    accentColor: '#34A853',
    bgTop: '#162238',
    bgBottom: '#0f172a',
    cards: [
      { tag: 'Real Public Program', tagColor: '#34A853', label: 'STEM & AI Literacy Workshops' },
      { tag: 'Real Public Program', tagColor: '#34A853', label: 'Family Yoga & Creative Arts' },
      { tag: 'Simulated Sample', tagColor: '#FBBC04', label: 'Gradient Canopy Architecture' },
    ],
    ctaText: 'Click or Press E · Open Schedule',
  });
  const kScreen = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(0.62, 0.82)),
    ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({
        map: kTex,
        emissiveMap: kTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.45,
        roughness: 0.22,
      }),
    ),
  );
  kScreen.position.set(0, 1.16, 0.178);
  kioskGroup.add(kScreen);

  addAABBCollider(ctx, 'huddle-kiosk', 26.9, -12.95, 0.8, 0.46, 1.7, 'huddle-kiosk');
  ctx.interactables.push({
    id: 'huddle-events-kiosk',
    kind: 'huddle-board',
    label: 'The Huddle Events Kiosk',
    subtitle: 'Browse public STEM workshops, wellness sessions & nonprofit info',
    promptText: 'View The Huddle Events & Workshops',
    zone: 'huddle',
    position: [26.9, INTERIOR_FLOOR_Y + 1.2, -12.75],
    mesh: kioskGroup,
    radius: 10,
    modalType: 'huddle-events',
    payloadId: 'events-kiosk',
  });

  // =========================================================================
  // 4. TIERED DOUGLAS FIR TIMBER BLEACHER STEPS (NW Quadrant: X:[21.0,25.8], Z:[-12.8,-9.2])
  // =========================================================================
  const bleacherGroup = new THREE.Group();
  bleacherGroup.name = 'huddle-tiered-steps';
  huddleGroup.add(bleacherGroup);

  const tierMats = [
    ctx.materials.fabricOatmeal,
    ctx.materials.fabricSage,
    ctx.materials.fabricTerracotta,
  ];
  // 3 stepped timber risers facing south-east toward the LED Presentation Wall
  for (let t = 0; t < 3; t++) {
    const tierH = 0.42;
    const tierY = INTERIOR_FLOOR_Y + t * tierH;
    const tierZ = -9.6 - t * 0.92;
    const step = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(4.6, tierH * (t + 1), 0.92)),
      ctx.materials.douglasFir,
    );
    step.position.set(23.4, INTERIOR_FLOOR_Y + (tierH * (t + 1)) * 0.5, tierZ);
    step.castShadow = true;
    step.receiveShadow = true;
    bleacherGroup.add(step);

    // Upholstered Red List Free woven seat pad on each tier
    const pad = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(4.3, 0.08, 0.68)),
      tierMats[t],
    );
    pad.position.set(23.4, tierY + tierH + 0.04, tierZ + 0.04);
    bleacherGroup.add(pad);
  }
  addAABBCollider(ctx, 'huddle-bleachers', 23.4, -10.55, 4.68, 2.85, 1.35, 'huddle-seating');

  // 3 clickable SeatSpots across the tiered timber steps overlooking the LED stage!
  registerHuddleSeat(
    ctx,
    huddleGroup,
    'seat-huddle-tier-1',
    'The Huddle Timber Step (Front Row)',
    [22.4, INTERIOR_FLOOR_Y + 0.06, -9.55],
    [37.4, 2.3, -11.4],
    [22.4, INTERIOR_FLOOR_Y, -8.55],
    0.48,
  );
  registerHuddleSeat(
    ctx,
    huddleGroup,
    'seat-huddle-tier-2',
    'The Huddle Timber Step (Mid Tier)',
    [24.3, INTERIOR_FLOOR_Y + 0.48, -10.48],
    [37.4, 2.3, -11.4],
    [24.3, INTERIOR_FLOOR_Y, -8.55],
    0.9,
  );
  registerHuddleSeat(
    ctx,
    huddleGroup,
    'seat-huddle-tier-3',
    'The Huddle Timber Step (Upper Tier)',
    [23.4, INTERIOR_FLOOR_Y + 0.9, -11.4],
    [37.4, 2.3, -11.4],
    [23.4, INTERIOR_FLOOR_Y, -8.55],
    1.32,
  );

  // =========================================================================
  // 5. SW MODULAR CURVED LOUNGE & ACOUSTIC OTTOMANS (X:[21.2,26.8], Z:[-0.6,2.8])
  // Clear of teleport [26, -2.5] and West Portal Z:[-8.5,-2.5]!
  // =========================================================================
  const modGroup = new THREE.Group();
  modGroup.name = 'huddle-modular-lounge';
  huddleGroup.add(modGroup);

  // Warm woven wool acoustic area rug
  const rug = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(5.6, 0.014, 3.6)),
    ctx.materials.fabricOatmeal,
  );
  rug.position.set(23.8, INTERIOR_FLOOR_Y + 0.007, 1.15);
  rug.receiveShadow = true;
  modGroup.add(rug);

  // L-shaped modular oatmeal-and-oak sofa facing NE toward the LED presentation wall
  const sofaSeat1 = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.6, 0.42, 0.86)),
    ctx.materials.fabricOatmeal,
  );
  sofaSeat1.position.set(23.8, INTERIOR_FLOOR_Y + 0.21, 2.35);
  sofaSeat1.castShadow = true;
  modGroup.add(sofaSeat1);

  const sofaBack1 = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.6, 0.46, 0.18)),
    ctx.materials.fabricSlate,
  );
  sofaBack1.position.set(23.8, INTERIOR_FLOOR_Y + 0.62, 2.7);
  modGroup.add(sofaBack1);

  const sofaSeat2 = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.86, 0.42, 2.1)),
    ctx.materials.fabricOatmeal,
  );
  sofaSeat2.position.set(21.6, INTERIOR_FLOOR_Y + 0.21, 1.3);
  sofaSeat2.castShadow = true;
  modGroup.add(sofaSeat2);

  const sofaBack2 = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.18, 0.46, 2.1)),
    ctx.materials.fabricSlate,
  );
  sofaBack2.position.set(21.25, INTERIOR_FLOOR_Y + 0.62, 1.3);
  modGroup.add(sofaBack2);

  // Low oak coffee table + colorful round acoustic ottomans
  const lowTbl = buildOakDisplayTable(
    ctx,
    1.5,
    0.82,
    0.42,
    ctx.materials.blondeOak,
    ctx.materials.douglasFir,
  );
  lowTbl.position.set(23.9, INTERIOR_FLOOR_Y, 0.55);
  modGroup.add(lowTbl);

  const ottomans: Array<{ x: number; z: number; mat: THREE.Material }> = [
    { x: 25.6, z: 0.35, mat: ctx.materials.fabricTerracotta },
    { x: 23.1, z: -0.2, mat: ctx.materials.fabricSage },
    { x: 26.2, z: 1.75, mat: ctx.materials.fabricMustard },
  ];
  ottomans.forEach((o, i) => {
    const pouf = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.36, 0.38, 0.42, 18)),
      o.mat,
    );
    pouf.position.set(o.x, INTERIOR_FLOOR_Y + 0.21, o.z);
    pouf.castShadow = false;
    modGroup.add(pouf);
    addCylinderCollider(ctx, `huddle-ottoman-${i}`, o.x, o.z, 0.4, 0.5, 'huddle-seating');
  });

  addAABBCollider(ctx, 'huddle-sofa-south', 23.8, 2.38, 3.68, 0.94, 0.9, 'huddle-seating');
  addAABBCollider(ctx, 'huddle-sofa-west', 21.55, 1.3, 0.94, 2.15, 0.9, 'huddle-seating');
  addAABBCollider(ctx, 'huddle-low-table', 23.9, 0.55, 1.56, 0.88, 0.5, 'huddle-table');

  registerHuddleSeat(
    ctx,
    huddleGroup,
    'seat-huddle-lounge-1',
    'The Huddle Modular Lounge (South-West)',
    [22.8, INTERIOR_FLOOR_Y + 0.04, 2.25],
    [37.4, 2.3, -11.4],
    [22.8, INTERIOR_FLOOR_Y, 1.45],
  );
  registerHuddleSeat(
    ctx,
    huddleGroup,
    'seat-huddle-lounge-2',
    'The Huddle Modular Lounge (South-East)',
    [24.8, INTERIOR_FLOOR_Y + 0.04, 2.25],
    [37.4, 2.3, -11.4],
    [24.8, INTERIOR_FLOOR_Y, 1.45],
  );
  registerHuddleSeat(
    ctx,
    huddleGroup,
    'seat-huddle-lounge-3',
    'The Huddle Acoustic Ottoman',
    [25.6, INTERIOR_FLOOR_Y + 0.04, 0.35],
    [37.4, 2.3, -11.4],
    [25.6, INTERIOR_FLOOR_Y, -0.55],
  );

  // =========================================================================
  // 6. SE FLEXIBLE WORKSHOP TABLE & CHAIRS (X:[35.6,40.4], Z:[-0.6,2.8])
  // =========================================================================
  const seWorkTable = buildOakDisplayTable(
    ctx,
    2.4,
    1.1,
    0.76,
    ctx.materials.blondeOak,
    ctx.materials.matteBlackMetal,
  );
  seWorkTable.position.set(38.0, INTERIOR_FLOOR_Y, 1.2);
  huddleGroup.add(seWorkTable);
  addAABBCollider(ctx, 'huddle-se-table', 38.0, 1.2, 2.45, 1.15, 0.85, 'huddle-table');

  const chairDefs: Array<{ x: number; z: number; rotY: number; mat: THREE.Material; seat: boolean }> = [
    { x: 37.3, z: 2.02, rotY: Math.PI, mat: ctx.materials.fabricSage, seat: true },
    { x: 38.7, z: 2.02, rotY: Math.PI, mat: ctx.materials.fabricTerracotta, seat: true },
    { x: 37.3, z: 0.38, rotY: 0, mat: ctx.materials.fabricOatmeal, seat: false },
    { x: 38.7, z: 0.38, rotY: 0, mat: ctx.materials.fabricSlate, seat: false },
  ];
  let wSeatIdx = 1;
  for (const cd of chairDefs) {
    const ch = buildModernChair(ctx, ctx.materials.douglasFir, cd.mat);
    ch.position.set(cd.x, INTERIOR_FLOOR_Y, cd.z);
    ch.rotation.y = cd.rotY;
    huddleGroup.add(ch);
    if (cd.seat) {
      registerHuddleSeat(
        ctx,
        huddleGroup,
        `seat-huddle-chair-${wSeatIdx}`,
        `The Huddle Workshop Table Seat ${wSeatIdx}`,
        [cd.x, INTERIOR_FLOOR_Y + 0.04, cd.z],
        [37.4, 2.3, -11.4],
        [cd.x, INTERIOR_FLOOR_Y, cd.z + 0.82],
      );
      wSeatIdx++;
    }
  }

  // Warm suspended architectural pendant globes inside The Huddle
  // Positioned cleanly clear of the NW "The Huddle · Community Hub" wall header and LED stage
  for (const [px, pz, drop] of [
    [23.8, 0.9, 4.15],
    [38.0, 1.2, 4.15],
    [24.0, -8.8, 4.65],
    [34.0, -8.6, 4.65],
  ]) {
    const pend = buildPendantLight(ctx, STANDARD_CEILING_Y, drop, 0.2);
    pend.position.set(px, 0, pz);
    huddleGroup.add(pend);
  }

  // Return cleanup callback for the custom window listener
  return () => {
    window.removeEventListener('gve:huddle-event', onCustomHuddleEvent);
  };
}
