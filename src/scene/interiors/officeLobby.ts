import * as THREE from 'three';
import {
  INTERIOR_FLOOR_Y,
  OFFICE_VESTIBULE_BOUNDS,
  STANDARD_CEILING_Y,
  TERRACE_Y,
} from '../siteLayout';
import {
  buildPendantLight,
  buildPottedIndoorTree,
  makeCanvas2D,
  type InteriorBuildContext,
} from './shared';

/**
 * Renders the refined backlit Google architectural wordmark texture mounted on the
 * smooth birch feature wall behind reception (clean frosted-white backlit typography
 * with subtle warm architectural halo and understated Google 4-color accent bar).
 */
function createLobbyBacklitLogoTexture(ctx: InteriorBuildContext): THREE.CanvasTexture {
  const W = 1024;
  const H = 320;
  const [canvas, c] = makeCanvas2D(W, H);

  c.clearRect(0, 0, W, H);

  // Soft radial backlit aura behind wordmark so it reads clearly through sunlit exterior glass
  const glow = c.createRadialGradient(W * 0.5, H * 0.46, 20, W * 0.5, H * 0.46, 360);
  glow.addColorStop(0, 'rgba(255, 250, 238, 0.36)');
  glow.addColorStop(0.55, 'rgba(255, 245, 224, 0.14)');
  glow.addColorStop(1, 'rgba(255, 245, 224, 0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, W, H);

  // Subtle architectural backlit Google wordmark (crisp Google Sans letters)
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '600 132px "Google Sans", "Product Sans", "Plus Jakarta Sans", Inter, sans-serif';
  c.shadowColor = 'rgba(255, 246, 226, 0.85)';
  c.shadowBlur = 22;
  c.fillStyle = '#ffffff';
  c.fillText('Google', W * 0.5, H * 0.42);

  // Refined subtitle underneath wordmark
  c.shadowBlur = 8;
  c.fillStyle = 'rgba(248, 244, 236, 0.9)';
  c.font = '600 26px "Space Grotesk", Inter, sans-serif';
  c.fillText('GRADIENT CANOPY  ·  2000 N. SHORELINE BLVD', W * 0.5, H * 0.74);

  // Crisp subtle 4-color architectural hairline below
  c.shadowBlur = 0;
  const barW = 240;
  const x0 = (W - barW) * 0.5;
  const cols = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  cols.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(x0 + i * (barW / 4), H * 0.86, barW / 4 - 3, 5);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Renders the sleek dark-mode campus security / guest check-in UI shown on the
 * reception desk's dual widescreen monitors.
 */
function createReceptionMonitorTexture(
  ctx: InteriorBuildContext,
  variant: 'checkin' | 'security',
): THREE.CanvasTexture {
  const W = 512;
  const H = 320;
  const [canvas, c] = makeCanvas2D(W, H);

  c.fillStyle = '#111622';
  c.fillRect(0, 0, W, H);

  // Google 4-color top status hairline
  const cols = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  cols.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(i * (W / 4), 0, W / 4, 6);
  });

  c.fillStyle = '#e2e8f0';
  c.font = '700 22px "Plus Jakarta Sans", Inter, sans-serif';
  c.textAlign = 'left';
  c.fillText(
    variant === 'checkin' ? 'Guest Badge Check-In · Lobby West' : 'Gradient Canopy · Building Ops',
    24,
    44,
  );

  if (variant === 'checkin') {
    const cards = [
      { label: 'Pre-Registered Guests', val: '18 Today', col: '#4285F4' },
      { label: 'Turnstile Lanes 1–3', val: 'Active · Optical', col: '#34A853' },
      { label: 'Visitor Experience', val: 'Public Open', col: '#FBBC04' },
    ];
    cards.forEach((card, idx) => {
      const cy = 76 + idx * 72;
      c.fillStyle = '#1b2334';
      c.fillRect(24, cy, W - 48, 56);
      c.fillStyle = card.col;
      c.fillRect(24, cy, 6, 56);
      c.fillStyle = '#94a3b8';
      c.font = '500 15px Inter, sans-serif';
      c.fillText(card.label, 44, cy + 22);
      c.fillStyle = '#f8fafc';
      c.font = '700 18px Inter, sans-serif';
      c.fillText(card.val, 44, cy + 44);
    });
  } else {
    // Live campus floorplan / badge access overview graphic
    c.strokeStyle = '#334155';
    c.lineWidth = 2;
    c.strokeRect(24, 72, 290, 212);
    c.fillStyle = '#1e293b';
    c.fillRect(26, 74, 286, 208);

    c.strokeStyle = '#38bdf8';
    c.lineWidth = 3;
    c.strokeRect(52, 110, 230, 120);
    c.fillStyle = '#34A853';
    for (const bx of [100, 168, 236]) {
      c.beginPath();
      c.arc(bx, 170, 9, 0, Math.PI * 2);
      c.fill();
    }

    c.fillStyle = '#1b2334';
    c.fillRect(332, 72, 156, 212);
    c.fillStyle = '#93c5fd';
    c.font = '700 16px Inter, sans-serif';
    c.fillText('SOLAR OUTPUT', 346, 108);
    c.fillStyle = '#ffffff';
    c.font = '700 28px "Space Grotesk", sans-serif';
    c.fillText('3.9 MW', 346, 146);
    c.fillStyle = '#34A853';
    c.font = '600 14px Inter, sans-serif';
    c.fillText('ALL LANES CLEAR', 346, 198);
    c.fillStyle = '#94a3b8';
    c.fillText('100% ALL-ELECTRIC', 346, 230);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Builds the sleek curved pale-oak & honed marble security reception desk
 * positioned at (X = -42.0, Z = -1.85), leaving (X = -42.0, Z = -2.8) 100% open
 * behind the desk for the lobby receptionist!
 */
function buildCurvedReceptionDesk(ctx: InteriorBuildContext): THREE.Group {
  const desk = new THREE.Group();
  desk.name = 'office-lobby-reception-desk';

  // Curved C-arc counter footprint facing South (+Z) toward the protruding glass doors!
  // Note: ExtrudeGeometry rotated -PI/2 maps shape (x, y) -> world (x, z = -y).
  // So shapeY < 0 maps to world +Z (south front), shapeY > 0 maps to world -Z (north back).
  const createArcShape = (rOut: number, rIn: number): THREE.Shape => {
    const s = new THREE.Shape();
    const aStart = -Math.PI * 0.84; // West wing tip
    const aEnd = -Math.PI * 0.16; // East wing tip
    s.absarc(0, 1.85, rOut, aStart, aEnd, false);
    s.absarc(0, 1.85, rIn, aEnd, aStart, true);
    s.closePath();
    return s;
  };

  // 1. Recessed matte-bronze base plinth + warm floating LED toe-kick glow
  const kickGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(createArcShape(2.48, 1.78), {
      depth: 0.09,
      bevelEnabled: false,
      curveSegments: 26,
    }),
  );
  kickGeo.rotateX(-Math.PI / 2);
  const kick = new THREE.Mesh(kickGeo, ctx.materials.matteDarkBronze);
  desk.add(kick);

  const toeGlowGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(createArcShape(2.5, 2.42), {
      depth: 0.025,
      bevelEnabled: false,
      curveSegments: 26,
    }),
  );
  toeGlowGeo.rotateX(-Math.PI / 2);
  const toeGlow = new THREE.Mesh(toeGlowGeo, ctx.materials.coveGlow);
  toeGlow.position.y = 0.03;
  desk.add(toeGlow);

  // 2. Sculpted fluted pale-oak monolithic curved body (0.09..0.98m)
  const bodyGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(createArcShape(2.58, 1.72), {
      depth: 0.89,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 28,
    }),
  );
  bodyGeo.rotateX(-Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, ctx.materials.flutedOak);
  body.position.y = 0.09;
  body.castShadow = true;
  body.receiveShadow = true;
  desk.add(body);

  // 3. Crisp cantilevered pale white-oak & honed marble transaction top slab (y = 0.98..1.05m)
  const topGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(createArcShape(2.64, 1.66), {
      depth: 0.058,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 28,
    }),
  );
  topGeo.rotateX(-Math.PI / 2);
  const topSlab = new THREE.Mesh(topGeo, ctx.materials.paleWhiteOak);
  topSlab.position.y = 0.99;
  topSlab.receiveShadow = true;
  desk.add(topSlab);

  // Subtle marble inlay guest sign-in transaction pad on the curved front center
  const inlayGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(createArcShape(2.61, 2.18), {
      depth: 0.014,
      bevelEnabled: false,
      curveSegments: 24,
    }),
  );
  inlayGeo.rotateX(-Math.PI / 2);
  const inlay = new THREE.Mesh(inlayGeo, ctx.materials.honedMarble);
  inlay.position.y = 1.052;
  desk.add(inlay);

  // 4. Dual Widescreen Monitors facing receptionist (angled slightly inward)
  const monCheckinTex = createReceptionMonitorTexture(ctx, 'checkin');
  const monSecTex = createReceptionMonitorTexture(ctx, 'security');
  const monConfigs: Array<{ x: number; z: number; rotY: number; tex: THREE.CanvasTexture }> = [
    { x: -0.44, z: 0.24, rotY: Math.PI + 0.16, tex: monCheckinTex },
    { x: 0.44, z: 0.24, rotY: Math.PI - 0.16, tex: monSecTex },
  ];

  for (const mc of monConfigs) {
    const mGroup = new THREE.Group();
    mGroup.position.set(mc.x, 1.06, mc.z);
    mGroup.rotation.y = mc.rotY;
    desk.add(mGroup);

    // Slim brushed-steel stand base & neck
    const base = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.18, 0.015, 0.14)),
      ctx.materials.brushedSteel,
    );
    base.position.y = 0.008;
    const neck = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.016, 0.018, 0.24, 10)),
      ctx.materials.brushedSteel,
    );
    neck.position.set(0, 0.13, -0.02);
    mGroup.add(base, neck);

    // Sleek matte-black thin-bezel aluminum monitor back (visible cleanly from front lobby!)
    const chassis = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.62, 0.37, 0.026)),
      ctx.materials.matteBlackMetal,
    );
    chassis.position.set(0, 0.34, 0);
    mGroup.add(chassis);

    const scrMat = ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({
        map: mc.tex,
        emissiveMap: mc.tex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.55,
        roughness: 0.16,
      }),
    );
    const screen = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(0.58, 0.335)), scrMat);
    screen.position.set(0, 0.34, 0.015);
    mGroup.add(screen);
  }

  // Sleek guest check-in tablet stand & ceramic bud vase on east/west guest counter wings
  const tabletStand = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.24, 0.18, 0.022)),
    ctx.materials.matteBlackMetal,
  );
  tabletStand.position.set(1.18, 1.15, 0.32);
  tabletStand.rotation.set(-0.42, 0.28, 0);
  const tabletScreen = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(0.21, 0.15)),
    ctx.materials.accentBlueGlow,
  );
  tabletScreen.position.set(1.186, 1.158, 0.332);
  tabletScreen.rotation.set(-0.42, 0.28, 0);
  desk.add(tabletStand, tabletScreen);

  const vase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.048, 0.068, 0.22, 14)),
    ctx.materials.creamCeramic,
  );
  vase.position.set(-1.32, 1.17, 0.24);
  const stem = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.DodecahedronGeometry(0.09, 1)),
    ctx.materials.oliveFoliage,
  );
  stem.scale.set(1.1, 1.35, 1.0);
  stem.position.set(-1.32, 1.36, 0.24);
  desk.add(vase, stem);

  return desk;
}

/**
 * Builds the row of 3 brushed-steel optical badge turnstile gates across Z = -7.5
 * (4 sculpted rounded-capsule brushed-steel pedestals framing 3 tempered-glass optical lanes,
 * plus flanking security glass wing barriers connecting cleanly to the side walls).
 */
function buildOpticalBadgeTurnstiles(ctx: InteriorBuildContext): THREE.Group {
  const gateGroup = new THREE.Group();
  gateGroup.name = 'office-lobby-optical-turnstiles';

  const laneGreenMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d1fae5',
      emissive: new THREE.Color('#34A853'),
      emissiveIntensity: 1.05,
      roughness: 0.2,
    }),
  );
  ctx.emissives.push({ material: laneGreenMat, dayIntensity: 0.85, nightIntensity: 1.75 });

  const badgePadMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#dbeafe',
      emissive: new THREE.Color('#4285F4'),
      emissiveIntensity: 0.9,
      roughness: 0.18,
    }),
  );
  ctx.emissives.push({ material: badgePadMat, dayIntensity: 0.72, nightIntensity: 1.55 });

  // 4 brushed-steel optical turnstile pedestals creating 3 crisp badge lanes at X = -44.2, -42.0, -39.8
  const pedestalXs = [-45.3, -43.1, -40.9, -38.7];
  const pedLen = 1.44;
  const pedW = 0.24;
  const pedH = 0.96;

  for (let i = 0; i < pedestalXs.length; i++) {
    const px = pedestalXs[i];
    const ped = new THREE.Group();
    ped.position.set(px, 0, 0);
    gateGroup.add(ped);

    // Main brushed-steel chassis body with rounded front & rear cylindrical end-caps
    const midBox = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(pedW, pedH, pedLen - pedW)),
      ctx.materials.brushedSteel,
    );
    midBox.position.y = pedH * 0.5;
    midBox.castShadow = true;
    midBox.receiveShadow = true;
    ped.add(midBox);

    for (const endSign of [-1, 1]) {
      const cap = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(pedW * 0.5, pedW * 0.5, pedH, 16)),
        ctx.materials.brushedSteel,
      );
      cap.position.set(0, pedH * 0.5, endSign * (pedLen * 0.5 - pedW * 0.5));
      ped.add(cap);
    }

    // Sleek glossy dark glass top deck + illuminated RFID badge-tap target pad on south entry end
    const topDeck = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(pedW - 0.04, 0.025, pedLen - 0.08)),
      ctx.materials.matteBlackMetal,
    );
    topDeck.position.y = pedH + 0.012;
    ped.add(topDeck);

    const rfidPad = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.11, 0.012, 0.16)),
      badgePadMat,
    );
    rfidPad.position.set(0, pedH + 0.026, pedLen * 0.5 - 0.24);
    ped.add(rfidPad);

    // Glowing green optical lane status arrow bar on South entry end-cap
    const statusLed = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.1, 0.035, 0.02)),
      laneGreenMat,
    );
    statusLed.position.set(0, pedH - 0.14, pedLen * 0.5 + 0.008);
    ped.add(statusLed);

    // Slim recessed dark toe-kick base
    const baseKick = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(pedW - 0.03, 0.05, pedLen - 0.04)),
      ctx.materials.matteBlackMetal,
    );
    baseKick.position.y = 0.025;
    ped.add(baseKick);
  }

  // 3 pairs of sleek clear tempered-glass optical swing gates across the 3 lanes
  for (let lane = 0; lane < 3; lane++) {
    const laneCenterX = (pedestalXs[lane] + pedestalXs[lane + 1]) * 0.5;
    const laneSpan = pedestalXs[lane + 1] - pedestalXs[lane] - pedW; // 1.96m clear lane
    const wingW = laneSpan * 0.44;
    for (const side of [-1, 1]) {
      const glassWing = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(wingW, 0.84, 0.022)),
        ctx.materials.glassClear,
      );
      glassWing.position.set(laneCenterX + side * (wingW * 0.5 + 0.04), 0.54, 0.08);
      gateGroup.add(glassWing);

      // Crisp etched top edge stripe so glass gates read cleanly from the street/vestibule
      const edgeTrim = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(wingW, 0.018, 0.026)),
        ctx.materials.brushedSteel,
      );
      edgeTrim.position.set(laneCenterX + side * (wingW * 0.5 + 0.04), 0.96, 0.08);
      gateGroup.add(edgeTrim);
    }
  }

  // Flanking glass security barrier panels sealing outer sides cleanly to West glass (-47.7) & East birch (-36.3)
  const flankSpans: Array<[number, number]> = [
    [-47.7, -45.45],
    [-38.55, -36.3],
  ];
  for (const [x0, x1] of flankSpans) {
    const fw = x1 - x0;
    const fMid = (x0 + x1) * 0.5;
    const panel = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(fw, 1.12, 0.03)),
      ctx.materials.glassClear,
    );
    panel.position.set(fMid, 0.62, 0.0);
    const rail = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(fw, 0.045, 0.055)),
      ctx.materials.brushedSteel,
    );
    rail.position.set(fMid, 1.18, 0.0);
    const post = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 1.18, 10)),
      ctx.materials.brushedSteel,
    );
    post.position.set(fMid, 0.59, 0.0);
    gateGroup.add(panel, rail, post);
  }

  return gateGroup;
}

/**
 * Builds the sleek Gradient Canopy Office Reception Lobby (`X: [-48, -36], Z: [-14, 6.45]`,
 * `y = INTERIOR_FLOOR_Y = 0.98m`) visible straight through the protruding vertical-cedar
 * glass Office Entrance pavilion (Googlers & Guests Only):
 * - Continuous pale terrazzo lobby floor extending smoothly into the protruding vestibule
 * - Smooth pale birch North accent wall with subtle backlit Google logo & warm grazing cove
 * - Sleek curved pale-oak security reception desk (`X = -42.0, Z = -1.85`) with dual monitors
 *   (leaving `X = -42.0, Z = -2.8` cleanly open behind the desk for the lobby receptionist!)
 * - Row of 3 brushed-steel optical badge turnstile gates (`Z = -7.5`)
 * - Minimalist visitor waiting bench + travertine side table on the west side
 * - 2 lush potted indoor olive/ficus trees framing the glass entrance sightline
 */
export function buildOfficeLobby(ctx: InteriorBuildContext): void {
  const lobbyGroup = new THREE.Group();
  lobbyGroup.name = 'venue-office-reception-lobby';
  ctx.root.add(lobbyGroup);

  const floorY = INTERIOR_FLOOR_Y;
  const fullH = STANDARD_CEILING_Y - 0.05 - floorY; // ~6.13m cleanly to acoustic ceiling

  // =========================================================================
  // 1. CONTINUOUS PALE TERRAZZO FLOOR EXTENDING INTO PROTRUDING VESTIBULE (Z:[4.0, 6.48])
  //    Meets shared.ts's baseFloor seamlessly at Z = 4.0 with zero Z-fighting!
  // =========================================================================
  const vestMinX = OFFICE_VESTIBULE_BOUNDS.minX + 0.16; // -47.84
  const vestMaxX = OFFICE_VESTIBULE_BOUNDS.maxX - 0.16; // -36.16
  const vestMinZ = OFFICE_VESTIBULE_BOUNDS.minZ; // 4.0
  const vestMaxZ = OFFICE_VESTIBULE_BOUNDS.maxZ - 0.12; // 6.48 (cleanly inside Z=6.6 glass!)
  const vestW = vestMaxX - vestMinX;
  const vestD = vestMaxZ - vestMinZ;
  const vestCx = (vestMinX + vestMaxX) * 0.5;
  const vestCz = (vestMinZ + vestMaxZ) * 0.5;

  const vestFloorGeo = ctx.registry.trackGeo(new THREE.PlaneGeometry(vestW, vestD));
  vestFloorGeo.rotateX(-Math.PI / 2);
  const vestFloor = new THREE.Mesh(vestFloorGeo, ctx.materials.terrazzoFloor);
  vestFloor.position.set(vestCx, floorY, vestCz);
  vestFloor.receiveShadow = true;
  lobbyGroup.add(vestFloor);

  // Subtle architectural stone floor plinth apron beneath vestibule terrazzo (TERRACE_Y -> floorY)
  const vestApron = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(vestW + 0.04, 0.022, vestD + 0.04)),
    ctx.materials.travertine,
  );
  vestApron.position.set(vestCx, TERRACE_Y + 0.008, vestCz);
  vestApron.receiveShadow = true;
  lobbyGroup.add(vestApron);

  // Dark-charcoal recessed architectural walk-off entrance mat inside the stainless double doors (X=-41.5)
  const entryMat = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.2, 0.008, 1.45)),
    ctx.materials.acousticFeltDark,
  );
  entryMat.position.set(-41.5, floorY + 0.004, 5.42);
  entryMat.receiveShadow = true;
  lobbyGroup.add(entryMat);

  // =========================================================================
  // 2. SMOOTH BIRCH ACCENT WALL WITH SUBTLE BACKLIT GOOGLE LOGO & EAST BIRCH CLADDING
  // =========================================================================
  // North Accent Wall (Z = -13.76, X:[-47.78, -36.22])
  const northBirchWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(11.56, fullH, 0.1)),
    ctx.materials.paleBirchPanel,
  );
  northBirchWall.position.set(-42.0, floorY + fullH * 0.5, -13.76);
  northBirchWall.receiveShadow = true;
  lobbyGroup.add(northBirchWall);

  // East Dividing Wall inner smooth pale-birch architectural cladding (X = -36.22, Z:[-13.78, 3.82])
  const eastBirchWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.1, fullH, 17.6)),
    ctx.materials.paleBirchPanel,
  );
  eastBirchWall.position.set(-36.22, floorY + fullH * 0.5, -4.98);
  eastBirchWall.receiveShadow = true;
  lobbyGroup.add(eastBirchWall);

  // Crisp recessed matte-black architectural baseboards along North & East birch walls
  const northBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(11.56, 0.075, 0.12)),
    ctx.materials.matteBlackMetal,
  );
  northBase.position.set(-42.0, floorY + 0.038, -13.76);
  const eastBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.12, 0.075, 17.6)),
    ctx.materials.matteBlackMetal,
  );
  eastBase.position.set(-36.22, floorY + 0.038, -4.98);
  lobbyGroup.add(northBase, eastBase);

  // Subtle warm top architectural grazing LED cove washing down the North birch accent wall
  const northWallWash = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(10.8, 0.035, 0.08)),
    ctx.materials.coveGlow,
  );
  northWallWash.position.set(-42.0, floorY + fullH - 0.14, -13.66);
  lobbyGroup.add(northWallWash);

  // Sleek Backlit Architectural Google Logo mounted high & unobstructed on the North birch accent wall!
  const logoTex = createLobbyBacklitLogoTexture(ctx);
  const logoMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      map: logoTex,
      emissiveMap: logoTex,
      emissive: new THREE.Color('#fff9ee'),
      emissiveIntensity: 1.05,
      transparent: true,
      roughness: 0.25,
      depthWrite: false,
    }),
  );
  ctx.emissives.push({ material: logoMat, dayIntensity: 0.95, nightIntensity: 1.75 });

  const logoMesh = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(5.2, 1.62)), logoMat);
  logoMesh.position.set(-42.0, floorY + 3.45, -13.68);
  lobbyGroup.add(logoMesh);

  // Refined East-wall workplace directory plaque ("Gradient Canopy · North Offices · Googlers & Guests")
  const dirTex = ctx.textures.createSignageTexture({
    title: 'Gradient Canopy Offices',
    subtitle: 'Level 1 Security Reception · Level 2 Workspace Canopy',
    badge: 'Googlers & Registered Guests Only',
    bgColor: '#f6f3ed',
    textColor: '#202124',
    accentColor: '#4285F4',
    googleDots: true,
    width: 1024,
    height: 256,
  });
  const dirFrame = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.055, 0.72, 2.52)),
    ctx.materials.paleWhiteOak,
  );
  dirFrame.position.set(-36.3, floorY + 2.15, 0.6);
  const dirFace = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(2.42, 0.62)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: dirTex, roughness: 0.42 })),
  );
  dirFace.rotation.y = -Math.PI / 2;
  dirFace.position.set(-36.332, floorY + 2.15, 0.6);
  lobbyGroup.add(dirFrame, dirFace);

  // =========================================================================
  // 3. SLEEK CURVED PALE-OAK SECURITY RECEPTION DESK (X = -42.0, Z = -1.85)
  //    Leaves X = -42.0, Z = -2.8 completely clear behind desk for lobby receptionist!
  // =========================================================================
  const receptionDesk = buildCurvedReceptionDesk(ctx);
  receptionDesk.position.set(-42.0, floorY, -1.85);
  lobbyGroup.add(receptionDesk);

  // Trio of warm suspended architectural glass globe pendants glowing softly over the reception desk
  for (const px of [-43.3, -42.0, -40.7]) {
    const pend = buildPendantLight(ctx, STANDARD_CEILING_Y - 0.05, floorY + 3.45, 0.16);
    pend.position.set(px, 0, -1.65);
    lobbyGroup.add(pend);
  }

  // =========================================================================
  // 4. ROW OF 3 BRUSHED-STEEL OPTICAL BADGE TURNSTILE GATES (Z = -7.5)
  // =========================================================================
  const turnstiles = buildOpticalBadgeTurnstiles(ctx);
  turnstiles.position.set(0, floorY, -7.5);
  lobbyGroup.add(turnstiles);

  // Subtle overhead architectural security gate canopy beam above turnstiles
  const gateHeader = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(8.2, 0.12, 0.24)),
    ctx.materials.paleWhiteOak,
  );
  gateHeader.position.set(-42.0, floorY + 4.35, -7.5);
  const gateGlow = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.9, 0.025, 0.08)),
    ctx.materials.coveGlow,
  );
  gateGlow.position.set(-42.0, floorY + 4.28, -7.5);
  lobbyGroup.add(gateHeader, gateGlow);

  // =========================================================================
  // 5. MINIMAL VISITOR WAITING BENCH & TRAVERTINE SIDE TABLE (West Side, X = -46.25, Z = 0.25)
  // =========================================================================
  const waitGroup = new THREE.Group();
  waitGroup.name = 'office-lobby-waiting-bench';
  waitGroup.position.set(-46.25, floorY, 0.25);
  lobbyGroup.add(waitGroup);

  // Floating pale-oak architectural bench plinth
  const benchBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.66, 0.1, 3.1)),
    ctx.materials.matteDarkBronze,
  );
  benchBase.position.y = 0.05;
  const benchSlab = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.76, 0.24, 3.35)),
    ctx.materials.paleWhiteOak,
  );
  benchSlab.position.y = 0.22;
  benchSlab.castShadow = true;
  benchSlab.receiveShadow = true;
  const benchCushion = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.7, 0.11, 3.22)),
    ctx.materials.boucleCream,
  );
  benchCushion.position.y = 0.395;
  benchCushion.receiveShadow = true;
  waitGroup.add(benchBase, benchSlab, benchCushion);

  // Two tailored bolster pillows resting cleanly on the minimalist visitor waiting bench
  for (const [bz, mat] of [
    [-0.95, ctx.materials.fabricSlate],
    [0.95, ctx.materials.fabricSage],
  ] as const) {
    const bolster = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.56, 14)),
      mat,
    );
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(-0.22, 0.53, bz);
    waitGroup.add(bolster);
  }

  // Sculptural round travertine visitor side table right beside the waiting bench
  const sideTable = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.32, 0.28, 0.44, 20)),
    ctx.materials.travertine,
  );
  sideTable.position.set(0.08, 0.22, 2.08);
  sideTable.castShadow = true;
  sideTable.receiveShadow = true;
  waitGroup.add(sideTable);

  // =========================================================================
  // 6. 2 LUSH POTTED INDOOR OLIVE & FICUS TREES FRAMING THE GLASS LOBBY VIEW
  // =========================================================================
  const westOliveTree = buildPottedIndoorTree(ctx, 'olive', 'cream', 1.22, 701);
  westOliveTree.position.set(-46.55, floorY, 3.35);
  lobbyGroup.add(westOliveTree);

  const eastFicusTree = buildPottedIndoorTree(ctx, 'ficus', 'terracotta', 1.24, 709);
  eastFicusTree.position.set(-37.45, floorY, 3.35);
  lobbyGroup.add(eastFicusTree);
}
