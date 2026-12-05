import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import {
  CAFE_PATIO_BOUNDS,
  CROSSWALK_ZONES,
  PODIUM_ELEVATION,
  RAMP_ZONES,
  ROAD_BOUNDS,
  ROAD_Y,
  SEAT_POINTS,
  SIDEWALK_BOUNDS,
  STAIR_ZONES,
} from '../../config/worldLayout';
import {
  createAsphaltMaterial,
  createBrushedAluminumMaterial,
  createConcreteMaterial,
  createGlassFacadeMaterial,
  createOakWoodMaterial,
  createStonePaverMaterial,
} from '../../materials/materials';
import { useAppStore } from '../../store/useAppStore';

/**
 * Builds a sloped solid concrete prism for an ADA accessible ramp rising along X.
 */
function buildRampGeometry(
  lengthX: number,
  depthZ: number,
  heightY: number,
  riseDirection: 'east' | 'west'
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  if (riseDirection === 'east') {
    // Low at -lengthX/2 (west), high at +lengthX/2 (east)
    shape.moveTo(-lengthX / 2, 0);
    shape.lineTo(lengthX / 2, 0);
    shape.lineTo(lengthX / 2, heightY);
    shape.lineTo(-lengthX / 2, 0.04);
    shape.closePath();
  } else {
    // High at -lengthX/2 (west), low at +lengthX/2 (east)
    shape.moveTo(-lengthX / 2, 0);
    shape.lineTo(lengthX / 2, 0);
    shape.lineTo(lengthX / 2, 0.04);
    shape.lineTo(-lengthX / 2, heightY);
    shape.closePath();
  }
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: depthZ,
    bevelEnabled: false,
  });
  geom.translate(0, 0, -depthZ / 2);
  geom.computeVertexNormals();
  return geom;
}

function createBikeStencilTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);

  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 6;

  // Wheels
  ctx.beginPath();
  ctx.arc(82, 82, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(174, 82, 24, 0, Math.PI * 2);
  ctx.stroke();

  // Frame
  ctx.beginPath();
  ctx.moveTo(82, 82);
  ctx.lineTo(122, 46);
  ctx.lineTo(162, 46);
  ctx.lineTo(174, 82);
  ctx.moveTo(122, 46);
  ctx.lineTo(128, 82);
  ctx.lineTo(82, 82);
  ctx.stroke();

  // Direction arrow
  ctx.beginPath();
  ctx.moveTo(208, 64);
  ctx.lineTo(240, 64);
  ctx.lineTo(226, 50);
  ctx.moveTo(240, 64);
  ctx.lineTo(226, 78);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Joaquin Road, Sidewalks, Crosswalks, Elevated Podium Terrace (Y = 1.8 m),
 * 3 Grand 12-Step Concrete Staircases (with clickable central amphitheater seating),
 * 2 Flanking ADA Ramps, and Landscaped Retaining Wall Planters.
 */
export const JoaquinRoadAndPodium: React.FC = () => {
  const timeOfDay = useAppStore((s) => s.timeOfDay);
  const isEvening =
    timeOfDay === 'night' || timeOfDay === 'sunset' || timeOfDay === 'golden-hour';
  const [hoverSeat, setHoverSeat] = useState(false);

  const asphaltMat = useMemo(() => createAsphaltMaterial(24, 3), []);
  const concreteMat = useMemo(() => createConcreteMaterial(10, 6), []);
  const podiumPaverMat = useMemo(() => createStonePaverMaterial(16, 6), []);
  const sidewalkMat = useMemo(() => createStonePaverMaterial(24, 2), []);
  const oakMat = useMemo(() => createOakWoodMaterial(3, 1), []);
  const railMat = useMemo(() => createBrushedAluminumMaterial(2, 1), []);
  const glassBalustradeMat = useMemo(() => createGlassFacadeMaterial(0.32), []);

  const bikeLaneMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#3A7D54',
        roughness: 0.85,
        metalness: 0.02,
      }),
    []
  );

  const yellowPaintMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#E5B82E',
        roughness: 0.72,
      }),
    []
  );

  const whitePaintMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#F4F5F7',
        roughness: 0.68,
      }),
    []
  );

  const tactileYellowMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#F2C12E',
        roughness: 0.78,
      }),
    []
  );

  const soilMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#6E5540',
        roughness: 0.94,
      }),
    []
  );

  const bikeStencilTex = useMemo(() => createBikeStencilTexture(), []);

  const westRampGeom = useMemo(
    () => buildRampGeometry(17.0, 3.5, PODIUM_ELEVATION, 'east'),
    []
  );
  const eastRampGeom = useMemo(
    () => buildRampGeometry(17.0, 3.5, PODIUM_ELEVATION, 'west'),
    []
  );

  const centralSeat = SEAT_POINTS.find((s) => s.id === 'seat-stepped-central');

  // Double-yellow centerline spans between crosswalks
  const yellowLineSegments: [number, number][] = useMemo(
    () => [
      [-75, -26.4],
      [-19.6, -3.9],
      [3.9, 19.6],
      [26.4, 75],
    ],
    []
  );

  const roadW = ROAD_BOUNDS.maxX - ROAD_BOUNDS.minX;
  const roadD = ROAD_BOUNDS.maxZ - ROAD_BOUNDS.minZ;
  const roadCZ = (ROAD_BOUNDS.minZ + ROAD_BOUNDS.maxZ) / 2;

  return (
    <group name="joaquin-road-and-podium">
      {/* ================================================================ */}
      {/* 1. JOAQUIN ROADWAY (z = 12..23, Y = -0.06) & SIDEWALKS (Y = 0)  */}
      {/* ================================================================ */}

      {/* Main Asphalt Roadbed */}
      <mesh
        position={[0, ROAD_Y, roadCZ]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={asphaltMat}
        receiveShadow
      >
        <planeGeometry args={[roadW, roadD]} />
      </mesh>

      {/* Westbound Class II Green Bike Lane (z = 12.0..13.5) */}
      <mesh
        position={[0, ROAD_Y + 0.008, 12.75]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={bikeLaneMat}
        receiveShadow
      >
        <planeGeometry args={[roadW, 1.5]} />
      </mesh>
      {/* Eastbound Class II Green Bike Lane (z = 21.5..23.0) */}
      <mesh
        position={[0, ROAD_Y + 0.008, 22.25]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={bikeLaneMat}
        receiveShadow
      >
        <planeGeometry args={[roadW, 1.5]} />
      </mesh>

      {/* Solid White Bike Lane Buffer Stripes */}
      {[13.52, 21.48].map((zLine, idx) => (
        <mesh
          key={`bike-stripe-${idx}`}
          position={[0, ROAD_Y + 0.014, zLine]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={whitePaintMat}
        >
          <planeGeometry args={[roadW, 0.14]} />
        </mesh>
      ))}

      {/* Painted Bike Lane Stencils */}
      {[-42, -12, 12, 42].map((sx) => (
        <React.Fragment key={`stencil-${sx}`}>
          <mesh
            position={[sx, ROAD_Y + 0.016, 12.75]}
            rotation={[-Math.PI / 2, 0, Math.PI]}
          >
            <planeGeometry args={[2.2, 1.1]} />
            <meshBasicMaterial map={bikeStencilTex} transparent opacity={0.9} />
          </mesh>
          <mesh position={[sx, ROAD_Y + 0.016, 22.25]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.2, 1.1]} />
            <meshBasicMaterial map={bikeStencilTex} transparent opacity={0.9} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Double Solid Yellow Centerline (broken cleanly at raised crosswalks) */}
      {yellowLineSegments.map(([x0, x1], idx) => {
        const len = x1 - x0;
        const cx = (x0 + x1) / 2;
        return (
          <React.Fragment key={`yellow-${idx}`}>
            <mesh
              position={[cx, ROAD_Y + 0.014, ROAD_BOUNDS.centerZ - 0.11]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={yellowPaintMat}
            >
              <planeGeometry args={[len, 0.12]} />
            </mesh>
            <mesh
              position={[cx, ROAD_Y + 0.014, ROAD_BOUNDS.centerZ + 0.11]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={yellowPaintMat}
            >
              <planeGeometry args={[len, 0.12]} />
            </mesh>
          </React.Fragment>
        );
      })}

      {/* Concrete Curbs Framing Joaquin Road */}
      <mesh position={[0, -0.02, ROAD_BOUNDS.minZ - 0.08]} material={concreteMat} receiveShadow>
        <boxGeometry args={[roadW, 0.12, 0.18]} />
      </mesh>
      <mesh position={[0, -0.02, ROAD_BOUNDS.maxZ + 0.08]} material={concreteMat} receiveShadow>
        <boxGeometry args={[roadW, 0.12, 0.18]} />
      </mesh>

      {/* North Sidewalk (Building Side: z = 9..12, Y = 0) */}
      <mesh
        position={[0, 0.004, (SIDEWALK_BOUNDS.north.minZ + SIDEWALK_BOUNDS.north.maxZ) / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={sidewalkMat}
        receiveShadow
      >
        <planeGeometry args={[roadW, 3.0]} />
      </mesh>

      {/* South Sidewalk (Art Plaza Side: z = 23..26, Y = 0) */}
      <mesh
        position={[0, 0.004, (SIDEWALK_BOUNDS.south.minZ + SIDEWALK_BOUNDS.south.maxZ) / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={sidewalkMat}
        receiveShadow
      >
        <planeGeometry args={[roadW, 3.0]} />
      </mesh>

      {/* ADA Drop-Off Bay Marking on North Curb (x = -42..-30) */}
      <group position={[-36, 0.01, 11.65]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[11.6, 0.45]} />
          <meshStandardMaterial color="#1a73e8" roughness={0.65} />
        </mesh>
        {/* ADA Drop-Off Sign Post */}
        <mesh position={[-5.4, 1.15, -0.35]} material={railMat} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 2.3, 8]} />
        </mesh>
        <mesh position={[-5.4, 2.1, -0.35]}>
          <boxGeometry args={[0.62, 0.72, 0.04]} />
          <meshStandardMaterial color="#1a73e8" roughness={0.35} />
        </mesh>
      </group>

      {/* === 3 FLUSH RAISED ZEBRA CROSSWALKS (Y = 0.0) === */}
      {CROSSWALK_ZONES.map((cw) => {
        const w = cw.maxX - cw.minX;
        const stripeCount = Math.floor(w / 1.1);
        const spacing = w / stripeCount;
        return (
          <group key={cw.id} position={[cw.centerX, 0, roadCZ]}>
            {/* Flush raised speed-table deck at Y = 0 */}
            <mesh position={[0, -0.03, 0]} material={asphaltMat} receiveShadow>
              <boxGeometry args={[w + 0.5, 0.06, roadD]} />
            </mesh>
            {/* Continental white zebra bars */}
            {Array.from({ length: stripeCount }).map((_, sIdx) => {
              const offsetX = -w / 2 + (sIdx + 0.5) * spacing;
              return (
                <mesh
                  key={sIdx}
                  position={[offsetX, 0.008, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  material={whitePaintMat}
                >
                  <planeGeometry args={[0.56, roadD - 1.2]} />
                </mesh>
              );
            })}
            {/* Yellow ADA Tactile Detectable-Warning Strips at North & South Curbs */}
            <mesh
              position={[0, 0.009, -roadD / 2 - 0.35]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={tactileYellowMat}
            >
              <planeGeometry args={[w, 0.55]} />
            </mesh>
            <mesh
              position={[0, 0.009, roadD / 2 + 0.35]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={tactileYellowMat}
            >
              <planeGeometry args={[w, 0.55]} />
            </mesh>
          </group>
        );
      })}

      {/* ================================================================ */}
      {/* 2. ELEVATED GRADIENT CANOPY PODIUM DECK (Y = 1.80 m, z <= 4.0)  */}
      {/* ================================================================ */}
      {/* Solid Concrete Podium Plinth Mass (z = -30..4, x = -48..48) */}
      <mesh
        position={[0, PODIUM_ELEVATION / 2, -13]}
        material={concreteMat}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[96, PODIUM_ELEVATION, 34]} />
      </mesh>

      {/* Top Architectural Stone Paver Deck on the Elevated Covered Promenade (z = -4..4) */}
      <mesh
        position={[0, PODIUM_ELEVATION + 0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={podiumPaverMat}
        receiveShadow
      >
        <planeGeometry args={[94, 8.2]} />
      </mesh>

      {/* Elevated East Café Patio Extension Surface (CAFE_PATIO_BOUNDS) */}
      <mesh
        position={[
          (CAFE_PATIO_BOUNDS.minX + CAFE_PATIO_BOUNDS.maxX) / 2,
          PODIUM_ELEVATION + 0.014,
          (CAFE_PATIO_BOUNDS.minZ + CAFE_PATIO_BOUNDS.maxZ) / 2,
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={podiumPaverMat}
        receiveShadow
      >
        <planeGeometry
          args={[
            CAFE_PATIO_BOUNDS.maxX - CAFE_PATIO_BOUNDS.minX,
            CAFE_PATIO_BOUNDS.maxZ - CAFE_PATIO_BOUNDS.minZ,
          ]}
        />
      </mesh>

      {/* ================================================================ */}
      {/* 3. THREE GRAND 12-STEP CONCRETE STAIRCASES (z = 4.0..9.0)       */}
      {/* ================================================================ */}
      {STAIR_ZONES.map((st) => {
        const w = st.maxX - st.minX;
        const cx = (st.minX + st.maxX) / 2;
        const depth = st.maxZ - st.minZ; // 5.0 m
        const stepCount = st.steps; // 12
        const rise = PODIUM_ELEVATION / stepCount; // 0.15 m
        const tread = depth / stepCount; // ~0.4167 m

        return (
          <group key={st.id} position={[cx, 0, 0]}>
            {st.hasSteppedSeating ? (
              <>
                {/* Outer 3 m Flanking Staircases (-6..-3 and +3..+6) */}
                {[-4.5, 4.5].map((flankOffset, fIdx) => (
                  <group key={fIdx} position={[flankOffset, 0, 0]}>
                    {Array.from({ length: stepCount }).map((_, i) => {
                      const stepTopY = PODIUM_ELEVATION - i * rise;
                      const stepZ = st.minZ + (i + 0.5) * tread;
                      return (
                        <group key={i}>
                          <mesh
                            position={[0, stepTopY / 2, stepZ]}
                            material={concreteMat}
                            castShadow
                            receiveShadow
                          >
                            <boxGeometry args={[3.0, stepTopY, tread + 0.02]} />
                          </mesh>
                          {/* Subtle under-nosing warm LED strip */}
                          <mesh position={[0, stepTopY - 0.02, stepZ + tread / 2 + 0.01]}>
                            <boxGeometry args={[2.8, 0.02, 0.02]} />
                            <meshStandardMaterial
                              color="#fff3d6"
                              emissive="#ffd48a"
                              emissiveIntensity={isEvening ? 2.2 : 0.25}
                            />
                          </mesh>
                        </group>
                      );
                    })}
                  </group>
                ))}

                {/* Central 6 m Wide Warm-Oak Stepped Amphitheater Seating (4 tiers × 0.45 m) */}
                <group
                  onClick={(e) => {
                    e.stopPropagation();
                    if (centralSeat) useAppStore.getState().sitAt(centralSeat);
                  }}
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    setHoverSeat(true);
                    document.body.style.cursor = 'pointer';
                  }}
                  onPointerOut={() => {
                    setHoverSeat(false);
                    document.body.style.cursor = 'auto';
                  }}
                >
                  {[0, 1, 2, 3].map((tier) => {
                    const tierH = PODIUM_ELEVATION - tier * 0.45;
                    const tierDepth = depth / 4;
                    const tierZ = st.minZ + (tier + 0.5) * tierDepth;
                    return (
                      <group key={tier}>
                        {/* Concrete riser block */}
                        <mesh
                          position={[0, (tierH - 0.08) / 2, tierZ]}
                          material={concreteMat}
                          castShadow
                          receiveShadow
                        >
                          <boxGeometry args={[6.0, Math.max(0.1, tierH - 0.08), tierDepth + 0.02]} />
                        </mesh>
                        {/* Warm FSC blond oak timber seat top */}
                        <mesh
                          position={[0, tierH - 0.04, tierZ]}
                          material={oakMat}
                          castShadow
                          receiveShadow
                        >
                          <boxGeometry args={[6.0, 0.08, tierDepth + 0.04]} />
                        </mesh>
                      </group>
                    );
                  })}
                  {hoverSeat && (
                    <mesh position={[0, 0.96, 6.5]}>
                      <boxGeometry args={[6.02, 0.03, 1.26]} />
                      <meshStandardMaterial
                        color="#4285F4"
                        emissive="#4285F4"
                        emissiveIntensity={0.6}
                        transparent
                        opacity={0.45}
                      />
                    </mesh>
                  )}
                </group>
              </>
            ) : (
              /* Standard 12 m Wide Grand 12-Step Concrete Staircase */
              Array.from({ length: stepCount }).map((_, i) => {
                const stepTopY = PODIUM_ELEVATION - i * rise;
                const stepZ = st.minZ + (i + 0.5) * tread;
                return (
                  <group key={i}>
                    <mesh
                      position={[0, stepTopY / 2, stepZ]}
                      material={concreteMat}
                      castShadow
                      receiveShadow
                    >
                      <boxGeometry args={[w, stepTopY, tread + 0.02]} />
                    </mesh>
                    {/* Warm under-nosing step LED */}
                    <mesh position={[0, stepTopY - 0.02, stepZ + tread / 2 + 0.01]}>
                      <boxGeometry args={[w - 0.4, 0.02, 0.02]} />
                      <meshStandardMaterial
                        color="#fff3d6"
                        emissive="#ffd48a"
                        emissiveIntensity={isEvening ? 2.0 : 0.2}
                      />
                    </mesh>
                  </group>
                );
              })
            )}

            {/* Brushed Stainless-Steel Handrails (Left, Center, Right) */}
            {(st.hasSteppedSeating
              ? [-w / 2 + 0.12, -3.0, 3.0, w / 2 - 0.12]
              : [-w / 2 + 0.12, 0, w / 2 - 0.12]
            ).map((rx, rIdx) => {
              const slopeLen = Math.hypot(depth, PODIUM_ELEVATION);
              const slopeAngle = Math.atan2(PODIUM_ELEVATION, depth);
              return (
                <group key={rIdx} position={[rx, 0, 0]}>
                  {/* Top sloped rail bar */}
                  <mesh
                    position={[0, PODIUM_ELEVATION / 2 + 0.92, (st.minZ + st.maxZ) / 2]}
                    rotation={[slopeAngle, 0, 0]}
                    material={railMat}
                    castShadow
                  >
                    <cylinderGeometry args={[0.032, 0.032, slopeLen, 8]} />
                  </mesh>
                  {/* Vertical stanchions */}
                  <mesh position={[0, PODIUM_ELEVATION + 0.46, st.minZ + 0.15]} material={railMat}>
                    <cylinderGeometry args={[0.028, 0.028, 0.92, 8]} />
                  </mesh>
                  <mesh position={[0, PODIUM_ELEVATION / 2 + 0.46, (st.minZ + st.maxZ) / 2]} material={railMat}>
                    <cylinderGeometry args={[0.028, 0.028, 0.92, 8]} />
                  </mesh>
                  <mesh position={[0, 0.46, st.maxZ - 0.15]} material={railMat}>
                    <cylinderGeometry args={[0.028, 0.028, 0.92, 8]} />
                  </mesh>
                </group>
              );
            })}
          </group>
        );
      })}

      {/* ================================================================ */}
      {/* 4. TWO FLANKING ADA ACCESSIBLE RAMPS (x = -46..-29 & +29..+46)  */}
      {/* ================================================================ */}
      {RAMP_ZONES.map((ramp) => {
        const lenX = ramp.maxX - ramp.minX;
        const depthZ = ramp.maxZ - ramp.minZ;
        const cx = (ramp.minX + ramp.maxX) / 2;
        const cz = (ramp.minZ + ramp.maxZ) / 2;
        const geom = ramp.riseDirection === 'east' ? westRampGeom : eastRampGeom;
        const slopeLen = Math.hypot(lenX, PODIUM_ELEVATION);
        const slopeAngle =
          (ramp.riseDirection === 'east' ? 1 : -1) *
          Math.atan2(PODIUM_ELEVATION, lenX);

        return (
          <group key={ramp.id} position={[cx, 0, cz]}>
            <mesh geometry={geom} material={concreteMat} castShadow receiveShadow />
            {/* Brushed-steel front guardrail along south edge of ramp */}
            <mesh
              position={[0, PODIUM_ELEVATION / 2 + 0.92, depthZ / 2 - 0.1]}
              rotation={[0, 0, slopeAngle]}
              material={railMat}
              castShadow
            >
              <boxGeometry args={[slopeLen, 0.055, 0.055]} />
            </mesh>
            <mesh
              position={[0, PODIUM_ELEVATION / 2 + 0.48, depthZ / 2 - 0.1]}
              rotation={[0, 0, slopeAngle]}
              material={railMat}
            >
              <boxGeometry args={[slopeLen, 0.035, 0.035]} />
            </mesh>
            {/* Support posts along the ramp */}
            {[-0.45, -0.15, 0.15, 0.45].map((frac, pIdx) => {
              const px = frac * lenX;
              const t =
                ramp.riseDirection === 'east'
                  ? (px + lenX / 2) / lenX
                  : (lenX / 2 - px) / lenX;
              const baseH = t * PODIUM_ELEVATION;
              return (
                <mesh
                  key={pIdx}
                  position={[px, baseH + 0.46, depthZ / 2 - 0.1]}
                  material={railMat}
                >
                  <cylinderGeometry args={[0.028, 0.028, 0.92, 8]} />
                </mesh>
              );
            })}
          </group>
        );
      })}

      {/* ================================================================ */}
      {/* 5. LANDSCAPED CONCRETE RETAINING WALLS & PROMENADE BALUSTRADES   */}
      {/* ================================================================ */}
      {[
        { minX: -17, maxX: -6, id: 'ret-wc' },
        { minX: 6, maxX: 17, id: 'ret-ec' },
      ].map((rw) => {
        const w = rw.maxX - rw.minX;
        const cx = (rw.minX + rw.maxX) / 2;
        return (
          <group key={rw.id} position={[cx, 0, 6.5]}>
            {/* Stepped architectural retaining wall housing native planters */}
            <mesh position={[0, PODIUM_ELEVATION * 0.48, -0.7]} material={concreteMat} castShadow receiveShadow>
              <boxGeometry args={[w, PODIUM_ELEVATION * 0.96, 3.6]} />
            </mesh>
            <mesh position={[0, PODIUM_ELEVATION * 0.25, 1.5]} material={concreteMat} castShadow receiveShadow>
              <boxGeometry args={[w, PODIUM_ELEVATION * 0.5, 1.6]} />
            </mesh>
            {/* Mulch bed & native California sage/poppy clusters */}
            <mesh position={[0, PODIUM_ELEVATION * 0.96, -0.7]} material={soilMat} receiveShadow>
              <boxGeometry args={[w - 0.4, 0.08, 3.1]} />
            </mesh>
            {[-3.8, -1.9, 0, 1.9, 3.8].map((ox, j) => (
              <group key={j} position={[ox, PODIUM_ELEVATION + 0.2, -0.7 + (j % 2 === 0 ? 0.5 : -0.4)]}>
                <mesh castShadow>
                  <dodecahedronGeometry args={[0.58, 0]} />
                  <meshStandardMaterial
                    color={j % 2 === 0 ? '#698254' : '#9CA87C'}
                    roughness={0.86}
                  />
                </mesh>
                {j % 2 === 1 && (
                  <mesh position={[0.35, 0.25, 0.3]}>
                    <dodecahedronGeometry args={[0.22, 0]} />
                    <meshStandardMaterial color="#F28C18" roughness={0.74} />
                  </mesh>
                )}
              </group>
            ))}

            {/* Frameless Glass Safety Balustrade along top promenade edge (z = 4.0) */}
            <mesh
              position={[0, PODIUM_ELEVATION + 0.55, -2.5]}
              material={glassBalustradeMat}
            >
              <boxGeometry args={[w, 1.05, 0.05]} />
            </mesh>
            <mesh position={[0, PODIUM_ELEVATION + 1.08, -2.5]} material={railMat}>
              <boxGeometry args={[w, 0.06, 0.09]} />
            </mesh>
          </group>
        );
      })}

      {/* Glass Balustrades Above West & East ADA Ramps (leaving top entry open at ±29..±31) */}
      {[
        { minX: -46, maxX: -31, id: 'bal-w' },
        { minX: 31, maxX: 46, id: 'bal-e' },
      ].map((b) => {
        const w = b.maxX - b.minX;
        const cx = (b.minX + b.maxX) / 2;
        return (
          <group key={b.id} position={[cx, PODIUM_ELEVATION, 4.0]}>
            <mesh position={[0, 0.55, 0]} material={glassBalustradeMat}>
              <boxGeometry args={[w, 1.05, 0.05]} />
            </mesh>
            <mesh position={[0, 1.08, 0]} material={railMat}>
              <boxGeometry args={[w, 0.06, 0.09]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
