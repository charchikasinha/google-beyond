import React, { useMemo, useState } from 'react';
import { Heart, MapPin, ShoppingBag, Sparkles, Store, X } from 'lucide-react';
import type { PopupMakerItem } from '../../data/siteContent';
import { getPopupMakers } from './experienceData';

interface PopupMakersModalProps {
  payloadId?: string;
  onClose: () => void;
  onPlayChime?: (kind?: 'click' | 'open' | 'discover' | 'order') => void;
}

export const PopupMakersModal: React.FC<PopupMakersModalProps> = ({
  payloadId,
  onClose,
  onPlayChime,
}) => {
  const makers = useMemo(() => getPopupMakers(), []);
  const [selected, setSelected] = useState<PopupMakerItem>(() => {
    if (payloadId) {
      const q = payloadId.toLowerCase();
      const match = makers.find(
        (m) => m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q),
      );
      if (match) return match;
    }
    return makers[0];
  });
  const [bookmarked, setBookmarked] = useState<string[]>([]);

  const toggleBookmark = (good: string) => {
    setBookmarked((prev) =>
      prev.includes(good) ? prev.filter((g) => g !== good) : [...prev, good],
    );
    onPlayChime?.('click');
  };

  return (
    <div className="flex h-[min(86vh,720px)] w-[min(96vw,1020px)] flex-col overflow-hidden rounded-3xl border border-orange-200/20 bg-[#181412]/95 text-stone-100 shadow-2xl backdrop-blur-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#281e18] via-[#1f1916] to-[#181412] px-6 py-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500/20 text-orange-300 ring-1 ring-orange-400/35">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-orange-50">
                Pop-Up Shop — Mountain View & Bay Area Local Makers
              </h2>
              <span className="rounded-full border border-orange-400/30 bg-orange-500/15 px-2.5 py-0.5 text-[11px] font-medium text-orange-200">
                Rotating Small-Business Incubator
              </span>
            </div>
            <p className="text-xs text-stone-400">
              Supporting 75+ independent South Bay & Bay Area creators with MOMENT (SJMADE) & The Village Market
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-stone-200 transition hover:bg-white/20"
          aria-label="Close Pop-Up Shop Drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main Layout */}
      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[290px_1fr]">
        {/* Left — Makers Roster */}
        <div className="flex gap-2 overflow-x-auto border-b border-white/10 bg-black/25 p-3.5 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r">
          <div className="hidden px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400 md:block">
            Featured Partners & Artisans
          </div>
          {makers.map((m) => {
            const active = m.id === selected?.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelected(m);
                  onPlayChime?.('click');
                }}
                className={`flex shrink-0 items-center gap-3 rounded-2xl border p-3 text-left transition md:w-full ${
                  active
                    ? 'border-orange-400/60 bg-orange-500/15 text-white'
                    : 'border-transparent bg-white/[0.03] text-stone-300 hover:bg-white/[0.07]'
                }`}
              >
                <span
                  className="h-9 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: m.accentColor }}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{m.name}</div>
                  <div className="truncate text-[11px] text-stone-400">{m.origin}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right — Selected Maker Story & Curated Goods */}
        {selected && (
          <div className="flex min-h-0 flex-col">
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                      style={{ backgroundColor: `${selected.accentColor}44`, border: `1px solid ${selected.accentColor}88` }}
                    >
                      <Sparkles className="h-3 w-3" />
                      {selected.craft}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-stone-400">
                      <MapPin className="h-3.5 w-3.5" />
                      {selected.origin}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-bold text-white">
                    {selected.name}
                  </h3>
                  {selected.curator && (
                    <p className="mt-0.5 text-xs font-medium text-orange-300">
                      Curated via {selected.curator}
                    </p>
                  )}
                </div>
              </div>

              <p className="text-sm leading-relaxed text-stone-200">{selected.description}</p>

              {/* Curated Local Goods */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-orange-300">
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Curated Small-Batch Goods on Display
                  </span>
                  {bookmarked.length > 0 && (
                    <span className="text-xs text-rose-300">
                      ♥ {bookmarked.length} saved to wish list
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {selected.featuredGoods.map((good) => {
                    const liked = bookmarked.includes(good);
                    return (
                      <div
                        key={good}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: selected.accentColor }}
                          />
                          <span className="text-xs font-medium text-stone-100">{good}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleBookmark(good)}
                          className={`rounded-lg p-1.5 transition ${
                            liked
                              ? 'bg-rose-500/20 text-rose-400'
                              : 'text-stone-400 hover:bg-white/10 hover:text-white'
                          }`}
                          title="Save to favorites"
                        >
                          <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Space Design Callout */}
              <div className="rounded-2xl border border-white/10 bg-black/25 p-4 text-xs leading-relaxed text-stone-300">
                <span className="font-semibold text-orange-200">About the Pop-Up Shop Space:</span>{' '}
                Designed as a ~120 m² modular craft boutique with reconfigurable FSC birch plywood pegboards, warm natural risers, and LBC Red List Free lighting—giving neighborhood creators direct storefront visibility along Gradient Canopy’s sunny public promenade.
              </div>
            </div>

            <div className="flex items-center justify-end border-t border-white/10 bg-black/30 px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-stone-950 transition hover:bg-orange-400"
              >
                Continue Exploring Pop-Up Shop
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
