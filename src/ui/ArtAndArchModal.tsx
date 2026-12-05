import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Building2, Compass, Layers, MapPin, Palette, RotateCw, Sparkles, Store, X } from 'lucide-react';
import { InteractiveTarget } from '../types/world';
import { ARCHITECTURE_FACTS, ARTWORK_CATALOG } from './catalogData';

interface ArtAndArchModalProps {
  target?: InteractiveTarget | null;
  initialMode: 'artwork' | 'architecture' | 'popup';
  onClose: () => void;
}

function matchArtworkIndex(target?: InteractiveTarget | null): number {
  if (!target) return 0;
  const hay = `${target.id} ${target.title} ${target.artist ?? ''}`.toLowerCase();
  const idx = ARTWORK_CATALOG.findIndex(
    (a) =>
      hay.includes(a.id) ||
      hay.includes(a.title.toLowerCase()) ||
      hay.includes(a.artist.split(' ')[0].toLowerCase())
  );
  return idx >= 0 ? idx : 0;
}

function matchArchIndex(target?: InteractiveTarget | null, initialMode?: string): number {
  if (initialMode === 'popup' || target?.category === 'popup-item') {
    const popIdx = ARCHITECTURE_FACTS.findIndex((f) => f.id === 'popup-makers');
    if (popIdx >= 0) return popIdx;
  }
  if (!target) return 0;
  const hay = `${target.id} ${target.title} ${target.description}`.toLowerCase();
  if (hay.includes('geo') || hay.includes('electric')) return 1;
  if (hay.includes('water') || hay.includes('rain')) return 2;
  if (hay.includes('leed') || hay.includes('lbc') || hay.includes('red list')) return 3;
  if (hay.includes('oak') || hay.includes('garden') || hay.includes('pollinator')) return 4;
  if (hay.includes('pop') || hay.includes('maker') || hay.includes('san jos')) return 5;
  return 0;
}

/* ---------------- 3D Studio Sculpture Models (Empty Studio Background) ---------------- */
const SculptureStudioMesh: React.FC<{ artId: string; autoSpin: boolean }> = ({
  artId,
  autoSpin,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const rockRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (groupRef.current && autoSpin) {
      groupRef.current.rotation.y += delta * 0.42;
    }
    if (rockRef.current) {
      rockRef.current.rotation.y += delta * 0.65;
    }
  });

  if (artId === 'the-orb') {
    return (
      <group ref={groupRef} position={[0, -0.35, 0]}>
        {/* Coral-white biomorphic vaulted dome + sweeping legs */}
        <mesh position={[0, 0.85, 0]}>
          <sphereGeometry args={[1.1, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color="#f5f6f8" roughness={0.38} metalness={0.22} side={THREE.DoubleSide} />
        </mesh>
        {/* Perforated sculptural oculus rings */}
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <mesh position={[0.78, 0.28, 0]} rotation={[0, 0, -0.35]}>
                <cylinderGeometry args={[0.2, 0.34, 1.05, 16]} />
                <meshStandardMaterial color="#f2f4f7" roughness={0.35} metalness={0.25} />
              </mesh>
              <mesh position={[0.72, 1.05, 0]} rotation={[0.45, 0, -0.55]}>
                <torusGeometry args={[0.24, 0.055, 14, 24]} />
                <meshStandardMaterial color="#e6eaf0" roughness={0.3} metalness={0.3} />
              </mesh>
            </group>
          );
        })}
        {/* Top sky oculus */}
        <mesh position={[0, 1.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.06, 16, 32]} />
          <meshStandardMaterial color="#ffffff" roughness={0.28} metalness={0.3} />
        </mesh>
      </group>
    );
  }

  if (artId === 'halo') {
    return (
      <group ref={groupRef} position={[0, -0.5, 0]}>
        {/* Brushed aluminum outer vertical slats */}
        {Array.from({ length: 24 }).map((_, i) => {
          const a = (i / 24) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.05, 0.72, Math.sin(a) * 1.05]}>
              <cylinderGeometry args={[0.028, 0.028, 1.65, 8]} />
              <meshStandardMaterial color="#c8cdd2" roughness={0.28} metalness={0.78} />
            </mesh>
          );
        })}
        {/* Top & bottom rings */}
        <mesh position={[0, 1.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.05, 0.045, 14, 40]} />
          <meshStandardMaterial color="#cfd5da" roughness={0.24} metalness={0.82} />
        </mesh>
        <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.05, 0.045, 14, 40]} />
          <meshStandardMaterial color="#cfd5da" roughness={0.24} metalness={0.82} />
        </mesh>
        {/* Dichroic crystalline inner dome */}
        <mesh position={[0, 0.85, 0]}>
          <icosahedronGeometry args={[0.78, 1]} />
          <meshPhysicalMaterial
            color="#f59e0b"
            emissive="#8b5cf6"
            emissiveIntensity={0.28}
            roughness={0.12}
            metalness={0.45}
            iridescence={1}
            iridescenceIOR={1.6}
            transparent
            opacity={0.88}
            flatShading
          />
        </mesh>
      </group>
    );
  }

  if (artId === 'go') {
    const discs: Array<{ x: number; y: number; z: number; ry: number; rx: number; dark: boolean }> = [];
    for (let ring = 0; ring < 4; ring++) {
      const phi = 0.35 + ring * 0.32;
      const count = 10 + ring * 2;
      const r = 1.08 * Math.sin(phi);
      const y = 1.08 * Math.cos(phi) - 0.15;
      for (let i = 0; i < count; i++) {
        const theta = (i / count) * Math.PI * 2;
        discs.push({
          x: Math.cos(theta) * r,
          y,
          z: Math.sin(theta) * r,
          ry: -theta + Math.PI / 2,
          rx: phi - Math.PI / 2,
          dark: (i + ring) % 2 === 0,
        });
      }
    }
    return (
      <group ref={groupRef} position={[0, -0.15, 0]}>
        {/* Ribbed structural arches */}
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation={[0, (i * Math.PI) / 4, 0]}>
            <torusGeometry args={[1.06, 0.032, 10, 36, Math.PI]} />
            <meshStandardMaterial color="#5f6368" roughness={0.4} metalness={0.7} />
          </mesh>
        ))}
        {/* Flip-able black & white Go discs */}
        {discs.map((d, idx) => (
          <mesh
            key={idx}
            position={[d.x, d.y, d.z]}
            rotation={[d.rx, d.ry, 0]}
          >
            <cylinderGeometry args={[0.11, 0.11, 0.03, 16]} />
            <meshStandardMaterial
              color={d.dark ? '#2a2623' : '#f2efe9'}
              roughness={d.dark ? 0.65 : 0.25}
              metalness={0.08}
            />
          </mesh>
        ))}
      </group>
    );
  }

  if (artId === 'curious') {
    return (
      <group ref={groupRef} position={[0, -0.55, 0]}>
        {/* Sculpted copper-penny California grizzly bear */}
        {/* Torso */}
        <mesh position={[0, 0.65, 0]} scale={[0.78, 1.05, 0.68]}>
          <dodecahedronGeometry args={[0.68, 1]} />
          <meshStandardMaterial color="#b87333" roughness={0.34} metalness={0.72} flatShading />
        </mesh>
        {/* Head */}
        <mesh position={[0, 1.48, 0.16]} scale={[0.92, 0.85, 0.95]}>
          <dodecahedronGeometry args={[0.38, 1]} />
          <meshStandardMaterial color="#c9813f" roughness={0.3} metalness={0.75} flatShading />
        </mesh>
        {/* Snout & hammered dark steel nose */}
        <mesh position={[0, 1.4, 0.48]}>
          <boxGeometry args={[0.24, 0.18, 0.22]} />
          <meshStandardMaterial color="#a6642b" roughness={0.38} metalness={0.7} />
        </mesh>
        <mesh position={[0, 1.44, 0.6]}>
          <sphereGeometry args={[0.065, 14, 14]} />
          <meshStandardMaterial color="#2b2d30" roughness={0.25} metalness={0.85} />
        </mesh>
        {/* Ears */}
        {[-0.26, 0.26].map((ex) => (
          <mesh key={ex} position={[ex, 1.78, 0.08]}>
            <sphereGeometry args={[0.1, 12, 12]} />
            <meshStandardMaterial color="#b87333" roughness={0.35} metalness={0.72} />
          </mesh>
        ))}
        {/* Arms */}
        <mesh position={[-0.56, 0.95, 0.22]} rotation={[0.45, 0, 0.4]}>
          <capsuleGeometry args={[0.14, 0.46, 6, 12]} />
          <meshStandardMaterial color="#a9662d" roughness={0.35} metalness={0.72} />
        </mesh>
        <mesh position={[0.56, 0.92, 0.24]} rotation={[0.55, 0, -0.35]}>
          <capsuleGeometry args={[0.14, 0.46, 6, 12]} />
          <meshStandardMaterial color="#a9662d" roughness={0.35} metalness={0.72} />
        </mesh>
        {/* Legs */}
        {[-0.28, 0.28].map((lx) => (
          <mesh key={lx} position={[lx, 0.05, 0]}>
            <capsuleGeometry args={[0.18, 0.36, 6, 12]} />
            <meshStandardMaterial color="#9e5e2a" roughness={0.38} metalness={0.7} />
          </mesh>
        ))}
      </group>
    );
  }

  if (artId === 'rockspinner') {
    return (
      <group ref={groupRef} position={[0, -0.45, 0]}>
        {/* Stainless steel precision ball-bearing pedestal */}
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.32, 0.48, 0.55, 28]} />
          <meshStandardMaterial color="#b8c0c8" roughness={0.18} metalness={0.92} />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <cylinderGeometry args={[0.16, 0.22, 0.2, 24]} />
          <meshStandardMaterial color="#d8dee4" roughness={0.12} metalness={0.95} />
        </mesh>
        {/* Spinning Sierra granite boulder */}
        <mesh ref={rockRef} position={[0, 1.05, 0]} rotation={[0.25, 0.4, 0.18]} scale={[1.08, 0.88, 0.96]}>
          <dodecahedronGeometry args={[0.82, 1]} />
          <meshStandardMaterial color="#8a857c" roughness={0.86} metalness={0.05} flatShading />
        </mesh>
      </group>
    );
  }

  // Quantum Meditation II — parallel mirror-polished stainless-steel slices
  const slices = Array.from({ length: 19 }).map((_, idx) => {
    const t = (idx - 9) / 9; // -1 .. +1
    const x = t * 0.85;
    const bodyWidth = Math.max(0.18, 1 - Math.abs(t) * 0.85);
    const height = Math.abs(t) < 0.28 ? 1.55 : Math.abs(t) < 0.6 ? 1.05 : 0.55;
    return { x, bodyWidth, height };
  });

  return (
    <group ref={groupRef} position={[0, -0.5, 0]} rotation={[0, 0.65, 0]}>
      {slices.map((s, i) => (
        <mesh key={i} position={[s.x, s.height * 0.5, 0]}>
          <boxGeometry args={[0.022, s.height, 0.65 * s.bodyWidth + 0.22]} />
          <meshStandardMaterial color="#dce2e7" roughness={0.1} metalness={0.96} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------- Museum-Framed Mural Preview (Clean Gallery Background) ---------------- */
const MuralGalleryPreview: React.FC<{ artId: string }> = ({ artId }) => {
  return (
    <div
      style={{
        height: 290,
        borderRadius: 18,
        background: 'radial-gradient(circle at 50% 35%, #ffffff 0%, #eef2f6 100%)',
        border: '1px solid rgba(15,23,42,0.08)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 22,
        position: 'relative',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 320,
          aspectRatio: '16 / 10',
          borderRadius: 10,
          padding: 10,
          background: '#ffffff',
          boxShadow: '0 16px 36px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.06)',
          border: '1px solid rgba(15,23,42,0.08)',
        }}
      >
        {artId === 'farm-to-table' && (
          <svg viewBox="0 0 320 180" style={{ width: '100%', height: '100%', borderRadius: 6, display: 'block' }}>
            <rect width="320" height="180" fill="#e8f3ff" />
            <circle cx="255" cy="44" r="24" fill="#FBBC04" />
            <path d="M0 125 Q80 78 165 112 T320 98 L320 180 L0 180 Z" fill="#698254" />
            <path d="M0 142 Q110 112 210 145 T320 132 L320 180 L0 180 Z" fill="#34A853" />
            <path d="M120 180 Q150 138 188 122" stroke="#E8C589" strokeWidth="14" fill="none" strokeLinecap="round" />
            {[46, 82, 230, 272].map((cx) => (
              <circle key={cx} cx={cx} cy={146} r="7" fill="#F28C18" />
            ))}
          </svg>
        )}
        {artId === 'the-optimist' && (
          <svg viewBox="0 0 320 180" style={{ width: '100%', height: '100%', borderRadius: 6, display: 'block' }}>
            <rect width="320" height="180" fill="#faf7f2" />
            <circle cx="95" cy="92" r="56" fill="#e8a587" opacity="0.45" />
            <circle cx="218" cy="86" r="52" fill="#8fa394" opacity="0.5" />
            <circle cx="158" cy="112" r="46" fill="#4285F4" opacity="0.25" />
            {[0, 1, 2, 3, 4].map((i) => (
              <polygon
                key={i}
                points={`${50 + i * 48},32 ${92 + i * 48},90 ${50 + i * 48},148 ${24 + i * 48},90`}
                fill="none"
                stroke="#2c3e50"
                strokeWidth="1.6"
              />
            ))}
          </svg>
        )}
        {artId === 'woven-abstractions' && (
          <svg viewBox="0 0 320 180" style={{ width: '100%', height: '100%', borderRadius: 6, display: 'block' }}>
            <rect width="320" height="180" fill="#fffaf0" />
            {['#4285F4', '#EA4335', '#FBBC04', '#34A853', '#7627bb'].map((c, i) => (
              <g key={c}>
                <rect x={16 + i * 58} y="14" width="38" height="152" rx="4" fill={c} opacity="0.82" />
                <rect x="14" y={20 + i * 30} width="292" height="14" rx="3" fill={c} opacity="0.55" />
              </g>
            ))}
          </svg>
        )}
        {artId === 'regional-stories' && (
          <svg viewBox="0 0 320 180" style={{ width: '100%', height: '100%', borderRadius: 6, display: 'block' }}>
            <rect width="320" height="180" fill="#f3f5f8" />
            <path d="M0 110 Q80 65 160 110 T320 110" stroke="#4285F4" strokeWidth="10" fill="none" />
            <path d="M0 135 Q80 90 160 135 T320 135" stroke="#34A853" strokeWidth="8" fill="none" />
            <path d="M0 158 Q80 120 160 158 T320 158" stroke="#D4B48C" strokeWidth="8" fill="none" />
            <circle cx="80" cy="54" r="18" fill="#EA4335" opacity="0.8" />
            <circle cx="240" cy="54" r="18" fill="#FBBC04" opacity="0.85" />
          </svg>
        )}
      </div>
      <span
        className="badge badge-neutral"
        style={{ position: 'absolute', bottom: 12, background: 'rgba(255,255,255,0.9)' }}
      >
        Google Artist in Residence · Gallery Preview
      </span>
    </div>
  );
};

/* ---------------- Clean Minimalist Architecture Visual Preview ---------------- */
const ArchitectureDiagramPreview: React.FC<{ factId: string; accent: string; metric: string }> = ({
  factId,
  accent,
  metric,
}) => {
  return (
    <div
      style={{
        height: 250,
        borderRadius: 18,
        background: 'radial-gradient(circle at 50% 35%, #ffffff 0%, #eef2f6 100%)',
        border: '1px solid rgba(15,23,42,0.08)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
        gap: 12,
      }}
    >
      <svg viewBox="0 0 280 140" style={{ width: '100%', maxWidth: 280, height: 145 }}>
        {factId === 'dragonscale-roof' && (
          <g>
            <path d="M18 92 Q78 24 140 62 Q202 24 262 92" fill="none" stroke="#6e7780" strokeWidth="5" strokeLinecap="round" />
            <path d="M36 96 Q84 44 140 74 Q196 44 244 96" fill="none" stroke="#d4b48c" strokeWidth="4" />
            {[55, 95, 140, 185, 225].map((x) => (
              <polygon key={x} points={`${x},52 ${x + 12},64 ${x},76 ${x - 12},64`} fill="#8e979f" opacity="0.7" />
            ))}
            <line x1="20" y1="116" x2="260" y2="116" stroke="#34373b" strokeWidth="2.5" />
          </g>
        )}
        {factId === 'geothermal-electric' && (
          <g>
            <line x1="20" y1="54" x2="260" y2="54" stroke="#698254" strokeWidth="3" />
            {[60, 115, 170, 225].map((x) => (
              <g key={x}>
                <line x1={x} y1="54" x2={x} y2="122" stroke="#EA4335" strokeWidth="3.5" strokeDasharray="5 3" />
                <circle cx={x} cy="122" r="6" fill="#EA4335" opacity="0.75" />
              </g>
            ))}
            <rect x="82" y="22" width="116" height="28" rx="8" fill="#4285F4" opacity="0.2" stroke="#4285F4" strokeWidth="2" />
          </g>
        )}
        {factId === 'net-zero-water' && (
          <g>
            <path d="M140 18 C115 58 96 76 96 96 A44 44 0 0 0 184 96 C184 76 165 58 140 18 Z" fill="#4285F4" opacity="0.22" stroke="#4285F4" strokeWidth="3" />
            <path d="M122 96 Q140 112 158 96" fill="none" stroke="#1a73e8" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
        {factId === 'leed-lbc' && (
          <g>
            <circle cx="140" cy="70" r="46" fill="#34A853" opacity="0.16" stroke="#34A853" strokeWidth="3" />
            <path d="M120 70 L135 85 L164 54" fill="none" stroke="#137333" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        {factId === 'native-ecology' && (
          <g>
            <circle cx="100" cy="64" r="32" fill="#4B6342" opacity="0.8" />
            <circle cx="135" cy="56" r="28" fill="#698254" opacity="0.85" />
            <rect x="112" y="84" width="12" height="36" rx="4" fill="#6E5540" />
            {[178, 204, 228].map((x, i) => (
              <circle key={x} cx={x} cy={106 - (i % 2) * 10} r="9" fill="#F28C18" />
            ))}
          </g>
        )}
        {factId === 'popup-makers' && (
          <g>
            <rect x="44" y="34" width="192" height="86" rx="10" fill="#faf5ec" stroke="#d4b48c" strokeWidth="3" />
            <rect x="64" y="54" width="42" height="46" rx="6" fill="#4285F4" opacity="0.25" />
            <rect x="119" y="54" width="42" height="46" rx="6" fill="#EA4335" opacity="0.25" />
            <rect x="174" y="54" width="42" height="46" rx="6" fill="#FBBC04" opacity="0.35" />
          </g>
        )}
      </svg>
      <div
        style={{
          padding: '5px 12px',
          borderRadius: 999,
          background: `${accent}18`,
          color: '#202124',
          fontWeight: 700,
          fontSize: 12,
        }}
      >
        {metric}
      </div>
    </div>
  );
};

export const ArtAndArchModal: React.FC<ArtAndArchModalProps> = ({
  target,
  initialMode,
  onClose,
}) => {
  const [section, setSection] = useState<'artwork' | 'architecture'>(
    initialMode === 'artwork' ? 'artwork' : 'architecture'
  );
  const [artIndex, setArtIndex] = useState<number>(() => matchArtworkIndex(target));
  const [archIndex, setArchIndex] = useState<number>(() => matchArchIndex(target, initialMode));
  const [autoSpin, setAutoSpin] = useState(true);

  const activeArt = ARTWORK_CATALOG[artIndex] ?? ARTWORK_CATALOG[0];
  const activeArch = ARCHITECTURE_FACTS[archIndex] ?? ARCHITECTURE_FACTS[0];
  const isOutdoorSculpture = artIndex < 6;
  const isCustomEasterEgg = target?.category === 'easter-egg';

  const customFacts = useMemo(() => {
    if (!target?.facts || target.facts.length === 0) return null;
    return target.facts;
  }, [target]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-shell" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                background: section === 'artwork' ? '#fce8e6' : '#e6f4ea',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {section === 'artwork' ? (
                <Palette size={19} color="#c5221f" />
              ) : (
                <Building2 size={19} color="#137333" />
              )}
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
                {isCustomEasterEgg
                  ? `Campus Discovery · ${target?.title}`
                  : section === 'artwork'
                    ? 'Public Art Gallery · Gradient Canopy'
                    : 'Architecture, Sustainability & Makers'}
              </div>
              <div style={{ fontSize: 12, color: '#5f6368' }}>
                {section === 'artwork'
                  ? 'Interactive 3D Studio Previews · Burning Man Project & Artist in Residence'
                  : 'BIG & Heatherwick Studio · LEED Platinum · MOMENT by San José Made'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {!isCustomEasterEgg && (
              <div className="dock-group">
                <button
                  type="button"
                  className={`dock-pill ${section === 'artwork' ? 'active' : ''}`}
                  onClick={() => setSection('artwork')}
                >
                  <Palette size={13} /> Art (10)
                </button>
                <button
                  type="button"
                  className={`dock-pill ${section === 'architecture' ? 'active' : ''}`}
                  onClick={() => setSection('architecture')}
                >
                  <Building2 size={13} /> Architecture (6)
                </button>
              </div>
            )}
            <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Horizontal Artwork / Architecture Selector Strip */}
        {!isCustomEasterEgg && (
          <div style={{ padding: '10px 22px 6px', borderBottom: '1px solid rgba(15,23,42,0.06)' }}>
            <div className="tab-strip">
              {section === 'artwork'
                ? ARTWORK_CATALOG.map((art, idx) => (
                    <button
                      key={art.id}
                      type="button"
                      className={`tab-chip ${idx === artIndex ? 'active' : ''}`}
                      onClick={() => setArtIndex(idx)}
                    >
                      {art.title}
                    </button>
                  ))
                : ARCHITECTURE_FACTS.map((fact, idx) => (
                    <button
                      key={fact.id}
                      type="button"
                      className={`tab-chip ${idx === archIndex ? 'active' : ''}`}
                      onClick={() => setArchIndex(idx)}
                    >
                      {fact.title}
                    </button>
                  ))}
            </div>
          </div>
        )}

        <div className="modal-body">
          {isCustomEasterEgg && target ? (
            <div style={{ maxWidth: 640, margin: '0 auto', padding: '12px 0' }}>
              <span className="badge badge-amber">
                <Sparkles size={12} /> Campus Easter Egg Found!
              </span>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 24,
                  fontWeight: 700,
                  marginTop: 10,
                  marginBottom: 8,
                }}
              >
                {target.title}
              </h2>
              <p style={{ fontSize: 14, color: '#3c4043', lineHeight: 1.55 }}>
                {target.description}
              </p>
              {customFacts && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                  {customFacts.map((f) => (
                    <span key={f} className="badge badge-neutral" style={{ padding: '6px 12px', fontSize: 12 }}>
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : section === 'artwork' ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(280px, 1.05fr) minmax(280px, 1fr)',
                gap: 22,
                alignItems: 'start',
              }}
            >
              {/* Left: Interactive 3D Studio Preview or Gallery Mural Preview */}
              <div>
                {isOutdoorSculpture ? (
                  <div
                    style={{
                      position: 'relative',
                      height: 300,
                      borderRadius: 18,
                      background: 'radial-gradient(circle at 50% 35%, #ffffff 0%, #edf2f7 100%)',
                      border: '1px solid rgba(15, 23, 42, 0.08)',
                      overflow: 'hidden',
                    }}
                  >
                    <Canvas camera={{ position: [0, 0.75, 3.6], fov: 38 }}>
                      <ambientLight intensity={1.0} />
                      <directionalLight position={[4, 6, 5]} intensity={1.45} />
                      <directionalLight position={[-4, 2, -4]} intensity={0.65} color="#dbeafe" />
                      <SculptureStudioMesh artId={activeArt.id} autoSpin={autoSpin} />
                      <OrbitControls enablePan={false} minDistance={2.1} maxDistance={5.8} />
                    </Canvas>
                    <span
                      className="badge badge-neutral"
                      style={{
                        position: 'absolute',
                        top: 10,
                        left: 10,
                        background: 'rgba(255,255,255,0.9)',
                      }}
                    >
                      3D Studio Preview · Drag to rotate
                    </span>
                    <button
                      type="button"
                      className={`hud-btn ${autoSpin ? 'active' : ''}`}
                      style={{ position: 'absolute', bottom: 10, right: 10, padding: '5px 10px' }}
                      onClick={() => setAutoSpin((v) => !v)}
                    >
                      <RotateCw size={13} />
                      {autoSpin ? 'Spinning' : 'Paused'}
                    </button>
                  </div>
                ) : (
                  <MuralGalleryPreview artId={activeArt.id} />
                )}

                {/* Compact Spec Chips below visual */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: 8,
                    marginTop: 12,
                  }}
                >
                  <div style={{ background: '#f8f9fa', padding: '10px 12px', borderRadius: 12 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#5f6368', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Compass size={11} /> SCALE
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 3 }}>
                      {activeArt.dimensions}
                    </div>
                  </div>
                  <div style={{ background: '#f8f9fa', padding: '10px 12px', borderRadius: 12 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#5f6368', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <MapPin size={11} /> LOCATION
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 600, marginTop: 3 }}>
                      {activeArt.location}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Scannable Museum Placard */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="badge badge-blue">{activeArt.placementType}</span>
                  <span className="badge badge-neutral">{activeArt.year}</span>
                </div>
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 26,
                    fontWeight: 700,
                    marginTop: 8,
                    marginBottom: 4,
                  }}
                >
                  {activeArt.title}
                </h2>
                <div style={{ fontSize: 14.5, fontWeight: 600, color: '#3c4043', marginBottom: 12 }}>
                  {activeArt.artist}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 12px',
                    borderRadius: 12,
                    background: '#f8f9fa',
                    fontSize: 12.5,
                    color: '#202124',
                    marginBottom: 14,
                  }}
                >
                  <Layers size={14} color={activeArt.accentColor} style={{ flexShrink: 0 }} />
                  <span>
                    <strong>Material:</strong> {activeArt.material}
                  </span>
                </div>

                <p style={{ fontSize: 13.5, color: '#3c4043', lineHeight: 1.6, marginBottom: 14 }}>
                  {activeArt.story}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {activeArt.highlights.map((h) => (
                    <div
                      key={h}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 11px',
                        borderRadius: 10,
                        background: `${activeArt.accentColor}12`,
                        fontSize: 12.5,
                        color: '#202124',
                      }}
                    >
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: activeArt.accentColor,
                          flexShrink: 0,
                        }}
                      />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(270px, 0.95fr) minmax(280px, 1.05fr)',
                gap: 22,
                alignItems: 'start',
              }}
            >
              {/* Left: Clean Minimalist Architectural Visual */}
              <ArchitectureDiagramPreview
                factId={activeArch.id}
                accent={activeArch.accentColor}
                metric={activeArch.metric}
              />

              {/* Right: Scannable Architecture Card */}
              <div>
                <span className="badge badge-green">
                  {activeArch.id === 'popup-makers' ? <Store size={12} /> : <Building2 size={12} />}
                  {activeArch.category}
                </span>
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 24,
                    fontWeight: 700,
                    marginTop: 8,
                    marginBottom: 8,
                  }}
                >
                  {activeArch.title}
                </h2>
                <p style={{ fontSize: 13.5, color: '#3c4043', lineHeight: 1.6, marginBottom: 14 }}>
                  {activeArch.summary}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {activeArch.details.map((d) => (
                    <div
                      key={d}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 8,
                        padding: '9px 12px',
                        borderRadius: 12,
                        background: '#f8f9fa',
                        fontSize: 12.5,
                        color: '#202124',
                        lineHeight: 1.45,
                      }}
                    >
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: activeArch.accentColor,
                          marginTop: 5,
                          flexShrink: 0,
                        }}
                      />
                      <span>{d}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
