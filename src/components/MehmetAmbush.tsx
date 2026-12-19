import { useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { FIGHTER_MAP, STAGE_MAP } from '../game/roster';
import { preloadFighterSprites } from '../game/spriteLoader';
import { FighterId } from '../game/types';

const VIEW_W = 1280;
const VIEW_H = 720;
const TOTAL_DURATION = 4.1;

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

interface MehmetAmbushProps {
  playerId: FighterId;
  scanlines: boolean;
  onComplete: () => void;
}

export function MehmetAmbush({ playerId, scanlines, onComplete }: MehmetAmbushProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [stagePhase, setStagePhase] = useState<'warning' | 'emerge' | 'shout'>('warning');
  const mehmet = FIGHTER_MAP.mehmet;
  const player = FIGHTER_MAP[playerId];
  const stage = STAGE_MAP.kasetci;

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const bgImg = new Image();
    bgImg.src = stage.image;
    const mSet = preloadFighterSprites(mehmet);
    const pSet = preloadFighterSprites(player);

    audio.playBossAmbush();

    const smoke: SmokePuff[] = [];
    const spawnDoorBurst = () => {
      for (let i = 0; i < 34; i++) {
        const ang = -Math.PI * Math.random();
        const spd = 90 + Math.random() * 280;
        smoke.push({
          x: 825 + (Math.random() - 0.5) * 90,
          y: 540 + (Math.random() - 0.5) * 60,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd * 0.7 - 20,
          r: 22 + Math.random() * 34,
          life: 0.9 + Math.random() * 0.7,
          maxLife: 1.4,
        });
      }
    };

    let burstSpawned = false;
    let shoutPlayed = false;
    let elapsed = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (elapsed >= 0.48 && !burstSpawned) {
        burstSpawned = true;
        spawnDoorBurst();
        setStagePhase('emerge');
      }
      if (elapsed >= 1.62 && !shoutPlayed) {
        shoutPlayed = true;
        audio.playSuperFlash();
        setStagePhase('shout');
      }
      if (elapsed >= TOTAL_DURATION) {
        finish();
        return;
      }

      for (let i = smoke.length - 1; i >= 0; i--) {
        const s = smoke[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.96;
        s.vy -= 18 * dt;
        s.r += 16 * dt;
        s.life -= dt;
        if (s.life <= 0) smoke.splice(i, 1);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.clearRect(0, 0, VIEW_W, VIEW_H);

        // Camera zoom + fierce rumble on door burst & shout impact
        let shakeMag = 0;
        if (elapsed < 0.7) shakeMag = 11 * (1 - elapsed / 0.7);
        else if (elapsed >= 1.62 && elapsed < 2.25) shakeMag = 16 * (1 - (elapsed - 1.62) / 0.63);
        const sx = (Math.random() - 0.5) * shakeMag;
        const sy = (Math.random() - 0.5) * shakeMag;

        const zoomT = Math.min(1, elapsed / 2.2);
        const zoom = 1.0 + zoomT * 0.14;
        ctx.translate(VIEW_W * 0.5 + sx, VIEW_H * 0.56 + sy);
        ctx.scale(zoom, zoom);
        ctx.translate(-VIEW_W * 0.5, -VIEW_H * 0.56);

        // 1. Beşiktaş cassette shop backdrop
        if (bgImg.complete && bgImg.naturalWidth > 0) {
          ctx.drawImage(bgImg, 0, 0, VIEW_W, VIEW_H);
        } else {
          ctx.fillStyle = '#120c10';
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        }

        // Dark dramatic vignette intensifying during shout
        const darkAlpha = elapsed < 1.62 ? 0.34 : 0.6;
        ctx.fillStyle = `rgba(14, 7, 10, ${darkAlpha})`;
        ctx.fillRect(-100, -100, VIEW_W + 200, VIEW_H + 200);

        // 2. Fiery anime/CPS-1 radial speed lines when Mehmet shouts
        if (elapsed >= 1.62) {
          const cx = 820;
          const cy = 410;
          const tShout = elapsed - 1.62;
          ctx.save();
          for (let i = 0; i < 36; i++) {
            const ang = (i / 36) * Math.PI * 2 + elapsed * 1.4;
            const len = 340 + ((i * 73) % 420);
            ctx.strokeStyle = i % 2 === 0 ? 'rgba(245, 166, 35, 0.72)' : 'rgba(239, 68, 68, 0.65)';
            ctx.lineWidth = i % 3 === 0 ? 7 : 3;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * 140, cy + Math.sin(ang) * 140);
            ctx.lineTo(cx + Math.cos(ang) * len * 2.1, cy + Math.sin(ang) * len * 2.1);
            ctx.stroke();
          }

          // Expanding shockwave rings from Mehmet's slap pose
          for (let rIdx = 0; rIdx < 2; rIdx++) {
            const rt = (tShout * 1.45 - rIdx * 0.25);
            if (rt > 0 && rt < 1) {
              ctx.strokeStyle = `rgba(255, 224, 130, ${(1 - rt) * 0.9})`;
              ctx.lineWidth = 10 * (1 - rt) + 2;
              ctx.beginPath();
              ctx.arc(cx - 24, cy + 16, 40 + rt * 520, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        // 3. Player surprised on the left side
        if (pSet.idle.ready) {
          const ph = 248;
          const pw = Math.round((pSet.idle.width / pSet.idle.height) * ph);
          const knockBack = elapsed >= 1.62 ? Math.min(28, (elapsed - 1.62) * 85) : 0;
          ctx.save();
          ctx.translate(290 - knockBack, 646);
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 56, 14, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(pSet.idle.canvas, Math.round(-pw * pSet.idle.anchorX), -ph, pw, ph);
          ctx.imageSmoothingEnabled = true;
          ctx.restore();
        }

        // 4. Mehmet Enişte bursting out of the Beşiktaş cassette shop!
        if (elapsed >= 0.48) {
          const emergeT = Math.min(1, (elapsed - 0.48) / 1.08);
          const ease = 1 - Math.pow(1 - emergeT, 3);
          const mx = 865 - ease * 68;
          const my = 548 + ease * 102;
          const scale = 0.56 + ease * 0.54;
          const shouting = elapsed >= 1.62;

          const walkFrames = [mSet.walkA, mSet.walkB, mSet.walkC, mSet.walkB];
          const frame = shouting
            ? mSet.special.ready
              ? mSet.special
              : mSet.idle
            : walkFrames[Math.floor(elapsed * 10) % 4].ready
              ? walkFrames[Math.floor(elapsed * 10) % 4]
              : mSet.idle;

          if (frame.ready) {
            const mh = Math.round(285 * scale);
            const mw = Math.round((frame.width / frame.height) * mh);

            // Fiery boss aura behind Mehmet during shout
            if (shouting) {
              const aura = ctx.createRadialGradient(mx, my - mh * 0.5, 20, mx, my - mh * 0.5, 220);
              aura.addColorStop(0, 'rgba(255, 224, 130, 0.72)');
              aura.addColorStop(0.45, 'rgba(239, 68, 68, 0.42)');
              aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
              ctx.fillStyle = aura;
              ctx.beginPath();
              ctx.arc(mx, my - mh * 0.5, 220, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.save();
            ctx.translate(Math.round(mx), Math.round(my));
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.beginPath();
            ctx.ellipse(0, 0, 74 * scale, 16 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.scale(-1, 1); // Face LEFT directly toward the player!
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(frame.canvas, Math.round(-mw * frame.anchorX), -mh, mw, mh);
            ctx.imageSmoothingEnabled = true;
            ctx.restore();
          }
        }

        // 5. Door-burst smoke cloud puffs
        for (const s of smoke) {
          const alpha = Math.max(0, s.life / s.maxLife);
          ctx.fillStyle = `rgba(250, 232, 198, ${alpha * 0.62})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Dramatic warning flash strobe
        if (elapsed < 0.25 || (elapsed >= 1.62 && elapsed < 1.82)) {
          ctx.fillStyle = elapsed < 0.25 ? 'rgba(239, 68, 68, 0.38)' : 'rgba(255, 240, 190, 0.52)';
          ctx.fillRect(-100, -100, VIEW_W + 200, VIEW_H + 200);
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [mehmet, player, stage.image]);

  return (
    <div
      onClick={finish}
      className="relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden bg-[#0c0608]"
    >
      <canvas
        ref={canvasRef}
        width={VIEW_W}
        height={VIEW_H}
        className="h-full w-full object-contain"
      />
      {scanlines && (
        <div className="arcade-scanlines pointer-events-none absolute inset-0 z-10 opacity-24" />
      )}
      <div className="arcade-vignette pointer-events-none absolute inset-0 z-10" />

      {/* Phase 1 Warning Banner */}
      {stagePhase === 'warning' && (
        <div className="pointer-events-none absolute inset-x-0 top-14 z-20 flex flex-col items-center px-4 text-center">
          <div className="animate-banner-slam rounded border-y-4 border-[#ef4444] bg-[#16070a]/92 px-10 py-3 shadow-2xl">
            <p className="text-xs font-black tracking-[0.35em] text-[#f5a623] uppercase">
              Dikkat · Kasetçinin Kapısı Açıldı!
            </p>
            <h2 className="font-display arcade-title-shadow mt-1 text-5xl font-black text-[#fff4de] uppercase md:text-6xl">
              Yeni Meydan Okuyan!
            </h2>
          </div>
        </div>
      )}

      {/* Phase 2 Emerging Name Drop */}
      {stagePhase === 'emerge' && (
        <div className="pointer-events-none absolute inset-x-0 top-12 z-20 flex flex-col items-center px-4 text-center">
          <p className="rounded bg-[#ef4444] px-4 py-1 text-xs font-black tracking-[0.28em] text-white uppercase shadow-lg">
            Gizli Rakip Ortaya Çıktı
          </p>
        </div>
      )}

      {/* Phase 3 Fierce "NE YAPIYON LAN?!" Slam & Portrait */}
      {stagePhase === 'shout' && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-10 z-20 flex flex-col items-center px-4 text-center">
            <div className="animate-banner-slam -rotate-2 rounded-xl border-4 border-[#fff4de] bg-gradient-to-b from-[#dc2626] to-[#7f1d1d] px-8 py-4 shadow-[0_10px_0_#1c0707,0_22px_50px_rgba(0,0,0,0.85)] md:px-12">
              <p className="text-xs font-black tracking-[0.3em] text-[#ffe27a] uppercase">
                Gizli Rakip · {mehmet.name}
              </p>
              <h1 className="font-display arcade-title-shadow mt-1 text-5xl leading-none font-black tracking-wide text-[#fff7e6] uppercase md:text-7xl">
                NE YAPIYON LAN?!
              </h1>
            </div>
          </div>

          <div className="pointer-events-none absolute right-6 bottom-12 z-20 hidden overflow-hidden rounded-lg border-4 border-[#f5a623] bg-[#1a0c0e] shadow-2xl md:block">
            <img
              src={mehmet.portrait}
              alt={mehmet.name}
              className={`h-36 w-36 ${mehmet.portraitClass}`}
            />
          </div>
        </>
      )}

      <span className="pointer-events-none absolute bottom-4 left-1/2 z-20 -translate-x-1/2 text-xs font-bold tracking-wider text-[#e7d8c3]/80 uppercase">
        Geçmek için tıkla veya Enter
      </span>
    </div>
  );
}
