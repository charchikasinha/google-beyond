import * as THREE from 'three';
import { HUDDLE_EVENTS, type HuddleEventItem } from '../../data/siteContent';
import { useWorldStore } from '../../state/useWorldStore';
import { INTERIOR_FLOOR_Y, STANDARD_CEILING_Y, TERRACE_Y, WALL_SPECS } from '../siteLayout';
import {
  addAABBCollider,
  addCylinderCollider,
  buildOakDisplayTable,
  buildPendantLight,
  buildPottedIndoorTree,
  buildSculptedMidCenturyChair,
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

  const bg = c.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#101828');
  bg.addColorStop(0.55, '#17233a');
  bg.addColorStop(1, '#1c2a42');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  c.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  c.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.arc(920, 260, 110 + i * 52, Math.PI * 0.6, Math.PI * 1.65);
    c.stroke();
  }

  const ribbonColors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  ribbonColors.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(i * (W / 4), 0, W / 4, 8);
  });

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

  c.fillStyle = 'rgba(15, 23, 42, 0.72)';
  c.fillRect(0, H - 64, W, 64);

  c.fillStyle = '#cbd5e1';
  c.font = '500 18px Inter, sans-serif';
  c.textAlign = 'left';
  c.fillText(slide.footer ?? `${event.host} · ${event.schedule}`, 46, H - 32);

  for (let d = 0; d < slides.length; d++) {
    c.fillStyle = d === safeIdx ? '#4285F4' : 'rgba(255,255,255,0.28)';
    c.beginPath();
    c.arc(W - 54 - (slides.length - 1 - d) * 24, H - 32, d === safeIdx ? 7 : 5, 0, Math.PI * 2);
    c.fill();
  }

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
 * Builds full-height vertical Douglas fir acoustic timber slat walls with real physical
 * 3D timber slats (single InstancedMesh) over sound-absorbing dark charcoal acoustic felt backing.
 */
function buildDouglasFirAcousticWalls(
  ctx: InteriorBuildContext,
  huddleGroup: THREE.Group,
): void {
  const wallH = 5.65;
  const slatPitch = 0.115;

  interface AcousticSegment {
    axis: 'x' | 'z';
    fixed: number;
    inwardSign: 1 | -1;
    start: number;
    end: number;
    yStart?: number;
    yEnd?: number;
    bottomRail?: boolean;
  }

  // Split West acoustic wall (X = 20.22) cleanly around `door-cafe-huddle` from WALL_SPECS
  // so zero dark felt or Douglas fir slats cover the double-door opening while slats continue above the lintel!
  const cafeHuddleWall = WALL_SPECS.find((w) => w.id === 'wall-cafe-huddle');
  const doorOpening = cafeHuddleWall?.openings.find((op) => op.id === 'door-cafe-huddle');
  const westSegments: AcousticSegment[] = [];

  if (doorOpening) {
    const casingPad = 0.12;
    const cutStart = doorOpening.minSpan - casingPad;
    const cutEnd = doorOpening.maxSpan + casingPad;
    // Top of oak portal lintel in local height above INTERIOR_FLOOR_Y
    const transomYStart = TERRACE_Y + doorOpening.height + 0.14 - INTERIOR_FLOOR_Y;

    if (cutStart > -13.65 + 0.15) {
      westSegments.push({ axis: 'z', fixed: 20.22, inwardSign: 1, start: -13.65, end: cutStart });
    }
    if (3.65 > cutEnd + 0.15) {
      westSegments.push({ axis: 'z', fixed: 20.22, inwardSign: 1, start: cutEnd, end: 3.65 });
    }
    // Upper transom Douglas fir slats continuing cleanly above the oak portal lintel
    if (wallH - transomYStart > 0.25) {
      westSegments.push({
        axis: 'z',
        fixed: 20.22,
        inwardSign: 1,
        start: cutStart,
        end: cutEnd,
        yStart: transomYStart,
        yEnd: wallH,
        bottomRail: false,
      });
    }
  } else {
    westSegments.push({ axis: 'z', fixed: 20.22, inwardSign: 1, start: -13.65, end: 3.65 });
  }

  const segments: AcousticSegment[] = [
    ...westSegments,
    // Continuous North solid spine wall (Z = -13.74, facing +Z — solid wall!)
    { axis: 'x', fixed: -13.74, inwardSign: 1, start: 20.4, end: 41.6 },
    // East-North acoustic wall segment (X = 41.72, facing -X, clear of East Terrace Portal Z:[-8,-2])
    { axis: 'z', fixed: 41.72, inwardSign: -1, start: -13.6, end: -8.35 },
  ];

  interface SlatPlacement {
    x: number;
    y: number;
    z: number;
    h: number;
    rotY: number;
  }
  const slatPlacements: SlatPlacement[] = [];

  for (const seg of segments) {
    const len = seg.end - seg.start;
    const mid = (seg.start + seg.end) * 0.5;
    const yStart = seg.yStart ?? 0;
    const yEnd = seg.yEnd ?? wallH;
    const segH = yEnd - yStart;
    const segMidY = INTERIOR_FLOOR_Y + yStart + segH * 0.5;
    const hasBottomRail = seg.bottomRail ?? true;

    // Dark recycled-PET acoustic felt backing panel
    const backing = new THREE.Mesh(
      ctx.registry.trackGeo(
        seg.axis === 'x'
          ? new THREE.BoxGeometry(len, segH, 0.05)
          : new THREE.BoxGeometry(0.05, segH, len),
      ),
      ctx.materials.acousticFeltDark,
    );
    backing.position.set(
      seg.axis === 'x' ? mid : seg.fixed,
      segMidY,
      seg.axis === 'x' ? seg.fixed : mid,
    );
    backing.receiveShadow = true;
    huddleGroup.add(backing);

    // Slim recessed bronze base & top acoustic rail
    const railYs = hasBottomRail ? [yStart + 0.05, yEnd - 0.04] : [yEnd - 0.04];
    for (const ty of railYs) {
      const trim = new THREE.Mesh(
        ctx.registry.trackGeo(
          seg.axis === 'x'
            ? new THREE.BoxGeometry(len, 0.08, 0.085)
            : new THREE.BoxGeometry(0.085, 0.08, len),
        ),
        ctx.materials.matteBlackMetal,
      );
      trim.position.set(
        seg.axis === 'x' ? mid : seg.fixed + seg.inwardSign * 0.03,
        INTERIOR_FLOOR_Y + ty,
        seg.axis === 'x' ? seg.fixed + seg.inwardSign * 0.03 : mid,
      );
      huddleGroup.add(trim);
    }

    // Collect vertical Douglas fir slat transforms
    const slatBottomPad = hasBottomRail ? 0.08 : 0.02;
    const slatTopPad = 0.08;
    const slatH = Math.max(0.12, segH - slatBottomPad - slatTopPad);
    const slatY = INTERIOR_FLOOR_Y + yStart + slatBottomPad + slatH * 0.5;
    const count = Math.max(2, Math.floor((len - 0.14) / slatPitch));
    for (let i = 0; i <= count; i++) {
      const p = seg.start + 0.07 + (i / count) * (len - 0.14);
      if (seg.axis === 'x') {
        slatPlacements.push({
          x: p,
          y: slatY,
          z: seg.fixed + seg.inwardSign * 0.048,
          h: slatH,
          rotY: 0,
        });
      } else {
        slatPlacements.push({
          x: seg.fixed + seg.inwardSign * 0.048,
          y: slatY,
          z: p,
          h: slatH,
          rotY: Math.PI / 2,
        });
      }
    }
  }

  // Single InstancedMesh for ALL vertical Douglas fir acoustic timber slats (1 draw call!)
  const slatGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(0.048, 1, 0.046));
  const slatInst = new THREE.InstancedMesh(slatGeo, ctx.materials.douglasFir, slatPlacements.length);
  slatInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < slatPlacements.length; i++) {
    const sp = slatPlacements[i];
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.rotation.set(0, sp.rotY, 0);
    dummy.scale.set(1, sp.h, 1);
    dummy.updateMatrix();
    slatInst.setMatrixAt(i, dummy.matrix);
  }
  slatInst.instanceMatrix.needsUpdate = true;
  huddleGroup.add(slatInst);
}

/**
 * Builds The Huddle (X:[20,42], Z:[-14,4]):
 * - Full-height vertical Douglas fir acoustic slat walls with dark acoustic felt backing
 * - Sculpted hanging acoustic felt ceiling baffles (built per-venue in shared.ts)
 * - Clean oak-framed multi-panel LED presentation wall synced live to store & 'gve:huddle-event'
 * - 3-tier modular timber stadium seating with muted earth-tone cushions & step-edge LED glow
 * - Movable curved mid-century lounge chairs, round oak side tables, sleek lectern & portrait Events Kiosk
 */
export function buildTheHuddle(ctx: InteriorBuildContext): () => void {
  const huddleGroup = new THREE.Group();
  huddleGroup.name = 'venue-the-huddle';
  ctx.root.add(huddleGroup);

  // 1. Full-height vertical Douglas fir acoustic slat walls with dark felt backing
  buildDouglasFirAcousticWalls(ctx, huddleGroup);

  // Architectural room header signage mounted cleanly on NW slatted timber wall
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
  const huddleHeaderBack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.52, 1.18, 0.06)),
    ctx.materials.paleWhiteOak,
  );
  huddleHeaderBack.position.set(24.0, INTERIOR_FLOOR_Y + 4.18, -13.62);
  huddleGroup.add(huddleHeaderBack);

  const huddleHeader = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(4.4, 1.08)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: huddleSignTex, roughness: 0.46 })),
  );
  huddleHeader.position.set(24.0, INTERIOR_FLOOR_Y + 4.18, -13.584);
  huddleGroup.add(huddleHeader);

  // =========================================================================
  // 2. OAK-FRAMED MULTI-PANEL LED PRESENTATION WALL (NE Focal Feature Corner)
  // Centered at (37.8, -11.65), angled -28° to face SW across the entire Huddle
  // =========================================================================
  const stageGroup = new THREE.Group();
  stageGroup.name = 'huddle-led-stage';
  stageGroup.position.set(37.8, INTERIOR_FLOOR_Y, -11.65);
  stageGroup.rotation.y = -0.48;
  huddleGroup.add(stageGroup);

  // Clean beveled pale-oak architectural surround framing the multi-panel LED wall
  const mediaWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(5.68, 3.66, 0.28)),
    ctx.materials.paleWhiteOak,
  );
  mediaWall.position.set(0, 2.28, -0.06);
  mediaWall.castShadow = true;
  mediaWall.receiveShadow = true;
  stageGroup.add(mediaWall);

  // Subtle recessed dark acoustic felt shadow reveal around LED bezel
  const shadowTrim = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(5.16, 2.76, 0.05)),
    ctx.materials.acousticFeltDark,
  );
  shadowTrim.position.set(0, 2.35, 0.085);
  stageGroup.add(shadowTrim);

  // Warm hidden vertical cove strips illuminating the oak frame edges
  for (const sx of [-2.86, 2.86]) {
    const wallWash = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.03, 3.4, 0.04)),
      ctx.materials.coveGlow,
    );
    wallWash.position.set(sx, 2.28, -0.14);
    stageGroup.add(wallWash);
  }

  // Anodized matte-charcoal multi-panel LED frame
  const ledBezel = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.88, 2.54, 0.08)),
    ctx.materials.matteBlackMetal,
  );
  ledBezel.position.set(0, 2.35, 0.115);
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
      emissiveIntensity: 0.74,
      roughness: 0.2,
      metalness: 0.06,
    }),
  );
  ctx.emissives.push({ material: ledMat, dayIntensity: 0.6, nightIntensity: 1.08 });

  const ledScreen = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(4.72, 2.36)), ledMat);
  ledScreen.position.set(0, 2.35, 0.16);
  ledScreen.userData.noMerge = true;
  stageGroup.add(ledScreen);

  // Ultra-thin multi-panel fine-pitch architectural micro-bezel hairlines (4×2 seamless LED cabinet grid)
  for (const gx of [-1.18, 0, 1.18]) {
    const vSeam = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.008, 2.36, 0.004)),
      ctx.materials.matteBlackMetal,
    );
    vSeam.position.set(gx, 2.35, 0.164);
    stageGroup.add(vSeam);
  }
  const hSeam = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.72, 0.008, 0.004)),
    ctx.materials.matteBlackMetal,
  );
  hSeam.position.set(0, 2.35, 0.164);
  stageGroup.add(hSeam);

  // Floating fluted pale-oak AV credenza with concealed acoustic fabric speaker grilles
  const credenza = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.96, 0.44, 0.56)),
    ctx.materials.flutedOak,
  );
  credenza.position.set(0, 0.34, 0.26);
  credenza.castShadow = true;
  stageGroup.add(credenza);

  const credTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(5.02, 0.036, 0.58)),
    ctx.materials.paleWhiteOak,
  );
  credTop.position.set(0, 0.578, 0.26);
  stageGroup.add(credTop);

  for (const spx of [-1.85, 1.85]) {
    const grille = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.86, 0.28, 0.03)),
      ctx.materials.acousticFeltDark,
    );
    grille.position.set(spx, 0.34, 0.545);
    stageGroup.add(grille);
  }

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

  drawHuddleLedCanvas(ledCtx, activeEvent, 0, 0);
  ledTexture.needsUpdate = true;

  ctx.updatables.push((dt, _elapsed, state) => {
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
    let slideChanged = false;
    if (slideTimer >= SLIDE_DURATION) {
      slideTimer = 0;
      slideChanged = true;
      const slideCount = activeEvent.slides?.length ?? 1;
      if (slideIdx + 1 < slideCount) {
        slideIdx += 1;
      } else if (!lastStoreEventId) {
        autoCycleEventIdx = (autoCycleEventIdx + 1) % fallbackEvents.length;
        activeEvent = fallbackEvents[autoCycleEventIdx];
        slideIdx = 0;
      } else {
        slideIdx = 0;
      }
    }

    // Only upload periodic LED progress bar frames when camera is near The Huddle
    const dx = state.cameraPosition.x - 31.0;
    const dz = state.cameraPosition.z - -6.0;
    const isNearHuddle = dx * dx + dz * dz <= 32 * 32;
    if (slideChanged || (isNearHuddle && redrawAccum >= 0.5)) {
      redrawAccum = 0;
      drawHuddleLedCanvas(ledCtx, activeEvent, slideIdx, slideTimer / SLIDE_DURATION);
      ledTexture.needsUpdate = true;
    }
  });

  // =========================================================================
  // 3. SLEEK OAK PRESENTER LECTERN & CRISP PORTRAIT EVENTS KIOSK
  // =========================================================================
  const podiumGroup = new THREE.Group();
  podiumGroup.name = 'huddle-presenter-podium';
  podiumGroup.position.set(35.35, INTERIOR_FLOOR_Y, -9.85);
  podiumGroup.rotation.y = -0.58;
  huddleGroup.add(podiumGroup);

  const podFoot = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.66, 0.04, 0.52)),
    ctx.materials.matteBlackMetal,
  );
  podFoot.position.y = 0.02;
  podiumGroup.add(podFoot);

  const podBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.58, 1.08, 0.42)),
    ctx.materials.flutedOak,
  );
  podBase.position.y = 0.58;
  podBase.castShadow = true;
  podiumGroup.add(podBase);

  const podTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.74, 0.048, 0.56)),
    ctx.materials.paleWhiteOak,
  );
  podTop.position.set(0, 1.15, 0.02);
  podTop.rotation.x = 0.22;
  podiumGroup.add(podTop);

  // Presenter notes tablet, water glass & slender gooseneck condenser mic
  const notesTablet = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.32, 0.015, 0.22)),
    ctx.materials.accentBlueGlow,
  );
  notesTablet.position.set(-0.06, 1.182, 0.02);
  notesTablet.rotation.x = 0.22;
  podiumGroup.add(notesTablet);

  const micStem = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.006, 0.008, 0.3, 8)),
    ctx.materials.matteBlackMetal,
  );
  micStem.position.set(0.22, 1.31, -0.1);
  micStem.rotation.x = 0.35;
  podiumGroup.add(micStem);

  const micHead = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.SphereGeometry(0.016, 10, 8)),
    ctx.materials.matteBlackMetal,
  );
  micHead.position.set(0.22, 1.44, -0.04);
  podiumGroup.add(micHead);

  const waterGlass = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.032, 0.028, 0.095, 10)),
    ctx.materials.glassClear,
  );
  waterGlass.position.set(0.24, 1.18, 0.14);
  podiumGroup.add(waterGlass);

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

  // Crisp Portrait Events Kiosk beside NW archway (26.9, -12.95)
  const kioskGroup = new THREE.Group();
  kioskGroup.name = 'huddle-events-kiosk';
  kioskGroup.position.set(26.9, INTERIOR_FLOOR_Y, -12.95);
  huddleGroup.add(kioskGroup);

  const kFoot = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.78, 0.045, 0.44)),
    ctx.materials.matteBlackMetal,
  );
  kFoot.position.y = 0.022;
  kioskGroup.add(kFoot);

  const kStand = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.72, 1.66, 0.32)),
    ctx.materials.paleWhiteOak,
  );
  kStand.position.y = 0.85;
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
        emissiveIntensity: 0.48,
        roughness: 0.22,
      }),
    ),
  );
  kScreen.position.set(0, 1.18, 0.168);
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
  // 4. 3-TIER MODULAR TIMBER STADIUM SEATING WITH MUTED EARTH-TONE CUSHIONS
  // Preserves exact seat heights (0.48, 0.90, 1.32) & positions for all 8 audience NPCs!
  // =========================================================================
  const bleacherGroup = new THREE.Group();
  bleacherGroup.name = 'huddle-tiered-steps';
  huddleGroup.add(bleacherGroup);

  // Rich muted California earth-tone palette: terracotta, sage, ochre, slate blue
  const cushionPalette = [
    ctx.materials.fabricTerracotta,
    ctx.materials.fabricSage,
    ctx.materials.fabricMustard,
    ctx.materials.fabricSlate,
  ];

  for (let t = 0; t < 3; t++) {
    const tierH = 0.42;
    const tierY = INTERIOR_FLOOR_Y + t * tierH;
    const tierZ = -9.6 - t * 0.92;
    const totalH = tierH * (t + 1);

    // Solid Douglas fir bleacher riser box
    const step = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(4.64, totalH, 0.92)),
      ctx.materials.douglasFir,
    );
    step.position.set(23.4, INTERIOR_FLOOR_Y + totalH * 0.5, tierZ);
    step.castShadow = true;
    step.receiveShadow = true;
    bleacherGroup.add(step);

    // Pale white-oak overhanging tread cap + recessed warm LED step-edge glow strip!
    const tread = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(4.68, 0.045, 0.96)),
      ctx.materials.paleWhiteOak,
    );
    tread.position.set(23.4, tierY + tierH - 0.015, tierZ + 0.02);
    tread.receiveShadow = true;
    bleacherGroup.add(tread);

    const stepLed = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(4.46, 0.02, 0.02)),
      ctx.materials.coveGlow,
    );
    stepLed.position.set(23.4, tierY + tierH - 0.048, tierZ + 0.47);
    bleacherGroup.add(stepLed);

    // 4 tailored modular earth-tone woven seat pads across each tier!
    for (let c = 0; c < 4; c++) {
      const cx = 21.75 + c * 1.1;
      const padMat = cushionPalette[(t * 2 + c) % cushionPalette.length];
      const pad = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(1.02, 0.078, 0.66)),
        padMat,
      );
      pad.position.set(cx, tierY + tierH + 0.04, tierZ + 0.04);
      bleacherGroup.add(pad);
    }

    // Accent lumbar throw pillow tucked at outer end of each stadium tier
    const pillow = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.16, 10, 8)),
      cushionPalette[(t + 1) % cushionPalette.length],
    );
    pillow.scale.set(1.25, 0.85, 0.48);
    pillow.position.set(t % 2 === 0 ? 21.35 : 25.45, tierY + tierH + 0.17, tierZ - 0.16);
    pillow.rotation.y = t % 2 === 0 ? 0.3 : -0.3;
    bleacherGroup.add(pillow);
  }
  addAABBCollider(ctx, 'huddle-bleachers', 23.4, -10.55, 4.72, 2.88, 1.38, 'huddle-seating');

  // 3 clickable SeatSpots across the 3 stadium tiers overlooking the LED stage!
  registerHuddleSeat(
    ctx,
    huddleGroup,
    'seat-huddle-tier-1',
    'The Huddle Timber Step (Front Row)',
    [22.4, INTERIOR_FLOOR_Y + 0.06, -9.55],
    [37.4, INTERIOR_FLOOR_Y + 2.3, -11.4],
    [22.4, INTERIOR_FLOOR_Y, -8.55],
    0.48,
  );
  registerHuddleSeat(
    ctx,
    huddleGroup,
    'seat-huddle-tier-2',
    'The Huddle Timber Step (Mid Tier)',
    [24.3, INTERIOR_FLOOR_Y + 0.42, -10.48],
    [37.4, INTERIOR_FLOOR_Y + 2.3, -11.4],
    [24.3, INTERIOR_FLOOR_Y, -8.55],
    0.48,
  );
  registerHuddleSeat(
    ctx,
    huddleGroup,
    'seat-huddle-tier-3',
    'The Huddle Timber Step (Upper Tier)',
    [23.4, INTERIOR_FLOOR_Y + 0.84, -11.4],
    [37.4, INTERIOR_FLOOR_Y + 2.3, -11.4],
    [23.4, INTERIOR_FLOOR_Y, -8.55],
    0.48,
  );

  // =========================================================================
  // 5. SW MODULAR LOUNGE, MOVABLE CURVED CHAIRS & ROUND OAK SIDE TABLES
  // =========================================================================
  const modGroup = new THREE.Group();
  modGroup.name = 'huddle-modular-lounge';
  huddleGroup.add(modGroup);

  // Warm woven wool acoustic area rug (tucked cleanly south/east of the Café ↔ Huddle portal lane)
  const rug = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(5.1, 0.014, 3.3)),
    ctx.materials.fabricOatmeal,
  );
  rug.position.set(24.25, INTERIOR_FLOOR_Y + 0.007, 1.35);
  rug.receiveShadow = true;
  modGroup.add(rug);

  // Linear modular community sofa on pale-oak plinth base (west arm opened for wide Café ↔ Huddle walkthrough!)
  const plinth1 = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.64, 0.12, 0.88)),
    ctx.materials.paleWhiteOak,
  );
  plinth1.position.set(23.8, INTERIOR_FLOOR_Y + 0.06, 2.35);
  modGroup.add(plinth1);

  const sofaSeat1 = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.6, 0.3, 0.86)),
    ctx.materials.boucleCream,
  );
  sofaSeat1.position.set(23.8, INTERIOR_FLOOR_Y + 0.27, 2.35);
  sofaSeat1.castShadow = true;
  modGroup.add(sofaSeat1);

  const sofaBack1 = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.6, 0.46, 0.18)),
    ctx.materials.fabricSlate,
  );
  sofaBack1.position.set(23.8, INTERIOR_FLOOR_Y + 0.62, 2.7);
  modGroup.add(sofaBack1);

  // Tailored west end-armrest sitting flush atop sofaSeat1 (Y>=0.42) & stopping cleanly before sofaBack1 (Z<=2.61)
  const sofaWestArm = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.18, 0.32, 0.69)),
    ctx.materials.fabricSlate,
  );
  sofaWestArm.position.set(22.09, INTERIOR_FLOOR_Y + 0.58, 2.265);
  modGroup.add(sofaWestArm);

  // Earth-tone throw pillows on modular sofa
  for (const [px, pz, rot, mat] of [
    [22.32, 2.48, 0.35, ctx.materials.fabricTerracotta],
    [25.25, 2.52, -0.25, ctx.materials.fabricMustard],
  ] as const) {
    const pil = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.18, 10, 8)),
      mat,
    );
    pil.scale.set(1.2, 0.88, 0.48);
    pil.position.set(px, INTERIOR_FLOOR_Y + 0.56, pz);
    pil.rotation.y = rot;
    modGroup.add(pil);
  }

  // Round sculpted pale-oak coffee table + round oak side table beside sofa
  const roundSideTables: Array<{ x: number; z: number; r: number; h: number }> = [
    { x: 23.9, z: 0.65, r: 0.56, h: 0.42 },
    { x: 26.25, z: 2.58, r: 0.34, h: 0.52 },
  ];
  for (const rt of roundSideTables) {
    const tTop = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(rt.r, rt.r * 0.98, 0.044, 22)),
      ctx.materials.paleWhiteOak,
    );
    tTop.position.set(rt.x, INTERIOR_FLOOR_Y + rt.h, rt.z);
    tTop.castShadow = true;
    tTop.receiveShadow = true;
    modGroup.add(tTop);

    const tPed = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(rt.r * 0.34, rt.r * 0.42, rt.h - 0.02, 16)),
      ctx.materials.flutedOak,
    );
    tPed.position.set(rt.x, INTERIOR_FLOOR_Y + (rt.h - 0.02) * 0.5, rt.z);
    modGroup.add(tPed);
  }

  // Movable curved mid-century lounge chair flanking SW lounge (clear of portal X:[28,34]!)
  const loungeArmchair = buildSculptedMidCenturyChair(
    ctx,
    ctx.materials.cafeTerracottaShell,
    ctx.materials.paleWhiteOak,
  );
  loungeArmchair.position.set(26.62, INTERIOR_FLOOR_Y, 0.92);
  loungeArmchair.rotation.y = 2.45; // Angled warmly toward LED wall & lounge
  modGroup.add(loungeArmchair);

  // Tufted muted earth-tone acoustic felt ottomans (sage ottoman shifted cleanly clear of Café ↔ Huddle foyer!)
  const ottomans: Array<{ x: number; z: number; mat: THREE.Material }> = [
    { x: 25.6, z: 0.35, mat: ctx.materials.fabricTerracotta },
    { x: 23.85, z: -0.6, mat: ctx.materials.fabricSage },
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
  addCylinderCollider(ctx, 'huddle-low-table', 23.9, 0.65, 0.6, 0.5, 'huddle-table');
  addCylinderCollider(ctx, 'huddle-side-table', 26.25, 2.58, 0.38, 0.56, 'huddle-table');

  registerHuddleSeat(
    ctx,
    huddleGroup,
    'seat-huddle-lounge-1',
    'The Huddle Modular Lounge (South-West)',
    [22.8, INTERIOR_FLOOR_Y + 0.04, 2.25],
    [37.4, INTERIOR_FLOOR_Y + 2.3, -11.4],
    [22.8, INTERIOR_FLOOR_Y, 1.45],
  );
  registerHuddleSeat(
    ctx,
    huddleGroup,
    'seat-huddle-lounge-2',
    'The Huddle Modular Lounge (South-East)',
    [24.8, INTERIOR_FLOOR_Y + 0.04, 2.25],
    [37.4, INTERIOR_FLOOR_Y + 2.3, -11.4],
    [24.8, INTERIOR_FLOOR_Y, 1.45],
  );
  registerHuddleSeat(
    ctx,
    huddleGroup,
    'seat-huddle-lounge-3',
    'The Huddle Acoustic Ottoman',
    [25.6, INTERIOR_FLOOR_Y + 0.04, 0.35],
    [37.4, INTERIOR_FLOOR_Y + 2.3, -11.4],
    [25.6, INTERIOR_FLOOR_Y, -0.55],
  );

  // =========================================================================
  // 6. SE COLLABORATIVE WORKSHOP TABLE & SCULPTED MID-CENTURY CHAIRS
  // =========================================================================
  const seWorkTable = buildOakDisplayTable(
    ctx,
    2.42,
    1.12,
    0.76,
    ctx.materials.paleWhiteOak,
    ctx.materials.douglasFir,
  );
  seWorkTable.position.set(38.0, INTERIOR_FLOOR_Y, 1.2);
  huddleGroup.add(seWorkTable);

  // Workshop tabletop notebooks & ceramic mugs
  const notebook = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.24, 0.022, 0.32)),
    ctx.materials.fabricSlate,
  );
  notebook.position.set(38.55, INTERIOR_FLOOR_Y + 0.775, 1.05);
  notebook.rotation.y = 0.18;
  const workMug = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.09, 10)),
    ctx.materials.creamCeramic,
  );
  workMug.position.set(38.18, INTERIOR_FLOOR_Y + 0.805, 0.92);
  huddleGroup.add(notebook, workMug);

  addAABBCollider(ctx, 'huddle-se-table', 38.0, 1.2, 2.48, 1.18, 0.85, 'huddle-table');

  const chairDefs: Array<{ x: number; z: number; rotY: number; mat: THREE.Material; seat: boolean }> = [
    { x: 37.3, z: 2.02, rotY: Math.PI, mat: ctx.materials.cafeSageShell, seat: true },
    { x: 38.7, z: 2.02, rotY: Math.PI, mat: ctx.materials.cafeTerracottaShell, seat: true },
    { x: 37.3, z: 0.38, rotY: 0, mat: ctx.materials.cafeCreamShell, seat: false },
    { x: 38.7, z: 0.38, rotY: 0, mat: ctx.materials.fabricSlate, seat: false },
  ];
  let wSeatIdx = 1;
  for (const cd of chairDefs) {
    const ch = buildSculptedMidCenturyChair(ctx, cd.mat, ctx.materials.douglasFir);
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
        [37.4, INTERIOR_FLOOR_Y + 2.3, -11.4],
        [cd.x, INTERIOR_FLOOR_Y, cd.z + 0.82],
      );
      wSeatIdx++;
    }
  }

  // Two sculptural indoor California trees framing The Huddle's sunlit glass terrace corners
  const seTree = buildPottedIndoorTree(ctx, 'ficus', 'cream', 1.05, 401);
  seTree.position.set(41.05, INTERIOR_FLOOR_Y, 3.08);
  huddleGroup.add(seTree);
  addCylinderCollider(ctx, 'huddle-tree-se', 41.05, 3.08, 0.4, 2.3, 'huddle-planter');

  const swTree = buildPottedIndoorTree(ctx, 'olive', 'terracotta', 0.98, 409);
  swTree.position.set(20.92, INTERIOR_FLOOR_Y, 3.18);
  huddleGroup.add(swTree);
  addCylinderCollider(ctx, 'huddle-tree-sw', 20.92, 3.18, 0.4, 2.2, 'huddle-planter');

  // Warm suspended architectural pendant globes inside The Huddle
  for (const [px, pz, drop] of [
    [23.8, 0.9, 4.15],
    [38.0, 1.2, 4.15],
    [24.0, -8.8, 4.65],
    [34.0, -8.6, 4.65],
  ]) {
    const pend = buildPendantLight(ctx, STANDARD_CEILING_Y, INTERIOR_FLOOR_Y + drop, 0.2);
    pend.position.set(px, 0, pz);
    huddleGroup.add(pend);
  }

  return () => {
    window.removeEventListener('gve:huddle-event', onCustomHuddleEvent);
  };
}
