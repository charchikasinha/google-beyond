import React, { useEffect, useRef, useState } from 'react';
import { Compass, Send, Sparkles, WifiOff, X } from 'lucide-react';
import type { LocationId, ModalExperienceType, WorldControllerHandle } from '../../types/world';
import { useWorldStore } from '../../state/useWorldStore';

interface GeminiLiveModalProps {
  world: WorldControllerHandle | null;
  onClose: () => void;
}

interface GeminiReplyBlock {
  headline: string;
  overview: string;
  stats?: Array<{ label: string; value: string }>;
  bullets: string[];
  action?: {
    label: string;
    teleport?: LocationId;
    modal?: { type: ModalExperienceType; payloadId?: string };
  };
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  block?: GeminiReplyBlock;
}

const SUGGESTED_PROMPTS = [
  'How does Gradient Canopy’s dragonscale solar roof work?',
  'Tell me about all 6 Burning Man Project public art sculptures',
  'What devices & exclusives are in Google Store Mountain View?',
  'What’s on the menu at Café @ Mountain View?',
  'Explain the 721,000-gallon rainwater cistern & geothermal piles',
  'Tell me about Google & Mountain View history (1998–2026)',
];

function buildOfflineGeminiReply(query: string): GeminiReplyBlock {
  const q = query.toLowerCase();

  // 1. Public Art & Specific Sculptures
  if (
    q.includes('art') ||
    q.includes('sculpt') ||
    q.includes('orb') ||
    q.includes('halo') ||
    q.includes('curious') ||
    q.includes('bear') ||
    q.includes('penny') ||
    q.includes('rockspinner') ||
    q.includes('quantum') ||
    q.includes('burning man') ||
    q.includes('go wall') ||
    q.includes('mural')
  ) {
    return {
      headline: 'Burning Man Project Public Art Plaza & Indoor Commissions',
      overview:
        'Google partnered with the Burning Man Project and local Mountain View residents to curate 6 permanent, strictly Red List Free outdoor sculptures plus 3 indoor art experiences—designed to be touched, walked through, spun, and explored.',
      stats: [
        { label: 'Outdoor Sculptures', value: '6 Permanent Works' },
        { label: 'The Orb Parts', value: '6,441 parts · 217,847 rivets' },
        { label: 'Curious Pennies', value: '>160,000 U.S. copper pennies' },
      ],
      bullets: [
        'The Orb (Marc Fornes / THEVERYMANY): 10m tall self-supporting perforated white/silver aluminum shell casting dappled sunlight.',
        'Halo (SOFTlab): 6m walk-in pavilion clad in 1,400+ anodized aluminum tubes outside and 200+ faceted dichroic acrylic geode panels inside.',
        'Curious (Mr. & Mrs. Ferguson): Life-size California grizzly bear surfaced with 160,000+ edge-set copper pennies prying up its plinth.',
        'Rockspinner (Zachary Coffin): Multi-ton Sierra granite boulder on precision ball bearings anyone can spin with fingertips.',
        'Quantum Meditation II (Julian Voss-Andreae): Parallel mirror-polished steel slices that optically vanish when viewed straight-on.',
        'Go (Hou de Sousa): Interactive grid of 600 flippable black-and-white discs inscribed with community questions.',
      ],
      action: { label: 'Open Public Art Curatorial Guide', modal: { type: 'art-detail', payloadId: 'art-the-orb' } },
    };
  }

  // 2. Solar Roof, Skylights, BIG + Heatherwick Architecture
  if (
    q.includes('roof') ||
    q.includes('dragonscale') ||
    q.includes('solar') ||
    q.includes('smile') ||
    q.includes('skylight') ||
    q.includes('big') ||
    q.includes('heatherwick') ||
    q.includes('timber') ||
    q.includes('architecture')
  ) {
    return {
      headline: 'Gradient Canopy — BIG + Heatherwick Studio Architecture',
      overview:
        'Opened publicly on October 12, 2023 at 2000 N. Shoreline Blvd, Gradient Canopy replaces rigid corporate office boxes with a sweeping aircraft-hangar-inspired catenary roof draped over adaptable Cross-Laminated Timber platforms.',
      stats: [
        { label: 'Dragonscale BIPV', value: '~4 MW (~40% annual power)' },
        { label: 'Smile Skylights', value: '64 sculpted clerestories' },
        { label: 'Canopy Height', value: '14.6 m eaves → 33.8 m peaks' },
      ],
      bullets: [
        'Dragonscale Solar Skin: Nearly 90,000 overlapping silver prismatic BIPV shingles across Bay View + Gradient Canopy (~40,000–50,000 here) capture low morning-to-sunset sunlight without aviation glare.',
        '64 Smile Clerestories: Crescent daylight scoops peel open between roof bays to wash 595,000 sq ft of workspaces and visitor rooms in glare-free daylight.',
        'Mass Timber & Steel Hangar: Over 99% FSC-certified lumber and steel masts let floor plates reconfigure effortlessly for decades.',
        'LEED-NC v4 Platinum + ILFI Living Building Challenge Materials Petal certified (100% Red List Free).',
      ],
      action: { label: 'Fly to Canopy Overlook', teleport: 'canopy-overlook' },
    };
  }

  // 3. Water Cistern, Geothermal, All-Electric, Native Ecology
  if (
    q.includes('water') ||
    q.includes('cistern') ||
    q.includes('rain') ||
    q.includes('geothermal') ||
    q.includes('geoexchange') ||
    q.includes('electric') ||
    q.includes('sustain') ||
    q.includes('oak') ||
    q.includes('garden') ||
    q.includes('eco') ||
    q.includes('pollinator')
  ) {
    return {
      headline: 'Net-Positive Water, 100% All-Electric & Re-Oaking Silicon Valley',
      overview:
        'Gradient Canopy was engineered from bedrock to treetops as a benchmark regenerative campus—operating with zero on-site fossil fuels while restoring 4 vegetated acres of native Santa Clara Valley oak woodland.',
      stats: [
        { label: 'Rainwater Cistern', value: '721,000 gallons' },
        { label: 'Geoexchange Piles', value: '2,500 integrated piles' },
        { label: 'Cooling Water Saved', value: '~90% (~5M gal/year)' },
      ],
      bullets: [
        '721,000-Gallon Basement Cistern: Exceeds an Olympic swimming pool, storing winter roof stormwater for 100% of non-potable campus irrigation and flushing.',
        'All-Electric & Geoexchange: North America’s largest integrated geoexchange pile system heats and cools workspaces and Café @ Mountain View’s all-electric kitchen without burning natural gas.',
        'Re-Oaking Ecology (Hargreaves Jones): 4 vegetated acres of Coast live oaks, Valley oaks, California sycamores, narrowleaf milkweed for Monarch butterflies, and cobble stormwater bioswales.',
      ],
      action: { label: 'Inspect Sustainability Hotspots', modal: { type: 'architecture-hotspot', payloadId: 'arch-cistern' } },
    };
  }

  // 4. Google Store Hardware & MV Merch
  if (
    q.includes('store') ||
    q.includes('pixel') ||
    q.includes('watch') ||
    q.includes('buds') ||
    q.includes('nest') ||
    q.includes('merch') ||
    q.includes('cabinet') ||
    q.includes('hardware') ||
    q.includes('shop')
  ) {
    return {
      headline: 'Google Store Mountain View — Hardware & Exclusive Merch',
      overview:
        'Google’s first physical retail store on the West Coast (5,840 sq ft), designed by Aidlin Darling Design around a sinuous 120-foot FSC oak & renewable cork "Cabinet of Curiosities" spine.',
      stats: [
        { label: 'Store Footprint', value: '5,840 sq ft (~542 m²)' },
        { label: 'Signature Feature', value: '120-ft Oak Spine' },
        { label: 'Indoor Art', value: 'Maka Oniye Monotypes' },
      ],
      bullets: [
        'Flagship Devices: Hands-on Pixel 9 Pro, Pixel 9 Pro Fold, Pixel 10 Pro, Pixel Watch 3, Pixel Buds Pro 2 (Tensor A1 Silent Seal), Nest Learning Thermostat (4th Gen), and Nest Hub Max.',
        'Mountain View Exclusives: Google Campus Bike Canvas Tote, Chrome Dino Glow-in-the-Dark Tee, "2000 N. Shoreline" Heavyweight Hoodie, and Stan T-Rex Mural Mug.',
        'Try our interactive 3D Product Inspector to rotate hardware 360°, switch real factory finishes, and preview live screen demos!',
      ],
      action: { label: 'Launch 3D Product Inspector', modal: { type: 'product-inspector', payloadId: 'pixel-9-pro' } },
    };
  }

  // 5. Café @ Mountain View
  if (
    q.includes('cafe') ||
    q.includes('café') ||
    q.includes('coffee') ||
    q.includes('food') ||
    q.includes('menu') ||
    q.includes('drink') ||
    q.includes('eat') ||
    q.includes('espresso') ||
    q.includes('patio') ||
    q.includes('engineer') ||
    q.includes('sightglass')
  ) {
    return {
      headline: 'Café @ Mountain View — Google’s First Public Café',
      overview:
        'Translating Google’s culinary tradition into a sunny, all-electric neighborhood dining room and shaded outdoor teak patio overlooking The Orb, anchored by John Patrick Thomas’s Farm to Table Roundtrip mural.',
      stats: [
        { label: 'Coffee Roaster', value: 'Sightglass Coffee (SF)' },
        { label: 'Artisan Bakery', value: 'Acme Bread (Berkeley)' },
        { label: 'Signature Drink', value: 'The Engineer ($4.50)' },
      ],
      bullets: [
        'Signature Mountain View Drinks: "The Engineer" (cold brew, California wildflower honey, oat milk) and "The Noogler" (steamed oat milk with Ceylon cinnamon).',
        'Local California Kitchen: Red Grape & Kabocha Harvest Bowl, Little Gem Caesar, Crispy Oyster Mushroom Sandwich, and laminated cultured-butter croissants.',
        'Order directly in our Café modal to watch the barista craft your simulated drink and receive a cup to carry across the plaza!',
      ],
      action: { label: 'Open Café Menu & Order', modal: { type: 'cafe-menu' } },
    };
  }

  // 6. The Huddle & Pop-Up Shop
  if (
    q.includes('huddle') ||
    q.includes('event') ||
    q.includes('workshop') ||
    q.includes('popup') ||
    q.includes('pop-up') ||
    q.includes('maker') ||
    q.includes('sjmade') ||
    q.includes('village market')
  ) {
    return {
      headline: 'The Huddle & Pop-Up Shop — Community Heart of Gradient Canopy',
      overview:
        'Beyond hardware and coffee, Gradient Canopy dedicates two major ground-floor rooms to Mountain View neighbors: The Huddle (an 80-person acoustic timber event hall) and the Pop-Up Shop local makers incubator.',
      stats: [
        { label: 'The Huddle Capacity', value: 'Up to 80 guests (~208 m²)' },
        { label: 'Pop-Up Makers', value: '75+ Bay Area artisans' },
        { label: 'Nonprofit Access', value: 'Free community reservations' },
      ],
      bullets: [
        'The Huddle Real Programs: Free STEM & AI productivity workshops, Family Yoga & Sound Immersion, Contour Drawing & Computational Poetry, and the annual Endless Summer Festival.',
        'Pop-Up Shop Partners: Curated with MOMENT Marketplace (San José Made) and The Village Market, featuring local creators like Light & Flicker, Midnight Cottage Co., and Little Shop of Florals.',
      ],
      action: { label: 'Browse The Huddle Schedule', modal: { type: 'huddle-events' } },
    };
  }

  // 7. History, Doodles, Mountain View, GBikes, Dino
  if (
    q.includes('history') ||
    q.includes('1998') ||
    q.includes('garage') ||
    q.includes('googleplex') ||
    q.includes('mountain view') ||
    q.includes('doodle') ||
    q.includes('gbike') ||
    q.includes('bike') ||
    q.includes('dino') ||
    q.includes('android') ||
    q.includes('gemini')
  ) {
    return {
      headline: 'Google & Mountain View Heritage (1998–2026)',
      overview:
        'From a Menlo Park garage in September 1998 to moving into the Mountain View Googleplex in 2004 and opening Gradient Canopy across Shoreline Blvd in 2023, Silicon Valley’s baylands have shaped nearly three decades of computing breakthroughs.',
      stats: [
        { label: 'Founded', value: 'Sept 4, 1998' },
        { label: 'Visitor Experience', value: 'Opened Oct 12, 2023' },
        { label: 'Campus Address', value: '2000 N. Shoreline Blvd' },
      ],
      bullets: [
        'Foundational Milestones: PageRank (1998), Gmail & Googleplex (2004), Maps & Android (2005), Chrome (2008), Transformer paper (2017), AlphaFold Nobel Prize (2024), Willow Quantum Chip (2024–2025), and Multimodal Gemini.',
        'Campus Culture: Four-color GBike cruisers roll freely along Shoreline Blvd and Charleston Rd right beside Charleston Park and the Stevens Creek Trail.',
        'Explore our Virtual History Timeline, 8 playable Google Doodles, Chrome Dino runner, and Android Mascot studio from the Discovery hub!',
      ],
      action: { label: 'Open 1998–2026 History Timeline', modal: { type: 'google-history' } },
    };
  }

  // Default comprehensive guide response
  return {
    headline: 'Welcome to Google Visitor Experience @ Gradient Canopy',
    overview:
      'I’m your offline Gradient Canopy campus guide! You can ask me anything about BIG + Heatherwick Studio’s architecture, the 6 Burning Man Project public art installations, Google Store hardware, Café @ Mountain View, The Huddle, Pop-Up Shop makers, or Mountain View’s 1998–2026 history.',
    stats: [
      { label: 'Campus Site', value: '18 acres · 4 vegetated acres' },
      { label: 'Solar Canopy', value: '~4 MW · 64 smile skylights' },
      { label: 'Public Admission', value: 'Free · Open daily' },
    ],
    bullets: [
      'Try asking: "How does the dragonscale solar roof work?" or "Tell me about Halo and The Orb."',
      'Walk seamlessly from the outdoor art plaza through wide glass portals into Google Store, Pop-Up Shop, Café @ Mountain View, and The Huddle.',
      'Toggle Architectural Discovery Mode in the HUD to reveal glowing sustainability beacons across the campus!',
    ],
    action: { label: 'Teleport to Main Plaza', teleport: 'plaza' },
  };
}

export const GeminiLiveModal: React.FC<GeminiLiveModalProps> = ({ world, onClose }) => {
  const openModal = useWorldStore((s) => s.openModal);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      block: {
        headline: 'Hi! Ask me anything about Gradient Canopy.',
        overview:
          'This simulated offline Gemini Live demonstration runs 100% locally in your browser with verified knowledge of Gradient Canopy’s architecture, public art plaza, Google Store devices, Café @ Mountain View, and Mountain View heritage.',
        bullets: [
          'Tap any suggested topic chip below or type your own question.',
          'Every answer includes quick actions to teleport around the 3D campus or inspect exhibits.',
        ],
      },
    },
  ]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, thinking]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const submitPrompt = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || thinking) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);
    world?.playUiChime('click');

    const reply = buildOfflineGeminiReply(trimmed);
    timerRef.current = window.setTimeout(() => {
      setThinking(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          block: reply,
        },
      ]);
      world?.playUiChime('discover');
    }, 520);
  };

  const handleAction = (action: NonNullable<GeminiReplyBlock['action']>) => {
    if (action.teleport) {
      world?.teleportToLocation(action.teleport, false);
      onClose();
    } else if (action.modal) {
      openModal(action.modal.type, action.modal.payloadId);
    }
  };

  return (
    <div className="flex h-[min(88vh,740px)] w-[min(96vw,960px)] flex-col overflow-hidden rounded-3xl border border-indigo-400/25 bg-[#0c101c]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#121933] via-[#13152c] to-[#1a132c] px-6 py-4">
        <div className="flex items-center gap-3.5">
          {/* Animated Gemini Live Aura Icon */}
          <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-500 shadow-lg shadow-indigo-500/30">
            <Sparkles className={`h-5 w-5 text-white ${thinking ? 'animate-spin' : ''}`} />
            {thinking && (
              <span className="absolute -inset-1 animate-ping rounded-2xl border border-blue-400/50" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="bg-gradient-to-r from-blue-300 via-indigo-200 to-purple-300 bg-clip-text font-display text-lg font-bold text-transparent">
                Gemini Live — Gradient Canopy Guide
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/35 bg-purple-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-purple-200">
                <Sparkles className="h-3 w-3" />
                Virtual Discovery Experience
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                <WifiOff className="h-3 w-3" />
                Simulated Offline Demo
              </span>
            </div>
            <p className="text-xs text-slate-400">
              100% client-side campus knowledge engine · Zero API keys required
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20"
          aria-label="Close Gemini Live Demo"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Chat Conversation Feed */}
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[80%] rounded-2xl rounded-br-md bg-[#4285F4] px-4 py-2.5 text-sm font-medium text-white shadow">
                  {msg.text}
                </div>
              </div>
            );
          }

          const b = msg.block;
          if (!b) return null;
          return (
            <div key={msg.id} className="flex items-start gap-3">
              <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/30 to-purple-500/30 text-blue-300 ring-1 ring-blue-400/30">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="max-w-[88%] flex-1 space-y-3 rounded-2xl rounded-tl-md border border-white/10 bg-white/[0.04] p-4">
                <h3 className="font-display text-base font-bold text-white">{b.headline}</h3>
                <p className="text-xs leading-relaxed text-slate-200">{b.overview}</p>

                {b.stats && b.stats.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {b.stats.map((st) => (
                      <div
                        key={st.label}
                        className="rounded-xl border border-indigo-400/20 bg-indigo-500/10 px-3 py-2"
                      >
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                          {st.label}
                        </div>
                        <div className="mt-0.5 text-xs font-bold text-white">{st.value}</div>
                      </div>
                    ))}
                  </div>
                )}

                <ul className="space-y-1.5">
                  {b.bullets.map((line, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-slate-300">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                {b.action && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => handleAction(b.action!)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400/40 bg-blue-500/20 px-3.5 py-1.5 text-xs font-semibold text-blue-200 transition hover:bg-blue-500/30"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      {b.action.label}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {thinking && (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
              <Sparkles className="h-4 w-4 animate-pulse" />
            </div>
            <div className="flex items-center gap-1.5 rounded-2xl border border-indigo-400/20 bg-indigo-500/10 px-4 py-2.5 text-xs text-indigo-200">
              <span>Synthesizing Gradient Canopy brief</span>
              <span className="inline-flex gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-400" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:120ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-purple-400 [animation-delay:240ms]" />
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Suggested Prompt Chips + Freeform Input */}
      <div className="border-t border-white/10 bg-black/30 p-4">
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {SUGGESTED_PROMPTS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => submitPrompt(chip)}
              className="shrink-0 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3 py-1.5 text-[11px] font-medium text-indigo-200 transition hover:border-indigo-300/60 hover:bg-indigo-500/25"
            >
              {chip}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPrompt(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              // Strictly prevent WASD / E / H / Space from reaching 3D world controls while typing
              e.stopPropagation();
            }}
            onKeyUp={(e) => e.stopPropagation()}
            placeholder="Ask about Gradient Canopy, Halo, The Orb, Pixel devices, Café @ MV, or Mountain View..."
            className="flex-1 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm text-white placeholder-slate-400 outline-none transition focus:border-blue-400/70 focus:bg-white/[0.09]"
          />
          <button
            type="submit"
            disabled={!input.trim() || thinking}
            className="flex h-11 items-center gap-1.5 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:brightness-110 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
};
