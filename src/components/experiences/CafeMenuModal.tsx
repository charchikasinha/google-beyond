import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  Croissant,
  Flame,
  Leaf,
  Plus,
  Salad,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { CafeMenuItem } from '../../data/siteContent';
import { useWorldStore } from '../../state/useWorldStore';
import { getCafeMenu } from './experienceData';

interface CafeMenuModalProps {
  onClose: () => void;
  onPlayChime?: (kind?: 'click' | 'open' | 'discover' | 'order') => void;
}

type CafeTab = 'espresso' | 'seasonal' | 'pastry' | 'bowl';

const TAB_META: Array<{ id: CafeTab; label: string; icon: React.ReactNode }> = [
  { id: 'espresso', label: 'Coffee & Espresso', icon: <Coffee className="h-4 w-4" /> },
  { id: 'seasonal', label: 'Mountain View Specials', icon: <Sparkles className="h-4 w-4" /> },
  { id: 'pastry', label: 'Fresh Pastries', icon: <Croissant className="h-4 w-4" /> },
  { id: 'bowl', label: 'Local Bowls & Kitchen', icon: <Salad className="h-4 w-4" /> },
];

const MILK_OPTIONS = ['Organic Oat Milk', 'California Whole Milk', 'Almond Milk', 'No Milk / Black'];
const SIZE_OPTIONS = [
  { label: '12 oz Regular', delta: 0 },
  { label: '16 oz Large', delta: 0.75 },
];
const TEMP_OPTIONS = ['Hot', 'Iced'];

const BARISTA_STAGES = [
  'Grinding San Francisco Sightglass beans...',
  'Pulling double espresso on all-electric bar...',
  'Texturing silky microfoam & pouring latte art...',
  'Placing your order at the Mountain View pickup counter!',
];

export const CafeMenuModal: React.FC<CafeMenuModalProps> = ({ onClose, onPlayChime }) => {
  const menu = useMemo(() => getCafeMenu(), []);
  const coffeeOrder = useWorldStore((s) => s.coffeeOrder);
  const addCoffeeItem = useWorldStore((s) => s.addCoffeeItem);
  const removeCoffeeItem = useWorldStore((s) => s.removeCoffeeItem);
  const placeCoffeeOrder = useWorldStore((s) => s.placeCoffeeOrder);
  const markCoffeeReady = useWorldStore((s) => s.markCoffeeReady);
  const pickupCoffeeOrder = useWorldStore((s) => s.pickupCoffeeOrder);
  const clearCoffeeOrder = useWorldStore((s) => s.clearCoffeeOrder);

  const [activeTab, setActiveTab] = useState<CafeTab>('espresso');
  const [selectedItem, setSelectedItem] = useState<CafeMenuItem>(() => menu[0]);
  const [milk, setMilk] = useState(MILK_OPTIONS[0]);
  const [sizeIdx, setSizeIdx] = useState(0);
  const [temp, setTemp] = useState<'Hot' | 'Iced'>('Hot');
  const [craftProgress, setCraftProgress] = useState(0);

  const tabItems = useMemo(
    () => menu.filter((m) => m.category === activeTab),
    [menu, activeTab],
  );

  useEffect(() => {
    if (tabItems.length > 0 && !tabItems.some((i) => i.id === selectedItem?.id)) {
      setSelectedItem(tabItems[0]);
    }
  }, [tabItems, selectedItem]);

  // Animate barista crafting progress when status === 'preparing'
  useEffect(() => {
    if (coffeeOrder.status !== 'preparing') {
      if (coffeeOrder.status === 'ready') setCraftProgress(100);
      else setCraftProgress(0);
      return;
    }

    setCraftProgress(6);
    const start = performance.now();
    const durationMs = 2800;
    let rafId = 0;

    const tick = (now: number) => {
      const pct = Math.min(100, ((now - start) / durationMs) * 100);
      setCraftProgress(pct);
      if (pct < 100) {
        rafId = requestAnimationFrame(tick);
      } else {
        markCoffeeReady();
        onPlayChime?.('order');
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [coffeeOrder.status, markCoffeeReady, onPlayChime]);

  const isDrink = selectedItem?.category === 'espresso' || selectedItem?.category === 'seasonal';
  const sizeObj = SIZE_OPTIONS[sizeIdx];
  const computedPrice = selectedItem
    ? selectedItem.price + (isDrink ? sizeObj.delta : 0)
    : 0;

  const handleAddToTray = () => {
    if (!selectedItem) return;
    const customization = isDrink
      ? `${temp} · ${sizeObj.label} · ${milk}`
      : 'Fresh from Café @ Mountain View Kitchen';
    addCoffeeItem({
      id: selectedItem.id,
      name: selectedItem.name,
      price: computedPrice,
      category: selectedItem.category,
      customization,
    });
    onPlayChime?.('click');
  };

  const handlePlaceOrder = () => {
    if (coffeeOrder.items.length === 0 && selectedItem) {
      handleAddToTray();
    }
    placeCoffeeOrder();
    onPlayChime?.('order');
  };

  const handlePickup = () => {
    pickupCoffeeOrder();
    onPlayChime?.('discover');
    onClose();
  };

  const cartTotal = coffeeOrder.items.reduce((sum, item) => sum + item.price, 0);
  const stageIdx = Math.min(
    BARISTA_STAGES.length - 1,
    Math.floor((craftProgress / 100) * BARISTA_STAGES.length),
  );

  return (
    <div className="flex h-[min(88vh,740px)] w-[min(96vw,1080px)] flex-col overflow-hidden rounded-3xl border border-amber-200/20 bg-[#1a1612]/95 text-stone-100 shadow-2xl backdrop-blur-2xl">
      {/* Warm California Café Header */}
      <div className="flex items-center justify-between border-b border-amber-200/10 bg-gradient-to-r from-[#282018] via-[#211b15] to-[#1a1612] px-6 py-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30">
            <Coffee className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-amber-50">
                Café @ Mountain View
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                <Leaf className="h-3 w-3" />
                100% All-Electric Kitchen
              </span>
              <span className="rounded-full border border-amber-400/25 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                Simulated Ordering
              </span>
            </div>
            <p className="text-xs text-stone-400">
              Featuring Sightglass Coffee (SF) · Acme Bread (Berkeley) · Cream Co. · Cowgirl Creamery
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-stone-200 transition hover:bg-white/20"
          aria-label="Close Café Menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-white/10 bg-black/20 px-5 py-3">
        {TAB_META.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                onPlayChime?.('click');
              }}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-amber-500 text-stone-950 shadow-md shadow-amber-500/20'
                  : 'bg-white/5 text-stone-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_360px]">
        {/* Left — Menu Cards */}
        <div className="min-h-0 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {tabItems.map((item) => {
              const selected = selectedItem?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedItem(item);
                    onPlayChime?.('click');
                  }}
                  className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                    selected
                      ? 'border-amber-400/70 bg-amber-500/15 shadow-lg shadow-amber-950/30'
                      : 'border-white/10 bg-white/[0.03] hover:border-amber-300/30 hover:bg-white/[0.06]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-amber-50">{item.name}</h3>
                      <span className="shrink-0 rounded-lg bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-300">
                        ${item.price.toFixed(2)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-300">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-stone-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right — Customizer, Barista Progress & Pickup Ticket */}
        <div className="flex min-h-0 flex-col border-t border-white/10 bg-[#14110e] lg:border-l lg:border-t-0">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {/* Active Preparing / Ready Ticket State */}
            {coffeeOrder.status === 'preparing' && (
              <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-amber-300">
                  <span className="flex items-center gap-1.5">
                    <Flame className="h-4 w-4 animate-pulse" />
                    Crafting Order #MV-{coffeeOrder.orderNumber}
                  </span>
                  <span>{Math.round(craftProgress)}%</span>
                </div>
                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-black/50">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 transition-all duration-100"
                    style={{ width: `${craftProgress}%` }}
                  />
                </div>
                <p className="mt-2.5 text-xs text-amber-100/90">{BARISTA_STAGES[stageIdx]}</p>
              </div>
            )}

            {coffeeOrder.status === 'ready' && (
              <div className="rounded-2xl border border-emerald-400/50 bg-gradient-to-br from-emerald-950/80 to-stone-900 p-4 shadow-lg">
                <div className="flex items-center gap-2 text-emerald-300">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="font-display text-base font-bold">
                    Order #MV-{coffeeOrder.orderNumber} Ready!
                  </span>
                </div>
                <div className="mt-2 rounded-xl border border-dashed border-emerald-400/30 bg-black/30 p-3 font-mono text-[11px] text-emerald-100">
                  <div className="flex justify-between">
                    <span>CAFÉ @ MOUNTAIN VIEW</span>
                    <span>PICKUP #MV-{coffeeOrder.orderNumber}</span>
                  </div>
                  <div className="my-1.5 border-t border-emerald-500/20" />
                  {coffeeOrder.items.map((it, i) => (
                    <div key={`${it.id}-${i}`} className="py-0.5">
                      <div>1× {it.name}</div>
                      {it.customization && (
                        <div className="text-[10px] text-emerald-300/80">{it.customization}</div>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handlePickup}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-stone-950 transition hover:bg-emerald-400"
                >
                  <Coffee className="h-4 w-4" />
                  Pick Up Coffee Cup & Return to Café
                </button>
              </div>
            )}

            {/* Selected Item Customizer */}
            {selectedItem && coffeeOrder.status === 'idle' && (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  Customize Selection
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <h4 className="font-semibold text-white">{selectedItem.name}</h4>
                  <span className="text-sm font-bold text-amber-300">
                    ${computedPrice.toFixed(2)}
                  </span>
                </div>

                {isDrink && (
                  <div className="mt-3 space-y-3">
                    {/* Temperature */}
                    <div>
                      <label className="text-[11px] font-medium text-stone-400">Temperature</label>
                      <div className="mt-1 grid grid-cols-2 gap-1.5">
                        {TEMP_OPTIONS.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setTemp(t as 'Hot' | 'Iced')}
                            className={`rounded-xl border py-1.5 text-xs font-medium transition ${
                              temp === t
                                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                                : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Size */}
                    <div>
                      <label className="text-[11px] font-medium text-stone-400">Cup Size</label>
                      <div className="mt-1 grid grid-cols-2 gap-1.5">
                        {SIZE_OPTIONS.map((s, idx) => (
                          <button
                            key={s.label}
                            type="button"
                            onClick={() => setSizeIdx(idx)}
                            className={`rounded-xl border py-1.5 text-xs font-medium transition ${
                              sizeIdx === idx
                                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                                : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
                            }`}
                          >
                            {s.label}
                            {s.delta > 0 ? ` (+$${s.delta.toFixed(2)})` : ''}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Milk */}
                    <div>
                      <label className="text-[11px] font-medium text-stone-400">Milk Choice</label>
                      <div className="mt-1 grid grid-cols-2 gap-1.5">
                        {MILK_OPTIONS.map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setMilk(m)}
                            className={`truncate rounded-xl border px-2 py-1.5 text-[11px] font-medium transition ${
                              milk === m
                                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                                : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleAddToTray}
                  className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add to Café Tray (${computedPrice.toFixed(2)})
                </button>
              </div>
            )}

            {/* Tray / Cart Summary */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-200">
                  <ShoppingBag className="h-4 w-4 text-amber-400" />
                  Your Café Tray ({coffeeOrder.items.length})
                </div>
                {coffeeOrder.items.length > 0 && coffeeOrder.status === 'idle' && (
                  <button
                    type="button"
                    onClick={clearCoffeeOrder}
                    className="text-[11px] text-stone-400 hover:text-rose-300"
                  >
                    Clear
                  </button>
                )}
              </div>

              {coffeeOrder.items.length === 0 ? (
                <p className="mt-2 text-xs text-stone-400">
                  Select a Sightglass espresso, seasonal Mountain View drink, pastry, or local bowl—or click Place Simulated Order below to brew your current selection instantly!
                </p>
              ) : (
                <div className="mt-2.5 space-y-2">
                  {coffeeOrder.items.map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      className="flex items-start justify-between gap-2 rounded-xl bg-black/30 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-amber-50">{item.name}</div>
                        {item.customization && (
                          <div className="truncate text-[10px] text-stone-400">
                            {item.customization}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-amber-300">
                          ${item.price.toFixed(2)}
                        </span>
                        {coffeeOrder.status === 'idle' && (
                          <button
                            type="button"
                            onClick={() => removeCoffeeItem(idx)}
                            className="text-stone-500 hover:text-rose-400"
                            aria-label="Remove item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-white/10 pt-2 text-xs font-bold text-white">
                    <span>Simulated Total</span>
                    <span className="text-amber-300">${cartTotal.toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>

            {coffeeOrder.holdingCup && (
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                ☕ You are currently carrying a Café @ Mountain View cup! Enjoy it on the outdoor teak patio.
              </div>
            )}
          </div>

          {/* Primary Action Footer */}
          <div className="border-t border-white/10 bg-black/30 p-4">
            <button
              type="button"
              disabled={coffeeOrder.status === 'preparing'}
              onClick={coffeeOrder.status === 'ready' ? handlePickup : handlePlaceOrder}
              className="w-full rounded-2xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-stone-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {coffeeOrder.status === 'preparing'
                ? 'Barista Crafting Your Order...'
                : coffeeOrder.status === 'ready'
                  ? `Pick Up Order #MV-${coffeeOrder.orderNumber}`
                  : 'Place Simulated Order'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
