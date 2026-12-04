import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Clock,
  Gamepad2,
  Palette,
  RefreshCw,
  Send,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  ANDROID_DESSERTS,
  DOODLES_ARCHIVE,
  GOOGLE_HISTORY_MILESTONES,
} from './catalogData';

export type DiscoveryTab =
  | 'history-timeline'
  | 'doodles-archive'
  | 'chrome-dino'
  | 'gemini-demo'
  | 'android-mascot';

interface DiscoveryModalProps {
  initialTab?: string;
  onClose: () => void;
}

function resolveDiscoveryTab(id?: string): DiscoveryTab {
  if (!id) return 'history-timeline';
  const low = id.toLowerCase();
  if (low.includes('dino') || low.includes('game')) return 'chrome-dino';
  if (low.includes('doodle')) return 'doodles-archive';
  if (low.includes('gemini') || low.includes('ai')) return 'gemini-demo';
  if (low.includes('android') || low.includes('bugdroid') || low.includes('mascot'))
    return 'android-mascot';
  return 'history-timeline';
}

/* ---------------- Playable Chrome Dino Canvas Game ---------------- */
const ChromeDinoGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('gve-dino-hi') || '0');
    } catch {
      return 0;
    }
  });
  const [gameState, setGameState] = useState<'ready' | 'playing' | 'gameover'>('ready');

  const stateRef = useRef({
    status: 'ready' as 'ready' | 'playing' | 'gameover',
    dinoY: 140,
    dinoVy: 0,
    ducking: false,
    speed: 6.2,
    score: 0,
    frame: 0,
    obstacles: [] as Array<{ x: number; w: number; h: number; y: number; kind: 'cactus' | 'bird' }>,
    spawnCooldown: 45,
  });

  const startOrJump = () => {
    const s = stateRef.current;
    if (s.status === 'ready' || s.status === 'gameover') {
      s.status = 'playing';
      s.dinoY = 140;
      s.dinoVy = 0;
      s.ducking = false;
      s.speed = 6.2;
      s.score = 0;
      s.frame = 0;
      s.obstacles = [];
      s.spawnCooldown = 40;
      setScore(0);
      setGameState('playing');
      return;
    }
    if (s.dinoY >= 139.5) {
      s.dinoVy = -11.6;
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        startOrJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        stateRef.current.ducking = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        stateRef.current.ducking = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const GROUND_Y = 176;
    const DINO_X = 62;

    const loop = () => {
      const s = stateRef.current;
      s.frame += 1;

      if (s.status === 'playing') {
        // Physics
        s.dinoVy += s.ducking ? 1.15 : 0.62;
        s.dinoY = Math.min(140, s.dinoY + s.dinoVy);
        if (s.dinoY >= 140) s.dinoVy = 0;

        // Progressive speed ramp
        s.speed = Math.min(13.5, 6.2 + s.score * 0.0045);
        s.score += 0.22;
        if (s.frame % 4 === 0) {
          setScore(Math.floor(s.score));
        }

        // Spawn obstacles
        s.spawnCooldown -= 1;
        if (s.spawnCooldown <= 0) {
          const isBird = s.score > 160 && Math.random() < 0.28;
          if (isBird) {
            const flyHigh = Math.random() < 0.5;
            s.obstacles.push({
              x: canvas.width + 20,
              w: 34,
              h: 22,
              y: flyHigh ? 116 : 142,
              kind: 'bird',
            });
          } else {
            const tall = Math.random() < 0.45;
            const h = tall ? 44 : 30;
            const w = tall ? 22 : 18 + Math.floor(Math.random() * 14);
            s.obstacles.push({
              x: canvas.width + 20,
              w,
              h,
              y: GROUND_Y - h,
              kind: 'cactus',
            });
          }
          s.spawnCooldown = Math.max(36, Math.floor(62 + Math.random() * 44 - s.speed * 2));
        }

        // Move & collide
        const dinoH = s.ducking && s.dinoY >= 138 ? 22 : 36;
        const dinoW = s.ducking && s.dinoY >= 138 ? 36 : 26;
        const dinoTop = GROUND_Y - dinoH - (140 - s.dinoY);

        for (let i = s.obstacles.length - 1; i >= 0; i--) {
          const ob = s.obstacles[i];
          ob.x -= s.speed;
          if (ob.x + ob.w < -10) {
            s.obstacles.splice(i, 1);
            continue;
          }
          // Forgiving hitbox
          const hit =
            DINO_X + 4 < ob.x + ob.w - 4 &&
            DINO_X + dinoW - 4 > ob.x + 4 &&
            dinoTop + 4 < ob.y + ob.h - 4 &&
            dinoTop + dinoH - 4 > ob.y + 4;
          if (hit) {
            s.status = 'gameover';
            const finalScore = Math.floor(s.score);
            setScore(finalScore);
            setGameState('gameover');
            setHighScore((prev) => {
              const next = Math.max(prev, finalScore);
              try {
                localStorage.setItem('gve-dino-hi', String(next));
              } catch {
                // ignore storage errors
              }
              return next;
            });
            break;
          }
        }
      }

      // Render
      ctx.fillStyle = '#f8f9fa';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle clouds
      ctx.fillStyle = '#e8eaed';
      const cloudShift = (s.frame * 0.4) % (canvas.width + 120);
      ctx.fillRect(canvas.width - cloudShift, 34, 48, 12);
      ctx.fillRect(canvas.width - cloudShift + 10, 26, 26, 10);

      // Ground horizon line
      ctx.strokeStyle = '#5f6368';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(canvas.width, GROUND_Y);
      ctx.stroke();

      // Ground pebbles
      ctx.fillStyle = '#bdc1c6';
      for (let i = 0; i < 18; i++) {
        const px = ((i * 58 - s.frame * (s.status === 'playing' ? s.speed : 0)) % canvas.width + canvas.width) % canvas.width;
        ctx.fillRect(px, GROUND_Y + 6 + (i % 3) * 4, 6, 2);
      }

      // Draw Obstacles
      s.obstacles.forEach((ob) => {
        if (ob.kind === 'cactus') {
          ctx.fillStyle = '#34a853';
          ctx.fillRect(ob.x + ob.w * 0.3, ob.y, ob.w * 0.4, ob.h);
          ctx.fillRect(ob.x, ob.y + ob.h * 0.3, ob.w * 0.35, 6);
          ctx.fillRect(ob.x, ob.y + ob.h * 0.15, 5, ob.h * 0.25);
          ctx.fillRect(ob.x + ob.w * 0.65, ob.y + ob.h * 0.4, ob.w * 0.35, 6);
          ctx.fillRect(ob.x + ob.w - 5, ob.y + ob.h * 0.22, 5, ob.h * 0.25);
        } else {
          // Pterodactyl
          ctx.fillStyle = '#ea4335';
          const flap = Math.floor(s.frame / 8) % 2 === 0;
          ctx.fillRect(ob.x + 4, ob.y + 8, 26, 8);
          ctx.fillRect(ob.x, ob.y + 6, 10, 6);
          ctx.fillRect(ob.x + 12, flap ? ob.y : ob.y + 14, 10, 8);
        }
      });

      // Draw T-Rex Dino
      const ducking = s.ducking && s.dinoY >= 138;
      const dinoH = ducking ? 22 : 36;
      const dinoTop = GROUND_Y - dinoH - (140 - s.dinoY);
      ctx.fillStyle = '#3c4043';

      if (ducking) {
        ctx.fillRect(DINO_X, dinoTop + 4, 34, 14);
        ctx.fillRect(DINO_X + 26, dinoTop, 14, 12);
      } else {
        // Head
        ctx.fillRect(DINO_X + 10, dinoTop, 18, 14);
        // Eye
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(DINO_X + 20, dinoTop + 3, 3, 3);
        ctx.fillStyle = '#3c4043';
        // Torso & tail
        ctx.fillRect(DINO_X + 4, dinoTop + 12, 16, 16);
        ctx.fillRect(DINO_X, dinoTop + 16, 6, 8);
        // Legs animated
        const step = s.status === 'playing' && s.dinoY >= 139 ? Math.floor(s.frame / 6) % 2 : 0;
        ctx.fillRect(DINO_X + 6, dinoTop + 28, 4, step === 0 ? 8 : 5);
        ctx.fillRect(DINO_X + 14, dinoTop + 28, 4, step === 1 ? 8 : 5);
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 13, color: '#5f6368' }}>
          Press <strong>Space</strong> / <strong>↑</strong> or click canvas to jump ·{' '}
          <strong>↓</strong> to duck
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: 'monospace', fontSize: 14 }}>
          <span style={{ color: '#5f6368', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Trophy size={14} color="#fbbc04" /> HI {String(highScore).padStart(5, '0')}
          </span>
          <span style={{ fontWeight: 700, color: '#202124' }}>
            {String(score).padStart(5, '0')}
          </span>
        </div>
      </div>

      <div
        style={{
          position: 'relative',
          borderRadius: 16,
          overflow: 'hidden',
          border: '1px solid rgba(15,23,42,0.1)',
          cursor: 'pointer',
        }}
        onClick={startOrJump}
      >
        <canvas
          ref={canvasRef}
          width={760}
          height={210}
          style={{ width: '100%', height: 'auto', display: 'block' }}
        />

        {gameState !== 'playing' && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(248, 249, 250, 0.72)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}
          >
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20 }}>
              {gameState === 'gameover' ? 'GAME OVER' : 'Chrome Dino Runner'}
            </div>
            <button type="button" className="hud-btn primary" onClick={(e) => { e.stopPropagation(); startOrJump(); }}>
              <RefreshCw size={14} />
              {gameState === 'gameover' ? 'Play Again' : 'Start Game'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- Illustrated SVG Mini-Doodles ---------------- */
const DoodleIllustration: React.FC<{ motif: (typeof DOODLES_ARCHIVE)[number]['motif'] }> = ({
  motif,
}) => {
  if (motif === 'burning-man') {
    return (
      <svg viewBox="0 0 220 72" style={{ width: '100%', height: 76 }}>
        <text x="16" y="48" fontSize="34" fontWeight="800" fill="#4285F4" fontFamily="sans-serif">G</text>
        <text x="48" y="48" fontSize="34" fontWeight="800" fill="#EA4335" fontFamily="sans-serif">o</text>
        <circle cx="96" cy="18" r="5" fill="#202124" />
        <line x1="96" y1="23" x2="96" y2="52" stroke="#202124" strokeWidth="3" />
        <line x1="84" y1="30" x2="108" y2="30" stroke="#202124" strokeWidth="3" />
        <line x1="96" y1="52" x2="86" y2="66" stroke="#202124" strokeWidth="3" />
        <line x1="96" y1="52" x2="106" y2="66" stroke="#202124" strokeWidth="3" />
        <text x="86" y="48" fontSize="34" fontWeight="800" fill="#FBBC04" fontFamily="sans-serif">o</text>
        <text x="116" y="48" fontSize="34" fontWeight="800" fill="#4285F4" fontFamily="sans-serif">g</text>
        <text x="144" y="48" fontSize="34" fontWeight="800" fill="#34A853" fontFamily="sans-serif">l</text>
        <text x="160" y="48" fontSize="34" fontWeight="800" fill="#EA4335" fontFamily="sans-serif">e</text>
      </svg>
    );
  }
  if (motif === 'pacman') {
    return (
      <svg viewBox="0 0 220 72" style={{ width: '100%', height: 76 }}>
        <rect x="8" y="10" width="204" height="52" rx="8" fill="none" stroke="#3b82f6" strokeWidth="3" />
        <path d="M 46 36 L 62 24 A 18 18 0 1 0 62 48 Z" fill="#facc15" />
        <circle cx="84" cy="36" r="3.5" fill="#fde68a" />
        <circle cx="104" cy="36" r="3.5" fill="#fde68a" />
        <circle cx="124" cy="36" r="3.5" fill="#fde68a" />
        <rect x="148" y="24" width="22" height="22" rx="10" fill="#ef4444" />
        <circle cx="155" cy="33" r="3" fill="#fff" />
        <circle cx="163" cy="33" r="3" fill="#fff" />
      </svg>
    );
  }
  if (motif === 'earth') {
    return (
      <svg viewBox="0 0 220 72" style={{ width: '100%', height: 76 }}>
        <circle cx="110" cy="36" r="24" fill="#34A853" />
        <path d="M 94 26 Q 112 18 124 30 Q 116 44 98 42 Z" fill="#81c995" />
        <circle cx="52" cy="40" r="10" fill="#fbbc04" />
        <circle cx="168" cy="40" r="10" fill="#4285F4" />
      </svg>
    );
  }
  if (motif === 'guitar') {
    return (
      <svg viewBox="0 0 220 72" style={{ width: '100%', height: 76 }}>
        {[18, 28, 38, 48, 56].map((y, idx) => (
          <line
            key={y}
            x1="14"
            y1={y}
            x2="206"
            y2={y}
            stroke={['#4285F4', '#EA4335', '#FBBC04', '#34A853', '#4285F4'][idx]}
            strokeWidth="2.4"
          />
        ))}
        <circle cx="72" cy="36" r="16" fill="#4285F4" opacity="0.2" />
        <circle cx="148" cy="36" r="16" fill="#EA4335" opacity="0.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 72" style={{ width: '100%', height: 76 }}>
      <path d="M 10 56 Q 60 28 110 42 T 210 48 L 210 70 L 10 70 Z" fill="#4B6342" opacity="0.25" />
      {[46, 86, 134, 174].map((x) => (
        <g key={x} transform={`translate(${x}, 36)`}>
          <circle cx="0" cy="-7" r="7" fill="#F28C18" />
          <circle cx="7" cy="0" r="7" fill="#FBBC04" />
          <circle cx="0" cy="7" r="7" fill="#F28C18" />
          <circle cx="-7" cy="0" r="7" fill="#FBBC04" />
          <circle cx="0" cy="0" r="4" fill="#3c4043" />
        </g>
      ))}
    </svg>
  );
};

/* ---------------- Gemini Simulated Multimodal Demo ---------------- */
const GEMINI_PROMPTS: Array<{ label: string; prompt: string; response: string }> = [
  {
    label: 'Explain the Dragonscale Roof',
    prompt: 'How does Gradient Canopy’s dragonscale solar roof work?',
    response:
      'Gradient Canopy’s roof uses ~50,000 interlocking SunStyle prismatic glass BIPV shingles arranged in undulating catenary bays. The textured silver-gray glass traps low-angle sunlight (supplying ~40% of annual electricity) while diffusing glare for nearby Moffett Field pilots, and 64 smile-shaped clerestories bathe the interior in soft indirect daylight.',
  },
  {
    label: 'Plan a 30-Min Visit',
    prompt: 'Plan a 30-minute highlight tour of the Google Visitor Experience.',
    response:
      '1) Start at The Orb & Halo on the Outdoor Plaza (8 min). 2) Grab The Engineer spiced latte at Café @ Mountain View and see John Patrick Thomas’s mural (8 min). 3) Browse local Bay Area makers in the Pop-Up Shop and peek inside The Huddle (6 min). 4) Finish hands-on with Pixel 9 Pro & Nest inside the Google Store (8 min).',
  },
  {
    label: 'Art & Physics Connection',
    prompt: 'What is the science behind Quantum Meditation II and Rockspinner?',
    response:
      'Julian Voss-Andreae’s Quantum Meditation II slices a meditating figure into ~40 parallel mirror-steel planes so it vanishes head-on—illustrating wave-particle duality. Nearby, Zachary Coffin’s Rockspinner balances a multi-ton Sierra granite boulder on a precision low-friction steel ball-bearing pivot so a fingertip can spin it.',
  },
];

const GeminiDemoPanel: React.FC = () => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'model'; text: string }>>([
    {
      role: 'model',
      text: 'Hi! I’m a simulated Gemini guide for the Google Visitor Experience at Gradient Canopy. Tap a prompt chip below or ask about the architecture, public art, or Pixel hardware!',
    },
  ]);
  const [streaming, setStreaming] = useState(false);

  const sendPrompt = (promptText: string, cannedResponse?: string) => {
    if (!promptText.trim() || streaming) return;
    const reply =
      cannedResponse ??
      `Great question about "${promptText.trim()}"! At Gradient Canopy in Mountain View, BIG & Heatherwick Studio paired all-electric geothermal engineering with 4+ acres of California oak pollinator gardens, 6 Burning Man Project sculptures, Café @ Mountain View, and Google’s first West Coast Google Store.`;

    setMessages((prev) => [...prev, { role: 'user', text: promptText.trim() }, { role: 'model', text: '' }]);
    setInput('');
    setStreaming(true);

    const words = reply.split(' ');
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      const chunk = words.slice(0, idx).join(' ');
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { role: 'model', text: chunk };
        return copy;
      });
      if (idx >= words.length) {
        window.clearInterval(timer);
        setStreaming(false);
      }
    }, 35);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {GEMINI_PROMPTS.map((item) => (
          <button
            key={item.label}
            type="button"
            className="tab-chip"
            onClick={() => sendPrompt(item.prompt, item.response)}
          >
            <Sparkles size={12} style={{ marginRight: 5, verticalAlign: '-2px', color: '#4285F4' }} />
            {item.label}
          </button>
        ))}
      </div>

      <div
        style={{
          height: 230,
          overflowY: 'auto',
          borderRadius: 16,
          background: '#f8f9fa',
          border: '1px solid rgba(15,23,42,0.08)',
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '84%',
              padding: '10px 14px',
              borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
              background: m.role === 'user' ? '#1a73e8' : '#ffffff',
              color: m.role === 'user' ? '#ffffff' : '#202124',
              border: m.role === 'user' ? 'none' : '1px solid rgba(15,23,42,0.08)',
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            {m.text || '...'}
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        style={{ display: 'flex', gap: 8 }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Gemini about Gradient Canopy, art, or sustainability..."
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: 999,
            border: '1px solid rgba(15,23,42,0.14)',
            fontSize: 13,
            outline: 'none',
          }}
        />
        <button type="submit" className="hud-btn primary" disabled={streaming}>
          <Send size={14} /> Ask
        </button>
      </form>
    </div>
  );
};

/* ---------------- Android Bugdroid Customizer ---------------- */
const AndroidCustomizer: React.FC = () => {
  const [bodyColor, setBodyColor] = useState('#3DDC84');
  const [accessory, setAccessory] = useState<'none' | 'glasses' | 'cap' | 'lanyard'>('glasses');
  const [waving, setWaving] = useState(true);

  const colors = [
    { name: 'Android Green', hex: '#3DDC84' },
    { name: 'Google Blue', hex: '#4285F4' },
    { name: 'Poppy Orange', hex: '#F28C18' },
    { name: 'Peony Pink', hex: '#E87EA1' },
    { name: 'Obsidian', hex: '#3C4043' },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 0.9fr) minmax(0, 1.1fr)', gap: 20 }}>
      {/* SVG Bugdroid Stage */}
      <div
        style={{
          borderRadius: 18,
          background: 'radial-gradient(circle at 50% 35%, #f8fafc, #e6f4ea)',
          border: '1px solid rgba(15,23,42,0.08)',
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg viewBox="0 0 200 210" width="180" height="190">
          {/* Antennae */}
          <line x1="72" y1="42" x2="58" y2="18" stroke={bodyColor} strokeWidth="6" strokeLinecap="round" />
          <line x1="128" y1="42" x2="142" y2="18" stroke={bodyColor} strokeWidth="6" strokeLinecap="round" />
          {/* Head dome */}
          <path d="M 54 78 A 46 44 0 0 1 146 78 Z" fill={bodyColor} />
          {/* Eyes */}
          <circle cx="80" cy="58" r="5" fill="#ffffff" />
          <circle cx="120" cy="58" r="5" fill="#ffffff" />
          {/* Glasses */}
          {accessory === 'glasses' && (
            <g stroke="#202124" strokeWidth="3" fill="rgba(66,133,244,0.2)">
              <rect x="66" y="49" width="28" height="18" rx="6" />
              <rect x="106" y="49" width="28" height="18" rx="6" />
              <line x1="94" y1="58" x2="106" y2="58" />
            </g>
          )}
          {/* Cap */}
          {accessory === 'cap' && (
            <g>
              <path d="M 52 44 A 48 26 0 0 1 148 44 Z" fill="#4285F4" />
              <rect x="46" y="40" width="118" height="8" rx="4" fill="#1967d2" />
            </g>
          )}
          {/* Torso */}
          <rect x="54" y="84" width="92" height="72" rx="14" fill={bodyColor} />
          {/* Lanyard */}
          {accessory === 'lanyard' && (
            <g>
              <path d="M 78 84 L 100 120 L 122 84" fill="none" stroke="#4285F4" strokeWidth="4" />
              <rect x="89" y="116" width="22" height="28" rx="4" fill="#ffffff" stroke="#dadce0" />
              <circle cx="100" cy="128" r="4" fill="#EA4335" />
            </g>
          )}
          {/* Left Arm */}
          <rect x="28" y="86" width="18" height="54" rx="9" fill={bodyColor} />
          {/* Right Arm (waving!) */}
          <rect
            x="154"
            y="86"
            width="18"
            height="54"
            rx="9"
            fill={bodyColor}
            transform={waving ? 'rotate(-135 163 94)' : undefined}
          />
          {/* Legs */}
          <rect x="72" y="150" width="18" height="40" rx="9" fill={bodyColor} />
          <rect x="110" y="150" width="18" height="40" rx="9" fill={bodyColor} />
        </svg>

        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          {colors.map((c) => (
            <button
              key={c.name}
              type="button"
              className={`swatch-btn ${bodyColor === c.hex ? 'active' : ''}`}
              style={{ background: c.hex }}
              title={c.name}
              onClick={() => setBodyColor(c.hex)}
            />
          ))}
        </div>

        <div style={{ display: 'flex', gap: 6, marginTop: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          {(['none', 'glasses', 'cap', 'lanyard'] as const).map((acc) => (
            <button
              key={acc}
              type="button"
              className={`tab-chip ${accessory === acc ? 'active' : ''}`}
              style={{ padding: '4px 10px', fontSize: 11.5 }}
              onClick={() => setAccessory(acc)}
            >
              {acc.charAt(0).toUpperCase() + acc.slice(1)}
            </button>
          ))}
          <button
            type="button"
            className={`tab-chip ${waving ? 'active' : ''}`}
            style={{ padding: '4px 10px', fontSize: 11.5 }}
            onClick={() => setWaving((w) => !w)}
          >
            {waving ? 'Waving 👋' : 'Arms Down'}
          </button>
        </div>
      </div>

      {/* Android Dessert Version History */}
      <div>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
          Android Dessert Version History
        </h3>
        <p style={{ fontSize: 12.5, color: '#5f6368', marginBottom: 12 }}>
          From Cupcake (2009) to Baklava (2025) — famous lawn statues right down the road at Googleplex!
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          {ANDROID_DESSERTS.map((d) => (
            <div
              key={d.name}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                borderRadius: 12,
                border: '1px solid rgba(15,23,42,0.07)',
                background: '#ffffff',
              }}
            >
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: `${d.color}30`,
                  color: '#202124',
                  fontSize: 11,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {d.version}
              </span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 12.5 }}>{d.name}</div>
                <div style={{ fontSize: 11, color: '#5f6368' }}>{d.year}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const DiscoveryModal: React.FC<DiscoveryModalProps> = ({ initialTab, onClose }) => {
  const [tab, setTab] = useState<DiscoveryTab>(() => resolveDiscoveryTab(initialTab));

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
                background: '#f3e8fd',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sparkles size={19} color="#7627bb" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
                  Google Discovery Lab
                </span>
                <span className="badge badge-purple">Virtual Discovery Experience</span>
              </div>
              <div style={{ fontSize: 12, color: '#5f6368' }}>
                Interactive digital exhibits curated for this virtual twin (distinct from the physical campus)
              </div>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '12px 22px 6px', borderBottom: '1px solid rgba(15,23,42,0.06)' }}>
          <div className="tab-strip">
            <button
              type="button"
              className={`tab-chip ${tab === 'history-timeline' ? 'active' : ''}`}
              onClick={() => setTab('history-timeline')}
            >
              <Clock size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
              History Timeline
            </button>
            <button
              type="button"
              className={`tab-chip ${tab === 'doodles-archive' ? 'active' : ''}`}
              onClick={() => setTab('doodles-archive')}
            >
              <Palette size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
              Doodles Archive
            </button>
            <button
              type="button"
              className={`tab-chip ${tab === 'chrome-dino' ? 'active' : ''}`}
              onClick={() => setTab('chrome-dino')}
            >
              <Gamepad2 size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
              Chrome Dino Game
            </button>
            <button
              type="button"
              className={`tab-chip ${tab === 'gemini-demo' ? 'active' : ''}`}
              onClick={() => setTab('gemini-demo')}
            >
              <Sparkles size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
              Gemini Demo
            </button>
            <button
              type="button"
              className={`tab-chip ${tab === 'android-mascot' ? 'active' : ''}`}
              onClick={() => setTab('android-mascot')}
            >
              <Bot size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} />
              Android Bugdroid
            </button>
          </div>
        </div>

        <div className="modal-body">
          {tab === 'history-timeline' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 13, color: '#5f6368' }}>
                From a Menlo Park garage in 1998 to the solar-canopied Mountain View campus today.
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {GOOGLE_HISTORY_MILESTONES.map((m) => (
                  <div
                    key={m.year}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '92px 1fr',
                      gap: 14,
                      alignItems: 'center',
                      padding: '12px 16px',
                      borderRadius: 14,
                      border: '1px solid rgba(15,23,42,0.07)',
                      background: '#ffffff',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 800,
                        fontSize: 15,
                        color: m.color,
                      }}
                    >
                      {m.year}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{m.title}</div>
                      <div style={{ fontSize: 12.5, color: '#5f6368', marginTop: 2 }}>{m.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'doodles-archive' && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: 14,
              }}
            >
              {DOODLES_ARCHIVE.map((d) => (
                <div
                  key={d.id}
                  style={{
                    border: '1px solid rgba(15,23,42,0.08)',
                    borderRadius: 16,
                    overflow: 'hidden',
                    background: '#ffffff',
                  }}
                >
                  <div style={{ background: d.bg, padding: '12px 14px' }}>
                    <DoodleIllustration motif={d.motif} />
                  </div>
                  <div style={{ padding: 14 }}>
                    <span className="badge badge-neutral">{d.year}</span>
                    <div style={{ fontWeight: 700, fontSize: 14, marginTop: 6 }}>{d.title}</div>
                    <p style={{ fontSize: 12.5, color: '#5f6368', marginTop: 5, lineHeight: 1.5 }}>
                      {d.story}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'chrome-dino' && <ChromeDinoGame />}
          {tab === 'gemini-demo' && <GeminiDemoPanel />}
          {tab === 'android-mascot' && <AndroidCustomizer />}
        </div>
      </div>
    </div>
  );
};
