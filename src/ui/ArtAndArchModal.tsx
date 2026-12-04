import React, { useMemo, useState } from 'react';
import { Building2, Compass, Layers, MapPin, Palette, Sparkles, Store, X } from 'lucide-react';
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

  const activeArt = ARTWORK_CATALOG[artIndex] ?? ARTWORK_CATALOG[0];
  const activeArch = ARCHITECTURE_FACTS[archIndex] ?? ARCHITECTURE_FACTS[0];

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
                    ? 'Public Art Catalog · Gradient Canopy'
                    : 'Architecture, Sustainability & Makers'}
              </div>
              <div style={{ fontSize: 12, color: '#5f6368' }}>
                {section === 'artwork'
                  ? '6 Burning Man Project Outdoor Sculptures · 4 Google Artist in Residence Murals'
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
                  <Palette size={13} /> Public Art (10)
                </button>
                <button
                  type="button"
                  className={`dock-pill ${section === 'architecture' ? 'active' : ''}`}
                  onClick={() => setSection('architecture')}
                >
                  <Building2 size={13} /> Architecture & Makers (6)
                </button>
              </div>
            )}
            <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {isCustomEasterEgg && target ? (
            <div style={{ maxWidth: 680, margin: '0 auto', padding: '12px 0' }}>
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
              <p style={{ fontSize: 14, color: '#3c4043', lineHeight: 1.6 }}>
                {target.description}
              </p>
              {customFacts && (
                <ul style={{ marginTop: 14, paddingLeft: 20, fontSize: 13.5, color: '#3c4043', lineHeight: 1.6 }}>
                  {customFacts.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : section === 'artwork' ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '240px minmax(0, 1fr)',
                gap: 20,
                alignItems: 'start',
              }}
            >
              {/* Artwork List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#5f6368',
                    padding: '4px 8px',
                  }}
                >
                  Outdoor Sculptures (6)
                </div>
                {ARTWORK_CATALOG.slice(0, 6).map((art, idx) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => setArtIndex(idx)}
                    style={{
                      textAlign: 'left',
                      padding: '9px 12px',
                      borderRadius: 12,
                      border:
                        idx === artIndex
                          ? `1px solid ${art.accentColor}`
                          : '1px solid rgba(15,23,42,0.06)',
                      background: idx === artIndex ? `${art.accentColor}14` : '#ffffff',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#202124' }}>
                      {art.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#5f6368' }}>{art.artist}</div>
                  </button>
                ))}

                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#5f6368',
                    padding: '10px 8px 4px',
                  }}
                >
                  Indoor Murals (4)
                </div>
                {ARTWORK_CATALOG.slice(6).map((art, offset) => {
                  const idx = offset + 6;
                  return (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => setArtIndex(idx)}
                      style={{
                        textAlign: 'left',
                        padding: '9px 12px',
                        borderRadius: 12,
                        border:
                          idx === artIndex
                            ? `1px solid ${art.accentColor}`
                            : '1px solid rgba(15,23,42,0.06)',
                        background: idx === artIndex ? `${art.accentColor}14` : '#ffffff',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: 13, color: '#202124' }}>
                        {art.title}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#5f6368' }}>{art.artist}</div>
                    </button>
                  );
                })}
              </div>

              {/* Artwork Detail Panel */}
              <div
                style={{
                  border: '1px solid rgba(15,23,42,0.08)',
                  borderRadius: 18,
                  padding: 22,
                  background: '#ffffff',
                }}
              >
                <div
                  style={{
                    height: 10,
                    width: 56,
                    borderRadius: 999,
                    background: activeArt.accentColor,
                    marginBottom: 14,
                  }}
                />
                <span className="badge badge-blue">{activeArt.placementType}</span>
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
                <div style={{ fontSize: 14.5, fontWeight: 600, color: '#3c4043', marginBottom: 16 }}>
                  {activeArt.artist} · {activeArt.year}
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: 10,
                    marginBottom: 16,
                  }}
                >
                  <div style={{ background: '#f8f9fa', padding: 12, borderRadius: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#5f6368', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <MapPin size={12} /> LOCATION
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>{activeArt.location}</div>
                  </div>
                  <div style={{ background: '#f8f9fa', padding: 12, borderRadius: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#5f6368', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Compass size={12} /> SCALE
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>{activeArt.dimensions}</div>
                  </div>
                  <div style={{ background: '#f8f9fa', padding: 12, borderRadius: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#5f6368', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Layers size={12} /> MATERIALITY
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 500, marginTop: 4 }}>{activeArt.material}</div>
                  </div>
                </div>

                <div style={{ fontSize: 12, fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                  Story & Inspiration
                </div>
                <p style={{ fontSize: 14, color: '#3c4043', lineHeight: 1.65, marginBottom: 16 }}>
                  {activeArt.story}
                </p>

                <div style={{ fontSize: 12, fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                  Curatorial Highlights
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {activeArt.highlights.map((h) => (
                    <div
                      key={h}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '9px 12px',
                        borderRadius: 10,
                        background: '#f8f9fa',
                        fontSize: 13,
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
                gridTemplateColumns: '240px minmax(0, 1fr)',
                gap: 20,
                alignItems: 'start',
              }}
            >
              {/* Architecture / Pop-Up List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {ARCHITECTURE_FACTS.map((fact, idx) => (
                  <button
                    key={fact.id}
                    type="button"
                    onClick={() => setArchIndex(idx)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 12,
                      border:
                        idx === archIndex
                          ? `1px solid ${fact.accentColor}`
                          : '1px solid rgba(15,23,42,0.06)',
                      background: idx === archIndex ? `${fact.accentColor}14` : '#ffffff',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: fact.accentColor }}>
                      {fact.category}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#202124', marginTop: 2 }}>
                      {fact.title}
                    </div>
                  </button>
                ))}
              </div>

              {/* Detail Card */}
              <div
                style={{
                  border: '1px solid rgba(15,23,42,0.08)',
                  borderRadius: 18,
                  padding: 22,
                  background: '#ffffff',
                }}
              >
                <span className="badge badge-green">
                  {activeArch.id === 'popup-makers' ? <Store size={12} /> : <Building2 size={12} />}
                  {activeArch.category}
                </span>
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 25,
                    fontWeight: 700,
                    marginTop: 8,
                    marginBottom: 6,
                  }}
                >
                  {activeArch.title}
                </h2>
                <div
                  style={{
                    display: 'inline-block',
                    padding: '6px 12px',
                    borderRadius: 10,
                    background: `${activeArch.accentColor}16`,
                    color: '#202124',
                    fontWeight: 700,
                    fontSize: 13,
                    marginBottom: 14,
                  }}
                >
                  {activeArch.metric}
                </div>

                <p style={{ fontSize: 14, color: '#3c4043', lineHeight: 1.65, marginBottom: 16 }}>
                  {activeArch.summary}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {activeArch.details.map((d) => (
                    <div
                      key={d}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 9,
                        padding: '10px 13px',
                        borderRadius: 12,
                        background: '#f8f9fa',
                        fontSize: 13,
                        color: '#202124',
                        lineHeight: 1.5,
                      }}
                    >
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: activeArch.accentColor,
                          marginTop: 6,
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
