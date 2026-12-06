import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Gamepad2, RotateCcw, Sparkles, Trophy, Volume2, VolumeX, X } from 'lucide-react';

interface ChromeDinoModalProps {
  onClose: () => void;
}

interface Obstacle {
  kind: 'cactus-sm' | 'cactus-lg' | 'cactus-cluster' | 'ptero';
  x: number;
  y: number;
  w: number;
  h: number;
  wingPhase: number;
}

interface Cloud {
  x: number;
  y: number;
  w: number;
  speed: number;
}

const CANVAS_W = 800;
const CANVAS_H = 260;
const GROUND_Y = 216;
const GRAVITY = 2150;
const JUMP_VELOCITY = -720;
const FAST_FALL_GRAVITY = 4200;
const HI_STORAGE_KEY = 'gve_chrome_dino_hi';

let dinoAudioCtx: AudioContext | null = null;
function playDinoBeep(kind: 'jump' | 'score' | 'hit', muted: boolean): void {
  if (muted) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!dinoAudioCtx) dinoAudioCtx = new AudioCtx();
    if (dinoAudioCtx.state === 'suspended') void dinoAudioCtx.resume();
    const now = dinoAudioCtx.currentTime;

    const beep = (freq: number, startOffset: number, dur: number, vol = 0.08) => {
      if (!dinoAudioCtx) return;
      const osc = dinoAudioCtx.createOscillator();
      const gain = dinoAudioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(vol, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(dinoAudioCtx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.01);
    };

    if (kind === 'jump') {
      beep(520, 0, 0.07, 0.06);
      beep(740, 0.04, 0.06, 0.05);
    } else if (kind === 'score') {
      beep(784, 0, 0.075, 0.07);
      beep(1046.5, 0.085, 0.14, 0.07);
    } else {
      beep(185, 0, 0.12, 0.09);
      beep(120, 0.1, 0.18, 0.09);
    }
  } catch {
    // Ignore audio context restriction
  }
}

function drawPixelTRex(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ducking: boolean,
  legFrame: number,
  dead: boolean,
  fg: string,
  bg: string,
): void {
  ctx.fillStyle = fg;
  if (ducking) {
    // Low stretched ducking T-Rex (58×28)
    ctx.fillRect(x, y + 8, 12, 8); // tail
    ctx.fillRect(x + 10, y + 4, 28, 16); // torso
    ctx.fillRect(x + 34, y, 22, 13); // snout/head
    ctx.fillRect(x + 40, y + 13, 12, 3); // jaw
    // Eye
    ctx.fillStyle = bg;
    ctx.fillRect(x + 41, y + 3, 4, 4);
    // Alternating running legs
    ctx.fillStyle = fg;
    if (legFrame === 0) {
      ctx.fillRect(x + 15, y + 20, 6, 8);
      ctx.fillRect(x + 28, y + 20, 6, 4);
    } else {
      ctx.fillRect(x + 15, y + 20, 6, 4);
      ctx.fillRect(x + 28, y + 20, 6, 8);
    }
    return;
  }

  // Upright iconic T-Rex (42×46)
  // Head
  ctx.fillRect(x + 18, y, 22, 15);
  ctx.fillRect(x + 20, y - 2, 18, 2);
  ctx.fillRect(x + 28, y + 15, 11, 3); // lower jaw
  // Neck & torso
  ctx.fillRect(x + 12, y + 14, 15, 16);
  ctx.fillRect(x + 6, y + 19, 18, 15);
  // Tail
  ctx.fillRect(x, y + 20, 7, 10);
  ctx.fillRect(x - 3, y + 17, 4, 7);
  // Tiny arm
  ctx.fillRect(x + 26, y + 22, 6, 3);
  ctx.fillRect(x + 30, y + 22, 2, 6);

  // Eye (wide-eyed when dead)
  ctx.fillStyle = bg;
  if (dead) {
    ctx.fillRect(x + 23, y + 3, 6, 6);
    ctx.fillStyle = fg;
    ctx.fillRect(x + 25, y + 5, 2, 2);
  } else {
    ctx.fillRect(x + 24, y + 4, 4, 4);
  }

  // Legs
  ctx.fillStyle = fg;
  if (dead) {
    ctx.fillRect(x + 10, y + 34, 5, 12);
    ctx.fillRect(x + 19, y + 34, 5, 12);
  } else if (legFrame === 0) {
    ctx.fillRect(x + 10, y + 34, 5, 12);
    ctx.fillRect(x + 10, y + 44, 8, 2);
    ctx.fillRect(x + 19, y + 34, 5, 6);
  } else {
    ctx.fillRect(x + 10, y + 34, 5, 6);
    ctx.fillRect(x + 19, y + 34, 5, 12);
    ctx.fillRect(x + 19, y + 44, 8, 2);
  }
}

function drawCactus(ctx: CanvasRenderingContext2D, ob: Obstacle, fg: string): void {
  ctx.fillStyle = fg;
  const drawSingle = (cx: number, bottomY: number, h: number, w: number) => {
    const trunkW = Math.max(8, Math.round(w * 0.42));
    const trunkX = cx + Math.round((w - trunkW) / 2);
    ctx.fillRect(trunkX, bottomY - h, trunkW, h);
    ctx.fillRect(trunkX + 2, bottomY - h - 2, trunkW - 4, 2);
    // Left arm
    ctx.fillRect(cx, bottomY - h * 0.66, trunkX - cx + 2, 5);
    ctx.fillRect(cx, bottomY - h * 0.84, 5, h * 0.22);
    // Right arm
    ctx.fillRect(trunkX + trunkW - 2, bottomY - h * 0.52, w - (trunkX - cx + trunkW) + 2, 5);
    ctx.fillRect(cx + w - 5, bottomY - h * 0.72, 5, h * 0.24);
  };

  if (ob.kind === 'cactus-cluster') {
    drawSingle(ob.x, ob.y + ob.h, ob.h * 0.84, 20);
    drawSingle(ob.x + 18, ob.y + ob.h, ob.h, 24);
    drawSingle(ob.x + 38, ob.y + ob.h, ob.h * 0.76, 18);
  } else {
    drawSingle(ob.x, ob.y + ob.h, ob.h, ob.w);
  }
}

function drawPterodactyl(ctx: CanvasRenderingContext2D, ob: Obstacle, fg: string): void {
  ctx.fillStyle = fg;
  const { x, y } = ob;
  const flapUp = Math.floor(ob.wingPhase) % 2 === 0;
  // Beak & crest
  ctx.fillRect(x, y + 12, 12, 4);
  ctx.fillRect(x + 6, y + 8, 12, 6);
  ctx.fillRect(x + 14, y + 5, 6, 4);
  // Body & tail
  ctx.fillRect(x + 16, y + 11, 18, 8);
  ctx.fillRect(x + 34, y + 13, 8, 4);
  // Flapping wings
  if (flapUp) {
    ctx.fillRect(x + 18, y - 4, 8, 15);
    ctx.fillRect(x + 22, y - 8, 5, 6);
  } else {
    ctx.fillRect(x + 18, y + 18, 9, 14);
    ctx.fillRect(x + 22, y + 29, 5, 5);
  }
}

export const ChromeDinoModal: React.FC<ChromeDinoModalProps> = ({ onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(HI_STORAGE_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  });
  const [muted, setMuted] = useState(false);
  const [isNight, setIsNight] = useState(false);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const highScoreRef = useRef(highScore);
  highScoreRef.current = highScore;

  // Mutable 60fps simulation state
  const gameRef = useRef({
    status: 'ready' as 'ready' | 'playing' | 'gameover',
    dinoY: GROUND_Y - 46,
    dinoVy: 0,
    ducking: false,
    speed: 370,
    distance: 0,
    lastMilestone: 0,
    flashTimer: 0,
    legTimer: 0,
    legFrame: 0,
    groundOffset: 0,
    spawnTimer: 1.0,
    obstacles: [] as Obstacle[],
    clouds: [
      { x: 180, y: 58, w: 48, speed: 34 },
      { x: 460, y: 38, w: 62, speed: 26 },
      { x: 690, y: 72, w: 42, speed: 38 },
    ] as Cloud[],
    nightMix: 0,
  });

  const resetAndStart = useCallback(() => {
    const g = gameRef.current;
    g.status = 'playing';
    g.dinoY = GROUND_Y - 46;
    g.dinoVy = 0;
    g.ducking = false;
    g.speed = 375;
    g.distance = 0;
    g.lastMilestone = 0;
    g.flashTimer = 0;
    g.spawnTimer = 0.85;
    g.obstacles = [];
    g.nightMix = 0;
    setScore(0);
    setIsNight(false);
    setStatus('playing');
  }, []);

  const triggerJump = useCallback(() => {
    const g = gameRef.current;
    if (g.status === 'ready' || g.status === 'gameover') {
      resetAndStart();
      g.dinoVy = JUMP_VELOCITY;
      playDinoBeep('jump', mutedRef.current);
      return;
    }
    const groundedY = g.ducking ? GROUND_Y - 28 : GROUND_Y - 46;
    if (g.dinoY >= groundedY - 2) {
      g.dinoVy = JUMP_VELOCITY;
      g.ducking = false;
      playDinoBeep('jump', mutedRef.current);
    }
  }, [resetAndStart]);

  // Keyboard controls (stop propagation so 3D camera never moves)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'KeyW' ||
        e.code === 'ArrowDown' ||
        e.code === 'KeyS'
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        triggerJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        gameRef.current.ducking = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.stopPropagation();
        gameRef.current.ducking = false;
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
  }, [triggerJump]);

  // Main 60fps Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const g = gameRef.current;

      // Update simulation
      if (g.status === 'playing') {
        g.speed = Math.min(820, g.speed + dt * 13.5);
        g.distance += g.speed * dt * 0.036;
        const pts = Math.floor(g.distance);

        if (pts !== score) {
          setScore(pts);
        }

        const milestone = Math.floor(pts / 100);
        if (milestone > g.lastMilestone && pts > 0) {
          g.lastMilestone = milestone;
          g.flashTimer = 0.7;
          playDinoBeep('score', mutedRef.current);
        }
        if (g.flashTimer > 0) g.flashTimer = Math.max(0, g.flashTimer - dt);

        // Automatic day/night cycle every 700 pts (stays night for 260 pts)
        const cyclePos = pts % 700;
        const targetNight = pts >= 450 && cyclePos >= 450 ? 1 : 0;
        g.nightMix += (targetNight - g.nightMix) * Math.min(1, dt * 3.5);
        setIsNight(g.nightMix > 0.5);

        // Dino physics
        const dinoH = g.ducking && g.dinoY >= GROUND_Y - 50 ? 28 : 46;
        const groundTop = GROUND_Y - dinoH;
        const grav = g.ducking && g.dinoY < groundTop ? FAST_FALL_GRAVITY : GRAVITY;
        g.dinoVy += grav * dt;
        g.dinoY += g.dinoVy * dt;
        if (g.dinoY >= groundTop) {
          g.dinoY = groundTop;
          g.dinoVy = 0;
        }

        // Leg animation
        g.legTimer += dt * (g.speed / 350);
        if (g.legTimer > 0.095) {
          g.legTimer = 0;
          g.legFrame = g.legFrame === 0 ? 1 : 0;
        }

        g.groundOffset = (g.groundOffset + g.speed * dt) % 48;

        // Clouds
        for (const c of g.clouds) {
          c.x -= c.speed * dt;
          if (c.x + c.w < -10) {
            c.x = CANVAS_W + 30 + Math.random() * 140;
            c.y = 32 + Math.random() * 68;
          }
        }

        // Spawn obstacles
        g.spawnTimer -= dt;
        if (g.spawnTimer <= 0) {
          const allowPtero = pts > 200;
          const r = Math.random();
          let ob: Obstacle;
          if (allowPtero && r > 0.72) {
            const altitudes = [GROUND_Y - 34, GROUND_Y - 54, GROUND_Y - 82];
            const py = altitudes[Math.floor(Math.random() * altitudes.length)];
            ob = { kind: 'ptero', x: CANVAS_W + 20, y: py, w: 42, h: 26, wingPhase: 0 };
          } else if (r > 0.45) {
            ob = { kind: 'cactus-cluster', x: CANVAS_W + 20, y: GROUND_Y - 46, w: 56, h: 46, wingPhase: 0 };
          } else if (r > 0.2) {
            ob = { kind: 'cactus-lg', x: CANVAS_W + 20, y: GROUND_Y - 50, w: 26, h: 50, wingPhase: 0 };
          } else {
            ob = { kind: 'cactus-sm', x: CANVAS_W + 20, y: GROUND_Y - 34, w: 20, h: 34, wingPhase: 0 };
          }
          g.obstacles.push(ob);
          const minGap = Math.max(0.62, 1.38 - (g.speed - 370) / 900);
          g.spawnTimer = minGap + Math.random() * 0.72;
        }

        // Move & collide obstacles
        const dinoX = 68;
        const isDuckBox = g.ducking && g.dinoY >= GROUND_Y - 34;
        const dBox = {
          x: dinoX + 8,
          y: g.dinoY + 6,
          w: (isDuckBox ? 52 : 34) - 12,
          h: (isDuckBox ? 26 : 44) - 10,
        };

        for (let i = g.obstacles.length - 1; i >= 0; i--) {
          const ob = g.obstacles[i];
          ob.x -= (ob.kind === 'ptero' ? g.speed * 1.12 : g.speed) * dt;
          if (ob.kind === 'ptero') ob.wingPhase += dt * 7.5;

          // Forgiving pixel-accurate AABB
          if (
            dBox.x < ob.x + ob.w - 6 &&
            dBox.x + dBox.w > ob.x + 6 &&
            dBox.y < ob.y + ob.h - 5 &&
            dBox.y + dBox.h > ob.y + 5
          ) {
            g.status = 'gameover';
            setStatus('gameover');
            playDinoBeep('hit', mutedRef.current);
            if (pts > highScoreRef.current) {
              setHighScore(pts);
              highScoreRef.current = pts;
              try {
                localStorage.setItem(HI_STORAGE_KEY, String(pts));
              } catch {
                // Ignore storage quota
              }
            }
            break;
          }

          if (ob.x + ob.w < -40) {
            g.obstacles.splice(i, 1);
          }
        }
      }

      // Render frame with smooth Day/Night palette interpolation
      const m = g.nightMix;
      const lerpC = (a: number, b: number) => Math.round(a + (b - a) * m);
      const bg = `rgb(${lerpC(247, 17)}, ${lerpC(247, 22)}, ${lerpC(245, 32)})`;
      const fg = `rgb(${lerpC(68, 226)}, ${lerpC(71, 232)}, ${lerpC(74, 240)})`;
      const sub = `rgb(${lerpC(180, 72)}, ${lerpC(184, 86)}, ${lerpC(188, 108)})`;

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Stars & Crescent Moon at night
      if (m > 0.15) {
        ctx.save();
        ctx.globalAlpha = m;
        ctx.fillStyle = '#fde68a';
        const stars = [
          [110, 42],
          [240, 28],
          [370, 56],
          [510, 34],
          [640, 62],
          [730, 38],
        ];
        stars.forEach(([sx, sy]) => {
          ctx.fillRect(sx, sy, 3, 3);
        });
        // Crescent Moon
        ctx.beginPath();
        ctx.arc(680, 54, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(686, 50, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Clouds
      ctx.fillStyle = sub;
      for (const c of g.clouds) {
        ctx.fillRect(c.x, c.y, c.w, 8);
        ctx.fillRect(c.x + 8, c.y - 6, c.w - 16, 6);
      }

      // Horizon ground line & scrolling desert pebbles
      ctx.fillStyle = fg;
      ctx.fillRect(0, GROUND_Y, CANVAS_W, 2);
      for (let gx = -g.groundOffset; gx < CANVAS_W; gx += 48) {
        ctx.fillRect(gx, GROUND_Y + 6, 10, 2);
        ctx.fillRect(gx + 22, GROUND_Y + 11, 5, 2);
        ctx.fillRect(gx + 34, GROUND_Y + 5, 3, 2);
      }

      // Obstacles
      for (const ob of g.obstacles) {
        if (ob.kind === 'ptero') drawPterodactyl(ctx, ob, fg);
        else drawCactus(ctx, ob, fg);
      }

      // T-Rex
      const showDuck = g.ducking && g.dinoY >= GROUND_Y - 34;
      drawPixelTRex(
        ctx,
        68,
        g.dinoY,
        showDuck,
        g.status === 'ready' ? 0 : g.legFrame,
        g.status === 'gameover',
        fg,
        bg,
      );

      // Scoreboard HUD on canvas
      const curPts = Math.floor(g.distance);
      const flashHide = g.flashTimer > 0 && Math.floor(g.flashTimer * 12) % 2 === 0;
      ctx.font = 'bold 18px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = sub;
      ctx.fillText(`HI ${String(highScoreRef.current).padStart(5, '0')}`, CANVAS_W - 104, 34);
      if (!flashHide) {
        ctx.fillStyle = fg;
        ctx.fillText(String(curPts).padStart(5, '0'), CANVAS_W - 24, 34);
      }

      // Ready / Game Over overlays
      if (g.status === 'ready') {
        ctx.textAlign = 'center';
        ctx.fillStyle = fg;
        ctx.font = 'bold 18px ui-monospace, monospace';
        ctx.fillText('PRESS SPACE / UP OR CLICK TO RUN', CANVAS_W / 2, 118);
      } else if (g.status === 'gameover') {
        ctx.textAlign = 'center';
        ctx.fillStyle = fg;
        ctx.font = 'bold 24px ui-monospace, monospace';
        ctx.fillText('G A M E   O V E R', CANVAS_W / 2, 108);
        ctx.font = '600 14px ui-monospace, monospace';
        ctx.fillStyle = sub;
        ctx.fillText('PRESS SPACE OR CLICK TO RESTART', CANVAS_W / 2, 134);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex w-[min(96vw,880px)] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#12161f]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-6 py-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/35">
            <Gamepad2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-white">
                Chrome Dinosaur Runner
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/35 bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-purple-200">
                <Sparkles className="h-3 w-3" />
                Virtual Discovery Experience
              </span>
              {isNight && (
                <span className="rounded-full bg-indigo-500/25 px-2 py-0.5 text-[10px] font-semibold text-indigo-200">
                  Night Cycle Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Honoring Googleplex’s famous T-Rex fossil Stan & Chrome’s offline legend · 60fps Canvas
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20"
            title={muted ? 'Unmute retro beeps' : 'Mute retro beeps'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20"
            aria-label="Close Chrome Dino Game"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Playable Canvas Container */}
      <div className="p-6">
        <div
          onPointerDown={triggerJump}
          className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#f7f7f5] shadow-inner cursor-pointer select-none"
        >
          <canvas
            ref={canvasRef}
            className="block w-full h-auto"
            style={{ aspectRatio: `${CANVAS_W} / ${CANVAS_H}` }}
          />
        </div>

        {/* Controls & High Score Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <span className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[11px]">
              SPACE / ↑ / TAP
            </span>
            <span>Jump</span>
            <span className="ml-2 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[11px]">
              ↓ / S
            </span>
            <span>Duck & Fast-Fall</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200">
              <Trophy className="h-3.5 w-3.5" />
              Best: {String(highScore).padStart(5, '0')}
            </div>

            {status !== 'ready' && (
              <button
                type="button"
                onClick={resetAndStart}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4285F4] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restart
              </button>
            )}
          </div>
        </div>

        {/* Touch friendly mobile jump/duck buttons */}
        <div className="mt-4 flex gap-2 sm:hidden">
          <button
            type="button"
            onPointerDown={triggerJump}
            className="flex-1 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950"
          >
            JUMP
          </button>
          <button
            type="button"
            onPointerDown={() => {
              gameRef.current.ducking = true;
            }}
            onPointerUp={() => {
              gameRef.current.ducking = false;
            }}
            onPointerLeave={() => {
              gameRef.current.ducking = false;
            }}
            className="flex-1 rounded-xl bg-white/10 py-3 text-sm font-bold text-white"
          >
            DUCK
          </button>
        </div>
      </div>
    </div>
  );
};
