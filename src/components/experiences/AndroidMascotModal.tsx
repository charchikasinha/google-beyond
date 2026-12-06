import React, { useState } from 'react';
import {
  Coffee,
  Flame,
  Glasses,
  Shuffle,
  Smile,
  Sparkles,
  ShoppingBag,
  X,
} from 'lucide-react';

interface AndroidMascotModalProps {
  onClose: () => void;
  onPlayChime?: (kind?: 'click' | 'open' | 'discover' | 'order') => void;
}

type BotAnimation = 'idle' | 'wave' | 'dance' | 'jetpack';

const BOT_COLORS = [
  { name: 'Android Classic Green', hex: '#3DDC84' },
  { name: 'Google Blue', hex: '#4285F4' },
  { name: 'Pixel Porcelain', hex: '#EFECE6' },
  { name: 'Coral Red', hex: '#EA4335' },
  { name: 'Solar Yellow', hex: '#FBBC04' },
  { name: 'Moonstone Slate', hex: '#7C8693' },
  { name: 'Peony Pink', hex: '#DF7E9F' },
  { name: 'Obsidian', hex: '#2B2F36' },
];

interface AndroidStatue {
  version: string;
  codename: string;
  year: string;
  color: string;
  accent: string;
  icon: string;
  fact: string;
}

const ANDROID_STATUES: AndroidStatue[] = [
  { version: '1.5', codename: 'Cupcake', year: '2009', color: '#F472B6', accent: '#FEF08A', icon: '🧁', fact: 'First dessert-named statue placed on the iconic Googleplex Mountain View lawn.' },
  { version: '1.6', codename: 'Donut', year: '2009', color: '#FB923C', accent: '#F472B6', icon: '🍩', fact: 'Introduced Quick Search Box & multi-resolution support with a giant frosted ring.' },
  { version: '2.0', codename: 'Eclair', year: '2009', color: '#78350F', accent: '#FDE68A', icon: '🥖', fact: 'Brought turn-by-turn Google Maps Navigation and live wallpapers.' },
  { version: '2.2', codename: 'Froyo', year: '2010', color: '#38BDF8', accent: '#F9A8D4', icon: '🍦', fact: 'Frozen yogurt swirl statue celebrating JIT speed boosts & Wi-Fi hotspot tethering.' },
  { version: '2.3', codename: 'Gingerbread', year: '2010', color: '#B45309', accent: '#3DDC84', icon: '🍪', fact: 'Famous grinning gingerbread cookie statue paired with Bugdroid on Charleston Rd.' },
  { version: '3.0', codename: 'Honeycomb', year: '2011', color: '#FACC15', accent: '#1E293B', icon: '🍯', fact: 'Holographic tablet-era statue guarded by a cheerful golden Android bee.' },
  { version: '4.0', codename: 'Ice Cream Sandwich', year: '2011', color: '#3F2718', accent: '#FAF5EE', icon: '🥪', fact: 'Unified phone & tablet UI with the sleek Holo aesthetic and Roboto font.' },
  { version: '4.1', codename: 'Jelly Bean', year: '2012', color: '#EF4444', accent: '#22C55E', icon: '🍬', fact: 'Transparent glass jar packed with giant colorful jelly beans & Project Butter 60fps.' },
  { version: '4.4', codename: 'KitKat', year: '2013', color: '#DC2626', accent: '#7C2D12', icon: '🍫', fact: 'Bugdroid molded from chocolate wafer bars, bringing "OK Google" hands-free voice.' },
  { version: '5.0', codename: 'Lollipop', year: '2014', color: '#EC4899', accent: '#38BDF8', icon: '🍭', fact: 'Debuted Material Design with tactile depth, color, and playful swirl motion.' },
  { version: '6.0', codename: 'Marshmallow', year: '2015', color: '#F8FAFC', accent: '#3DDC84', icon: '☁️', fact: 'Bugdroid hugging a giant fluffy marshmallow, introducing granular app permissions.' },
  { version: '7.0', codename: 'Nougat', year: '2016', color: '#D97706', accent: '#FEF3C7', icon: '🥜', fact: 'Introduced split-screen multitasking and Vulkan 3D graphics.' },
  { version: '8.0', codename: 'Oreo', year: '2017', color: '#1E293B', accent: '#60A5FA', icon: '🍪', fact: 'Superhero-caped Oreo Android statue unveiled during the 2017 solar eclipse!' },
  { version: '9', codename: 'Pie', year: '2018', color: '#EA580C', accent: '#FDE68A', icon: '🥧', fact: 'Adaptive Battery & gesture navigation honored with a lattice-crust pie Bugdroid.' },
  { version: '14', codename: 'Upside Down Cake', year: '2023', color: '#3DDC84', accent: '#FBBC04', icon: '🤸', fact: 'Playful handstand Bugdroid statue debuting the refreshed 3D Android brand identity.' },
  { version: '15', codename: 'Vanilla Ice Cream', year: '2024', color: '#FEF9C3', accent: '#3DDC84', icon: '🍨', fact: 'Bugdroid seated on a sunlit Mountain View bench enjoying a towering vanilla ice cream cone!' },
];

export const AndroidMascotModal: React.FC<AndroidMascotModalProps> = ({
  onClose,
  onPlayChime,
}) => {
  const [botColor, setBotColor] = useState(BOT_COLORS[0].hex);
  const [nooglerCap, setNooglerCap] = useState(true);
  const [sunglasses, setSunglasses] = useState(false);
  const [coffeeCup, setCoffeeCup] = useState(true);
  const [jetpack, setJetpack] = useState(false);
  const [mvTote, setMvTote] = useState(false);
  const [anim, setAnim] = useState<BotAnimation>('wave');
  const [selectedStatue, setSelectedStatue] = useState<AndroidStatue>(
    ANDROID_STATUES[ANDROID_STATUES.length - 1],
  );

  const handleRandomize = () => {
    const pick = BOT_COLORS[Math.floor(Math.random() * BOT_COLORS.length)];
    setBotColor(pick.hex);
    setNooglerCap(Math.random() > 0.35);
    setSunglasses(Math.random() > 0.5);
    setCoffeeCup(Math.random() > 0.45);
    setJetpack(Math.random() > 0.55);
    setMvTote(Math.random() > 0.55);
    const anims: BotAnimation[] = ['wave', 'dance', 'jetpack'];
    setAnim(anims[Math.floor(Math.random() * anims.length)]);
    onPlayChime?.('discover');
  };

  const isDarkBot = botColor === '#2B2F36';
  const eyeColor = isDarkBot ? '#3DDC84' : '#ffffff';

  return (
    <div className="flex h-[min(88vh,750px)] w-[min(96vw,1120px)] flex-col overflow-hidden rounded-3xl border border-emerald-400/25 bg-[#0e1514]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#11261c] via-[#101c1a] to-[#0e1514] px-6 py-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#3DDC84]/20 text-[#3DDC84] ring-1 ring-[#3DDC84]/40">
            <Smile className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-white">
                Android Mascot Discovery & Statue Lawn
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/35 bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-purple-200">
                <Sparkles className="h-3 w-3" />
                Virtual Discovery Experience
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Customize your own Mountain View Android Bot & tour 16 iconic Googleplex Android Lawn statues!
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20"
          aria-label="Close Android Mascot Experience"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Split Studio + Statue History */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
        {/* Left — Interactive Bot Customizer */}
        <div className="flex min-h-0 flex-col border-b border-white/10 p-5 lg:border-b-0 lg:border-r">
          {/* Animated Bot Stage */}
          <div className="relative flex min-h-[260px] flex-1 flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#172824] via-[#101a1b] to-[#0b1113]">
            <style>{`
              @keyframes botWave { 0%, 100% { transform: rotate(-18deg); } 50% { transform: rotate(-52deg); } }
              @keyframes botDance { 0%, 100% { transform: translateY(0) rotate(-3deg); } 50% { transform: translateY(-10px) rotate(3deg); } }
              @keyframes botHover { 0%, 100% { transform: translateY(-6px); } 50% { transform: translateY(-20px); } }
              @keyframes propSpin { 0% { transform: scaleX(1); } 50% { transform: scaleX(0.15); } 100% { transform: scaleX(1); } }
            `}</style>

            <svg
              viewBox="0 0 280 280"
              className="h-60 w-60 drop-shadow-[0_18px_24px_rgba(0,0,0,0.45)]"
              style={{
                animation:
                  anim === 'dance'
                    ? 'botDance 0.65s ease-in-out infinite'
                    : anim === 'jetpack'
                      ? 'botHover 1.1s ease-in-out infinite'
                      : undefined,
              }}
            >
              <defs>
                <linearGradient id="botGloss" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
                  <stop offset="45%" stopColor="#ffffff" stopOpacity="0.02" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
                </linearGradient>
              </defs>

              {/* Soft Ground Shadow */}
              <ellipse cx="140" cy="252" rx={anim === 'jetpack' ? 38 : 54} ry="9" fill="rgba(0,0,0,0.42)" />

              {/* Rocket Jetpack (behind torso) */}
              {jetpack && (
                <g>
                  <rect x="76" y="128" width="22" height="58" rx="9" fill="#94a3b8" stroke="#334155" strokeWidth="2.5" />
                  <rect x="182" y="128" width="22" height="58" rx="9" fill="#94a3b8" stroke="#334155" strokeWidth="2.5" />
                  <rect x="81" y="184" width="12" height="8" rx="2" fill="#475569" />
                  <rect x="187" y="184" width="12" height="8" rx="2" fill="#475569" />
                  {/* Animated thrust flames */}
                  <polygon
                    points="82,192 92,192 87,224"
                    fill="#f97316"
                    className={anim === 'jetpack' ? 'animate-pulse' : ''}
                  />
                  <polygon
                    points="188,192 198,192 193,224"
                    fill="#facc15"
                    className={anim === 'jetpack' ? 'animate-pulse' : ''}
                  />
                </g>
              )}

              {/* Legs */}
              <rect x="110" y="198" width="22" height="44" rx="11" fill={botColor} />
              <rect x="148" y="198" width="22" height="44" rx="11" fill={botColor} />
              <rect x="110" y="198" width="22" height="44" rx="11" fill="url(#botGloss)" />
              <rect x="148" y="198" width="22" height="44" rx="11" fill="url(#botGloss)" />

              {/* Left Arm (carrying Mountain View Tote optional) */}
              <g
                style={{
                  transformOrigin: '84px 134px',
                  transform: anim === 'dance' ? 'rotate(24deg)' : 'rotate(4deg)',
                }}
              >
                <rect x="68" y="126" width="22" height="64" rx="11" fill={botColor} />
                <rect x="68" y="126" width="22" height="64" rx="11" fill="url(#botGloss)" />
                {mvTote && (
                  <g transform="translate(52, 178)">
                    <path d="M 10 8 Q 22 -14 34 8" fill="none" stroke="#4285F4" strokeWidth="3.5" />
                    <rect x="4" y="8" width="36" height="40" rx="5" fill="#EFECE6" stroke="#cbd5e1" strokeWidth="1.5" />
                    <circle cx="14" cy="24" r="3" fill="#4285F4" />
                    <circle cx="20" cy="24" r="3" fill="#EA4335" />
                    <circle cx="26" cy="24" r="3" fill="#FBBC04" />
                    <circle cx="32" cy="24" r="3" fill="#34A853" />
                  </g>
                )}
              </g>

              {/* Torso */}
              <path
                d="M 94 124 H 186 V 196 A 14 14 0 0 1 172 210 H 108 A 14 14 0 0 1 94 196 Z"
                fill={botColor}
              />
              <path
                d="M 94 124 H 186 V 196 A 14 14 0 0 1 172 210 H 108 A 14 14 0 0 1 94 196 Z"
                fill="url(#botGloss)"
              />

              {/* Right Arm (waving + optional Café @ MV Coffee Cup) */}
              <g
                style={{
                  transformOrigin: '196px 134px',
                  animation: anim === 'wave' ? 'botWave 0.9s ease-in-out infinite' : undefined,
                  transform: anim === 'dance' ? 'rotate(-36deg)' : undefined,
                }}
              >
                <rect x="190" y="126" width="22" height="64" rx="11" fill={botColor} />
                <rect x="190" y="126" width="22" height="64" rx="11" fill="url(#botGloss)" />
                {coffeeCup && (
                  <g transform="translate(190, 166)">
                    <polygon points="4,8 28,8 24,38 8,38" fill="#FAF8F4" stroke="#d6d3d1" strokeWidth="1.5" />
                    <rect x="5" y="16" width="22" height="11" fill="#C89D70" />
                    <rect x="2" y="4" width="28" height="5" rx="2" fill="#e7e5e4" />
                    <circle cx="16" cy="21" r="2.5" fill="#4285F4" />
                  </g>
                )}
              </g>

              {/* Antennae */}
              <line x1="115" y1="68" x2="102" y2="44" stroke={botColor} strokeWidth="6" strokeLinecap="round" />
              <line x1="165" y1="68" x2="178" y2="44" stroke={botColor} strokeWidth="6" strokeLinecap="round" />

              {/* Head Dome */}
              <path d="M 94 117 A 46 46 0 0 1 186 117 Z" fill={botColor} />
              <path d="M 94 117 A 46 46 0 0 1 186 117 Z" fill="url(#botGloss)" />

              {/* Eyes */}
              <circle cx="121" cy="96" r="5.5" fill={eyeColor} />
              <circle cx="159" cy="96" r="5.5" fill={eyeColor} />

              {/* Retro Sunglasses */}
              {sunglasses && (
                <g>
                  <rect x="103" y="87" width="33" height="18" rx="6" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" />
                  <rect x="144" y="87" width="33" height="18" rx="6" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" />
                  <line x1="136" y1="94" x2="144" y2="94" stroke="#e2e8f0" strokeWidth="2.5" />
                  <line x1="109" y1="91" x2="117" y2="99" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
                  <line x1="150" y1="91" x2="158" y2="99" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
                </g>
              )}

              {/* Classic Four-Color Noogler Propeller Beanie */}
              {nooglerCap && (
                <g transform="translate(140, 68)">
                  <path d="M -38 4 A 38 24 0 0 1 0 -20 L 0 4 Z" fill="#4285F4" />
                  <path d="M 0 -20 A 38 24 0 0 1 38 4 L 0 4 Z" fill="#EA4335" />
                  <path d="M -22 4 A 22 22 0 0 1 0 -20 L 0 4 Z" fill="#FBBC04" />
                  <path d="M 0 -20 A 22 22 0 0 1 22 4 L 0 4 Z" fill="#34A853" />
                  <rect x="-40" y="1" width="80" height="6" rx="3" fill="#2563EB" />
                  {/* Spinning propeller */}
                  <rect x="-2" y="-29" width="4" height="10" fill="#cbd5e1" />
                  <ellipse
                    cx="0"
                    cy="-29"
                    rx="22"
                    ry="4"
                    fill="#FBBC04"
                    style={{ transformOrigin: '0px -29px', animation: 'propSpin 0.35s linear infinite' }}
                  />
                  <circle cx="0" cy="-29" r="3.5" fill="#EA4335" />
                </g>
              )}
            </svg>

            {/* Quick Animation Mode Pills */}
            <div className="absolute bottom-3 flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-black/50 p-1.5 backdrop-blur-md">
              {(
                [
                  { id: 'wave', label: 'Wave' },
                  { id: 'dance', label: 'Dance' },
                  { id: 'jetpack', label: 'Hover' },
                  { id: 'idle', label: 'Pose' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setAnim(m.id);
                    if (m.id === 'jetpack') setJetpack(true);
                    onPlayChime?.('click');
                  }}
                  className={`rounded-xl px-3 py-1 text-xs font-semibold transition ${
                    anim === m.id
                      ? 'bg-[#3DDC84] text-slate-950'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {m.label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleRandomize}
                className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <Shuffle className="h-3 w-3" />
                Randomize
              </button>
            </div>
          </div>

          {/* Customizer Controls */}
          <div className="mt-4 space-y-3.5">
            {/* Body Color Swatches */}
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Bot Finish Color
              </div>
              <div className="flex flex-wrap gap-2">
                {BOT_COLORS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => {
                      setBotColor(c.hex);
                      onPlayChime?.('click');
                    }}
                    title={c.name}
                    className={`h-8 w-8 rounded-full border-2 transition ${
                      botColor === c.hex
                        ? 'scale-110 border-white shadow-lg'
                        : 'border-white/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Accessories Toggle Bar */}
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Mountain View Accessories
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Noogler Cap', active: nooglerCap, toggle: () => setNooglerCap((v) => !v), icon: <Sparkles className="h-3.5 w-3.5" /> },
                  { label: 'Sunglasses', active: sunglasses, toggle: () => setSunglasses((v) => !v), icon: <Glasses className="h-3.5 w-3.5" /> },
                  { label: 'Café Cup', active: coffeeCup, toggle: () => setCoffeeCup((v) => !v), icon: <Coffee className="h-3.5 w-3.5" /> },
                  { label: 'Jetpack', active: jetpack, toggle: () => setJetpack((v) => !v), icon: <Flame className="h-3.5 w-3.5" /> },
                  { label: 'MV Tote', active: mvTote, toggle: () => setMvTote((v) => !v), icon: <ShoppingBag className="h-3.5 w-3.5" /> },
                ].map((acc) => (
                  <button
                    key={acc.label}
                    type="button"
                    onClick={() => {
                      acc.toggle();
                      onPlayChime?.('click');
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                      acc.active
                        ? 'border-[#3DDC84]/70 bg-[#3DDC84]/20 text-[#86efac]'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {acc.icon}
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right — Scrollable Android Version Statue History Gallery */}
        <div className="flex min-h-0 flex-col bg-[#0b1010] p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-white">
                Android Lawn Statue History (2009–2024)
              </h3>
              <p className="text-[11px] text-slate-400">
                Tap any Mountain View Googleplex lawn statue to read its story
              </p>
            </div>
            <span className="rounded-full bg-[#3DDC84]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#3DDC84]">
              {ANDROID_STATUES.length} Statues
            </span>
          </div>

          {/* Highlighted Statue Card */}
          <div className="mb-3 rounded-2xl border border-emerald-400/25 bg-gradient-to-br from-emerald-950/60 to-slate-900/90 p-4">
            <div className="flex items-center gap-3">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl shadow-inner"
                style={{ backgroundColor: `${selectedStatue.color}33`, border: `1px solid ${selectedStatue.color}88` }}
              >
                {selectedStatue.icon}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-bold text-white">
                    Android {selectedStatue.version} — {selectedStatue.codename}
                  </span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                    {selectedStatue.year}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {selectedStatue.fact}
                </p>
              </div>
            </div>
          </div>

          {/* Scrollable Statue Grid */}
          <div className="grid min-h-0 flex-1 grid-cols-2 gap-2 overflow-y-auto pr-1">
            {ANDROID_STATUES.map((st) => {
              const active = st.codename === selectedStatue.codename;
              return (
                <button
                  key={st.codename}
                  type="button"
                  onClick={() => {
                    setSelectedStatue(st);
                    onPlayChime?.('click');
                  }}
                  className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition ${
                    active
                      ? 'border-[#3DDC84]/70 bg-[#3DDC84]/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg"
                    style={{ backgroundColor: `${st.color}28` }}
                  >
                    {st.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold">{st.codename}</div>
                    <div className="text-[10px] text-slate-400">
                      v{st.version} · {st.year}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
