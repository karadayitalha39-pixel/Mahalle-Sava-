import { useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { FIGHTER_MAP, STAGE_MAP } from '../game/roster';
import { preloadFighterSprites } from '../game/spriteLoader';
import { FighterId } from '../game/types';

const VIEW_W = 1280;
const VIEW_H = 720;

type CutsceneAct = 'dialogue' | 'train' | 'arrival';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface AnkaraIntroProps {
  playerId: FighterId;
  scanlines: boolean;
  onComplete: () => void;
}

export function AnkaraIntro({ playerId, scanlines, onComplete }: AnkaraIntroProps) {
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
  const huseyin = FIGHTER_MAP.huseyin;
  const simitci = FIGHTER_MAP.simitci;
  const ringStage = STAGE_MAP.ring;
  const kizilayStage = STAGE_MAP.kizilay;

  const dialogueLines = [
    {
      speaker: 'huseyin' as const,
      name: huseyin.name,
      role: 'Üsküdar Efsanesi',
      portrait: huseyin.portrait,
      portraitClass: huseyin.portraitClass,
      accent: '#f5a623',
      text: 'Düzce tamam evlat! Ama asıl meydan okuma şimdi başlıyor...',
    },
    {
      speaker: 'player' as const,
      name: player.name,
      role: player.district,
      portrait: player.portrait,
      portraitClass: player.portraitClass,
      accent: '#38bdf8',
      text: 'Sırada neresi var usta?',
    },
    {
      speaker: 'huseyin' as const,
      name: huseyin.name,
      role: 'Üsküdar Efsanesi',
      portrait: huseyin.portrait,
      portraitClass: huseyin.portraitClass,
      accent: '#f5a623',
      text: "ANKARA! Hızlı trene atla, Kızılay'da bekliyorlar!",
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
    if (next === 'train') {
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
        switchAct('train');
      }
      return;
    }
    if (actRef.current === 'train') {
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
    const ringImg = new Image();
    ringImg.src = ringStage.image;
    const kizilayImg = new Image();
    kizilayImg.src = kizilayStage.image;

    const pSet = preloadFighterSprites(player);
    const hSet = preloadFighterSprites(huseyin);
    const sSet = preloadFighterSprites(simitci);

    const sparks: Spark[] = [];
    let shoutSfx = false;
    let lastTime = performance.now();
    let rafId = 0;

    // Retro pixel-art Turkish YHT High-Speed Train
    const drawYhtTrain = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));

      // Ground rails
      ctx.fillStyle = '#334155';
      ctx.fillRect(-1600, 32, 3200, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-1600, 29, 3200, 3);

      // Trailing cars
      for (let c = 0; c < 3; c++) {
        const cx = -300 - c * 290;
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(cx, -88, 276, 108, 12);
        ctx.fill();
        ctx.stroke();

        // Bold Turkish red/turquoise livery stripes
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(cx + 4, -22, 268, 14);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(cx + 4, -6, 268, 6);

        // Windows
        ctx.fillStyle = '#0f172a';
        for (let w = 0; w < 5; w++) {
          ctx.fillRect(cx + 22 + w * 48, -68, 34, 24);
          ctx.fillStyle = '#bae6fd';
          ctx.fillRect(cx + 25 + w * 48, -65, 28, 10);
          ctx.fillStyle = '#0f172a';
        }

        // Bogie wheels
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(cx + 48, 20, 12, 0, Math.PI * 2);
        ctx.arc(cx + 228, 20, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Aerodynamic nose engine car (facing RIGHT)
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-10, -88);
      ctx.lineTo(155, -88);
      ctx.quadraticCurveTo(275, -72, 330, 8);
      ctx.quadraticCurveTo(325, 22, 280, 22);
      ctx.lineTo(-10, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Nose red & blue speed stripes
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.lineTo(295, -24);
      ctx.lineTo(318, -8);
      ctx.lineTo(-6, -8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-6, -6, 316, 6);

      // Cockpit windshield
      ctx.fillStyle = '#0c4a6e';
      ctx.beginPath();
      ctx.moveTo(158, -74);
      ctx.quadraticCurveTo(228, -68, 260, -34);
      ctx.lineTo(158, -34);
      ctx.closePath();
      ctx.fill();

      // Glowing headlight beam
      const beam = ctx.createLinearGradient(325, -4, 620, -4);
      beam.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
      beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(322, -10);
      ctx.lineTo(620, -56);
      ctx.lineTo(620, 48);
      ctx.lineTo(322, 8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(316, 0, 7, 0, Math.PI * 2);
      ctx.fill();

      // Engine wheels
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(46, 20, 12, 0, Math.PI * 2);
      ctx.arc(230, 20, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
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

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      actElapsedRef.current += dt;
      const t = actElapsedRef.current;
      const currentAct = actRef.current;

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 420 * dt;
        s.life -= dt;
        if (s.life <= 0) sparks.splice(i, 1);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.clearRect(0, 0, VIEW_W, VIEW_H);

        if (currentAct === 'dialogue') {
          if (ringImg.complete && ringImg.naturalWidth > 0) {
            ctx.drawImage(ringImg, 0, 0, VIEW_W, VIEW_H);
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

          if (hSet.idle.ready) {
            const bob = dialogueIdxRef.current !== 1 ? Math.sin(t * 8) * 3 : Math.sin(t * 2.2) * 2;
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(890, 594, 64, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            drawSprite(ctx, hSet.idle.canvas, hSet.idle.width, hSet.idle.height, hSet.idle.anchorX, 890, 594 + bob, -1, 264);
          }
        } else if (currentAct === 'train') {
          // Retro YHT High-Speed Train roaring into Ankara Kızılay!
          if (kizilayImg.complete && kizilayImg.naturalWidth > 0) {
            ctx.drawImage(kizilayImg, 0, 0, VIEW_W, VIEW_H);
          } else {
            ctx.fillStyle = '#2b1912';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }
          ctx.fillStyle = 'rgba(18, 10, 12, 0.22)';
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);

          // Speed lines across the top sky while train enters
          const ease = 1 - Math.pow(1 - Math.min(1, t / 2.2), 2.5);
          const trainX = -320 + ease * 1050;
          const shake = t < 2.2 ? Math.sin(t * 50) * 3 : 0;
          ctx.translate(0, shake);

          if (t < 2.3 && Math.random() < 0.7) {
            sparks.push({
              x: trainX + 260,
              y: 618,
              vx: -240 - Math.random() * 200,
              vy: -40 - Math.random() * 120,
              life: 0.35,
              maxLife: 0.35,
              color: Math.random() < 0.5 ? '#fef08a' : '#f59e0b',
            });
          }

          drawYhtTrain(ctx, trainX, 592);

          for (const s of sparks) {
            const a = Math.max(0, s.life / s.maxLife);
            ctx.fillStyle = s.color;
            ctx.globalAlpha = a;
            ctx.fillRect(s.x, s.y, 7, 3);
          }
          ctx.globalAlpha = 1;

          if (t >= 3.2) {
            switchAct('arrival');
          }
        } else {
          // ACT 3: Tunalı Simitçi leaps in at Kızılay Meydanı!
          const shouting = t >= 0.85;
          let shake = 0;
          if (shouting && t < 1.45) shake = 15 * (1 - (t - 0.85) / 0.6);
          ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

          if (kizilayImg.complete && kizilayImg.naturalWidth > 0) {
            ctx.drawImage(kizilayImg, 0, 0, VIEW_W, VIEW_H);
          } else {
            ctx.fillStyle = '#2b1912';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }

          if (shouting) {
            if (!shoutSfx) {
              shoutSfx = true;
              audio.playSuperFlash();
              setArrivalShout(true);
            }
            ctx.fillStyle = 'rgba(18, 10, 8, 0.45)';
            ctx.fillRect(-40, -40, VIEW_W + 80, VIEW_H + 80);

            const cx = 860;
            const cy = 435;
            for (let i = 0; i < 32; i++) {
              const ang = (i / 32) * Math.PI * 2 + t * 1.4;
              const len = 340 + ((i * 73) % 360);
              ctx.strokeStyle = i % 2 === 0 ? 'rgba(245, 158, 11, 0.72)' : 'rgba(254, 240, 138, 0.65)';
              ctx.lineWidth = i % 3 === 0 ? 7 : 3;
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(ang) * 130, cy + Math.sin(ang) * 130);
              ctx.lineTo(cx + Math.cos(ang) * len * 2, cy + Math.sin(ang) * len * 2);
              ctx.stroke();
            }
          }

          // Hero standing left
          if (pSet.idle.ready) {
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(320, 636, 56, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            drawSprite(ctx, pSet.idle.canvas, pSet.idle.width, pSet.idle.height, pSet.idle.anchorX, 320, 636, 1, 250);
          }

          // Tunalı Simitçi dashes in from right edge
          const slideT = Math.min(1, t / 0.85);
          const easeSlide = 1 - Math.pow(1 - slideT, 3);
          const sx = 1400 - easeSlide * 540;
          const sFrame = shouting && sSet.special.ready ? sSet.special : sSet.idle;

          if (sFrame.ready) {
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.beginPath();
            ctx.ellipse(sx, 636, 62, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            drawSprite(ctx, sFrame.canvas, sFrame.width, sFrame.height, sFrame.anchorX, sx, 636, -1, 264);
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
  }, [ringStage.image, kizilayStage.image, player, huseyin, simitci]);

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
          <div className="pointer-events-none absolute top-5 left-1/2 z-20 -translate-x-1/2 rounded-md border-2 border-[#f5a623]/80 bg-[#140d11]/90 px-5 py-1.5 text-center shadow-lg">
            <p className="font-display text-lg font-black tracking-widest text-[#ffe27a] uppercase">
              Yeni Bölge · Başkent Ankara
            </p>
          </div>

          <div className="pointer-events-none absolute inset-x-4 bottom-8 z-20 mx-auto flex max-w-3xl items-center gap-4 rounded-xl border-4 border-[#f5a623] bg-[#140b0f]/94 p-4 shadow-[0_12px_40px_rgba(0,0,0,0.85)]">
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
                <span className="text-[11px] font-bold tracking-wider text-[#cbb8a4] uppercase">
                  · {currentLine.role}
                </span>
              </div>
              <p className="mt-1 text-lg font-black text-[#fff7e6] sm:text-2xl">
                “{currentLine.text}”
              </p>
            </div>
            <span className="hidden shrink-0 animate-pulse rounded bg-[#f5a623] px-2.5 py-1 text-[11px] font-black text-[#170e0a] uppercase sm:inline">
              {dialogueIdx < dialogueLines.length - 1 ? 'Devam ►' : 'Trene Bin ►'}
            </span>
          </div>
        </>
      )}

      {act === 'train' && (
        <div className="pointer-events-none absolute inset-x-0 top-10 z-20 flex flex-col items-center px-4 text-center">
          <div className="animate-banner-slam rounded-lg border-y-4 border-[#dc2626] bg-[#140b0f]/92 px-8 py-3 shadow-2xl">
            <p className="text-xs font-black tracking-[0.28em] text-[#f5a623] uppercase">
              Yüksek Hızlı Tren · Başkent İstikameti
            </p>
            <h2 className="font-display arcade-title-shadow mt-0.5 text-4xl font-black text-[#fff4de] uppercase md:text-5xl">
              Ankara · Kızılay Meydanı
            </h2>
          </div>
        </div>
      )}

      {act === 'arrival' && arrivalShout && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-10 z-20 flex flex-col items-center px-4 text-center">
            <div className="animate-banner-slam -rotate-2 rounded-xl border-4 border-[#fff4de] bg-gradient-to-b from-[#991b1b] to-[#450a0a] px-8 py-4 shadow-[0_10px_0_#270505,0_22px_50px_rgba(0,0,0,0.85)] md:px-12">
              <p className="text-xs font-black tracking-[0.3em] text-[#fde047] uppercase">
                Ankara Rakibi · {simitci.name}
              </p>
              <h1 className="font-display arcade-title-shadow mt-1 text-5xl leading-none font-black tracking-wide text-[#fff7e6] uppercase md:text-7xl">
                BAŞKENT&apos;E HOŞ GELDİN!
              </h1>
            </div>
          </div>
          <div className="pointer-events-none absolute right-6 bottom-12 z-20 hidden overflow-hidden rounded-lg border-4 border-[#f5a623] bg-[#1c0c0a] shadow-2xl md:block">
            <img
              src={simitci.portrait}
              alt={simitci.name}
              className={`h-36 w-36 ${simitci.portraitClass}`}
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
