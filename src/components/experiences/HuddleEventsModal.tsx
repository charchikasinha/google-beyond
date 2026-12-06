import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Leaf,
  MonitorPlay,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { HuddleEventItem } from '../../data/siteContent';
import { useWorldStore } from '../../state/useWorldStore';
import { getHuddleEvents, getSlidesForHuddleEvent } from './experienceData';

interface HuddleEventsModalProps {
  onClose: () => void;
  onPlayChime?: (kind?: 'click' | 'open' | 'discover' | 'order') => void;
}

type HuddleFilter = 'all' | 'real' | 'simulated';

export const HuddleEventsModal: React.FC<HuddleEventsModalProps> = ({
  onClose,
  onPlayChime,
}) => {
  const events = useMemo(() => getHuddleEvents(), []);
  const activeHuddleEventId = useWorldStore((s) => s.activeHuddleEventId);
  const setActiveHuddleEventId = useWorldStore((s) => s.setActiveHuddleEventId);
  const showToast = useWorldStore((s) => s.showToast);

  const [filter, setFilter] = useState<HuddleFilter>('all');
  const [selectedEvent, setSelectedEvent] = useState<HuddleEventItem>(() => {
    const existing = events.find((e) => e.id === activeHuddleEventId);
    return existing ?? events[0];
  });
  const [slideIdx, setSlideIdx] = useState(0);

  const filteredEvents = useMemo(() => {
    if (filter === 'real') return events.filter((e) => e.isRealProgram);
    if (filter === 'simulated') return events.filter((e) => !e.isRealProgram);
    return events;
  }, [events, filter]);

  const slides = useMemo(
    () => (selectedEvent ? getSlidesForHuddleEvent(selectedEvent) : []),
    [selectedEvent],
  );
  const currentSlide = slides[slideIdx] ?? slides[0];

  const syncTo3DWall = (ev: HuddleEventItem, nextSlideIdx: number) => {
    setActiveHuddleEventId(ev.id);
    const evSlides = getSlidesForHuddleEvent(ev);
    const detail = {
      id: ev.id,
      title: ev.title,
      schedule: ev.schedule,
      host: ev.host,
      category: ev.category,
      description: ev.description,
      isRealProgram: ev.isRealProgram,
      slideIndex: nextSlideIdx,
      slides: evSlides,
    };
    (window as unknown as Record<string, unknown>).__GVE_HUDDLE_EVENT__ = detail;
    window.dispatchEvent(new CustomEvent('gve:huddle-event', { detail }));
  };

  const handleSelectEvent = (ev: HuddleEventItem) => {
    setSelectedEvent(ev);
    setSlideIdx(0);
    syncTo3DWall(ev, 0);
    onPlayChime?.('click');
  };

  const handleProjectToStage = () => {
    if (!selectedEvent) return;
    syncTo3DWall(selectedEvent, slideIdx);
    showToast(
      'The Huddle LED Wall Updated',
      `Now presenting: ${selectedEvent.title}`,
    );
    onPlayChime?.('discover');
    onClose();
  };

  const handleStepSlide = (delta: number) => {
    if (!selectedEvent || slides.length <= 1) return;
    const next = (slideIdx + delta + slides.length) % slides.length;
    setSlideIdx(next);
    syncTo3DWall(selectedEvent, next);
    onPlayChime?.('click');
  };

  return (
    <div className="flex h-[min(88vh,750px)] w-[min(96vw,1120px)] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#121720]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-6 py-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300 ring-1 ring-blue-400/30">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-white">
                The Huddle — Community Events & Workshops
              </h2>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                Up to 80 Guests · Free Nonprofit Access
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Select any program below to project its live presentation deck onto The Huddle’s 3D LED wall
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20"
          aria-label="Close The Huddle Events"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/20 px-6 py-3">
        <div className="flex items-center gap-2">
          {(
            [
              { id: 'all', label: `All Programs (${events.length})` },
              {
                id: 'real',
                label: `Real Public Programs (${events.filter((e) => e.isRealProgram).length})`,
              },
              {
                id: 'simulated',
                label: `Simulated Demo Events (${events.filter((e) => !e.isRealProgram).length})`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === f.id
                  ? 'bg-white text-slate-900'
                  : 'bg-white/10 text-slate-300 hover:bg-white/15'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> Real Public Program
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Sparkles className="h-3.5 w-3.5" /> Simulated Demo Event
          </span>
        </div>
      </div>

      {/* Two-Column Body */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1.05fr_1fr]">
        {/* Left — Event List */}
        <div className="min-h-0 space-y-2.5 overflow-y-auto p-5">
          {filteredEvents.map((ev) => {
            const active = selectedEvent?.id === ev.id;
            const isProjected = activeHuddleEventId === ev.id;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => handleSelectEvent(ev)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-blue-400/70 bg-blue-500/15 shadow-lg'
                    : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ev.isRealProgram ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-200">
                        <CheckCircle2 className="h-3 w-3" />
                        Real Public Program
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-200">
                        <Sparkles className="h-3 w-3" />
                        Simulated Demo Event
                      </span>
                    )}
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                      {ev.category}
                    </span>
                  </div>
                  {isProjected && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-300">
                      <MonitorPlay className="h-3.5 w-3.5" />
                      Live on 3D Wall
                    </span>
                  )}
                </div>

                <h3 className="mt-2 font-display text-sm font-semibold text-white">
                  {ev.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{ev.description}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {ev.schedule}
                  </span>
                  <span>Host: {ev.host}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right — Live 3D LED Stage Preview & Room Details */}
        <div className="flex min-h-0 flex-col border-t border-white/10 bg-[#0d121a] lg:border-l lg:border-t-0">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {/* Live Presentation Screen Preview */}
            {selectedEvent && currentSlide && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-300">
                    <MonitorPlay className="h-3.5 w-3.5" />
                    The Huddle LED Wall Preview
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Slide {slideIdx + 1} of {slides.length}
                  </span>
                </div>

                <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#132238] via-[#0f172a] to-[#1a152e] p-5 shadow-inner">
                  {/* Top Google bar accent */}
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#4285F4]" />
                      <span className="h-2 w-2 rounded-full bg-[#EA4335]" />
                      <span className="h-2 w-2 rounded-full bg-[#FBBC04]" />
                      <span className="h-2 w-2 rounded-full bg-[#34A853]" />
                      <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-300">
                        THE HUDDLE · GRADIENT CANOPY
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        selectedEvent.isRealProgram
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {selectedEvent.isRealProgram ? 'Real Program' : 'Simulated Demo'}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-white">
                    {currentSlide.title}
                  </h3>

                  <ul className="mt-3 space-y-2">
                    {currentSlide.bullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-slate-200">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  {currentSlide.footer && (
                    <div className="mt-4 border-t border-white/10 pt-2.5 text-[10px] font-medium text-slate-400">
                      {currentSlide.footer}
                    </div>
                  )}
                </div>

                {/* Slide Controls */}
                {slides.length > 1 && (
                  <div className="mt-2.5 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleStepSlide(-1)}
                      className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-200 transition hover:bg-white/10"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Prev Slide
                    </button>
                    <div className="flex gap-1.5">
                      {slides.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setSlideIdx(i);
                            syncTo3DWall(selectedEvent, i);
                          }}
                          className={`h-2 rounded-full transition-all ${
                            i === slideIdx ? 'w-6 bg-blue-400' : 'w-2 bg-white/25'
                          }`}
                          aria-label={`Slide ${i + 1}`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStepSlide(1)}
                      className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-200 transition hover:bg-white/10"
                    >
                      Next Slide
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Room Capacity & Sustainability Details */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                <Leaf className="h-3.5 w-3.5" />
                Space Architecture & Sustainability
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-black/30 p-2.5">
                  <div className="text-[10px] uppercase text-slate-400">Capacity & Size</div>
                  <div className="mt-0.5 font-semibold text-white">Up to 80 · ~208 m²</div>
                </div>
                <div className="rounded-xl bg-black/30 p-2.5">
                  <div className="text-[10px] uppercase text-slate-400">Acoustics & Timber</div>
                  <div className="mt-0.5 font-semibold text-white">FSC Douglas Fir Slats</div>
                </div>
                <div className="rounded-xl bg-black/30 p-2.5">
                  <div className="text-[10px] uppercase text-slate-400">Materials Standard</div>
                  <div className="mt-0.5 font-semibold text-white">ILFI LBC Red List Free</div>
                </div>
                <div className="rounded-xl bg-black/30 p-2.5">
                  <div className="text-[10px] uppercase text-slate-400">Community Policy</div>
                  <div className="mt-0.5 font-semibold text-white">Free Local Nonprofits</div>
                </div>
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">
                Designed with Office Untitled (OUx) & HLW, The Huddle features movable acoustic glass partitions, modular lounge benches, and open sightlines straight into Gradient Canopy’s native oak gardens.
              </p>
            </div>
          </div>

          <div className="border-t border-white/10 bg-black/30 p-4">
            <button
              type="button"
              onClick={handleProjectToStage}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#4285F4] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-500"
            >
              <MonitorPlay className="h-4 w-4" />
              Display on The Huddle 3D Screen & Return
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
