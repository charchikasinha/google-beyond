import React, { useMemo } from 'react';
import * as THREE from 'three';
import { createOakWoodMaterial } from '../../materials/materials';
import { SEAT_POINTS } from '../../config/worldLayout';
import {
  HUDDLE_STAGE_TARGET,
  POPUP_SHOP_TARGET,
  getHuddleScreenTexture,
  getSignTexture,
} from './interiorData';
import { ClickableSeat, InteractiveTrigger } from './InteractiveTrigger';

const LOCAL_FLOOR_Y = 0.015;

/**
 * Authentic v2 The Huddle (OFFICEUNTITLED community hub: x -2..+14, z -24..-4, door x = +6)
 * + v2 Pop-Up Shop (MOMENT by San José Made: x -14..-2, z -24..-4, door x = -8)
 *
 * Rendered in local podium coordinates (parent group sits at Y = PODIUM_ELEVATION = 1.8m).
 */
export const HuddleAndPopupZones: React.FC = () => {
  const oakMat = useMemo(() => createOakWoodMaterial(2, 2), []);
  const birchMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#e2c9a6',
        roughness: 0.62,
        metalness: 0.02,
      }),
    []
  );
  const huddleScreenTex = useMemo(() => getHuddleScreenTexture(), []);
  const huddleSignTex = useMemo(
    () => getSignTexture('huddle-sign', 'The Huddle', 'Community Events & Workshops', '#4285F4'),
    []
  );
  const popupSignTex = useMemo(
    () =>
      getSignTexture(
        'popup-sign',
        'Pop-Up Shop',
        'MOMENT by San José Made · Local Artisans',
        '#EA4335'
      ),
    []
  );

  const huddleFrontSeat = SEAT_POINTS.find((s) => s.id === 'seat-huddle-front');
  const huddleTieredSeat = SEAT_POINTS.find((s) => s.id === 'seat-huddle-tiered');

  return (
    <group name="huddle-and-popup-zones">
      {/* ================================================================= */}
      {/* THE HUDDLE (x: -2..+14, z: -24..-4, door at x = +6, z = -4)       */}
      {/* ================================================================= */}
      <group name="the-huddle-zone">
        {/* Acoustic Timber Ceiling Baffles & Warm Linear Cove Lighting */}
        <group name="huddle-ceiling">
          {Array.from({ length: 13 }, (_, i) => (
            <mesh key={i} position={[-0.8 + i * 1.15, 5.7, -14.0]} material={oakMat}>
              <boxGeometry args={[0.14, 0.38, 18.6]} />
            </mesh>
          ))}
          {[2.5, 9.5].map((lx) => (
            <mesh key={lx} position={[lx, 5.48, -14.0]}>
              <boxGeometry args={[0.1, 0.04, 17.0]} />
              <meshStandardMaterial
                color="#fff8ea"
                emissive="#ffebc7"
                emissiveIntensity={1.45}
              />
            </mesh>
          ))}
        </group>

        {/* Interior overhead sign just inside front door */}
        <group position={[6, 4.35, -4.55]}>
          <mesh castShadow>
            <boxGeometry args={[4.4, 1.12, 0.14]} />
            <meshStandardMaterial color="#f5f3ee" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[4.15, 0.96]} />
            <meshStandardMaterial map={huddleSignTex} roughness={0.28} />
          </mesh>
        </group>

        {/* Warm Acoustic Timber-Slat Back Wall (north wall at z = -23.6) */}
        <group position={[6, LOCAL_FLOOR_Y, -23.6]}>
          <mesh position={[0, 2.6, -0.12]} receiveShadow>
            <boxGeometry args={[15.4, 5.2, 0.16]} />
            <meshStandardMaterial color="#2a2d32" roughness={0.88} />
          </mesh>
          {Array.from({ length: 28 }, (_, i) => {
            const sx = -7.3 + i * 0.54;
            return (
              <mesh key={i} position={[sx, 2.6, 0.02]} material={oakMat} castShadow receiveShadow>
                <boxGeometry args={[0.12, 5.1, 0.12]} />
              </mesh>
            );
          })}
        </group>

        {/* Subtle Geometric Acoustic Felt Panels on East Community Wall (x = 13.7) */}
        <group position={[13.68, LOCAL_FLOOR_Y + 2.4, -19.0]} rotation={[0, -Math.PI / 2, 0]}>
          {[
            { x: -2.2, y: 0.45, c: '#5b7aa6' },
            { x: -1.1, y: -0.25, c: '#c87255' },
            { x: 0.0, y: 0.45, c: '#7b9682' },
            { x: 1.1, y: -0.25, c: '#d8b778' },
            { x: 2.2, y: 0.45, c: '#5b7aa6' },
            { x: -1.65, y: 1.15, c: '#d8b778' },
            { x: 0.55, y: 1.15, c: '#c87255' },
          ].map((panel, i) => (
            <mesh key={i} position={[panel.x, panel.y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.52, 0.52, 0.08, 6]} />
              <meshStandardMaterial color={panel.c} roughness={0.92} />
            </mesh>
          ))}
        </group>

        {/* Low Rounded-Edge Oak Presentation Stage & Speaker Podium */}
        <group position={[6, LOCAL_FLOOR_Y, -21.4]}>
          <mesh position={[0, 0.19, 0]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[10.4, 0.38, 3.6]} />
          </mesh>
          <mesh position={[0, 0.36, 1.81]}>
            <boxGeometry args={[10.0, 0.04, 0.02]} />
            <meshStandardMaterial
              color="#ffe5b4"
              emissive="#ffd68a"
              emissiveIntensity={1.1}
            />
          </mesh>
          {/* Speaker Podium */}
          <group position={[3.6, 0.38, 0.85]}>
            <mesh position={[0, 0.56, 0]} material={oakMat} castShadow>
              <boxGeometry args={[0.72, 1.12, 0.54]} />
            </mesh>
            <mesh position={[0, 1.16, 0.04]} rotation={[0.25, 0, 0]} material={oakMat}>
              <boxGeometry args={[0.82, 0.05, 0.62]} />
            </mesh>
          </group>
        </group>

        {/* Oak-Framed 4K LED Presentation Wall */}
        <InteractiveTrigger
          target={HUDDLE_STAGE_TARGET}
          position={[6, LOCAL_FLOOR_Y + 2.65, -23.2]}
          showRing={false}
        >
          {/* Outer blond-oak architectural frame */}
          <mesh position={[0, 0, -0.02]} material={oakMat} castShadow>
            <boxGeometry args={[6.15, 3.35, 0.14]} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[5.8, 3.05, 0.16]} />
            <meshStandardMaterial color="#181b20" roughness={0.35} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.09]}>
            <planeGeometry args={[5.55, 2.82]} />
            <meshStandardMaterial
              map={huddleScreenTex}
              emissive="#ffffff"
              emissiveMap={huddleScreenTex}
              emissiveIntensity={0.58}
              roughness={0.2}
            />
          </mesh>
        </InteractiveTrigger>

        {/* Flexible Modular Curved Lounge Island + Clickable seat-huddle-front */}
        <group position={[6, LOCAL_FLOOR_Y, -14]}>
          {/* Curved modular oak plinth & plush upholstered seating segments */}
          {[
            { x: -1.8, z: 0.25, rotY: 0.22, color: '#5b7aa6' },
            { x: 0, z: 0, rotY: 0, color: '#4285F4' },
            { x: 1.8, z: 0.25, rotY: -0.22, color: '#7b9682' },
          ].map((seg, i) => (
            <group key={i} position={[seg.x, 0, seg.z]} rotation={[0, seg.rotY, 0]}>
              <mesh position={[0, 0.22, 0]} material={oakMat} castShadow receiveShadow>
                <boxGeometry args={[1.65, 0.44, 0.78]} />
              </mesh>
              <mesh position={[0, 0.48, 0]} castShadow>
                <boxGeometry args={[1.58, 0.12, 0.72]} />
                <meshStandardMaterial color={seg.color} roughness={0.82} />
              </mesh>
            </group>
          ))}
        </group>
        {huddleFrontSeat && (
          <ClickableSeat
            seat={huddleFrontSeat}
            position={[huddleFrontSeat.position[0], LOCAL_FLOOR_Y + 0.54, huddleFrontSeat.position[2]]}
          >
            <mesh position={[0, 0.03, 0]} castShadow>
              <boxGeometry args={[1.3, 0.08, 0.66]} />
              <meshStandardMaterial color="#4285F4" roughness={0.75} />
            </mesh>
          </ClickableSeat>
        )}

        {/* Tiered Oak Seating Platform + Clickable seat-huddle-tiered at [9, P+1.35, -11.5] */}
        <group position={[9.4, LOCAL_FLOOR_Y, -11.5]}>
          <mesh position={[0, 0.22, -0.7]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[4.6, 0.44, 1.0]} />
          </mesh>
          <mesh position={[0, 0.45, 0.2]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[4.6, 0.9, 1.3]} />
          </mesh>
          {/* Plush bench cushions along tiered deck */}
          <mesh position={[-1.4, 0.95, 0.2]} castShadow>
            <boxGeometry args={[1.3, 0.1, 0.68]} />
            <meshStandardMaterial color="#d8b778" roughness={0.82} />
          </mesh>
          <mesh position={[1.4, 0.95, 0.2]} castShadow>
            <boxGeometry args={[1.3, 0.1, 0.68]} />
            <meshStandardMaterial color="#c87255" roughness={0.82} />
          </mesh>
        </group>
        {huddleTieredSeat && (
          <ClickableSeat
            seat={huddleTieredSeat}
            position={[huddleTieredSeat.position[0], LOCAL_FLOOR_Y + 0.9, huddleTieredSeat.position[2]]}
          >
            <mesh position={[0, 0.06, 0]} castShadow>
              <boxGeometry args={[1.35, 0.12, 0.68]} />
              <meshStandardMaterial color="#34A853" roughness={0.75} />
            </mesh>
          </ClickableSeat>
        )}

        {/* Warm Oak Community Worktable (west-south alcove, clear of doorway x=6 & passage z=-14..-9) */}
        <group position={[1.4, LOCAL_FLOOR_Y, -6.8]}>
          <mesh position={[0, 0.74, 0]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[2.6, 0.08, 1.1]} />
          </mesh>
          {[
            [-1.1, -0.4],
            [1.1, -0.4],
            [-1.1, 0.4],
            [1.1, 0.4],
          ].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.36, lz]} material={oakMat} castShadow>
              <cylinderGeometry args={[0.04, 0.032, 0.72, 10]} />
            </mesh>
          ))}
          {/* Potted plant on community table */}
          <mesh position={[0, 0.86, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.08, 0.16, 12]} />
            <meshStandardMaterial color="#d48c6a" roughness={0.65} />
          </mesh>
          <mesh position={[0, 1.04, 0]}>
            <dodecahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color="#4b6342" roughness={0.85} />
          </mesh>
        </group>

        {/* Modular colorful poufs */}
        {[
          { pos: [1.0, LOCAL_FLOOR_Y, -15.4] as [number, number, number], color: '#EA4335' },
          { pos: [0.3, LOCAL_FLOOR_Y, -13.4] as [number, number, number], color: '#FBBC04' },
          { pos: [2.0, LOCAL_FLOOR_Y, -12.2] as [number, number, number], color: '#34A853' },
          { pos: [11.2, LOCAL_FLOOR_Y, -16.2] as [number, number, number], color: '#4285F4' },
          { pos: [12.0, LOCAL_FLOOR_Y, -14.2] as [number, number, number], color: '#FBBC04' },
        ].map((pouf, i) => (
          <mesh key={i} position={[pouf.pos[0], pouf.pos[1] + 0.24, pouf.pos[2]]} castShadow>
            <cylinderGeometry args={[0.42, 0.45, 0.48, 20]} />
            <meshStandardMaterial color={pouf.color} roughness={0.82} />
          </mesh>
        ))}
      </group>

      {/* ================================================================= */}
      {/* POP-UP SHOP — MOMENT BY SAN JOSÉ MADE (x: -14..-2, z: -24..-4)    */}
      {/* ================================================================= */}
      <group name="popup-shop-zone">
        {/* Gallery-Style Matte-Black Track Lighting Rails & Warm Spotlights */}
        <group name="popup-track-lighting">
          {[-10.8, -5.2].map((tx, ti) => (
            <group key={ti} position={[tx, 4.9, -14.0]}>
              <mesh>
                <boxGeometry args={[0.07, 0.06, 16.5]} />
                <meshStandardMaterial color="#202124" roughness={0.4} metalness={0.7} />
              </mesh>
              {[-6, -2, 2, 6].map((sz, si) => (
                <group
                  key={si}
                  position={[0, -0.14, sz]}
                  rotation={[0.35, ti === 0 ? -0.45 : 0.45, 0]}
                >
                  <mesh>
                    <cylinderGeometry args={[0.055, 0.065, 0.18, 12]} />
                    <meshStandardMaterial color="#202124" roughness={0.4} metalness={0.65} />
                  </mesh>
                  <mesh position={[0, -0.095, 0]}>
                    <circleGeometry args={[0.055, 12]} />
                    <meshStandardMaterial
                      color="#fff5dd"
                      emissive="#ffe0a3"
                      emissiveIntensity={2.0}
                    />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>

        {/* Interior Overhead Pop-Up Shop Sign just inside front door */}
        <group position={[-8, 4.35, -4.55]}>
          <mesh castShadow>
            <boxGeometry args={[4.2, 1.12, 0.14]} />
            <meshStandardMaterial color="#f5f3ee" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[3.95, 0.96]} />
            <meshStandardMaterial map={popupSignTex} roughness={0.28} />
          </mesh>
        </group>

        {/* Custom Birch-Plywood & Pegboard Modular Shelving Walls (west & east) */}
        {[
          { pos: [-13.2, LOCAL_FLOOR_Y, -18.2] as [number, number, number], rotY: Math.PI / 2 },
          { pos: [-2.8, LOCAL_FLOOR_Y, -18.2] as [number, number, number], rotY: -Math.PI / 2 },
        ].map((booth, bi) => (
          <group key={bi} position={booth.pos} rotation={[0, booth.rotY, 0]}>
            {/* Birch plywood backing board */}
            <mesh position={[0, 1.45, 0]} material={birchMat} castShadow receiveShadow>
              <boxGeometry args={[7.4, 2.9, 0.2]} />
            </mesh>
            {/* Pegboard dowel pegs */}
            {[-2.8, -1.4, 0, 1.4, 2.8].map((px, pi) =>
              [1.2, 1.9, 2.5].map((py, pj) => (
                <mesh
                  key={`${pi}-${pj}`}
                  position={[px, py, 0.18]}
                  rotation={[Math.PI / 2, 0, 0]}
                  material={oakMat}
                >
                  <cylinderGeometry args={[0.02, 0.02, 0.18, 8]} />
                </mesh>
              ))
            )}
            {/* Modular cantilevered birch shelves */}
            {[0.82, 1.52, 2.22].map((sy) => (
              <mesh key={sy} position={[0, sy, 0.28]} material={birchMat} castShadow>
                <boxGeometry args={[6.8, 0.065, 0.38]} />
              </mesh>
            ))}
            {/* Hand-thrown ceramics, botanical candles, art prints, and woven totes */}
            {[-2.4, -1.2, 0, 1.2, 2.4].map((cx, ci) => (
              <group key={ci} position={[cx, 0.88, 0.28]}>
                <mesh position={[0, 0.14, 0]} castShadow>
                  <cylinderGeometry args={[0.09, 0.13, 0.28, 14]} />
                  <meshStandardMaterial
                    color={['#EA4335', '#4285F4', '#FBBC04', '#34A853', '#d97b48'][(ci + bi) % 5]}
                    roughness={0.32}
                  />
                </mesh>
                {/* Botanical soy candle */}
                <mesh position={[0.24, 0.08, 0.04]} castShadow>
                  <cylinderGeometry args={[0.055, 0.055, 0.14, 12]} />
                  <meshStandardMaterial color="#f5efe2" roughness={0.4} />
                </mesh>
                {/* Framed Bay Area art print */}
                <mesh position={[0, 0.92, -0.05]} castShadow>
                  <boxGeometry args={[0.58, 0.46, 0.04]} />
                  <meshStandardMaterial color="#f5f3ee" roughness={0.5} />
                </mesh>
                <mesh position={[0, 0.92, -0.02]}>
                  <planeGeometry args={[0.48, 0.36]} />
                  <meshStandardMaterial
                    color={['#4f7759', '#e0b15c', '#3d5a80', '#d66c4c', '#8fa394'][(ci + bi * 2) % 5]}
                    roughness={0.6}
                  />
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Multi-Level Tiered Birch Maker Island Table + Clickable Info Signage */}
        <InteractiveTrigger
          target={POPUP_SHOP_TARGET}
          position={[-8, LOCAL_FLOOR_Y, -15.8]}
          highlightRadius={1.65}
        >
          {/* Main birch display table */}
          <mesh position={[0, 0.44, 0]} material={birchMat} castShadow receiveShadow>
            <boxGeometry args={[3.4, 0.88, 1.55]} />
          </mesh>
          {/* Upper centerpiece riser tier */}
          <mesh position={[-0.2, 0.98, 0]} material={oakMat} castShadow>
            <boxGeometry args={[1.8, 0.2, 0.72]} />
          </mesh>
          {/* Curated ceramics, stoneware vases, and artisanal jars */}
          {[
            { x: -1.1, y: 0.9, z: -0.3, r: 0.14, h: 0.26, c: '#d97b48' },
            { x: -0.5, y: 1.08, z: 0.0, r: 0.12, h: 0.22, c: '#4285F4' },
            { x: 0.15, y: 1.08, z: -0.05, r: 0.13, h: 0.28, c: '#FBBC04' },
            { x: 1.0, y: 0.9, z: 0.22, r: 0.15, h: 0.2, c: '#34A853' },
          ].map((item, idx) => (
            <mesh key={idx} position={[item.x, item.y + item.h / 2, item.z]} castShadow>
              <cylinderGeometry args={[item.r * 0.78, item.r, item.h, 16]} />
              <meshStandardMaterial color={item.c} roughness={0.32} />
            </mesh>
          ))}
          {/* Potted plant on corner */}
          <group position={[-1.25, 0.88, 0.38]}>
            <mesh position={[0, 0.14, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.12, 0.28, 14]} />
              <meshStandardMaterial color="#d48c6a" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.42, 0]} castShadow>
              <dodecahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial color="#4b6342" roughness={0.85} />
            </mesh>
          </group>
          {/* Clickable Tabletop Maker Info Sign */}
          <group position={[1.15, 1.18, 0.35]}>
            <mesh castShadow>
              <boxGeometry args={[0.74, 0.48, 0.04]} />
              <meshStandardMaterial color="#202124" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0.025]}>
              <planeGeometry args={[0.68, 0.42]} />
              <meshStandardMaterial map={popupSignTex} roughness={0.28} />
            </mesh>
          </group>
        </InteractiveTrigger>

        {/* Colorful Hanging Textile Banners & Overhead Pennant String */}
        <group position={[-8, 3.65, -15.8]}>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[-2.7 + i * 0.9, 0, 0]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.22, 0.38, 3]} />
              <meshStandardMaterial
                color={['#4285F4', '#EA4335', '#FBBC04', '#34A853'][i % 4]}
                roughness={0.72}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};
