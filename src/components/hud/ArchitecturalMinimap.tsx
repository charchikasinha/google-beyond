import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Map as MapIcon, Navigation } from 'lucide-react';
import type { LocationId, Vec3Tuple, WorldControllerHandle } from '../../types/world';
import { useWorldStore } from '../../state/useWorldStore';
import {
  CAMPUS_BOUNDS,
  CANOPY_ROOF_BOUNDS,
  LOCATIONS,
  NORTH_OFFICE_WING,
  OFFICE_VESTIBULE_BOUNDS,
  PINWHEEL_ANCHORS,
  ROOMS,
  SITE_ANCHORS,
  STAIR_RAMPS,
  STREET_BOUNDS,
  STREET_CROSSWALKS,
  TERRACE_BOUNDS,
  TERRACE_Y,
  WALL_SPECS,
} from '../../scene/siteLayout';
import { getHudTheme } from './hudTheme';

interface ArchitecturalMinimapProps {
  world: WorldControllerHandle | null;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

const SVG_W = 248;
const SVG_H = 216;
const PAD = 10;

const WORLD_SPAN_X = CAMPUS_BOUNDS.maxX - CAMPUS_BOUNDS.minX;
const WORLD_SPAN_Z = CAMPUS_BOUNDS.maxZ - CAMPUS_BOUNDS.minZ;

function mapX(wx: number): number {
  return PAD + ((wx - CAMPUS_BOUNDS.minX) / WORLD_SPAN_X) * (SVG_W - PAD * 2);
}

function mapZ(wz: number): number {
  return PAD + ((wz - CAMPUS_BOUNDS.minZ) / WORLD_SPAN_Z) * (SVG_H - PAD * 2);
}

function mapRect(r: { minX: number; maxX: number; minZ: number; maxZ: number }) {
  const x = mapX(r.minX);
  const y = mapZ(r.minZ);
  return {
    x,
    y,
    w: mapX(r.maxX) - x,
    h: mapZ(r.maxZ) - y,
  };
}

interface ArtPinSpec {
  id: string;
  title: string;
  artist: string;
  color: string;
  anchor: Vec3Tuple;
  teleportPos: Vec3Tuple;
  lookAt: Vec3Tuple;
}

const ART_PINS: ArtPinSpec[] = [
  {
    id: 'art-the-orb',
    title: 'The Orb',
    artist: 'Marc Fornes / THEVERYMANY',
    color: '#4285F4',
    anchor: SITE_ANCHORS.artOrb.position,
    teleportPos: [-6.5, 0, 42.5],
    lookAt: [2, 4.6, 36],
  },
  {
    id: 'art-halo',
    title: 'Halo',
    artist: 'SOFTlab',
    color: '#A142F4',
    anchor: SITE_ANCHORS.artHalo.position,
    teleportPos: [31.5, 0, 44.5],
    lookAt: [38, 2.8, 47],
  },
  {
    id: 'art-curious',
    title: 'Curious',
    artist: 'Mr. & Mrs. Ferguson',
    color: '#D97706',
    anchor: SITE_ANCHORS.artCurious.position,
    teleportPos: [-25.5, 0, 31.0],
    lookAt: [-30, 1.4, 29.5],
  },
  {
    id: 'art-rockspinner',
    title: 'Rockspinner',
    artist: 'Zachary Coffin',
    color: '#EA4335',
    anchor: SITE_ANCHORS.artRockspinner.position,
    teleportPos: [-31.5, 0, 43.5],
    lookAt: [-36, 1.5, 43],
  },
  {
    id: 'art-quantum-meditation',
    title: 'Quantum Meditation II',
    artist: 'Julian Voss-Andreae',
    color: '#0EA5E9',
    anchor: SITE_ANCHORS.artQuantum.position,
    teleportPos: [16, 0, 53.5],
    lookAt: [16, 1.6, 48],
  },
  {
    id: 'art-go',
    title: 'Go',
    artist: 'Hou de Sousa',
    color: '#34A853',
    anchor: SITE_ANCHORS.artGo.position,
    teleportPos: [28.5, 0, 30.5],
    lookAt: [34, 1.8, 29.5],
  },
];

const QUICK_DESTINATIONS: Array<{ id: LocationId; label: string }> = [
  { id: 'google-store', label: 'Store' },
  { id: 'cafe', label: 'Café' },
  { id: 'cafe-patio', label: 'Patio' },
  { id: 'huddle', label: 'Huddle' },
  { id: 'office-entrance', label: 'Office' },
  { id: 'plaza', label: 'Plaza' },
  { id: 'art-walk', label: 'Art Walk' },
  { id: 'gardens', label: 'Gardens' },
  { id: 'canopy-overlook', label: 'Overlook' },
];

export const ArchitecturalMinimap: React.FC<ArchitecturalMinimapProps> = ({
  world,
  collapsed,
  onToggleCollapsed,
}) => {
  const currentZone = useWorldStore((s) => s.currentZone);
  const timeOfDay = useWorldStore((s) => s.timeOfDay);
  const inspectedArtIds = useWorldStore((s) => s.inspectedArtIds);
  const showToast = useWorldStore((s) => s.showToast);

  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const markerGroupRef = useRef<SVGGElement | null>(null);
  const coneGroupRef = useRef<SVGGElement | null>(null);

  const theme = getHudTheme(timeOfDay);

  // Smooth 60fps RAF loop updating live visitor position + FOV cone directly on SVG nodes
  useEffect(() => {
    if (collapsed) return;

    let rafId = 0;
    const initPose = world?.getPlayerPose?.();
    const storeInit = useWorldStore.getState();

    let curX = initPose ? initPose.position[0] : storeInit.playerPosition[0];
    let curZ = initPose ? initPose.position[2] : storeInit.playerPosition[2];
    let curYaw = initPose ? initPose.yaw : storeInit.playerYaw;

    const tick = () => {
      const state = useWorldStore.getState();
      const pose = world?.getPlayerPose?.();

      const useCameraPos =
        state.cameraMode === 'drone' ||
        state.cameraMode === 'orbit' ||
        state.cameraMode === 'guided-tour';

      const targetX = pose
        ? useCameraPos
          ? pose.cameraPosition[0]
          : pose.position[0]
        : state.playerPosition[0];
      const targetZ = pose
        ? useCameraPos
          ? pose.cameraPosition[2]
          : pose.position[2]
        : state.playerPosition[2];
      const targetYaw = pose ? pose.yaw : state.playerYaw;

      // Smooth exponential lerp
      curX += (targetX - curX) * 0.24;
      curZ += (targetZ - curZ) * 0.24;

      let yawDiff = targetYaw - curYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      curYaw += yawDiff * 0.24;

      const sx = Math.max(PAD, Math.min(SVG_W - PAD, mapX(curX)));
      const sz = Math.max(PAD, Math.min(SVG_H - PAD, mapZ(curZ)));
      // In siteLayout: North=-Z, South=+Z, playerYaw=atan2(dx, dz) -> SVG rotation from UP(0,-1) is (PI - yaw)
      const deg = ((Math.PI - curYaw) * 180) / Math.PI;

      if (markerGroupRef.current) {
        markerGroupRef.current.setAttribute('transform', `translate(${sx.toFixed(1)}, ${sz.toFixed(1)})`);
      }
      if (coneGroupRef.current) {
        coneGroupRef.current.setAttribute('transform', `rotate(${deg.toFixed(1)})`);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [world, collapsed]);

  const handleTeleportZone = (locId: LocationId) => {
    if (!world) return;
    world.unlockAudio();
    world.teleportToLocation(locId, false);
    const loc = LOCATIONS[locId];
    if (loc) {
      showToast(`Teleported to ${loc.name}`, loc.shortName === 'Overlook' ? 'Orbit panoramic view' : 'Click or press WASD to explore');
    }
  };

  const handleTeleportArt = (pin: ArtPinSpec) => {
    if (!world) return;
    world.unlockAudio();
    world.playUiChime('click');
    world.teleportTo(pin.teleportPos, pin.lookAt, undefined, false);
    showToast(`Teleported to ${pin.title}`, `${pin.artist} · Click sculpture to inspect`);
  };

  // Collapsed compact pill
  if (collapsed) {
    return (
      <div className="pointer-events-none fixed bottom-4 right-4 z-10">
        <button
          type="button"
          onClick={() => {
            world?.playUiChime('click');
            onToggleCollapsed();
          }}
          className={`pointer-events-auto inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium ${theme.surface} hover:brightness-105 active:scale-[0.98] transition`}
          title="Open Campus Minimap (M)"
        >
          <MapIcon className="h-3.5 w-3.5 text-[#1a73e8]" />
          <span className={theme.textPrimary}>Map</span>
          <span className={`text-[11px] ${theme.textMuted}`}>
            · {LOCATIONS[currentZone]?.shortName ?? currentZone}
          </span>
        </button>
      </div>
    );
  }

  // Precomputed architectural SVG footprints (v5 4-zone West -> East strip)
  const roof = mapRect(CANOPY_ROOF_BOUNDS);
  const terrace = mapRect(TERRACE_BOUNDS);
  const street = mapRect(STREET_BOUNDS);
  const northWing = mapRect(NORTH_OFFICE_WING);
  const concourse = mapRect(ROOMS.entrance);
  const office = mapRect(ROOMS['office-entrance']);
  const officeVestibule = mapRect(OFFICE_VESTIBULE_BOUNDS);
  const store = mapRect(ROOMS['google-store']);
  const cafe = mapRect(ROOMS.cafe);
  const huddle = mapRect(ROOMS.huddle);
  const patio = mapRect(ROOMS['cafe-patio']);
  const plaza = mapRect(ROOMS.plaza);

  const southWall = WALL_SPECS.find((w) => w.id === 'wall-south-curtain');
  const storeSouthDoor = southWall?.openings.find((op) => op.id === 'door-store-south');
  const cafeWestDoor = southWall?.openings.find((op) => op.id === 'door-cafe-patio-west');
  const cafeEastDoor = southWall?.openings.find((op) => op.id === 'door-cafe-patio-east');
  const huddleSouthDoor = southWall?.openings.find((op) => op.id === 'door-huddle-south');
  const cafeHuddleDoor = WALL_SPECS.find((w) => w.id === 'wall-cafe-huddle')?.openings.find(
    (op) => op.id === 'door-cafe-huddle',
  );

  const isDark = theme.isDark;
  const roomFill = (id: LocationId, defaultLight: string, defaultDark: string) => {
    if (currentZone === id) {
      return isDark ? 'rgba(66, 133, 244, 0.36)' : 'rgba(26, 115, 232, 0.22)';
    }
    return isDark ? defaultDark : defaultLight;
  };
  const roomStroke = (id: LocationId) =>
    currentZone === id
      ? '#4285F4'
      : isDark
        ? 'rgba(255,255,255,0.22)'
        : 'rgba(32,33,36,0.22)';

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-10">
      <div
        className={`pointer-events-auto w-[252px] sm:w-[272px] overflow-hidden rounded-3xl p-3 transition-all duration-200 ${theme.surface}`}
      >
        {/* Header */}
        <div className="mb-2 flex items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <Navigation className="h-3.5 w-3.5 shrink-0 text-[#1a73e8]" />
            <span className={`truncate text-xs font-semibold ${theme.textPrimary}`}>
              {hoveredLabel ?? LOCATIONS[currentZone]?.name ?? 'Campus Map'}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wider ${theme.badge}`}
              title="North is Up"
            >
              N↑
            </span>
            <button
              type="button"
              onClick={() => {
                world?.playUiChime('click');
                onToggleCollapsed();
              }}
              className={`rounded-full p-1 ${theme.pillButton}`}
              title="Collapse Minimap (M)"
              aria-label="Collapse Minimap"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Architectural SVG Map */}
        <div
          className={`relative overflow-hidden rounded-2xl border ${
            isDark ? 'border-white/10 bg-[#0c131d]' : 'border-[#202124]/10 bg-[#eef3ec]'
          }`}
        >
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-[200px] w-full select-none"
            role="img"
            aria-label="Interactive architectural map of Gradient Canopy"
          >
            <defs>
              {/* Subtle dragonscale solar roof crosshatch pattern */}
              <pattern
                id="gve-dragonscale"
                width="8"
                height="8"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(30)"
              >
                <path
                  d="M0 4 H8 M4 0 V8"
                  stroke={isDark ? 'rgba(148,163,184,0.16)' : 'rgba(60,72,88,0.13)'}
                  strokeWidth="0.6"
                />
              </pattern>

              {/* Soft player viewing FOV gradient */}
              <radialGradient id="gve-fov-grad" cx="50%" cy="100%" r="100%">
                <stop offset="0%" stopColor="#4285F4" stopOpacity="0.52" />
                <stop offset="100%" stopColor="#4285F4" stopOpacity="0.02" />
              </radialGradient>
            </defs>

            {/* Native Gardens & Charleston Park landscape backdrop */}
            <rect
              x="0"
              y="0"
              width={SVG_W}
              height={SVG_H}
              fill={isDark ? '#101c19' : '#e6efe4'}
            />

            {/* Charleston Park south green belt */}
            <rect
              x={PAD}
              y={mapZ(56.5)}
              width={SVG_W - PAD * 2}
              height={SVG_H - PAD - mapZ(56.5)}
              rx="6"
              fill={isDark ? 'rgba(52,168,83,0.14)' : 'rgba(52,168,83,0.18)'}
              className="cursor-pointer transition-opacity hover:opacity-85"
              onClick={() => handleTeleportZone('gardens')}
              onMouseEnter={() => setHoveredLabel('Teleport · Native Gardens')}
              onMouseLeave={() => setHoveredLabel(null)}
            />

            {/* N. Shoreline Blvd Bikeway (West) & Charleston Rd Bikeway (South) */}
            <rect
              x={mapX(-65)}
              y={PAD}
              width={mapX(-58) - mapX(-65)}
              height={SVG_H - PAD * 2}
              rx="2"
              fill={isDark ? 'rgba(52,168,83,0.25)' : 'rgba(52,168,83,0.28)'}
            />
            <rect
              x={PAD}
              y={mapZ(58)}
              width={SVG_W - PAD * 2}
              height={mapZ(63) - mapZ(58)}
              rx="2"
              fill={isDark ? 'rgba(52,168,83,0.25)' : 'rgba(52,168,83,0.28)'}
            />

            {/* Repositioned South Outdoor Art Plaza (Z: 24.5..56.5) */}
            <rect
              x={plaza.x}
              y={plaza.y}
              width={plaza.w}
              height={plaza.h}
              rx="8"
              fill={roomFill('plaza', '#f5f2eb', '#1d2430')}
              stroke={roomStroke('plaza')}
              strokeWidth={currentZone === 'plaza' ? 1.4 : 0.75}
              className="cursor-pointer transition-all"
              onClick={() => handleTeleportZone('plaza')}
              onMouseEnter={() => setHoveredLabel('Teleport · South Art Plaza')}
              onMouseLeave={() => setHoveredLabel(null)}
            />

            {/* Visitor Drive Street separating Elevated Terrace & South Art Plaza (Z: 17..24) */}
            <g>
              <rect
                x={street.x}
                y={street.y}
                width={street.w}
                height={street.h}
                rx="2"
                fill={isDark ? '#252c38' : '#cbd2da'}
                stroke={isDark ? 'rgba(148,163,184,0.28)' : 'rgba(71,85,105,0.34)'}
                strokeWidth="0.6"
              />
              {/* Subtle dashed road centerline */}
              <line
                x1={street.x + 4}
                y1={street.y + street.h * 0.5}
                x2={street.x + street.w - 4}
                y2={street.y + street.h * 0.5}
                stroke={isDark ? 'rgba(226,232,240,0.28)' : 'rgba(255,255,255,0.7)'}
                strokeWidth="0.65"
                strokeDasharray="3 2.5"
                className="pointer-events-none"
              />
              {/* Zebra crosswalks connecting stairs to South Art Plaza */}
              {STREET_CROSSWALKS.map((cw) => {
                const r = mapRect(cw);
                return (
                  <g key={cw.id} className="pointer-events-none">
                    <rect
                      x={r.x + 0.5}
                      y={r.y + 0.6}
                      width={Math.max(2, r.w - 1)}
                      height={Math.max(2, r.h - 1.2)}
                      fill={isDark ? 'rgba(226,232,240,0.22)' : 'rgba(255,255,255,0.68)'}
                      strokeDasharray="1.5 1.2"
                      stroke={isDark ? 'rgba(255,255,255,0.3)' : 'rgba(71,85,105,0.25)'}
                      strokeWidth="0.4"
                    />
                  </g>
                );
              })}
              <text
                x={mapX(-10)}
                y={street.y + street.h * 0.5 + 1.8}
                textAnchor="middle"
                fontSize="4.6"
                fontWeight="700"
                letterSpacing="0.1em"
                fill={isDark ? 'rgba(226,232,240,0.72)' : 'rgba(51,65,85,0.82)'}
                className="pointer-events-none"
              >
                VISITOR DRIVE
              </text>
            </g>

            {/* Elevated Visitor Experience Concrete Terrace (+0.96m) */}
            <rect
              x={terrace.x}
              y={terrace.y}
              width={terrace.w}
              height={terrace.h}
              rx="4"
              fill={isDark ? '#252f3e' : '#e6e2d8'}
              stroke={isDark ? 'rgba(203,213,225,0.42)' : 'rgba(100,116,139,0.52)'}
              strokeWidth="1.15"
              className="cursor-pointer"
              onClick={() => handleTeleportZone('entrance')}
              onMouseEnter={() => setHoveredLabel('Elevated Visitor Terrace (+0.96m)')}
              onMouseLeave={() => setHoveredLabel(null)}
            />

            {/* Sweeping Gradient Canopy Dragonscale Solar Roof Footprint */}
            <rect
              x={roof.x}
              y={roof.y}
              width={roof.w}
              height={roof.h}
              rx="14"
              fill="url(#gve-dragonscale)"
              stroke={isDark ? 'rgba(203,213,225,0.34)' : 'rgba(71,85,105,0.32)'}
              strokeWidth="1"
              strokeDasharray="3 2"
              className="pointer-events-none"
            />

            {/* North Office Wing Massing (Gradient Canopy) */}
            <rect
              x={northWing.x}
              y={northWing.y}
              width={northWing.w}
              height={northWing.h}
              rx="8"
              fill={isDark ? 'rgba(148,163,184,0.16)' : 'rgba(203,213,225,0.55)'}
              stroke={isDark ? 'rgba(255,255,255,0.18)' : 'rgba(71,85,105,0.24)'}
              strokeWidth="0.8"
              className="cursor-pointer"
              onClick={() => handleTeleportZone('canopy-overlook')}
              onMouseEnter={() => setHoveredLabel('Teleport · Canopy Overlook')}
              onMouseLeave={() => setHoveredLabel(null)}
            />
            <text
              x={northWing.x + northWing.w / 2}
              y={northWing.y + northWing.h / 2 + 2}
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="600"
              letterSpacing="0.06em"
              fill={isDark ? 'rgba(226,232,240,0.68)' : 'rgba(51,65,85,0.78)'}
              className="pointer-events-none"
            >
              GRADIENT CANOPY
            </text>

            {/* Rear Discovery Gallery (West/East terrace access, separate from storefronts) */}
            <rect
              x={concourse.x}
              y={concourse.y}
              width={concourse.w}
              height={concourse.h}
              fill={roomFill('entrance', '#e9eef6', '#243043')}
              stroke={roomStroke('entrance')}
              strokeWidth="0.85"
              className="cursor-pointer"
              onClick={() => handleTeleportZone('entrance')}
              onMouseEnter={() => setHoveredLabel('Discovery Gallery (West & East Entries)')}
              onMouseLeave={() => setHoveredLabel(null)}
            />

            {/* v5 4-Zone Ground-Floor Strip (West -> East): OFFICE | GOOGLE STORE | CAFÉ <-> HUDDLE */}
            {/* Office Entrance (Far Left, with Protruding Cedar Glass Vestibule Notch) */}
            <g
              className="cursor-pointer"
              onClick={() => handleTeleportZone('office-entrance')}
              onMouseEnter={() => setHoveredLabel('Teleport · Office Entrance (Googlers & Guests)')}
              onMouseLeave={() => setHoveredLabel(null)}
            >
              <rect
                x={office.x}
                y={office.y}
                width={office.w}
                height={office.h}
                rx="1.5"
                fill={roomFill('office-entrance', '#ede6db', '#2e2928')}
                stroke={roomStroke('office-entrance')}
                strokeWidth={currentZone === 'office-entrance' ? 1.6 : 1.05}
              />
              {/* Protruding vertical-cedar clad glass vestibule notch (Z: 4.0..6.6) */}
              <rect
                x={officeVestibule.x}
                y={officeVestibule.y - 0.5}
                width={officeVestibule.w}
                height={officeVestibule.h + 0.5}
                rx="1"
                fill={
                  currentZone === 'office-entrance'
                    ? isDark
                      ? '#3b6ea5'
                      : '#8c6443'
                    : isDark
                      ? '#6e492c'
                      : '#a27149'
                }
                stroke={currentZone === 'office-entrance' ? '#4285F4' : isDark ? '#c2956e' : '#5e3d23'}
                strokeWidth={currentZone === 'office-entrance' ? 1.3 : 0.85}
              />
              {/* Stainless double-door front highlight along Z = 6.6 (badge-only entry) */}
              <line
                x1={mapX(-44.0)}
                y1={officeVestibule.y + officeVestibule.h}
                x2={mapX(-40.0)}
                y2={officeVestibule.y + officeVestibule.h}
                stroke={isDark ? '#e2e8f0' : '#f8fafc'}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <text
                x={office.x + office.w / 2}
                y={office.y + office.h / 2 + 1.8}
                textAnchor="middle"
                fontSize="4.6"
                fontWeight="700"
                fill={isDark ? '#e7d5c0' : '#5e3d23'}
                className="pointer-events-none"
              >
                OFFICE
              </text>
            </g>

            {/* Google Store (Prime Center-Left Position, behind 3 Giant Pinwheels) */}
            <g
              className="cursor-pointer"
              onClick={() => handleTeleportZone('google-store')}
              onMouseEnter={() => setHoveredLabel('Teleport · Google Store Mountain View')}
              onMouseLeave={() => setHoveredLabel(null)}
            >
              <rect
                x={store.x}
                y={store.y}
                width={store.w}
                height={store.h}
                rx="1.5"
                fill={roomFill('google-store', '#ffffff', '#263348')}
                stroke={roomStroke('google-store')}
                strokeWidth={currentZone === 'google-store' ? 1.6 : 1.05}
              />
              {/* Separate front entrance notch */}
              <line
                x1={mapX(storeSouthDoor?.minSpan ?? -25.5)}
                y1={store.y + store.h}
                x2={mapX(storeSouthDoor?.maxSpan ?? -19.5)}
                y2={store.y + store.h}
                stroke="#4285F4"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <text
                x={store.x + store.w / 2}
                y={store.y + store.h / 2 - 1.2}
                textAnchor="middle"
                fontSize="5.6"
                fontWeight="700"
                fill={isDark ? '#e2e8f0' : '#202124'}
                className="pointer-events-none"
              >
                GOOGLE
              </text>
              <text
                x={store.x + store.w / 2}
                y={store.y + store.h / 2 + 5.2}
                textAnchor="middle"
                fontSize="5.6"
                fontWeight="700"
                fill={isDark ? '#93c5fd' : '#1a73e8'}
                className="pointer-events-none"
              >
                STORE
              </text>
            </g>

            {/* Café @ Mountain View (Expanded West to X = -8, opens onto Café Deck & connects to The Huddle) */}
            <g
              className="cursor-pointer"
              onClick={() => handleTeleportZone('cafe')}
              onMouseEnter={() => setHoveredLabel('Teleport · Café (Connected to The Huddle)')}
              onMouseLeave={() => setHoveredLabel(null)}
            >
              <rect
                x={cafe.x}
                y={cafe.y}
                width={cafe.w}
                height={cafe.h}
                rx="1.5"
                fill={roomFill('cafe', '#fef3e7', '#352b29')}
                stroke={roomStroke('cafe')}
                strokeWidth={currentZone === 'cafe' ? 1.6 : 1.05}
              />
              <line
                x1={mapX(cafeWestDoor?.minSpan ?? -1.5)}
                y1={cafe.y + cafe.h}
                x2={mapX(cafeWestDoor?.maxSpan ?? 3.5)}
                y2={cafe.y + cafe.h}
                stroke="#EA4335"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <line
                x1={mapX(cafeEastDoor?.minSpan ?? 11.0)}
                y1={cafe.y + cafe.h}
                x2={mapX(cafeEastDoor?.maxSpan ?? 15.5)}
                y2={cafe.y + cafe.h}
                stroke="#EA4335"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <text
                x={cafe.x + cafe.w / 2}
                y={cafe.y + cafe.h / 2 + 2.5}
                textAnchor="middle"
                fontSize="6.6"
                fontWeight="700"
                fill={isDark ? '#fed7aa' : '#7c2d12'}
                className="pointer-events-none"
              >
                CAFÉ
              </text>
            </g>

            {/* The Huddle (Connected internally to Café via double-door portal) */}
            <g
              className="cursor-pointer"
              onClick={() => handleTeleportZone('huddle')}
              onMouseEnter={() => setHoveredLabel('Teleport · The Huddle (Connected to Café)')}
              onMouseLeave={() => setHoveredLabel(null)}
            >
              <rect
                x={huddle.x}
                y={huddle.y}
                width={huddle.w}
                height={huddle.h}
                rx="1.5"
                fill={roomFill('huddle', '#eef6ee', '#22352f')}
                stroke={roomStroke('huddle')}
                strokeWidth={currentZone === 'huddle' ? 1.6 : 1.05}
              />
              <line
                x1={mapX(huddleSouthDoor?.minSpan ?? 28.0)}
                y1={huddle.y + huddle.h}
                x2={mapX(huddleSouthDoor?.maxSpan ?? 34.0)}
                y2={huddle.y + huddle.h}
                stroke="#34A853"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <text
                x={huddle.x + huddle.w / 2}
                y={huddle.y + huddle.h / 2 + 2.5}
                textAnchor="middle"
                fontSize="6.3"
                fontWeight="700"
                fill={isDark ? '#bbf7d0' : '#14532d'}
                className="pointer-events-none"
              >
                HUDDLE
              </text>
            </g>

            {/* Interior double-door portal connecting Café ↔ The Huddle (OFFICE & STORE stay solid/separate) */}
            {cafeHuddleDoor && (
              <g className="pointer-events-none">
                {/* Clean open gap breaking the solid shared border at X = 20 */}
                <rect
                  x={huddle.x - 1.5}
                  y={mapZ(cafeHuddleDoor.minSpan)}
                  width={3.0}
                  height={Math.max(3.2, mapZ(cafeHuddleDoor.maxSpan) - mapZ(cafeHuddleDoor.minSpan))}
                  fill={isDark ? '#2c3234' : '#f7f4ec'}
                />
                {/* Crisp oak/amber interior doorway highlight bar & top/bottom jamb ticks */}
                <line
                  x1={huddle.x}
                  y1={mapZ(cafeHuddleDoor.minSpan) + 0.4}
                  x2={huddle.x}
                  y2={mapZ(cafeHuddleDoor.maxSpan) - 0.4}
                  stroke={isDark ? '#f59e0b' : '#d97706'}
                  strokeWidth="1.25"
                  strokeDasharray="1.6 1.1"
                  strokeLinecap="round"
                />
                <line
                  x1={huddle.x - 1.7}
                  y1={mapZ(cafeHuddleDoor.minSpan)}
                  x2={huddle.x + 1.7}
                  y2={mapZ(cafeHuddleDoor.minSpan)}
                  stroke={isDark ? 'rgba(255,255,255,0.48)' : 'rgba(32,33,36,0.48)'}
                  strokeWidth="0.9"
                />
                <line
                  x1={huddle.x - 1.7}
                  y1={mapZ(cafeHuddleDoor.maxSpan)}
                  x2={huddle.x + 1.7}
                  y2={mapZ(cafeHuddleDoor.maxSpan)}
                  stroke={isDark ? 'rgba(255,255,255,0.48)' : 'rgba(32,33,36,0.48)'}
                  strokeWidth="0.9"
                />
              </g>
            )}

            {/* Expanded Elevated Dark-Wood Café Deck (X: -8..22, Z: 4.0..15.6) */}
            <g
              className="cursor-pointer"
              onClick={() => handleTeleportZone('cafe-patio')}
              onMouseEnter={() => setHoveredLabel('Teleport · Elevated Dark-Wood Café Deck')}
              onMouseLeave={() => setHoveredLabel(null)}
            >
              <rect
                x={patio.x}
                y={patio.y}
                width={patio.w}
                height={patio.h}
                rx="2.5"
                fill={roomFill('cafe-patio', '#8a5d3b', '#4d3523')}
                stroke={currentZone === 'cafe-patio' ? '#4285F4' : isDark ? '#b0845c' : '#5e3d23'}
                strokeWidth={currentZone === 'cafe-patio' ? 1.5 : 0.9}
              />
              {/* Subtle timber deck plank lines */}
              <line
                x1={patio.x + 1.5}
                y1={patio.y + patio.h * 0.35}
                x2={patio.x + patio.w - 1.5}
                y2={patio.y + patio.h * 0.35}
                stroke="rgba(255,244,230,0.22)"
                strokeWidth="0.45"
                className="pointer-events-none"
              />
              <line
                x1={patio.x + 1.5}
                y1={patio.y + patio.h * 0.68}
                x2={patio.x + patio.w - 1.5}
                y2={patio.y + patio.h * 0.68}
                stroke="rgba(255,244,230,0.22)"
                strokeWidth="0.45"
                className="pointer-events-none"
              />
              <text
                x={patio.x + patio.w / 2}
                y={patio.y + patio.h / 2 + 2}
                textAnchor="middle"
                fontSize="5.2"
                fontWeight="700"
                fill="#fef3e7"
                className="pointer-events-none"
              >
                CAFÉ DECK
              </text>
            </g>

            {/* Concrete Stairways & West ADA Ramp bridging Street (0m) <-> Terrace & Café Deck (+0.96m) */}
            {STAIR_RAMPS.map((sr) => {
              const r = mapRect(sr);
              const isRamp = sr.kind === 'ramp';
              return (
                <g
                  key={sr.id}
                  className="cursor-pointer"
                  onClick={() => handleTeleportZone('entrance')}
                  onMouseEnter={() => setHoveredLabel(sr.label)}
                  onMouseLeave={() => setHoveredLabel(null)}
                >
                  <rect
                    x={r.x}
                    y={r.y}
                    width={r.w}
                    height={r.h}
                    rx="1"
                    fill={
                      isRamp
                        ? isDark
                          ? '#2b4358'
                          : '#cfe1f5'
                        : isDark
                          ? '#39465a'
                          : '#f8f6f0'
                    }
                    stroke={isDark ? 'rgba(226,232,240,0.55)' : 'rgba(71,85,105,0.65)'}
                    strokeWidth="0.6"
                  />
                  {!isRamp ? (
                    <>
                      <line
                        x1={r.x + 0.6}
                        y1={r.y + r.h * 0.33}
                        x2={r.x + r.w - 0.6}
                        y2={r.y + r.h * 0.33}
                        stroke={isDark ? 'rgba(226,232,240,0.45)' : 'rgba(71,85,105,0.48)'}
                        strokeWidth="0.45"
                      />
                      <line
                        x1={r.x + 0.6}
                        y1={r.y + r.h * 0.67}
                        x2={r.x + r.w - 0.6}
                        y2={r.y + r.h * 0.67}
                        stroke={isDark ? 'rgba(226,232,240,0.45)' : 'rgba(71,85,105,0.48)'}
                        strokeWidth="0.45"
                      />
                    </>
                  ) : (
                    <path
                      d={`M ${r.x + r.w * 0.5} ${r.y + r.h - 2} L ${r.x + r.w * 0.5} ${r.y + 2} M ${r.x + r.w * 0.25} ${r.y + 4.5} L ${r.x + r.w * 0.5} ${r.y + 2} L ${r.x + r.w * 0.75} ${r.y + 4.5}`}
                      fill="none"
                      stroke={isDark ? '#93c5fd' : '#1d4ed8'}
                      strokeWidth="0.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </g>
              );
            })}

            {/* 3 Giant Google-Colored Pinwheels in front of Google Store on Elevated Terrace */}
            {PINWHEEL_ANCHORS.map((pw, idx) => {
              const cx = mapX(pw.position[0]);
              const cy = mapZ(pw.position[2]);
              const colors = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];
              const accent = colors[idx % colors.length];
              return (
                <g
                  key={pw.id}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!world) return;
                    world.unlockAudio();
                    world.playUiChime('click');
                    world.teleportTo(
                      [-22.0, TERRACE_Y, 10.2],
                      [-22.0, TERRACE_Y + 3.4, 14.2],
                      undefined,
                      false,
                    );
                    showToast('Teleported to 3 Giant Pinwheels', 'Elevated Google Store Terrace');
                  }}
                  onMouseEnter={() => setHoveredLabel('3 Giant Google Pinwheels')}
                  onMouseLeave={() => setHoveredLabel(null)}
                >
                  <circle cx={cx} cy={cy} r="2.7" fill="#ffffff" stroke={accent} strokeWidth="0.9" />
                  <circle cx={cx - 0.8} cy={cy - 0.8} r="0.85" fill="#4285F4" />
                  <circle cx={cx + 0.8} cy={cy - 0.8} r="0.85" fill="#34A853" />
                  <circle cx={cx + 0.8} cy={cy + 0.8} r="0.85" fill="#FBBC05" />
                  <circle cx={cx - 0.8} cy={cy + 0.8} r="0.85" fill="#EA4335" />
                </g>
              );
            })}

            {/* Subtle Street & Plaza Labels */}
            <text
              x={mapX(-69)}
              y={mapZ(12)}
              fontSize="5.6"
              fontWeight="600"
              fill={isDark ? 'rgba(148,163,184,0.65)' : 'rgba(71,85,105,0.7)'}
              transform={`rotate(-90 ${mapX(-69)} ${mapZ(12)})`}
              textAnchor="middle"
              className="pointer-events-none"
            >
              N. SHORELINE BLVD
            </text>
            <text
              x={SVG_W / 2}
              y={mapZ(64)}
              fontSize="5.8"
              fontWeight="600"
              letterSpacing="0.06em"
              fill={isDark ? 'rgba(134,239,172,0.7)' : 'rgba(22,101,52,0.75)'}
              textAnchor="middle"
              className="pointer-events-none"
            >
              CHARLESTON RD · NATIVE GARDENS
            </text>

            {/* All 6 Real Public Art Markers */}
            {ART_PINS.map((pin) => {
              const cx = mapX(pin.anchor[0]);
              const cy = mapZ(pin.anchor[2]);
              const visited = inspectedArtIds.includes(pin.id);
              const isOrb = pin.id === 'art-the-orb';
              return (
                <g
                  key={pin.id}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleTeleportArt(pin);
                  }}
                  onMouseEnter={() => setHoveredLabel(`Art · ${pin.title}`)}
                  onMouseLeave={() => setHoveredLabel(null)}
                >
                  {/* Soft halo ring */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isOrb ? 7.2 : 5.4}
                    fill={pin.color}
                    fillOpacity={visited ? 0.28 : 0.16}
                  />
                  {/* Solid art marker dot */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isOrb ? 3.8 : 2.9}
                    fill={pin.color}
                    stroke="#ffffff"
                    strokeWidth="1.1"
                  />
                </g>
              );
            })}

            {/* Live Player Position + Viewing FOV Cone (RAF-updated directly) */}
            <g
              ref={markerGroupRef}
              transform={`translate(${mapX(LOCATIONS.entrance.position[0])}, ${mapZ(LOCATIONS.entrance.position[2])})`}
              className="pointer-events-none"
            >
              <g ref={coneGroupRef} transform="rotate(0)">
                <path
                  d="M 0 0 L -11 -22 A 24 24 0 0 1 11 -22 Z"
                  fill="url(#gve-fov-grad)"
                />
              </g>
              <circle r="6.5" fill="#4285F4" fillOpacity="0.24" />
              <circle r="3.6" fill="#1a73e8" stroke="#ffffff" strokeWidth="1.5" />
            </g>
          </svg>
        </div>

        {/* One-Click Quick Teleport Zone Pills */}
        <div className="mt-2 flex flex-wrap gap-1">
          {QUICK_DESTINATIONS.map((dest) => {
            const active = currentZone === dest.id;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => handleTeleportZone(dest.id)}
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition-all ${
                  active ? theme.pillButtonActive : theme.subtleButton
                }`}
              >
                {dest.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
