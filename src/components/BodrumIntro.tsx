import { useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { FIGHTER_MAP, STAGE_MAP } from '../game/roster';
import { preloadFighterSprites } from '../game/spriteLoader';
import { FighterId } from '../game/types';

const VIEW_W = 1280;
const VIEW_H = 720;

type CutsceneAct = 'dialogue' | 'ferry' | 'arrival';

interface BodrumIntroProps {
  playerId: FighterId;
  scanlines: boolean;
  onComplete: () => void;
}

export function BodrumIntro({ playerId, scanlines, onComplete }: BodrumIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const actRef = useRef<CutsceneAct>('dialogue');
  const dialogueIdxRef = useRef(0);
  const actElapsedRef = useRef(0);

  const [act, setAct] = useState<CutsceneAct>('dialogue');
  const [dialogueIdx, setDialogueIdx] = useState(0);
  const [arrivalShout, setArrivalShout] = useState(false);

  const player = FIGHTER_MAP[playerId];
  const angara = FIGHTER_MAP.angara;
  const selin = FIGHTER_MAP.selin;
  const atakuleStage = STAGE_MAP.atakule;
  const bodrumStage = STAGE_MAP.bodrum;

  const dialogueLines = [
    {
      speaker: 'angara' as const,
      name: angara.name,
      role: 'Ankara Efsanesi',
      portrait: angara.portrait,
      portraitClass: angara.portraitClass,
      accent: '#fbbf24',
      text: 'Başkent tamam yeğen, şimdi güzel bi tatili hak ettin!',
    },
    {
      speaker: 'player' as const,
      name: player.name,
      role: player.district,
      portrait: player.portrait,
      portraitClass: player.portraitClass,
      accent: '#38bdf8',
      text: "Bodrum sahiline gidiyoruz! Güneş, deniz, yeni rakipler!",
    },
    {
      speaker: 'angara' as const,
      name: angara.name,
      role: 'Ankara Efsanesi',
      portrait: angara.portrait,
      portraitClass: angara.portraitClass,
      accent: '#fbbf24',
      text: "Dikkat et! İskelede Sahil Güvenlik Kaptan Bora var!",
    },
  ];

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onCompleteRef.current();
  };

  const switchAct = (next: CutsceneAct) => {
    actRef.current = next;
    actElapsedRef.current = 0;
    setAct(next);
    if (next === 'ferry') {
      audio.playUiConfirm();
    } else if (next === 'arrival') {
      setArrivalShout(false);
      audio.playBossAmbush();
    }
  };

  const advance = () => {
    if (actRef.current === 'dialogue') {
      if (dialogueIdxRef.current < dialogueLines.length - 1) {
        const nextIdx = dialogueIdxRef.current + 1;
        dialogueIdxRef.current = nextIdx;
        setDialogueIdx(nextIdx);
        audio.playUiMove();
      } else {
        switchAct('ferry');
      }
      return;
    }
    if (actRef.current === 'ferry') {
      switchAct('arrival');
      return;
    }
    finish();
  };

  const advanceRef = useRef(advance);
  advanceRef.current = advance;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        advanceRef.current();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const atakuleImg = new Image();
    atakuleImg.src = atakuleStage.image;
    const bodrumImg = new Image();
    bodrumImg.src = bodrumStage.image;

    const pSet = preloadFighterSprites(player);
    const aSet = preloadFighterSprites(angara);
    const sSet = preloadFighterSprites(selin);

    let shoutSfx = false;
    let lastTime = performance.now();
    let rafId = 0;

    const drawSprite = (
      ctx: CanvasRenderingContext2D,
      canvas: HTMLCanvasElement,
      w: number,
      h: number,
      anchorX: number,
      x: number,
      y: number,
      facing: 1 | -1,
      heightOverride: number,
    ) => {
      const dw = Math.round((w / Math.max(1, h)) * heightOverride);
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(facing, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(canvas, Math.round(-dw * anchorX), -heightOverride, dw, heightOverride);
      ctx.imageSmoothingEnabled = true;
      ctx.restore();
    };

    const drawYacht = (ctx: CanvasRenderingContext2D, x: number, y: number, t: number) => {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y + Math.sin(t * 4.5) * 6));
      ctx.rotate(Math.sin(t * 3.2) * 0.025);

      // Wake foam
      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      for (let i = 0; i < 6; i++) {
        const wx = -170 - i * 32 - ((t * 90) % 28);
        ctx.fillRect(wx, 18 + (i % 2) * 6, 26, 6);
      }

      // Hull
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-150, -14);
      ctx.lineTo(135, -14);
      ctx.quadraticCurveTo(175, -12, 190, 14);
      ctx.lineTo(148, 30);
      ctx.lineTo(-142, 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Turquoise Ege stripe
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(-144, 6, 310, 10);

      // Cabin
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(-84, -68, 175, 56, 10);
      ctx.fill();
      ctx.stroke();

      // Cabin windows
      ctx.fillStyle = '#0284c7';
      for (let w = 0; w < 3; w++) {
        ctx.fillRect(-62 + w * 48, -54, 34, 24);
      }

      // White triangular sail
      ctx.fillStyle = '#f0f9ff';
      ctx.beginPath();
      ctx.moveTo(-12, -172);
      ctx.lineTo(84, -70);
      ctx.lineTo(-12, -70);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mast
      ctx.fillStyle = '#334155';
      ctx.fillRect(-16, -180, 6, 114);

      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      actElapsedRef.current += dt;
      const t = actElapsedRef.current;
      const currentAct = actRef.current;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.clearRect(0, 0, VIEW_W, VIEW_H);

        if (currentAct === 'dialogue') {
          if (atakuleImg.complete && atakuleImg.naturalWidth > 0) {
            ctx.drawImage(atakuleImg, 0, 0, VIEW_W, VIEW_H);
          } else {
            ctx.fillStyle = '#181014';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }
          ctx.fillStyle = 'rgba(14, 9, 12, 0.36)';
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);

          if (pSet.idle.ready) {
            const bob = dialogueIdxRef.current === 1 ? Math.sin(t * 9) * 4 : Math.sin(t * 2.5) * 2;
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(360, 594, 62, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            drawSprite(ctx, pSet.idle.canvas, pSet.idle.width, pSet.idle.height, pSet.idle.anchorX, 360, 594 + bob, 1, 256);
          }
          if (aSet.idle.ready) {
            const bob = dialogueIdxRef.current !== 1 ? Math.sin(t * 8) * 3 : Math.sin(t * 2.2) * 2;
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(890, 594, 68, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            drawSprite(ctx, aSet.idle.canvas, aSet.idle.width, aSet.idle.height, aSet.idle.anchorX, 890, 594 + bob, -1, 290);
          }
        } else if (currentAct === 'ferry') {
          // Sunny turquoise Aegean sea crossing toward Bodrum!
          const sky = ctx.createLinearGradient(0, 0, 0, 440);
          sky.addColorStop(0, '#0284c7');
          sky.addColorStop(0.6, '#38bdf8');
          sky.addColorStop(1, '#fef08a');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, VIEW_W, 440);

          // Golden sun
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(980, 150, 74, 0, Math.PI * 2);
          ctx.fill();

          // Turquoise sea
          const sea = ctx.createLinearGradient(0, 440, 0, VIEW_H);
          sea.addColorStop(0, '#06b6d4');
          sea.addColorStop(1, '#0e7490');
          ctx.fillStyle = sea;
          ctx.fillRect(0, 440, VIEW_W, VIEW_H - 440);

          // Sparkling wave stripes
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          for (let i = 0; i < 18; i++) {
            const wx = ((i * 110 - t * 140) % (VIEW_W + 120) + (VIEW_W + 120)) % (VIEW_W + 120) - 60;
            const wy = 468 + (i % 5) * 44;
            ctx.fillRect(wx, wy, 48, 5);
          }

          const ease = 1 - Math.pow(1 - Math.min(1, t / 2.5), 2);
          const yachtX = -180 + ease * 880;
          drawYacht(ctx, yachtX, 515, t);

          if (t >= 3.0) {
            switchAct('arrival');
          }
        } else {
          // ACT 3: Selin welcomes you at sunny Bodrum Sahili!
          const shouting = t >= 0.8;
          let shake = 0;
          if (shouting && t < 1.35) shake = 12 * (1 - (t - 0.8) / 0.55);
          ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

          if (bodrumImg.complete && bodrumImg.naturalWidth > 0) {
            ctx.drawImage(bodrumImg, 0, 0, VIEW_W, VIEW_H);
          } else {
            ctx.fillStyle = '#0ea5e9';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }

          if (shouting && !shoutSfx) {
            shoutSfx = true;
            audio.playSuperFlash();
            setArrivalShout(true);
          }

          if (pSet.idle.ready) {
            ctx.fillStyle = 'rgba(0,0,0,0.42)';
            ctx.beginPath();
            ctx.ellipse(320, 636, 56, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            drawSprite(ctx, pSet.idle.canvas, pSet.idle.width, pSet.idle.height, pSet.idle.anchorX, 320, 636, 1, 250);
          }

          const slideT = Math.min(1, t / 0.8);
          const easeSlide = 1 - Math.pow(1 - slideT, 3);
          const sx = 1400 - easeSlide * 540;
          const sFrame = shouting && sSet.special.ready ? sSet.special : sSet.idle;

          if (sFrame.ready) {
            ctx.fillStyle = 'rgba(0,0,0,0.44)';
            ctx.beginPath();
            ctx.ellipse(sx, 636, 58, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            drawSprite(ctx, sFrame.canvas, sFrame.width, sFrame.height, sFrame.anchorX, sx, 636, -1, 260);
          }

          if (t >= 3.2) {
            finish();
            return;
          }
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [atakuleStage.image, bodrumStage.image, player, angara, selin]);

  const currentLine = dialogueLines[dialogueIdx];

  return (
    <div
      onClick={advance}
      className="relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden bg-[#0c0608]"
    >
      <canvas
        ref={canvasRef}
        width={VIEW_W}
        height={VIEW_H}
        className="h-full w-full object-contain"
      />
      {scanlines && (
        <div className="arcade-scanlines pointer-events-none absolute inset-0 z-10 opacity-22" />
      )}
      <div className="arcade-vignette pointer-events-none absolute inset-0 z-10" />

      {act === 'dialogue' && (
        <>
          <div className="pointer-events-none absolute top-5 left-1/2 z-20 -translate-x-1/2 rounded-md border-2 border-[#22d3ee]/80 bg-[#082f49]/90 px-5 py-1.5 text-center shadow-lg">
            <p className="font-display text-lg font-black tracking-widest text-[#bae6fd] uppercase">
              Yeni Bölge · Bodrum Tatil Beldesi
            </p>
          </div>

          <div className="pointer-events-none absolute inset-x-4 bottom-8 z-20 mx-auto flex max-w-3xl items-center gap-4 rounded-xl border-4 border-[#22d3ee] bg-[#0b1926]/94 p-4 shadow-[0_12px_40px_rgba(0,0,0,0.85)]">
            <div
              className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border-3 shadow-lg sm:h-24 sm:w-24"
              style={{ borderColor: currentLine.accent }}
            >
              <img
                src={currentLine.portrait}
                alt={currentLine.name}
                className={`h-full w-full ${currentLine.portraitClass}`}
              />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <div className="flex items-center gap-2">
                <span
                  className="font-display text-2xl font-black uppercase sm:text-3xl"
                  style={{ color: currentLine.accent }}
                >
                  {currentLine.name}
                </span>
                <span className="text-[11px] font-bold tracking-wider text-[#94a3b8] uppercase">
                  · {currentLine.role}
                </span>
              </div>
              <p className="mt-1 text-lg font-black text-[#fff7e6] sm:text-2xl">
                “{currentLine.text}”
              </p>
            </div>
            <span className="hidden shrink-0 animate-pulse rounded bg-[#22d3ee] px-2.5 py-1 text-[11px] font-black text-[#082f49] uppercase sm:inline">
              {dialogueIdx < dialogueLines.length - 1 ? 'Devam ►' : 'Tekneye Bin ►'}
            </span>
          </div>
        </>
      )}

      {act === 'ferry' && (
        <div className="pointer-events-none absolute inset-x-0 top-10 z-20 flex flex-col items-center px-4 text-center">
          <div className="animate-banner-slam rounded-lg border-y-4 border-[#22d3ee] bg-[#082f49]/92 px-8 py-3 shadow-2xl">
            <p className="text-xs font-black tracking-[0.28em] text-[#fde047] uppercase">
              Ege Denizi · Tatil Rotası
            </p>
            <h2 className="font-display arcade-title-shadow mt-0.5 text-4xl font-black text-[#fff4de] uppercase md:text-5xl">
              Bodrum Sahili&apos;ne Yolculuk!
            </h2>
          </div>
        </div>
      )}

      {act === 'arrival' && arrivalShout && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-10 z-20 flex flex-col items-center px-4 text-center">
            <div className="animate-banner-slam -rotate-2 rounded-xl border-4 border-[#fff4de] bg-gradient-to-b from-[#0891b2] to-[#0e7490] px-8 py-4 shadow-[0_10px_0_#083344,0_22px_50px_rgba(0,0,0,0.85)] md:px-12">
              <p className="text-xs font-black tracking-[0.3em] text-[#fef08a] uppercase">
                Bodrum · 1. Rakip · {selin.name}
              </p>
              <h1 className="font-display arcade-title-shadow mt-1 text-5xl leading-none font-black tracking-wide text-[#fff7e6] uppercase md:text-7xl">
                TATİL BAŞLADI!
              </h1>
            </div>
          </div>
          <div className="pointer-events-none absolute right-6 bottom-12 z-20 hidden overflow-hidden rounded-lg border-4 border-[#22d3ee] bg-[#082f49] shadow-2xl md:block">
            <img
              src={selin.portrait}
              alt={selin.name}
              className={`h-36 w-36 ${selin.portraitClass}`}
            />
          </div>
        </>
      )}

      <span className="pointer-events-none absolute bottom-2 left-1/2 z-20 -translate-x-1/2 text-[11px] font-bold tracking-wider text-[#e7d8c3]/80 uppercase">
        {act === 'dialogue'
          ? 'Konuşmayı ilerletmek için tıkla veya Enter'
          : 'Geçmek için tıkla veya Enter'}
      </span>
    </div>
  );
}
