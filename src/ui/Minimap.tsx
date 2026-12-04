import React, { useEffect, useRef, useState } from 'react';
import { Compass, Map as MapIcon, Minimize2 } from 'lucide-react';
import {
  CAFE_PATIO_BOUNDS,
  CANOPY_BOUNDS,
  DESTINATIONS,
  WORLD_BOUNDS,
  ZONE_FOOTPRINTS,
} from '../config/worldLayout';
import { useAppStore } from '../store/useAppStore';
import { LocationId } from '../types/world';

const SVG_W = 240;
const SVG_H = 210;
const PAD = 10;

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
  entrance: { fill: '#e8f0fe', stroke: '#8ab4f8' },
  store: { fill: '#fce8e6', stroke: '#f28b82' },
  cafe: { fill: '#fef7e0', stroke: '#fdd663' },
  huddle: { fill: '#e8f0fe', stroke: '#669df6' },
  popup: { fill: '#f3e8fd', stroke: '#c58af9' },
};

export const Minimap: React.FC = () => {
  const [expanded, setExpanded] = useState(true);
  const [hoveredDest, setHoveredDest] = useState<string | null>(null);

  const playerPosition = useAppStore((s) => s.playerPosition);
  const currentLocation = useAppStore((s) => s.currentLocation);
  const visitedLocations = useAppStore((s) => s.discoveryProgress.visitedLocations);
  const teleportTo = useAppStore((s) => s.teleportTo);

  // Track heading angle smoothly from movement delta
  const lastPosRef = useRef<[number, number]>([playerPosition[0], playerPosition[2]]);
  const [headingDeg, setHeadingDeg] = useState<number>(-90); // Facing North (-Z) initially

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
  const renderOrder: LocationId[] = [
    'plaza',
    'art-walk',
    'entrance',
    'store',
    'cafe',
    'huddle',
    'popup',
  ];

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
          width: 264,
          padding: '10px 12px 12px',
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
              Gradient Canopy Map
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
            background: '#e9f2e6',
            border: '1px solid rgba(15, 23, 42, 0.08)',
          }}
        >
          <defs>
            <pattern
              id="dragonscaleHatch"
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="8" height="8" fill="rgba(142, 151, 159, 0.14)" />
              <path
                d="M 0 0 L 8 0 M 0 0 L 0 8"
                stroke="rgba(93, 102, 110, 0.22)"
                strokeWidth="0.6"
              />
            </pattern>
          </defs>

          {/* Compass N indicator */}
          <text
            x={SVG_W - 14}
            y={16}
            fontSize="9"
            fontWeight="700"
            fill="#5f6368"
            textAnchor="middle"
          >
            N
          </text>

          {/* Outdoor zones & interior footprints */}
          {renderOrder.map((id) => {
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
                rx={id === 'plaza' ? 8 : 4}
                fill={style.fill}
                stroke={isCurrent ? '#1a73e8' : style.stroke}
                strokeWidth={isCurrent ? 1.8 : 0.9}
              />
            );
          })}

          {/* Café Patio */}
          <rect
            x={patioRect.x}
            y={patioRect.y}
            width={patioRect.width}
            height={patioRect.height}
            rx={4}
            fill="#f5efe1"
            stroke="#d8c8a2"
            strokeWidth={0.9}
            strokeDasharray="3 2"
          />

          {/* Gradient Canopy Dragonscale Roof Outline */}
          <rect
            x={canopyRect.x}
            y={canopyRect.y}
            width={canopyRect.width}
            height={canopyRect.height}
            rx={10}
            fill="url(#dragonscaleHatch)"
            stroke="#6e7780"
            strokeWidth={1.2}
            strokeDasharray="4 2"
            style={{ pointerEvents: 'none' }}
          />

          {/* Clickable Destination Pins */}
          {DESTINATIONS.map((dest) => {
            const dx = mapX(dest.position[0]);
            const dz = mapZ(dest.position[2]);
            const isCurrent = currentLocation === dest.id;
            const isVisited = visitedLocations.includes(dest.id);
            const isHovered = hoveredDest === dest.id;

            return (
              <g
                key={dest.id}
                transform={`translate(${dx}, ${dz})`}
                onClick={() => teleportTo(dest.id)}
                onMouseEnter={() => setHoveredDest(dest.id)}
                onMouseLeave={() => setHoveredDest(null)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  r={isHovered || isCurrent ? 7.5 : 5.5}
                  fill="#ffffff"
                  stroke={dest.color}
                  strokeWidth={isCurrent ? 2.4 : 1.8}
                />
                <circle
                  r={2.5}
                  fill={isVisited ? dest.color : '#bdc1c6'}
                />
                <text
                  y={-9}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight={isCurrent || isHovered ? '700' : '600'}
                  fill="#202124"
                  style={{
                    paintOrder: 'stroke',
                    stroke: 'rgba(255,255,255,0.9)',
                    strokeWidth: 2.6,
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
            {/* Heading cone */}
            <g transform={`rotate(${headingDeg})`}>
              <path
                d="M 0 0 L 18 -8 A 18 18 0 0 1 18 8 Z"
                fill="rgba(26, 115, 232, 0.24)"
              />
            </g>
            {/* Pulsing ring */}
            <circle
              r={5}
              fill="rgba(26, 115, 232, 0.3)"
              style={{
                transformOrigin: 'center',
                animation: 'pulseRing 1.8s ease-out infinite',
              }}
            />
            {/* Player core dot */}
            <circle
              r={4.2}
              fill="#1a73e8"
              stroke="#ffffff"
              strokeWidth={1.8}
            />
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
          <span>Click any pin to teleport</span>
          <span style={{ fontWeight: 600, color: '#1a73e8' }}>
            {visitedLocations.length}/{DESTINATIONS.length} visited
          </span>
        </div>
      </div>
    </div>
  );
};
