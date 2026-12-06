import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Disc3,
  Music,
  Palette,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { GoogleDoodleItem } from '../../data/siteContent';
import { getGoogleDoodles, getGoogleHistory } from './experienceData';

interface HistoryModalProps {
  onClose: () => void;
  onPlayChime?: (kind?: 'click' | 'open' | 'discover' | 'order') => void;
}

interface DoodleModalProps {
  onClose: () => void;
  onPlayChime?: (kind?: 'click' | 'open' | 'discover' | 'order') => void;
}

// Lightweight Web Audio tone generator for interactive musical Doodles (100% offline)
let sharedAudioCtx: AudioContext | null = null;
function playSynthNote(
  freq: number,
  type: OscillatorType = 'triangle',
  duration = 0.32,
  gainPeak = 0.14,
): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore autoplay errors silently
  }
}

export const GoogleHistoryModal: React.FC<HistoryModalProps> = ({
  onClose,
  onPlayChime,
}) => {
  const milestones = useMemo(() => getGoogleHistory(), []);
  const [activeIdx, setActiveIdx] = useState(0);
  const railRef = useRef<HTMLDivElement | null>(null);

  const current = milestones[activeIdx] ?? milestones[0];

  const selectIdx = (idx: number) => {
    const clamped = Math.max(0, Math.min(milestones.length - 1, idx));
    setActiveIdx(clamped);
    onPlayChime?.('click');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight') {
        e.stopPropagation();
        setActiveIdx((i) => Math.min(milestones.length - 1, i + 1));
      } else if (e.code === 'ArrowLeft') {
        e.stopPropagation();
        setActiveIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [milestones.length]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const btn = rail.querySelector<HTMLButtonElement>(`[data-idx="${activeIdx}"]`);
    btn?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeIdx]);

  const eraLabel = (yearStr: string) => {
    const y = parseInt(yearStr, 10) || 2000;
    if (y <= 2003) return 'Era I · Garage Origins & Search';
    if (y <= 2009) return 'Era II · Gmail, Maps, Mobile & Chrome';
    if (y <= 2016) return 'Era III · Knowledge, DeepMind & Pixel';
    if (y <= 2022) return 'Era IV · Transformers, Quantum & AlphaFold';
    return 'Era V · Gradient Canopy & Multimodal Gemini';
  };

  return (
    <div className="flex h-[min(86vh,720px)] w-[min(96vw,1060px)] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0f141e]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-6 py-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300 ring-1 ring-blue-400/35">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-white">
                Virtual Google History Timeline (1998–2026)
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/35 bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-purple-200">
                <Sparkles className="h-3 w-3" />
                Virtual Discovery Experience
              </span>
            </div>
            <p className="text-xs text-slate-400">
              From a Menlo Park garage to Gradient Canopy, quantum computing & Gemini · Use ← → keys or click any year
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20"
          aria-label="Close History Timeline"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Interactive Year Timeline Rail */}
      <div className="border-b border-white/10 bg-black/30 px-6 py-4">
        <div ref={railRef} className="relative flex items-center gap-2 overflow-x-auto pb-2">
          {milestones.map((m, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={`${m.year}-${m.title}`}
                data-idx={idx}
                type="button"
                onClick={() => selectIdx(idx)}
                className={`group flex shrink-0 flex-col items-center rounded-2xl border px-3.5 py-2 transition ${
                  active
                    ? 'border-white/50 bg-white/15 text-white shadow-lg'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:bg-white/[0.08] hover:text-slate-200'
                }`}
              >
                <span
                  className="mb-1.5 h-2.5 w-2.5 rounded-full transition-transform group-hover:scale-125"
                  style={{
                    backgroundColor: m.accentColor,
                    boxShadow: active ? `0 0 12px ${m.accentColor}` : 'none',
                  }}
                />
                <span className="font-display text-sm font-bold">{m.year}</span>
                <span className="mt-0.5 max-w-[110px] truncate text-[10px] opacity-80">
                  {m.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Spotlight Card */}
      {current && (
        <div className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-[260px_1fr]">
            {/* Year Visual Crest */}
            <div
              className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/15 p-6 text-center"
              style={{
                background: `radial-gradient(circle at 30% 25%, ${current.accentColor}44, rgba(15, 20, 30, 0.96) 72%)`,
              }}
            >
              <span className="rounded-full border border-white/15 bg-black/35 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-slate-200">
                Milestone {activeIdx + 1} / {milestones.length}
              </span>
              <div
                className="mt-4 font-display text-6xl font-extrabold tracking-tight"
                style={{ color: current.accentColor }}
              >
                {current.year}
              </div>
              <div className="mt-3 text-xs font-medium text-slate-300">
                {eraLabel(current.year)}
              </div>
              <div className="mt-5 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#4285F4]" />
                <span className="h-2 w-2 rounded-full bg-[#EA4335]" />
                <span className="h-2 w-2 rounded-full bg-[#FBBC04]" />
                <span className="h-2 w-2 rounded-full bg-[#34A853]" />
              </div>
            </div>

            {/* Milestone Narrative */}
            <div className="flex flex-col justify-center space-y-4">
              <div>
                <span
                  className="inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-950"
                  style={{ backgroundColor: current.accentColor }}
                >
                  {current.year} Breakthrough
                </span>
                <h3 className="mt-3 font-display text-3xl font-bold leading-tight text-white">
                  {current.title}
                </h3>
              </div>
              <p className="text-base leading-relaxed text-slate-200">{current.summary}</p>

              {/* Neighboring context pills */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                {activeIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => selectIdx(activeIdx - 1)}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:bg-white/[0.08]"
                  >
                    <div className="text-[10px] uppercase text-slate-400">← Previous</div>
                    <div className="mt-0.5 truncate text-xs font-semibold text-white">
                      {milestones[activeIdx - 1].year} · {milestones[activeIdx - 1].title}
                    </div>
                  </button>
                )}
                {activeIdx < milestones.length - 1 && (
                  <button
                    type="button"
                    onClick={() => selectIdx(activeIdx + 1)}
                    className="col-start-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-right transition hover:bg-white/[0.08]"
                  >
                    <div className="text-[10px] uppercase text-slate-400">Next →</div>
                    <div className="mt-0.5 truncate text-xs font-semibold text-white">
                      {milestones[activeIdx + 1].year} · {milestones[activeIdx + 1].title}
                    </div>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Progress Scrubber */}
          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
            <button
              type="button"
              disabled={activeIdx === 0}
              onClick={() => selectIdx(activeIdx - 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous Year
            </button>
            <div className="hidden text-xs text-slate-400 sm:block">
              Progress: {Math.round(((activeIdx + 1) / milestones.length) * 100)}% through Google history
            </div>
            <button
              type="button"
              disabled={activeIdx === milestones.length - 1}
              onClick={() => selectIdx(activeIdx + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4285F4] px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:opacity-35"
            >
              Next Year
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// INTERACTIVE CUSTOM MINI-DISPLAYS FOR ALL 8 ICONIC REAL GOOGLE DOODLES
// ============================================================================

const InteractiveDoodleStage: React.FC<{ doodle: GoogleDoodleItem }> = ({ doodle }) => {
  const id = doodle.id.toLowerCase();
  const [sparkCount, setSparkCount] = useState(0);
  const [powerPellet, setPowerPellet] = useState(false);
  const [activeString, setActiveString] = useState<number | null>(null);
  const [discoPulse, setDiscoPulse] = useState(false);
  const [moogFreq, setMoogFreq] = useState(261.63);
  const [turntableSpin, setTurntableSpin] = useState(true);
  const [crossfader, setCrossfader] = useState(50);
  const [bachNotes, setBachNotes] = useState<number[]>([0, 2, 4, 2]);
  const [catHop, setCatHop] = useState(false);

  // 1. Burning Man (1998)
  if (id.includes('burning')) {
    return (
      <div
        onClick={() => {
          setSparkCount((c) => c + 1);
          playSynthNote(330 + (sparkCount % 5) * 55, 'sine', 0.25, 0.1);
        }}
        className="relative flex h-56 w-full cursor-pointer select-none flex-col items-center justify-center overflow-hidden rounded-2xl border border-amber-400/30 bg-gradient-to-b from-[#1f130c] via-[#3a1f10] to-[#1a0f0a] transition hover:brightness-110"
      >
        <svg viewBox="0 0 420 180" className="h-44 w-full max-w-[420px]">
          {/* Animated sparks */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle
              key={`${sparkCount}-${i}`}
              cx={175 + Math.sin(sparkCount + i * 1.4) * 32}
              cy={26 + ((i * 19 + sparkCount * 11) % 52)}
              r={2.5 + (i % 2)}
              fill="#FBBF24"
              className="animate-ping"
              style={{ animationDuration: `${1.1 + i * 0.2}s` }}
            />
          ))}
          {/* Original 1998 Google Serif Letters */}
          <text x="52" y="132" fontFamily="Georgia, serif" fontSize="66" fontWeight="bold" fill="#4285F4">G</text>
          <text x="108" y="132" fontFamily="Georgia, serif" fontSize="66" fontWeight="bold" fill="#EA4335">o</text>
          {/* Stick Figure Burning Man behind the second "o" */}
          <g stroke="#FBBC04" strokeWidth="5" strokeLinecap="round" fill="none">
            <circle cx="177" cy="54" r="9" fill="#FBBC04" />
            <line x1="177" y1="63" x2="177" y2="105" />
            <line x1="152" y1="62" x2="177" y2="79" />
            <line x1="202" y1="62" x2="177" y2="79" />
            <line x1="177" y1="104" x2="160" y2="140" />
            <line x1="177" y1="104" x2="194" y2="140" />
          </g>
          <text x="155" y="132" fontFamily="Georgia, serif" fontSize="66" fontWeight="bold" fill="#FBBC04">o</text>
          <text x="206" y="132" fontFamily="Georgia, serif" fontSize="66" fontWeight="bold" fill="#4285F4">g</text>
          <text x="252" y="132" fontFamily="Georgia, serif" fontSize="66" fontWeight="bold" fill="#34A853">l</text>
          <text x="278" y="132" fontFamily="Georgia, serif" fontSize="66" fontWeight="bold" fill="#EA4335">e</text>
          <text x="322" y="132" fontFamily="Georgia, serif" fontSize="66" fontWeight="bold" fill="#4285F4">!</text>
        </svg>
        <span className="absolute bottom-2.5 rounded-full bg-black/50 px-3 py-1 text-[11px] text-amber-200">
          Click to ignite desert embers ({sparkCount} sparks)
        </span>
      </div>
    );
  }

  // 2. PAC-MAN (2010)
  if (id.includes('pacman')) {
    return (
      <div
        onClick={() => {
          setPowerPellet((p) => !p);
          playSynthNote(powerPellet ? 523 : 392, 'square', 0.16, 0.08);
          setTimeout(() => playSynthNote(powerPellet ? 659 : 494, 'square', 0.16, 0.08), 90);
        }}
        className="relative flex h-56 w-full cursor-pointer select-none flex-col items-center justify-center overflow-hidden rounded-2xl border border-blue-500/40 bg-[#050814]"
      >
        <svg viewBox="0 0 460 170" className="h-44 w-full max-w-[460px]">
          {/* Neon blue arcade maze frame */}
          <rect x="14" y="16" width="432" height="132" rx="14" fill="none" stroke="#2563EB" strokeWidth="5" />
          <rect x="26" y="28" width="408" height="108" rx="8" fill="none" stroke="#1D4ED8" strokeWidth="2.5" />
          {/* Maze walls spelling stylized GOOGLE blocks */}
          <rect x="52" y="48" width="52" height="24" rx="5" fill="none" stroke="#3B82F6" strokeWidth="4" />
          <rect x="128" y="48" width="46" height="24" rx="5" fill="none" stroke="#3B82F6" strokeWidth="4" />
          <rect x="198" y="48" width="46" height="24" rx="5" fill="none" stroke="#3B82F6" strokeWidth="4" />
          <rect x="268" y="48" width="54" height="24" rx="5" fill="none" stroke="#3B82F6" strokeWidth="4" />
          <rect x="346" y="48" width="60" height="24" rx="5" fill="none" stroke="#3B82F6" strokeWidth="4" />

          {/* Glowing Pac-Dots */}
          {[75, 110, 145, 180, 215, 250, 285, 320, 355, 390].map((px) => (
            <circle key={px} cx={px} cy="108" r={px === 390 ? 7 : 3} fill="#FDE68A" />
          ))}

          {/* Pac-Man */}
          <g transform={`translate(${powerPellet ? 290 : 120}, 108)`} className="transition-all duration-500">
            <path d="M 0 0 L 16 -12 A 20 20 0 1 0 16 12 Z" fill="#FACC15" />
          </g>

          {/* 4 Classic Ghosts */}
          {[
            { x: powerPellet ? 360 : 210, color: powerPellet ? '#2563EB' : '#EF4444' },
            { x: powerPellet ? 392 : 246, color: powerPellet ? '#2563EB' : '#F472B6' },
            { x: powerPellet ? 420 : 282, color: powerPellet ? '#2563EB' : '#22D3EE' },
            { x: powerPellet ? 64 : 318, color: powerPellet ? '#2563EB' : '#FB923C' },
          ].map((g, i) => (
            <g key={i} transform={`translate(${g.x}, 108)`} className="transition-all duration-500">
              <path d="M -13 13 L -13 -4 A 13 13 0 0 1 13 -4 L 13 13 L 7 8 L 0 13 L -7 8 Z" fill={g.color} />
              <circle cx="-4" cy="-3" r="3.2" fill="#fff" />
              <circle cx="5" cy="-3" r="3.2" fill="#fff" />
              <circle cx="-3" cy="-3" r="1.5" fill="#1e3a8a" />
              <circle cx="6" cy="-3" r="1.5" fill="#1e3a8a" />
            </g>
          ))}
        </svg>
        <span className="absolute bottom-2.5 rounded-full bg-blue-950/80 px-3 py-1 text-[11px] font-mono text-yellow-300">
          {powerPellet ? 'POWER PELLET ACTIVE! Click to reset chase' : 'INSERT COIN · Click to activate Power Pellet'}
        </span>
      </div>
    );
  }

  // 3. Les Paul's 96th Birthday (2011) — Real Playable Guitar Strings!
  if (id.includes('les-paul')) {
    const strings = [
      { note: 'E4', freq: 329.63, color: '#4285F4' },
      { note: 'B3', freq: 246.94, color: '#EA4335' },
      { note: 'G3', freq: 196.0, color: '#FBBC04' },
      { note: 'D3', freq: 146.83, color: '#4285F4' },
      { note: 'A2', freq: 110.0, color: '#34A853' },
      { note: 'E2', freq: 82.41, color: '#EA4335' },
    ];
    const strum = (idx: number, freq: number) => {
      setActiveString(idx);
      playSynthNote(freq * 2, 'sawtooth', 0.45, 0.09);
      setTimeout(() => setActiveString((cur) => (cur === idx ? null : cur)), 260);
    };
    return (
      <div className="relative flex h-56 w-full select-none flex-col justify-center overflow-hidden rounded-2xl border border-amber-500/35 bg-gradient-to-r from-[#2c1a0e] via-[#4a2b16] to-[#23140b] px-6">
        <div className="space-y-4">
          {strings.map((s, idx) => {
            const plucked = activeString === idx;
            return (
              <button
                key={s.note}
                type="button"
                onMouseEnter={() => strum(idx, s.freq)}
                onClick={() => strum(idx, s.freq)}
                className="group relative flex w-full items-center py-1"
              >
                <span className="mr-3 w-7 font-mono text-[10px] font-bold text-amber-200/80">
                  {s.note}
                </span>
                <span
                  className={`block h-[3px] flex-1 rounded-full transition-all ${
                    plucked ? 'scale-y-[2.6] brightness-150' : 'group-hover:brightness-125'
                  }`}
                  style={{
                    backgroundColor: s.color,
                    boxShadow: plucked ? `0 0 14px ${s.color}` : 'none',
                  }}
                />
              </button>
            );
          })}
        </div>
        <span className="pointer-events-none absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-3 py-1 text-[11px] text-amber-200">
          <Volume2 className="h-3 w-3" /> Hover or click strings to strum electric guitar!
        </span>
      </div>
    );
  }

  // 4. Freddie Mercury's 65th Birthday (2011)
  if (id.includes('freddie')) {
    return (
      <div
        onClick={() => {
          setDiscoPulse((d) => !d);
          [329.63, 415.3, 493.88, 659.25].forEach((f, i) =>
            setTimeout(() => playSynthNote(f, 'triangle', 0.22, 0.08), i * 85),
          );
        }}
        className="relative flex h-56 w-full cursor-pointer select-none items-center justify-center overflow-hidden rounded-2xl border border-yellow-400/40 bg-gradient-to-br from-[#3b0764] via-[#991b1b] to-[#ca8a04]"
      >
        <svg viewBox="0 0 420 180" className="h-48 w-full max-w-[420px]">
          {/* Stage spotlight beams */}
          <polygon points="80,0 160,180 20,180" fill="rgba(250,204,21,0.18)" />
          <polygon points="340,0 400,180 250,180" fill="rgba(236,72,153,0.22)" />
          {/* Shooting stars */}
          <circle cx="95" cy="48" r="5" fill="#FEF08A" className={discoPulse ? 'animate-ping' : ''} />
          <circle cx="330" cy="44" r="6" fill="#FDE047" className={discoPulse ? 'animate-ping' : ''} />
          {/* Iconic Yellow Wembley Jacket Silhouette raising fist */}
          <g transform={discoPulse ? 'translate(210, 92) scale(1.08)' : 'translate(210, 96)'} className="transition-transform duration-300">
            <circle cx="0" cy="-42" r="14" fill="#1e1b4b" />
            {/* Iconic mustache */}
            <path d="M -6 -38 Q 0 -41 6 -38" stroke="#000" strokeWidth="3" fill="none" />
            {/* Yellow jacket torso */}
            <path d="M -22 -24 L 22 -24 L 16 26 L -16 26 Z" fill="#FACC15" stroke="#1e1b4b" strokeWidth="2.5" />
            {/* Raised right arm with mic stand */}
            <line x1="20" y1="-20" x2="48" y2="-62" stroke="#FACC15" strokeWidth="9" strokeLinecap="round" />
            <line x1="34" y1="-74" x2="62" y2="-48" stroke="#e2e8f0" strokeWidth="3.5" />
            {/* White trousers */}
            <line x1="-8" y1="26" x2="-18" y2="66" stroke="#f8fafc" strokeWidth="10" strokeLinecap="round" />
            <line x1="8" y1="26" x2="20" y2="66" stroke="#f8fafc" strokeWidth="10" strokeLinecap="round" />
          </g>
        </svg>
        <span className="absolute bottom-2.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-yellow-200">
          ♫ Click for Wembley Encore arpeggio & stage lights!
        </span>
      </div>
    );
  }

  // 5. Robert Moog's 78th Birthday (2012) — Playable Mini-Synth!
  if (id.includes('moog')) {
    const keys = [
      { label: 'C', freq: 261.63 },
      { label: 'D', freq: 293.66 },
      { label: 'E', freq: 329.63 },
      { label: 'F', freq: 349.23 },
      { label: 'G', freq: 392.0 },
      { label: 'A', freq: 440.0 },
      { label: 'B', freq: 493.88 },
      { label: 'C5', freq: 523.25 },
    ];
    return (
      <div className="flex h-56 w-full select-none flex-col justify-between rounded-2xl border-4 border-amber-900/80 bg-[#14181e] p-4 shadow-inner">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
            <span className="font-mono text-xs font-bold tracking-wider text-emerald-300">
              MINIMOOG · {Math.round(moogFreq)} Hz SAWTOOTH
            </span>
          </div>
          <div className="flex gap-2">
            {[0, 1, 2].map((knob) => (
              <div
                key={knob}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-500 bg-slate-800"
              >
                <span className="h-2.5 w-0.5 -translate-y-1 bg-amber-300" />
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-8 gap-1.5 pt-2">
          {keys.map((k) => (
            <button
              key={k.label}
              type="button"
              onClick={() => {
                setMoogFreq(k.freq);
                playSynthNote(k.freq, 'sawtooth', 0.35, 0.1);
              }}
              className="flex h-28 flex-col items-center justify-end rounded-b-lg border border-slate-300 bg-slate-100 pb-2 text-xs font-bold text-slate-800 shadow transition active:translate-y-0.5 active:bg-emerald-200 hover:bg-amber-50"
            >
              {k.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 6. 44th Anniversary of Birth of Hip Hop (2017) — Dual Vinyl Turntables!
  if (id.includes('hip-hop')) {
    return (
      <div className="flex h-56 w-full select-none flex-col justify-between rounded-2xl border border-rose-500/35 bg-gradient-to-br from-[#1f1320] via-[#171923] to-[#1a1014] p-4">
        <div className="flex items-center justify-around">
          {[0, 1].map((deck) => (
            <button
              key={deck}
              type="button"
              onClick={() => {
                setTurntableSpin((s) => !s);
                playSynthNote(deck === 0 ? 130 : 196, 'triangle', 0.14, 0.14);
                setTimeout(() => playSynthNote(deck === 0 ? 98 : 147, 'sawtooth', 0.1, 0.08), 65);
              }}
              className="group flex flex-col items-center"
            >
              <div
                className={`relative flex h-28 w-28 items-center justify-center rounded-full border-4 border-zinc-700 bg-zinc-950 shadow-xl ${
                  turntableSpin ? 'animate-spin' : ''
                }`}
                style={{ animationDuration: deck === 0 ? '3.2s' : '2.7s' }}
              >
                <div className="h-20 w-20 rounded-full border border-zinc-800" />
                <div
                  className="absolute flex h-10 w-10 items-center justify-center rounded-full text-[9px] font-black text-white"
                  style={{ backgroundColor: deck === 0 ? '#EA4335' : '#4285F4' }}
                >
                  <Disc3 className="h-5 w-5" />
                </div>
              </div>
              <span className="mt-1.5 font-mono text-[10px] text-slate-300">
                DECK {deck === 0 ? 'A · BREAKBEAT' : 'B · SCRATCH'}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 px-6">
          <span className="font-mono text-[10px] text-rose-300">A</span>
          <input
            type="range"
            min={0}
            max={100}
            value={crossfader}
            onChange={(e) => setCrossfader(Number(e.target.value))}
            className="h-1.5 flex-1 accent-amber-400"
          />
          <span className="font-mono text-[10px] text-blue-300">B</span>
        </div>
      </div>
    );
  }

  // 7. Celebrating J.S. Bach (2019) — AI Harmonizer Sheet Music!
  if (id.includes('bach')) {
    const scale = [523.25, 493.88, 440.0, 392.0, 349.23, 329.63];
    const harmonize = () => {
      bachNotes.forEach((row, idx) => {
        const root = scale[row] ?? 392;
        setTimeout(() => {
          playSynthNote(root, 'triangle', 0.4, 0.1);
          playSynthNote(root * 0.75, 'sine', 0.4, 0.07);
          playSynthNote(root * 0.5, 'triangle', 0.4, 0.06);
        }, idx * 240);
      });
    };
    return (
      <div className="flex h-56 w-full select-none flex-col justify-between rounded-2xl border border-amber-700/40 bg-[#f6ecd9] p-4 text-amber-950">
        <div className="flex items-center justify-between">
          <span className="font-serif text-xs font-bold uppercase tracking-wider">
            Coconet AI · 4-Part Baroque Harmonizer
          </span>
          <button
            type="button"
            onClick={harmonize}
            className="inline-flex items-center gap-1 rounded-full bg-amber-800 px-3 py-1 text-[11px] font-bold text-amber-50 hover:bg-amber-700"
          >
            <Music className="h-3 w-3" /> Harmonize & Play
          </button>
        </div>
        {/* 5 Staff lines with clickable notes */}
        <div className="relative my-2 grid grid-cols-4 gap-4 px-4 py-2">
          {[0, 1, 2, 3, 4].map((line) => (
            <div
              key={line}
              className="pointer-events-none absolute inset-x-4 border-t border-amber-900/35"
              style={{ top: `${18 + line * 18}%` }}
            />
          ))}
          {bachNotes.map((noteRow, col) => (
            <div key={col} className="relative z-10 flex flex-col items-center gap-1">
              {[0, 1, 2, 3, 4, 5].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    const next = [...bachNotes];
                    next[col] = r;
                    setBachNotes(next);
                    playSynthNote(scale[r], 'triangle', 0.28, 0.1);
                  }}
                  className={`h-3.5 w-5 rounded-full transition ${
                    noteRow === r
                      ? 'bg-amber-900 shadow-sm ring-2 ring-amber-500'
                      : 'bg-transparent hover:bg-amber-900/20'
                  }`}
                  aria-label={`Beat ${col + 1} pitch ${r + 1}`}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="text-center text-[11px] text-amber-900/75">
          Click staff positions to compose your melody, then press Harmonize & Play!
        </div>
      </div>
    );
  }

  // 8. Doodle Champion Island Games (2021)
  return (
    <div
      onClick={() => {
        setCatHop(true);
        playSynthNote(587.33, 'square', 0.1, 0.07);
        setTimeout(() => playSynthNote(880, 'square', 0.14, 0.07), 90);
        setTimeout(() => setCatHop(false), 420);
      }}
      className="relative flex h-56 w-full cursor-pointer select-none items-center justify-center overflow-hidden rounded-2xl border border-emerald-400/35 bg-gradient-to-b from-[#38bdf8] via-[#7dd3fc] to-[#1d4ed8]"
    >
      <svg viewBox="0 0 420 180" className="h-48 w-full max-w-[420px]">
        {/* Island hill */}
        <ellipse cx="210" cy="146" rx="145" ry="42" fill="#22C55E" />
        <ellipse cx="210" cy="156" rx="158" ry="26" fill="#16A34A" />
        {/* Red Torii Gate */}
        <rect x="172" y="64" width="10" height="62" fill="#DC2626" />
        <rect x="238" y="64" width="10" height="62" fill="#DC2626" />
        <rect x="156" y="54" width="108" height="11" rx="3" fill="#B91C1C" />
        <rect x="166" y="72" width="88" height="7" fill="#DC2626" />
        {/* Lucky the Calico Cat */}
        <g transform={`translate(210, ${catHop ? 86 : 112})`} className="transition-transform duration-200">
          <circle cx="0" cy="0" r="14" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          <polygon points="-12,-10 -6,-22 0,-12" fill="#f97316" />
          <polygon points="12,-10 6,-22 0,-12" fill="#1e293b" />
          <circle cx="-4" cy="-2" r="2" fill="#0f172a" />
          <circle cx="4" cy="-2" r="2" fill="#0f172a" />
          {/* Red ninja headband */}
          <rect x="-13" y="-9" width="26" height="4" fill="#EF4444" />
        </g>
        {/* 4 Team Banners */}
        {['#EF4444', '#3B82F6', '#FACC15', '#22C55E'].map((c, i) => (
          <rect key={c} x={92 + i * 74} y="114" width="12" height="18" rx="2" fill={c} />
        ))}
      </svg>
      <span className="absolute bottom-2.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-white">
        Click Champion Island to jump with Lucky the Calico Cat!
      </span>
    </div>
  );
};

export const DoodleGalleryModal: React.FC<DoodleModalProps> = ({
  onClose,
  onPlayChime,
}) => {
  const doodles = useMemo(() => getGoogleDoodles(), []);
  const [selected, setSelected] = useState<GoogleDoodleItem>(() => doodles[0]);

  return (
    <div className="flex h-[min(88vh,740px)] w-[min(96vw,1080px)] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#101520]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-6 py-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/35">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-white">
                Interactive Google Doodles Archive
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/35 bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-purple-200">
                <Sparkles className="h-3 w-3" />
                Virtual Discovery Experience
              </span>
            </div>
            <p className="text-xs text-slate-400">
              8 iconic real Google Doodles (1998–2021) — click, strum, spin & play each interactive mini-exhibit!
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20"
          aria-label="Close Google Doodles Archive"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main Split View */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[310px_1fr]">
        {/* Left — 8 Iconic Doodles List */}
        <div className="flex gap-2 overflow-x-auto border-b border-white/10 bg-black/25 p-3.5 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r">
          {doodles.map((d) => {
            const active = d.id === selected?.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setSelected(d);
                  onPlayChime?.('click');
                }}
                className={`flex shrink-0 items-center gap-3 rounded-2xl border p-3 text-left transition lg:w-full ${
                  active
                    ? 'border-blue-400/60 bg-blue-500/15 text-white shadow'
                    : 'border-transparent bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex shrink-0 flex-col gap-1">
                  {d.palette.map((hex, i) => (
                    <span
                      key={i}
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold">{d.title}</div>
                  <div className="text-[11px] text-slate-400">{d.date}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right — Interactive Stage + Curatorial Story */}
        {selected && (
          <div className="flex min-h-0 flex-col overflow-y-auto p-6">
            <InteractiveDoodleStage key={selected.id} doodle={selected} />

            <div className="mt-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                    {selected.date}
                  </span>
                  <h3 className="font-display text-2xl font-bold text-white">
                    {selected.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  {selected.palette.map((hex, idx) => (
                    <span
                      key={idx}
                      className="h-5 w-5 rounded-full border border-white/25"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Visual Theme
                </div>
                <div className="mt-1 text-sm font-medium text-slate-100">{selected.theme}</div>
              </div>

              <p className="text-sm leading-relaxed text-slate-300">{selected.story}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
