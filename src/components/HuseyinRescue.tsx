import { useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { FIGHTER_MAP, STAGE_MAP } from '../game/roster';
import { preloadFighterSprites } from '../game/spriteLoader';
import { FighterId } from '../game/types';

const VIEW_W = 1280;
const VIEW_H = 720;

type RescueAct = 'danger' | 'kick' | 'impact' | 'outro';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

interface HuseyinRescueProps {
  playerId: FighterId;
  scanlines: boolean;
  onComplete: () => void;
}

export function HuseyinRescue({ playerId, scanlines, onComplete }: HuseyinRescueProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const actRef = useRef<RescueAct>('danger');
  const elapsedRef = useRef(0);
  const [act, setAct] = useState<RescueAct>('danger');

  const player = FIGHTER_MAP[playerId];
  const huseyin = FIGHTER_MAP.huseyin;
  const boxcu = FIGHTER_MAP.boxcu;
  const ringStage = STAGE_MAP.ring;

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    audio.playUiConfirm();
    onCompleteRef.current();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') {
        e.preventDefault();
        if (actRef.current === 'outro') {
          finish();
        } else {
          actRef.current = 'outro';
          elapsedRef.current = 0;
          setAct('outro');
          audio.playVictoryFanfare();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const bgImg = new Image();
    bgImg.src = ringStage.image;

    const pSet = preloadFighterSprites(player);
    const hSet = preloadFighterSprites(huseyin);
    const bSet = preloadFighterSprites(boxcu);

    const sparks: Spark[] = [];
    let sfxKick = false;
    let sfxImpact = false;
    let sfxOutro = false;
    let lastTime = performance.now();
    let rafId = 0;

    const spawnBurst = (cx: number, cy: number, count: number) => {
      const palette = ['#fef08a', '#f59e0b', '#fb923c', '#ffffff', '#ef4444'];
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 200 + Math.random() * 580;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 90,
          r: 4 + Math.random() * 9,
          life: 0.4 + Math.random() * 0.45,
          maxLife: 0.85,
          color: palette[i % palette.length],
        });
      }
    };

    const drawSprite = (
      ctx: CanvasRenderingContext2D,
      canvas: HTMLCanvasElement,
      w: number,
      h: number,
      anchorX: number,
      x: number,
      y: number,
      facing: 1 | -1,
      rot = 0,
      alpha = 1,
      heightOverride?: number,
    ) => {
      const dh = heightOverride ?? h;
      const dw = Math.round((w / Math.max(1, h)) * dh);
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      if (rot !== 0) ctx.rotate(rot);
      ctx.scale(facing, 1);
      ctx.globalAlpha = alpha;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(canvas, Math.round(-dw * anchorX), -dh, dw, dh);
      ctx.imageSmoothingEnabled = true;
      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsedRef.current += dt;
      const t = elapsedRef.current;

      // Update sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 860 * dt;
        s.life -= dt;
        if (s.life <= 0) sparks.splice(i, 1);
      }

      // Advance scripted acts
      if (actRef.current === 'danger' && t >= 1.9) {
        actRef.current = 'kick';
        elapsedRef.current = 0;
        setAct('kick');
      } else if (actRef.current === 'kick' && t >= 0.72) {
        actRef.current = 'impact';
        elapsedRef.current = 0;
        setAct('impact');
      } else if (actRef.current === 'impact' && t >= 2.05) {
        actRef.current = 'outro';
        elapsedRef.current = 0;
        setAct('outro');
      } else if (actRef.current === 'outro' && t >= 4.2) {
        finish();
        return;
      }

      const curAct = actRef.current;
      const ct = elapsedRef.current;

      if (curAct === 'kick' && !sfxKick) {
        sfxKick = true;
        audio.playSuperFlash();
      }
      if (curAct === 'impact' && !sfxImpact) {
        sfxImpact = true;
        audio.playHit(true, 12);
        audio.playKO();
        spawnBurst(760, 420, 44);
      }
      if (curAct === 'outro' && !sfxOutro) {
        sfxOutro = true;
        audio.playVictoryFanfare();
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.clearRect(0, 0, VIEW_W, VIEW_H);

        // Screen shake on danger pulse & huge KO kick impact
        let shake = 0;
        if (curAct === 'danger') {
          shake = ct > 1.2 ? 5 : 2;
        } else if (curAct === 'impact' && ct < 0.75) {
          shake = 28 * (1 - ct / 0.75);
        }
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

        if (bgImg.complete && bgImg.naturalWidth > 0) {
          ctx.drawImage(bgImg, -24, -24, VIEW_W + 48, VIEW_H + 48);
        } else {
          ctx.fillStyle = '#1d1012';
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        }

        // Dramatic lighting mood per act
        if (curAct === 'danger') {
          ctx.fillStyle = `rgba(90, 10, 14, ${0.28 + Math.sin(ct * 9) * 0.1})`;
          ctx.fillRect(-30, -30, VIEW_W + 60, VIEW_H + 60);
        } else if (curAct === 'kick') {
          ctx.fillStyle = 'rgba(20, 10, 6, 0.42)';
          ctx.fillRect(-30, -30, VIEW_W + 60, VIEW_H + 60);
          // Golden speed lines rushing across the ring!
          for (let i = 0; i < 24; i++) {
            const ly = ((i * 37) % VIEW_H);
            const lx = ((ct * 2600 + i * 190) % (VIEW_W + 400)) - 200;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.65)' : 'rgba(251, 146, 60, 0.55)';
            ctx.fillRect(lx, ly, 160 + (i % 3) * 70, 3 + (i % 2) * 3);
          }
        } else if (curAct === 'impact') {
          ctx.fillStyle = ct < 0.14 ? 'rgba(255, 250, 220, 0.78)' : 'rgba(18, 8, 10, 0.32)';
          ctx.fillRect(-30, -30, VIEW_W + 60, VIEW_H + 60);
        } else {
          ctx.fillStyle = 'rgba(16, 10, 12, 0.25)';
          ctx.fillRect(-30, -30, VIEW_W + 60, VIEW_H + 60);
        }

        const groundY = 632;

        // Player shadow + crouching/staggered pose on left
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(305, groundY, 54, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        const pPose =
          curAct === 'danger' || curAct === 'kick'
            ? pSet.crouch.ready
              ? pSet.crouch
              : pSet.koHit
            : pSet.idle;
        if (pPose.ready) {
          const pShake = curAct === 'danger' ? Math.sin(ct * 28) * 3 : 0;
          const pHeight = curAct === 'danger' || curAct === 'kick' ? 195 : 244;
          drawSprite(
            ctx,
            pPose.canvas,
            pPose.width,
            pPose.height,
            pPose.anchorX,
            305 + pShake,
            groundY,
            1,
            0,
            1,
            pHeight,
          );
        }

        // Giant 5m Boxer animations across all 4 acts
        if (curAct === 'danger') {
          const windup = Math.min(1, ct / 1.4);
          const bPose = windup > 0.45 && bSet.special.ready ? bSet.special : bSet.idle;
          const bx = 860 - windup * 95;
          ctx.fillStyle = 'rgba(0,0,0,0.56)';
          ctx.beginPath();
          ctx.ellipse(bx, groundY, 155, 28, 0, 0, Math.PI * 2);
          ctx.fill();
          if (bPose.ready) {
            drawSprite(
              ctx,
              bPose.canvas,
              bPose.width,
              bPose.height,
              bPose.anchorX,
              bx,
              groundY,
              -1,
              -windup * 0.06,
              1,
              485,
            );
          }
          // Menacing red charge aura on giant fist
          const aura = ctx.createRadialGradient(bx - 135, 360, 12, bx - 135, 360, 95 + windup * 45);
          aura.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
          aura.addColorStop(0.45, 'rgba(239, 68, 68, 0.65)');
          aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(bx - 135, 360, 140, 0, Math.PI * 2);
          ctx.fill();
        } else if (curAct === 'kick') {
          // Giant boxer still looming mid-punch
          const bx = 765;
          ctx.fillStyle = 'rgba(0,0,0,0.56)';
          ctx.beginPath();
          ctx.ellipse(bx, groundY, 155, 28, 0, 0, Math.PI * 2);
          ctx.fill();
          const bPose = bSet.punch.ready ? bSet.punch : bSet.idle;
          if (bPose.ready) {
            drawSprite(
              ctx,
              bPose.canvas,
              bPose.width,
              bPose.height,
              bPose.anchorX,
              bx,
              groundY,
              -1,
              0,
              1,
              485,
            );
          }

          // HÜSEYİN USTA soaring in from left edge with golden çay-kick!
          const p = Math.min(1, ct / 0.72);
          const ease = 1 - Math.pow(1 - p, 2.2);
          const hx = -180 + ease * 830;
          const hy = 290 + Math.sin(p * Math.PI) * -45 + p * 165;
          const hPose = hSet.kick.ready ? hSet.kick : hSet.special;

          // Afterimages behind Hüseyin Usta
          if (hPose.ready) {
            for (let g = 3; g >= 1; g--) {
              drawSprite(
                ctx,
                hPose.canvas,
                hPose.width,
                hPose.height,
                hPose.anchorX,
                hx - g * 58,
                hy - g * 8,
                1,
                0.08,
                0.24 - g * 0.05,
                272,
              );
            }
            // Fiery golden tea energy trail
            const trail = ctx.createLinearGradient(hx - 240, hy - 120, hx + 60, hy - 120);
            trail.addColorStop(0, 'rgba(245, 158, 11, 0)');
            trail.addColorStop(0.65, 'rgba(251, 146, 60, 0.7)');
            trail.addColorStop(1, 'rgba(254, 240, 138, 0.95)');
            ctx.fillStyle = trail;
            ctx.fillRect(hx - 240, hy - 175, 320, 110);

            drawSprite(
              ctx,
              hPose.canvas,
              hPose.width,
              hPose.height,
              hPose.anchorX,
              hx,
              hy,
              1,
              0.08,
              1,
              278,
            );
          }
        } else if (curAct === 'impact') {
          // Shockwave rings bursting from the giant kick hit!
          const rt = Math.min(1, ct / 0.72);
          if (rt < 1) {
            ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - rt) * 0.95})`;
            ctx.lineWidth = 18 * (1 - rt) + 3;
            ctx.beginPath();
            ctx.arc(755, 420, 45 + rt * 520, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = `rgba(239, 68, 68, ${(1 - rt) * 0.85})`;
            ctx.lineWidth = 12 * (1 - rt) + 2;
            ctx.beginPath();
            ctx.arc(755, 420, 20 + rt * 380, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Hüseyin Usta lands smoothly from kick pose into solid stance
          const landT = Math.min(1, ct / 0.55);
          const hx = 630 - landT * 95;
          const hy = 455 + landT * (groundY - 455);
          const hPose = landT < 0.45 && hSet.kick.ready ? hSet.kick : hSet.idle;
          ctx.fillStyle = 'rgba(0,0,0,0.48)';
          ctx.beginPath();
          ctx.ellipse(hx, groundY, 64, 14, 0, 0, Math.PI * 2);
          ctx.fill();
          if (hPose.ready) {
            drawSprite(
              ctx,
              hPose.canvas,
              hPose.width,
              hPose.height,
              hPose.anchorX,
              hx,
              hy,
              1,
              0,
              1,
              256,
            );
          }

          // 5m Giant Boxer flying back and crashing flat onto the blue ring canvas!
          const fallP = Math.min(1, ct / 1.15);
          const bx = 785 + Math.pow(fallP, 0.72) * 245;
          const arcY = fallP < 0.72 ? groundY - Math.sin((fallP / 0.72) * Math.PI) * 140 : groundY;
          const bPose =
            fallP < 0.35
              ? bSet.koHit.ready
                ? bSet.koHit
                : bSet.idle
              : fallP < 0.78
                ? bSet.koFall.ready
                  ? bSet.koFall
                  : bSet.koDown
                : bSet.koDown.ready
                  ? bSet.koDown
                  : bSet.koFall;

          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.beginPath();
          ctx.ellipse(bx, groundY, 170 + fallP * 40, 26, 0, 0, Math.PI * 2);
          ctx.fill();
          if (bPose.ready) {
            // koDown is head-left / feet-right; keep it massive so the giant KO looks epic!
            const targetH = fallP < 0.78 ? 420 : 185;
            drawSprite(
              ctx,
              bPose.canvas,
              bPose.width,
              bPose.height,
              bPose.anchorX,
              bx,
              arcY,
              1,
              0,
              1,
              targetH,
            );
          }
        } else {
          // OUTRO: Defeated 5m Giant Boxer flat on canvas, Hüseyin Usta victorious beside player
          ctx.fillStyle = 'rgba(0,0,0,0.48)';
          ctx.beginPath();
          ctx.ellipse(545, groundY, 64, 14, 0, 0, Math.PI * 2);
          ctx.fill();
          if (hSet.idle.ready) {
            const bob = Math.sin(ct * 3.4) * 2.5;
            drawSprite(
              ctx,
              hSet.idle.canvas,
              hSet.idle.width,
              hSet.idle.height,
              hSet.idle.anchorX,
              545,
              groundY + bob,
              1,
              0,
              1,
              256,
            );
          }

          ctx.fillStyle = 'rgba(0,0,0,0.52)';
          ctx.beginPath();
          ctx.ellipse(975, groundY, 215, 28, 0, 0, Math.PI * 2);
          ctx.fill();
          if (bSet.koDown.ready) {
            drawSprite(
              ctx,
              bSet.koDown.canvas,
              bSet.koDown.width,
              bSet.koDown.height,
              bSet.koDown.anchorX,
              975,
              groundY,
              1,
              0,
              0.92,
              182,
            );
          }
        }

        // Draw flying tea/gold KO sparks
        for (const s of sparks) {
          const a = Math.max(0, s.life / s.maxLife);
          ctx.globalAlpha = a;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * a + 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [player, huseyin, boxcu, ringStage.image]);

  return (
    <div
      onClick={() => {
        if (act === 'outro') finish();
      }}
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#0c0708]"
    >
      <canvas
        ref={canvasRef}
        width={VIEW_W}
        height={VIEW_H}
        className="h-full w-full object-contain"
      />
      {scanlines && (
        <div className="arcade-scanlines pointer-events-none absolute inset-0 z-10 opacity-20" />
      )}
      <div className="arcade-vignette pointer-events-none absolute inset-0 z-10" />

      {/* Act 1: Danger warning */}
      {act === 'danger' && (
        <div className="pointer-events-none absolute inset-x-0 top-8 z-20 flex justify-center px-4">
          <div className="animate-banner-slam rounded-xl border-4 border-[#ef4444] bg-[#2a090d]/95 px-8 py-3 text-center shadow-2xl">
            <p className="text-xs font-black tracking-[0.28em] text-[#fca5a5] uppercase">
              5 Metre Büyük Boksör
            </p>
            <h2 className="font-display arcade-title-shadow text-4xl font-black text-[#fef08a] uppercase md:text-6xl">
              TEHLİKE! SON DARBE...
            </h2>
          </div>
        </div>
      )}

      {/* Act 2: Hüseyin Usta shouts! */}
      {act === 'kick' && (
        <div className="pointer-events-none absolute inset-x-0 top-8 z-20 flex justify-center px-4">
          <div className="animate-banner-slam -rotate-2 rounded-xl border-4 border-[#fff4de] bg-gradient-to-b from-[#d97706] to-[#991b1b] px-10 py-3 text-center shadow-2xl">
            <p className="text-xs font-black tracking-[0.3em] text-[#fef08a] uppercase">
              Üsküdar&apos;dan Yetişti · {huseyin.name}
            </p>
            <h2 className="font-display arcade-title-shadow text-5xl font-black text-[#fff7e6] uppercase md:text-7xl">
              DUR LAN!!
            </h2>
          </div>
        </div>
      )}

      {/* Act 3: Impact KO slam */}
      {act === 'impact' && (
        <div className="pointer-events-none absolute inset-x-0 top-10 z-20 flex justify-center px-4">
          <div className="animate-banner-slam rotate-1 rounded-xl border-4 border-[#fef08a] bg-gradient-to-b from-[#dc2626] to-[#7f1d1d] px-12 py-4 text-center shadow-[0_12px_40px_rgba(0,0,0,0.85)]">
            <h1 className="font-display arcade-title-shadow text-6xl leading-none font-black text-[#fff7e6] uppercase md:text-8xl">
              ÇAT!! K.O.!
            </h1>
            <p className="mt-1 text-sm font-black tracking-[0.26em] text-[#fef08a] uppercase">
              Hüseyin Usta&apos;dan Dev Tekme!
            </p>
          </div>
        </div>
      )}

      {/* Act 4: Outro dialogue card */}
      {act === 'outro' && (
        <div className="absolute inset-x-4 bottom-8 z-20 mx-auto flex max-w-3xl flex-col items-center gap-4 rounded-xl border-4 border-[#f5a623] bg-[#140b0f]/94 p-4 shadow-[0_14px_44px_rgba(0,0,0,0.88)] sm:flex-row">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border-3 border-[#f5a623] shadow-lg">
            <img
              src={huseyin.portrait}
              alt={huseyin.name}
              className={`h-full w-full ${huseyin.portraitClass}`}
            />
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p className="font-display text-2xl font-black text-[#f5a623] uppercase sm:text-3xl">
              {huseyin.name}
            </p>
            <p className="mt-1 text-base font-black text-[#fff7e6] sm:text-xl">
              “Demli çayımı soğuttun dev adam! Düzce tamam, şimdi sıra Ankara&apos;da!”
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              finish();
            }}
            className="font-display shrink-0 rounded-lg border-2 border-[#ffe29a] bg-gradient-to-b from-[#f5a623] to-[#c2410c] px-6 py-2.5 text-xl font-black tracking-wide text-[#160b07] uppercase shadow-lg transition hover:brightness-110 active:translate-y-0.5 cursor-pointer whitespace-nowrap"
          >
            Ankara&apos;ya Git!
          </button>
        </div>
      )}

      {act !== 'outro' && (
        <button
          type="button"
          onClick={finish}
          className="absolute right-4 bottom-4 z-20 rounded-md border border-[#f5efe6]/25 bg-[#140e12]/80 px-3 py-1.5 text-xs font-bold text-[#e7d8c3] uppercase transition hover:border-[#f5a623] hover:text-[#f5a623] cursor-pointer"
        >
          Geç
        </button>
      )}
    </div>
  );
}
