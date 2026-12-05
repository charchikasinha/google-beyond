import React, { useEffect, useRef, useState } from 'react';
import { Compass, Map as MapIcon, Minimize2 } from 'lucide-react';
import {
  ART_POSITIONS,
  CAFE_PATIO_BOUNDS,
  CANOPY_BOUNDS,
  CROSSWALK_ZONES,
  DESTINATIONS,
  ENTRANCE_DOORS,
  HALO_KNOLL,
  RAMP_ZONES,
  ROAD_BOUNDS,
  SIDEWALK_BOUNDS,
  STAIR_ZONES,
  WORLD_BOUNDS,
  ZONE_FOOTPRINTS,
} from '../config/worldLayout';
import { useAppStore } from '../store/useAppStore';
import { LocationId } from '../types/world';

const SVG_W = 248;
const SVG_H = 224;
const PAD = 8;

function mapX(x: number): number {
  const ratio = (x - WORLD_BOUNDS.minX) / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX);
  return PAD + ratio * (SVG_W - PAD * 2);
}

function mapZ(z: number): number {
  const ratio = (z - WORLD_BOUNDS.minZ) / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ);
  return PAD + ratio * (SVG_H - PAD * 2);
}

function rectFromBounds(b: { minX: number; maxX: number; minZ: number; maxZ: number }) {
  const x = mapX(b.minX);
  const y = mapZ(b.minZ);
  return {
    x,
    y,
    width: Math.max(2, mapX(b.maxX) - x),
    height: Math.max(2, mapZ(b.maxZ) - y),
  };
}

const ZONE_FILLS: Record<LocationId, { fill: string; stroke: string }> = {
  gardens: { fill: '#e6f0e4', stroke: '#b7cfb3' },
  plaza: { fill: '#edeae2', stroke: '#cbc4b6' },
  'art-walk': { fill: '#f6ecd4', stroke: '#e1c98a' },
  entrance: { fill: '#e9eef6', stroke: '#9aa8ba' },
  store: { fill: '#fce8e6', stroke: '#ea4335' },
  popup: { fill: '#f3e8fd', stroke: '#9334e6' },
  huddle: { fill: '#e8f0fe', stroke: '#4285f4' },
  cafe: { fill: '#fef7e0', stroke: '#fbbc04' },
};

const ART_LABELS: Record<keyof typeof ART_POSITIONS, { name: string; color: string }> = {
  'the-orb': { name: 'The Orb', color: '#4285F4' },
  go: { name: 'Go', color: '#34A853' },
  curious: { name: 'Curious', color: '#B87333' },
  rockspinner: { name: 'Rockspinner', color: '#70757A' },
  'quantum-meditation': { name: 'Quantum Meditation II', color: '#546E7A' },
  halo: { name: 'Halo (Knoll)', color: '#EA4335' },
};

export const Minimap: React.FC = () => {
  const [expanded, setExpanded] = useState(true);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  const playerPosition = useAppStore((s) => s.playerPosition);
  const currentLocation = useAppStore((s) => s.currentLocation);
  const visitedLocations = useAppStore((s) => s.discoveryProgress.visitedLocations);
  const teleportTo = useAppStore((s) => s.teleportTo);

  // Track heading angle smoothly from movement delta
  const lastPosRef = useRef<[number, number]>([playerPosition[0], playerPosition[2]]);
  const [headingDeg, setHeadingDeg] = useState<number>(-90); // Facing North (-Z) toward Gradient Canopy

  useEffect(() => {
    const [lx, lz] = lastPosRef.current;
    const dx = playerPosition[0] - lx;
    const dz = playerPosition[2] - lz;
    const distSq = dx * dx + dz * dz;
    if (distSq > 0.0025) {
      const rad = Math.atan2(dz, dx);
      setHeadingDeg((rad * 180) / Math.PI);
      lastPosRef.current = [playerPosition[0], playerPosition[2]];
    }
  }, [playerPosition]);

  const px = mapX(playerPosition[0]);
  const pz = mapZ(playerPosition[2]);

  const canopyRect = rectFromBounds(CANOPY_BOUNDS);
  const patioRect = rectFromBounds(CAFE_PATIO_BOUNDS);
  const roadRect = rectFromBounds(ROAD_BOUNDS);
  const wbBikeRect = rectFromBounds({
    minX: ROAD_BOUNDS.minX,
    maxX: ROAD_BOUNDS.maxX,
    minZ: ROAD_BOUNDS.westboundBikeLane.minZ,
    maxZ: ROAD_BOUNDS.westboundBikeLane.maxZ,
  });
  const ebBikeRect = rectFromBounds({
    minX: ROAD_BOUNDS.minX,
    maxX: ROAD_BOUNDS.maxX,
    minZ: ROAD_BOUNDS.eastboundBikeLane.minZ,
    maxZ: ROAD_BOUNDS.eastboundBikeLane.maxZ,
  });
  const northSidewalkRect = rectFromBounds(SIDEWALK_BOUNDS.north);
  const southSidewalkRect = rectFromBounds(SIDEWALK_BOUNDS.south);
  const elevatedPromenadeRect = rectFromBounds({
    minX: -46,
    maxX: 46,
    minZ: -4,
    maxZ: 4,
  });

  const storefrontIds: LocationId[] = ['store', 'popup', 'huddle', 'cafe'];
  const plazaRect = rectFromBounds(ZONE_FOOTPRINTS.plaza);
  const artWalkRect = rectFromBounds(ZONE_FOOTPRINTS['art-walk']);

  const knollCx = mapX(HALO_KNOLL.centerX);
  const knollCy = mapZ(HALO_KNOLL.centerZ);
  const knollRx =
    (HALO_KNOLL.radius / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX)) * (SVG_W - PAD * 2);
  const knollRy =
    (HALO_KNOLL.radius / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ)) * (SVG_H - PAD * 2);

  if (!expanded) {
    return (
      <div className="minimap-container">
        <button
          type="button"
          className="hud-btn"
          onClick={() => setExpanded(true)}
          title="Open Campus Minimap"
        >
          <MapIcon size={15} color="#1a73e8" />
          <span>Campus Map</span>
        </button>
      </div>
    );
  }

  return (
    <div className="minimap-container">
      <div
        className="glass-card"
        style={{
          width: 272,
          padding: '10px 12px 11px',
          borderRadius: 18,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Compass size={14} color="#1a73e8" />
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 12,
                fontWeight: 700,
                color: '#202124',
              }}
            >
              Gradient Canopy Site Map
            </span>
          </div>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            title="Minimize map"
            style={{
              border: 'none',
              background: 'transparent',
              color: '#5f6368',
              cursor: 'pointer',
              padding: 2,
              display: 'inline-flex',
              borderRadius: 6,
            }}
          >
            <Minimize2 size={13} />
          </button>
        </div>

        <svg
          width={SVG_W}
          height={SVG_H}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          style={{
            display: 'block',
            borderRadius: 12,
            background: '#e5f0e2',
            border: '1px solid rgba(15, 23, 42, 0.08)',
          }}
        >
          <defs>
            <pattern
              id="dragonscaleHatch"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="7" height="7" fill="rgba(142, 151, 159, 0.12)" />
              <path
                d="M 0 0 L 7 0 M 0 0 L 0 7"
                stroke="rgba(93, 102, 110, 0.22)"
                strokeWidth="0.55"
              />
            </pattern>
          </defs>

          {/* Compass N indicator */}
          <text
            x={SVG_W - 13}
            y={15}
            fontSize="8.5"
            fontWeight="700"
            fill="#5f6368"
            textAnchor="middle"
          >
            N
          </text>

          {/* Outdoor Art Plaza & Art Walk (South of Joaquin Rd) */}
          <rect
            x={plazaRect.x}
            y={plazaRect.y}
            width={plazaRect.width}
            height={plazaRect.height}
            rx={10}
            fill={ZONE_FILLS.plaza.fill}
            stroke={currentLocation === 'plaza' ? '#1a73e8' : ZONE_FILLS.plaza.stroke}
            strokeWidth={currentLocation === 'plaza' ? 1.6 : 0.9}
          />
          <rect
            x={artWalkRect.x}
            y={artWalkRect.y}
            width={artWalkRect.width}
            height={artWalkRect.height}
            rx={6}
            fill={ZONE_FILLS['art-walk'].fill}
            fillOpacity={0.55}
            stroke={currentLocation === 'art-walk' ? '#1a73e8' : ZONE_FILLS['art-walk'].stroke}
            strokeWidth={currentLocation === 'art-walk' ? 1.4 : 0.7}
            strokeDasharray="3 2"
          />

          {/* Halo Landscaped Grassy Knoll (+0.80m) */}
          <ellipse
            cx={knollCx}
            cy={knollCy}
            rx={knollRx}
            ry={knollRy}
            fill="#cde3c4"
            stroke="#8cb47d"
            strokeWidth={0.9}
          />
          <ellipse
            cx={knollCx}
            cy={knollCy}
            rx={knollRx * 0.58}
            ry={knollRy * 0.58}
            fill="#bdd9b2"
            stroke="#8cb47d"
            strokeWidth={0.6}
            strokeDasharray="2 2"
          />

          {/* North & South Sidewalks */}
          <rect
            x={northSidewalkRect.x}
            y={northSidewalkRect.y}
            width={northSidewalkRect.width}
            height={northSidewalkRect.height}
            fill="#e2dfd8"
          />
          <rect
            x={southSidewalkRect.x}
            y={southSidewalkRect.y}
            width={southSidewalkRect.width}
            height={southSidewalkRect.height}
            fill="#e2dfd8"
          />

          {/* Joaquin Road (Asphalt + Green Class II Bike Lanes + Centerline) */}
          <rect
            x={roadRect.x}
            y={roadRect.y}
            width={roadRect.width}
            height={roadRect.height}
            fill="#474b52"
          />
          <rect
            x={wbBikeRect.x}
            y={wbBikeRect.y}
            width={wbBikeRect.width}
            height={wbBikeRect.height}
            fill="#3a7d54"
          />
          <rect
            x={ebBikeRect.x}
            y={ebBikeRect.y}
            width={ebBikeRect.width}
            height={ebBikeRect.height}
            fill="#3a7d54"
          />
          <line
            x1={roadRect.x}
            y1={mapZ(ROAD_BOUNDS.centerZ)}
            x2={roadRect.x + roadRect.width}
            y2={mapZ(ROAD_BOUNDS.centerZ)}
            stroke="#e5b82e"
            strokeWidth={1}
            strokeDasharray="4 2"
          />

          {/* 3 Raised Zebra Crosswalks */}
          {CROSSWALK_ZONES.map((cw) => {
            const r = rectFromBounds(cw);
            return (
              <g key={cw.id}>
                <rect x={r.x} y={r.y} width={r.width} height={r.height} fill="#5f6368" />
                {[0.18, 0.39, 0.6, 0.81].map((t) => (
                  <line
                    key={t}
                    x1={r.x + 1}
                    y1={r.y + r.height * t}
                    x2={r.x + r.width - 1}
                    y2={r.y + r.height * t}
                    stroke="#ffffff"
                    strokeWidth={1.6}
                  />
                ))}
              </g>
            );
          })}

          {/* Subtle Joaquin Road label */}
          <text
            x={mapX(-52)}
            y={mapZ(ROAD_BOUNDS.centerZ) + 2.5}
            fontSize="6.5"
            fontWeight="700"
            fill="rgba(255,255,255,0.85)"
            letterSpacing="0.06em"
            textAnchor="middle"
          >
            JOAQUIN RD
          </text>

          {/* 2 Flanking ADA Ramps (z = 4..7.5) */}
          {RAMP_ZONES.map((ramp) => {
            const r = rectFromBounds(ramp);
            return (
              <g key={ramp.id}>
                <rect
                  x={r.x}
                  y={r.y}
                  width={r.width}
                  height={r.height}
                  rx={1.5}
                  fill="#d8d4cb"
                  stroke="#8b929a"
                  strokeWidth={0.7}
                />
                <text
                  x={r.x + r.width / 2}
                  y={r.y + r.height / 2 + 2}
                  fontSize="5.5"
                  fontWeight="700"
                  fill="#5f6368"
                  textAnchor="middle"
                >
                  {ramp.riseDirection === 'east' ? 'RAMP →' : '← RAMP'}
                </text>
              </g>
            );
          })}

          {/* 3 Grand Staircases (z = 4..9) */}
          {STAIR_ZONES.map((st) => {
            const r = rectFromBounds(st);
            return (
              <g key={st.id}>
                <rect
                  x={r.x}
                  y={r.y}
                  width={r.width}
                  height={r.height}
                  fill={st.hasSteppedSeating ? '#e2cfa8' : '#dbd7ce'}
                  stroke="#7d848c"
                  strokeWidth={0.75}
                />
                {[0.25, 0.5, 0.75].map((t) => (
                  <line
                    key={t}
                    x1={r.x + 0.5}
                    y1={r.y + r.height * t}
                    x2={r.x + r.width - 0.5}
                    y2={r.y + r.height * t}
                    stroke="#8c929a"
                    strokeWidth={0.65}
                  />
                ))}
              </g>
            );
          })}

          {/* Elevated +1.8m Covered Promenade & Café Patio */}
          <rect
            x={elevatedPromenadeRect.x}
            y={elevatedPromenadeRect.y}
            width={elevatedPromenadeRect.width}
            height={elevatedPromenadeRect.height}
            rx={2}
            fill={ZONE_FILLS.entrance.fill}
            stroke={currentLocation === 'entrance' ? '#1a73e8' : '#8e979f'}
            strokeWidth={currentLocation === 'entrance' ? 1.5 : 0.9}
          />
          <rect
            x={patioRect.x}
            y={patioRect.y}
            width={patioRect.width}
            height={patioRect.height}
            rx={3}
            fill="#f7efe0"
            stroke="#d4b48c"
            strokeWidth={0.85}
            strokeDasharray="2.5 1.5"
          />

          {/* 4 Separate Storefronts (West → East: Store, Pop-Up, Huddle, Café) */}
          {storefrontIds.map((id) => {
            const z = ZONE_FOOTPRINTS[id];
            const r = rectFromBounds(z);
            const style = ZONE_FILLS[id];
            const isCurrent = currentLocation === id;
            return (
              <rect
                key={id}
                x={r.x}
                y={r.y}
                width={r.width}
                height={r.height}
                rx={2.5}
                fill={style.fill}
                stroke={isCurrent ? '#1a73e8' : style.stroke}
                strokeWidth={isCurrent ? 1.8 : 0.95}
              />
            );
          })}

          {/* Separate Storefront Entrance Door Notches along z = -4 */}
          {Object.values(ENTRANCE_DOORS).map((door) => {
            const dx = mapX(door.x);
            const dz = mapZ(door.z);
            return (
              <line
                key={door.id}
                x1={dx - 3.5}
                y1={dz}
                x2={dx + 3.5}
                y2={dz}
                stroke="#1a73e8"
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            );
          })}

          {/* Gradient Canopy Dragonscale Roof Outline */}
          <rect
            x={canopyRect.x}
            y={canopyRect.y}
            width={canopyRect.width}
            height={canopyRect.height}
            rx={8}
            fill="url(#dragonscaleHatch)"
            stroke="#6e7780"
            strokeWidth={1.1}
            strokeDasharray="4 2"
            style={{ pointerEvents: 'none' }}
          />

          {/* 6 Outdoor Public Art Sculptures across Joaquin Rd */}
          {(Object.keys(ART_POSITIONS) as Array<keyof typeof ART_POSITIONS>).map((artId) => {
            const pos = ART_POSITIONS[artId];
            const ax = mapX(pos[0]);
            const az = mapZ(pos[2]);
            const meta = ART_LABELS[artId];
            return (
              <g
                key={artId}
                transform={`translate(${ax}, ${az})`}
                onMouseEnter={() => setHoveredLabel(`Art: ${meta.name}`)}
                onMouseLeave={() => setHoveredLabel(null)}
                style={{ cursor: 'default' }}
              >
                <polygon
                  points="0,-4 4,0 0,4 -4,0"
                  fill={meta.color}
                  stroke="#ffffff"
                  strokeWidth={1}
                />
              </g>
            );
          })}

          {/* Clickable Destination Pins */}
          {DESTINATIONS.map((dest) => {
            const dx = mapX(dest.position[0]);
            const dz = mapZ(dest.position[2]);
            const isCurrent = currentLocation === dest.id;
            const isVisited = visitedLocations.includes(dest.id);
            const isHovered = hoveredLabel === dest.name;

            const labelOffsetX = dest.id === 'popup' ? -3 : dest.id === 'huddle' ? 3 : 0;
            const labelOffsetY = dest.id === 'popup' ? 12.5 : -7.5;

            return (
              <g
                key={dest.id}
                transform={`translate(${dx}, ${dz})`}
                onClick={() => teleportTo(dest.id)}
                onMouseEnter={() => setHoveredLabel(dest.name)}
                onMouseLeave={() => setHoveredLabel(null)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  r={isHovered || isCurrent ? 6.5 : 4.8}
                  fill="#ffffff"
                  stroke={dest.color}
                  strokeWidth={isCurrent ? 2.2 : 1.6}
                />
                <circle r={2.2} fill={isVisited ? dest.color : '#bdc1c6'} />
                <text
                  x={labelOffsetX}
                  y={labelOffsetY}
                  textAnchor="middle"
                  fontSize="7"
                  fontWeight={isCurrent || isHovered ? '700' : '600'}
                  fill="#202124"
                  style={{
                    paintOrder: 'stroke',
                    stroke: 'rgba(255,255,255,0.92)',
                    strokeWidth: 2.4,
                    pointerEvents: 'none',
                  }}
                >
                  {dest.shortName}
                </text>
              </g>
            );
          })}

          {/* Live Player Position + Heading Cone */}
          <g transform={`translate(${px}, ${pz})`}>
            <g transform={`rotate(${headingDeg})`}>
              <path
                d="M 0 0 L 17 -7.5 A 17 17 0 0 1 17 7.5 Z"
                fill="rgba(26, 115, 232, 0.25)"
              />
            </g>
            <circle
              r={4.8}
              fill="rgba(26, 115, 232, 0.32)"
              style={{
                transformOrigin: 'center',
                animation: 'pulseRing 1.8s ease-out infinite',
              }}
            />
            <circle r={3.8} fill="#1a73e8" stroke="#ffffff" strokeWidth={1.7} />
          </g>
        </svg>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 7,
            fontSize: 11,
            color: '#5f6368',
          }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 165 }}>
            {hoveredLabel ?? 'Click pins to teleport · ◆ Art'}
          </span>
          <span style={{ fontWeight: 600, color: '#1a73e8', flexShrink: 0 }}>
            {visitedLocations.length}/{DESTINATIONS.length} visited
          </span>
        </div>
      </div>
    </div>
  );
};
