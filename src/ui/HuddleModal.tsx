import React, { useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Presentation,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { HUDDLE_EVENTS, HUDDLE_SLIDES } from './catalogData';

interface HuddleModalProps {
  onClose: () => void;
}

export const HuddleModal: React.FC<HuddleModalProps> = ({ onClose }) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [rsvps, setRsvps] = useState<Record<string, boolean>>({});
  const [filterType, setFilterType] = useState<'all' | 'real-recurring' | 'simulated-sample'>('all');

  const slide = HUDDLE_SLIDES[slideIndex];

  const visibleEvents =
    filterType === 'all'
      ? HUDDLE_EVENTS
      : HUDDLE_EVENTS.filter((e) => e.type === filterType);

  const toggleRsvp = (id: string) => {
    setRsvps((prev) => ({ ...prev, [id]: !prev[id] }));
  };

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
                background: '#e8f0fe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Presentation size={19} color="#1a73e8" />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
                The Huddle · Community & Event Hub
              </div>
              <div style={{ fontSize: 12, color: '#5f6368' }}>
                Designed by OFFICEUNTITLED · Free Public Programming & Nonprofit Space
              </div>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Interactive 4K LED Presentation Slide Viewer */}
          <div
            style={{
              borderRadius: 18,
              background: '#181c24',
              color: '#ffffff',
              padding: '22px 24px',
              border: '1px solid rgba(255,255,255,0.1)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 4,
                background: slide.accent,
              }}
            />

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1.7fr) minmax(160px, 0.7fr)',
                gap: 20,
                alignItems: 'center',
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: slide.accent,
                    marginBottom: 6,
                  }}
                >
                  {slide.eyebrow} · Slide {slideIndex + 1}/{HUDDLE_SLIDES.length}
                </div>
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 22,
                    fontWeight: 700,
                    marginBottom: 8,
                    lineHeight: 1.25,
                  }}
                >
                  {slide.title}
                </h2>
                <p style={{ fontSize: 13.5, color: '#d2d6dc', lineHeight: 1.55 }}>
                  {slide.body}
                </p>
              </div>

              <div
                style={{
                  background: 'rgba(255,255,255,0.07)',
                  borderRadius: 16,
                  padding: '18px 14px',
                  textAlign: 'center',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 32,
                    fontWeight: 800,
                    color: slide.accent,
                  }}
                >
                  {slide.stat}
                </div>
                <div style={{ fontSize: 12, color: '#bdc1c6', marginTop: 4 }}>
                  {slide.statLabel}
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 18,
              }}
            >
              <div style={{ display: 'flex', gap: 6 }}>
                {HUDDLE_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    style={{
                      width: idx === slideIndex ? 24 : 8,
                      height: 8,
                      borderRadius: 999,
                      border: 'none',
                      background: idx === slideIndex ? slide.accent : 'rgba(255,255,255,0.25)',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                  />
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="modal-close-btn"
                  style={{ background: 'rgba(255,255,255,0.12)', color: '#fff' }}
                  onClick={() =>
                    setSlideIndex((i) => (i - 1 + HUDDLE_SLIDES.length) % HUDDLE_SLIDES.length)
                  }
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  className="modal-close-btn"
                  style={{ background: 'rgba(255,255,255,0.12)', color: '#fff' }}
                  onClick={() => setSlideIndex((i) => (i + 1) % HUDDLE_SLIDES.length)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Upcoming Events — Real Recurring vs Simulated Sample */}
          <div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                marginBottom: 12,
              }}
            >
              <div>
                <h3
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 16,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                  }}
                >
                  <Calendar size={16} color="#1a73e8" />
                  Community Programming & Schedule
                </h3>
                <p style={{ fontSize: 12, color: '#5f6368', marginTop: 2 }}>
                  Real recurring formats are explicitly distinguished from simulated sample dates.
                </p>
              </div>

              <div className="tab-strip">
                <button
                  type="button"
                  className={`tab-chip ${filterType === 'all' ? 'active' : ''}`}
                  onClick={() => setFilterType('all')}
                >
                  All ({HUDDLE_EVENTS.length})
                </button>
                <button
                  type="button"
                  className={`tab-chip ${filterType === 'real-recurring' ? 'active' : ''}`}
                  onClick={() => setFilterType('real-recurring')}
                >
                  Real Recurring Formats
                </button>
                <button
                  type="button"
                  className={`tab-chip ${filterType === 'simulated-sample' ? 'active' : ''}`}
                  onClick={() => setFilterType('simulated-sample')}
                >
                  Simulated Sample Events
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {visibleEvents.map((ev) => {
                const isRsvped = !!rsvps[ev.id];
                const isReal = ev.type === 'real-recurring';
                return (
                  <div
                    key={ev.id}
                    style={{
                      border: '1px solid rgba(15,23,42,0.09)',
                      borderRadius: 16,
                      padding: '14px 16px',
                      background: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 14,
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                        {isReal ? (
                          <span className="badge badge-green">
                            <Users size={11} /> Real Recurring Community Programming
                          </span>
                        ) : (
                          <span className="badge badge-amber">
                            <Sparkles size={11} /> Simulated Sample Event
                          </span>
                        )}
                        <span style={{ fontSize: 11.5, color: '#5f6368', fontWeight: 500 }}>
                          {ev.schedule}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 14.5, color: '#202124' }}>
                        {ev.title}
                      </div>
                      <p style={{ fontSize: 12.5, color: '#5f6368', marginTop: 3, lineHeight: 1.45 }}>
                        {ev.description}
                      </p>
                      <div style={{ fontSize: 11.5, color: '#5f6368', marginTop: 5 }}>
                        Host: <strong>{ev.host}</strong> · {ev.spotsLeft - (isRsvped ? 1 : 0)} spots
                        remaining
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`hud-btn ${isRsvped ? 'active' : 'primary'}`}
                      onClick={() => toggleRsvp(ev.id)}
                    >
                      {isRsvped ? (
                        <>
                          <Check size={14} /> RSVP’d
                        </>
                      ) : (
                        'RSVP Free'
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
