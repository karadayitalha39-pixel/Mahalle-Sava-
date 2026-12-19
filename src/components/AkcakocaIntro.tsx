import { useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { FIGHTER_MAP, STAGE_MAP } from '../game/roster';
import { preloadFighterSprites } from '../game/spriteLoader';
import { FighterId } from '../game/types';

const VIEW_W = 1280;
const VIEW_H = 720;

type CutsceneAct = 'dialogue' | 'ride' | 'ambush';

interface SandCloud {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  shade: string;
}

interface SandGrain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

interface AkcakocaIntroProps {
  playerId: FighterId;
  scanlines: boolean;
  onComplete: () => void;
}

export function AkcakocaIntro({ playerId, scanlines, onComplete }: AkcakocaIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const actRef = useRef<CutsceneAct>('dialogue');
  const dialogueIdxRef = useRef(0);
  const actElapsedRef = useRef(0);

  const [act, setAct] = useState<CutsceneAct>('dialogue');
  const [dialogueIdx, setDialogueIdx] = useState(0);
  const [sandBanner, setSandBanner] = useState<'ride' | 'storm'>('ride');
  const [denizShout, setDenizShout] = useState(false);

  const player = FIGHTER_MAP[playerId];
  const cyclist = FIGHTER_MAP.bisikletli;
  const deniz = FIGHTER_MAP.deniz;
  const highwayStage = STAGE_MAP.otoban;
  const beachStage = STAGE_MAP.akcakoca;

  const dialogueLines = [
    {
      name: player.name,
      role: player.district,
      portrait: player.portrait,
      portraitClass: player.portraitClass,
      accent: '#38bdf8',
      text: "Beni Akçakoca'ya götür!",
    },
    {
      name: cyclist.name,
      role: 'Otoban Fatihi · Düzce',
      portrait: cyclist.portrait,
      portraitClass: cyclist.portraitClass,
      accent: '#facc15',
      text: "Tamam be! Atla kadroya, doğru Akçakoca plajına gidiyoruz!",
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
    if (next === 'ride') {
      setSandBanner('ride');
      audio.playUiConfirm();
    } else if (next === 'ambush') {
      setDenizShout(false);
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
        switchAct('ride');
      }
      return;
    }
    if (actRef.current === 'ride') {
      switchAct('ambush');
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
    const highwayImg = new Image();
    highwayImg.src = highwayStage.image;
    const beachImg = new Image();
    beachImg.src = beachStage.image;

    const pSet = preloadFighterSprites(player);
    const cSet = preloadFighterSprites(cyclist);
    const dSet = preloadFighterSprites(deniz);

    const clouds: SandCloud[] = [];
    const grains: SandGrain[] = [];
    const sandShades = ['#facc15', '#eab308', '#fde68a', '#d9a441', '#f5deb3'];

    const spawnSandWave = (x: number, y: number, heavy: boolean) => {
      const count = heavy ? 18 : 6;
      for (let i = 0; i < count; i++) {
        clouds.push({
          x: x + (Math.random() - 0.5) * (heavy ? 180 : 65),
          y: y - Math.random() * 24,
          vx: (heavy ? -200 : -150) + (Math.random() - 0.35) * (heavy ? 360 : 210),
          vy: -45 - Math.random() * (heavy ? 240 : 120),
          r: (heavy ? 34 : 18) + Math.random() * (heavy ? 48 : 26),
          life: 0.9 + Math.random() * (heavy ? 0.75 : 0.45),
          maxLife: 1.5,
          shade: sandShades[i % sandShades.length],
        });
      }
      const gCount = heavy ? 28 : 10;
      for (let i = 0; i < gCount; i++) {
        grains.push({
          x: x + (Math.random() - 0.5) * 90,
          y: y - Math.random() * 14,
          vx: -190 + Math.random() * 440,
          vy: -140 - Math.random() * 280,
          size: 3 + Math.random() * 5,
          life: 0.55 + Math.random() * 0.45,
          maxLife: 1.0,
        });
      }
    };

    const drawBicycle = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      wheelSpin: number,
      lean: number,
    ) => {
      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy));
      ctx.rotate(lean);

      const drawWheel = (wx: number, wy: number) => {
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(wheelSpin);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 29, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 28, Math.sin(a) * 28);
          ctx.stroke();
        }
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      // Facing RIGHT
      drawWheel(-50, -34);
      drawWheel(50, -34);

      ctx.strokeStyle = '#0d9488';
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-50, -34);
      ctx.lineTo(-2, -34);
      ctx.lineTo(36, -78);
      ctx.lineTo(50, -34);
      ctx.moveTo(-2, -34);
      ctx.lineTo(-18, -82);
      ctx.lineTo(36, -78);
      ctx.lineTo(-18, -82);
      ctx.lineTo(-50, -34);
      ctx.stroke();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-30, -88);
      ctx.lineTo(-8, -88);
      ctx.moveTo(36, -78);
      ctx.lineTo(46, -92);
      ctx.lineTo(30, -92);
      ctx.stroke();

      ctx.restore();
    };

    const drawWavesAndBirds = (ctx: CanvasRenderingContext2D, t: number) => {
      // Subtle sparkling Black Sea waves near the shoreline
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      for (let i = 0; i < 6; i++) {
        const wx = 540 + i * 125 + Math.sin(t * 2.5 + i) * 22;
        const wy = 408 + (i % 2) * 18;
        ctx.fillRect(wx, wy, 48 + Math.sin(t * 3 + i) * 14, 3.5);
      }
      // Seagulls gliding over Akçakoca hills
      ctx.strokeStyle = 'rgba(30, 35, 45, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const bx = ((t * (28 + i * 8) + i * 240) % (VIEW_W + 100)) - 50;
        const by = 78 + (i % 3) * 38 + Math.sin(t * 3 + i) * 8;
        const flap = Math.sin(t * 8 + i * 1.3) * 4.5;
        ctx.beginPath();
        ctx.moveTo(bx - 10, by + flap);
        ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
        ctx.quadraticCurveTo(bx + 4, by - 4, bx + 10, by + flap);
        ctx.stroke();
      }
    };

    let sandBurstPlayed = false;
    let shoutTriggered = false;
    let lastTime = performance.now();
    let rafId = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      actElapsedRef.current += dt;
      const t = actElapsedRef.current;
      const currentAct = actRef.current;

      // Update golden sandstorm clouds & grains
      for (let i = clouds.length - 1; i >= 0; i--) {
        const c = clouds[i];
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vx *= 0.94;
        c.vy *= 0.95;
        c.r += 26 * dt;
        c.life -= dt;
        if (c.life <= 0) clouds.splice(i, 1);
      }
      for (let i = grains.length - 1; i >= 0; i--) {
        const g = grains[i];
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.vy += 650 * dt;
        g.life -= dt;
        if (g.life <= 0) grains.splice(i, 1);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.clearRect(0, 0, VIEW_W, VIEW_H);

        if (currentAct === 'dialogue') {
          // ===== ACT 1: POST-FIGHT CONVERSATION ON DÜZCE HIGHWAY =====
          if (highwayImg.complete && highwayImg.naturalWidth > 0) {
            ctx.drawImage(highwayImg, 0, 0, VIEW_W, VIEW_H);
          } else {
            ctx.fillStyle = '#241712';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }
          ctx.fillStyle = 'rgba(14, 9, 12, 0.3)';
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);

          // Hero standing on left
          if (pSet.idle.ready) {
            const ph = 258;
            const pw = Math.round((pSet.idle.width / pSet.idle.height) * ph);
            const bob = dialogueIdxRef.current === 0 ? Math.sin(t * 9) * 4 : Math.sin(t * 2.6) * 2;
            ctx.save();
            ctx.translate(320, 608);
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(0, 0, 62, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(pSet.idle.canvas, Math.round(-pw * pSet.idle.anchorX), Math.round(-ph + bob), pw, ph);
            ctx.imageSmoothingEnabled = true;
            ctx.restore();
          }

          // Bisikletli Adam on the right next to his bike
          drawBicycle(ctx, 995, 608, 0, 0.06);
          const cFrame = cSet.koHit.ready && dialogueIdxRef.current === 0 ? cSet.koHit : cSet.idle;
          if (cFrame.ready) {
            const ch = 266;
            const cw = Math.round((cFrame.width / cFrame.height) * ch);
            const bob = dialogueIdxRef.current === 1 ? Math.sin(t * 8) * 3.5 : Math.sin(t * 2.2) * 2;
            ctx.save();
            ctx.translate(880, 610);
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(0, 0, 64, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.scale(-1, 1);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(cFrame.canvas, Math.round(-cw * cFrame.anchorX), Math.round(-ch + bob), cw, ch);
            ctx.imageSmoothingEnabled = true;
            ctx.restore();
          }
        } else if (currentAct === 'ride') {
          // ===== ACT 2: BİSİKLET RIDE ONTO AKÇAKOCA BEACH -> HUGE GOLDEN SANDSTORM! =====
          const shake = t >= 1.4 && t < 2.8 ? 14 * (1 - (t - 1.4) / 1.4) : 0;
          ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

          if (beachImg.complete && beachImg.naturalWidth > 0) {
            ctx.drawImage(beachImg, 0, 0, VIEW_W, VIEW_H);
          } else {
            ctx.fillStyle = '#0ea5e9';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }
          drawWavesAndBirds(ctx, t);

          const rideT = Math.min(1, t / 1.55);
          const easeRide = 1 - Math.pow(1 - rideT, 2.5);
          const bikeX = -140 + easeRide * 580;
          const skidLean = t >= 1.35 && t < 2.1 ? -0.14 * Math.sin(((t - 1.35) / 0.75) * Math.PI) : 0;

          // Continuous sand trail kicking up behind tires across the sunny beach
          if (t < 2.65 && Math.random() < 0.85) {
            spawnSandWave(bikeX - 35, 636, false);
          }
          // MASSIVE sand cloud explosion as bike brakes into the soft beach sand!
          if (t >= 1.42 && !sandBurstPlayed) {
            sandBurstPlayed = true;
            setSandBanner('storm');
            audio.playKO();
            spawnSandWave(bikeX + 60, 626, true);
            spawnSandWave(bikeX - 20, 608, true);
            spawnSandWave(680, 620, true);
          }
          if (t >= 1.45 && t < 2.75 && Math.random() < 0.9) {
            spawnSandWave(460 + Math.random() * 440, 626, false);
          }

          // Hero riding behind cyclist on the rear rack
          if (pSet.idle.ready) {
            const ph = 224;
            const pw = Math.round((pSet.idle.width / pSet.idle.height) * ph);
            ctx.save();
            ctx.translate(Math.round(bikeX - 44), Math.round(582));
            ctx.rotate(skidLean * 0.5);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(pSet.idle.canvas, Math.round(-pw * pSet.idle.anchorX), -ph, pw, ph);
            ctx.imageSmoothingEnabled = true;
            ctx.restore();
          }

          drawBicycle(ctx, bikeX, 646, t < 1.8 ? t * 14 : 25.2, skidLean);

          // Cyclist pedaling
          if (cSet.idle.ready) {
            const ch = 232;
            const cw = Math.round((cSet.idle.width / cSet.idle.height) * ch);
            ctx.save();
            ctx.translate(Math.round(bikeX + 18), Math.round(584));
            ctx.rotate(skidLean);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(cSet.idle.canvas, Math.round(-cw * cSet.idle.anchorX), -ch, cw, ch);
            ctx.imageSmoothingEnabled = true;
            ctx.restore();
          }

          // Thick golden sand clouds engulfing the scene!
          for (const c of clouds) {
            const a = Math.max(0, c.life / c.maxLife);
            ctx.save();
            ctx.globalAlpha = a * 0.85;
            ctx.fillStyle = c.shade;
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          for (const g of grains) {
            const a = Math.max(0, g.life / g.maxLife);
            ctx.fillStyle = `rgba(254, 240, 138, ${a})`;
            ctx.fillRect(g.x, g.y, g.size, g.size);
          }

          // Warm golden sand wash transition peaking near end of Act 2
          if (t >= 2.2) {
            const wash = Math.min(0.65, (t - 2.2) * 0.72);
            ctx.fillStyle = `rgba(234, 179, 8, ${wash})`;
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }

          if (t >= 3.25) {
            switchAct('ambush');
          }
        } else {
          // ===== ACT 3: DENİZ EMERGES FROM THE SAND & SHOUTS "NE YAPIYORSUN?!" =====
          const shouting = t >= 0.85;
          let shake = 0;
          if (t < 0.75) shake = 8 * (1 - t / 0.75);
          else if (shouting && t < 1.55) shake = 16 * (1 - (t - 0.85) / 0.7);
          ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

          if (beachImg.complete && beachImg.naturalWidth > 0) {
            ctx.drawImage(beachImg, 0, 0, VIEW_W, VIEW_H);
          } else {
            ctx.fillStyle = '#0ea5e9';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }
          drawWavesAndBirds(ctx, t);

          if (shouting && !shoutTriggered) {
            shoutTriggered = true;
            audio.playSuperFlash();
            setDenizShout(true);
            spawnSandWave(880, 620, true);
          }

          // Dramatic speed lines when Deniz shouts
          if (shouting) {
            ctx.fillStyle = 'rgba(12, 20, 28, 0.42)';
            ctx.fillRect(-60, -60, VIEW_W + 120, VIEW_H + 120);

            const cx = 880;
            const cy = 420;
            for (let i = 0; i < 36; i++) {
              const ang = (i / 36) * Math.PI * 2 + t * 1.5;
              const len = 340 + ((i * 79) % 380);
              ctx.strokeStyle =
                i % 2 === 0 ? 'rgba(244, 63, 94, 0.78)' : 'rgba(45, 212, 191, 0.76)';
              ctx.lineWidth = i % 3 === 0 ? 7 : 3;
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(ang) * 140, cy + Math.sin(ang) * 140);
              ctx.lineTo(cx + Math.cos(ang) * len * 2.1, cy + Math.sin(ang) * len * 2.1);
              ctx.stroke();
            }

            const rt = Math.min(1, (t - 0.85) * 1.7);
            if (rt < 1) {
              ctx.strokeStyle = `rgba(255, 241, 242, ${(1 - rt) * 0.9})`;
              ctx.lineWidth = 10 * (1 - rt) + 2;
              ctx.beginPath();
              ctx.arc(cx, cy, 48 + rt * 520, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          // Parked bicycle dropped on the left sand + surprised hero
          drawBicycle(ctx, 180, 650, 0, -0.18);
          if (pSet.idle.ready) {
            const ph = 248;
            const pw = Math.round((pSet.idle.width / pSet.idle.height) * ph);
            const kb = shouting ? Math.min(28, (t - 0.85) * 82) : 0;
            ctx.save();
            ctx.translate(310 - kb, 646);
            ctx.fillStyle = 'rgba(0,0,0,0.42)';
            ctx.beginPath();
            ctx.ellipse(0, 0, 56, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(pSet.idle.canvas, Math.round(-pw * pSet.idle.anchorX), -ph, pw, ph);
            ctx.imageSmoothingEnabled = true;
            ctx.restore();
          }

          // Deniz stepping out sharply from the golden sandstorm
          const stepT = Math.min(1, t / 0.82);
          const stepEase = 1 - Math.pow(1 - stepT, 3);
          const dx = 1060 - stepEase * 180;
          const dFrame = shouting
            ? dSet.special.ready
              ? dSet.special
              : dSet.idle
            : dSet.walkA.ready
              ? [dSet.walkA, dSet.walkB, dSet.walkC, dSet.walkB][Math.floor(t * 9) % 4]
              : dSet.idle;

          if (dFrame.ready) {
            const dh = 266;
            const dw = Math.round((dFrame.width / dFrame.height) * dh);

            if (shouting) {
              const aura = ctx.createRadialGradient(dx, 514, 18, dx, 514, 210);
              aura.addColorStop(0, 'rgba(255, 241, 242, 0.72)');
              aura.addColorStop(0.5, 'rgba(244, 63, 94, 0.42)');
              aura.addColorStop(1, 'rgba(45, 212, 191, 0)');
              ctx.fillStyle = aura;
              ctx.beginPath();
              ctx.arc(dx, 514, 210, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.save();
            ctx.translate(Math.round(dx), 646);
            ctx.fillStyle = 'rgba(0,0,0,0.46)';
            ctx.beginPath();
            ctx.ellipse(0, 0, 62, 15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.scale(-1, 1); // Face LEFT directly toward the hero!
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(dFrame.canvas, Math.round(-dw * dFrame.anchorX), -dh, dw, dh);
            ctx.imageSmoothingEnabled = true;
            ctx.restore();
          }

          // Clearing golden sand puffs
          for (const c of clouds) {
            const a = Math.max(0, c.life / c.maxLife);
            ctx.save();
            ctx.globalAlpha = a * 0.65;
            ctx.fillStyle = c.shade;
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          for (const g of grains) {
            const a = Math.max(0, g.life / g.maxLife);
            ctx.fillStyle = `rgba(254, 240, 138, ${a})`;
            ctx.fillRect(g.x, g.y, g.size, g.size);
          }

          if (shouting && t < 1.05) {
            ctx.fillStyle = 'rgba(255, 241, 242, 0.45)';
            ctx.fillRect(-60, -60, VIEW_W + 120, VIEW_H + 120);
          }

          if (t >= 3.35) {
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
  }, [highwayStage.image, beachStage.image, player, cyclist, deniz]);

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
        <div className="arcade-scanlines pointer-events-none absolute inset-0 z-10 opacity-20" />
      )}
      <div className="arcade-vignette pointer-events-none absolute inset-0 z-10" />

      {/* ACT 1: Dialogue Box */}
      {act === 'dialogue' && (
        <>
          <div className="pointer-events-none absolute top-5 left-1/2 z-20 -translate-x-1/2 rounded-md border-2 border-[#facc15]/80 bg-[#140d11]/90 px-5 py-1.5 text-center shadow-lg">
            <p className="font-display text-lg font-black tracking-widest text-[#ffe27a] uppercase">
              Düzce Otobanı · Yeni İstikamet: Akçakoca
            </p>
          </div>

          <div className="pointer-events-none absolute inset-x-4 bottom-8 z-20 mx-auto flex max-w-3xl items-center gap-4 rounded-xl border-4 border-[#facc15] bg-[#140b0f]/94 p-4 shadow-[0_12px_40px_rgba(0,0,0,0.85)]">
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
            <span className="hidden shrink-0 animate-pulse rounded bg-[#facc15] px-2.5 py-1 text-[11px] font-black text-[#170e0a] uppercase sm:inline">
              {dialogueIdx < dialogueLines.length - 1 ? 'Devam ►' : 'Plaja Git ►'}
            </span>
          </div>
        </>
      )}

      {/* ACT 2: Riding onto Akçakoca Beach */}
      {act === 'ride' && (
        <div className="pointer-events-none absolute inset-x-0 top-10 z-20 flex flex-col items-center px-4 text-center">
          <div className="animate-banner-slam rounded-lg border-y-4 border-[#facc15] bg-[#140b0f]/88 px-8 py-3 shadow-2xl">
            <p className="text-xs font-black tracking-[0.28em] text-[#2dd4bf] uppercase">
              {sandBanner === 'ride'
                ? 'Bisikletle Sahile Dalış!'
                : 'Her Yer Kum Oldu!'}
            </p>
            <h2 className="font-display arcade-title-shadow mt-0.5 text-4xl font-black text-[#fff4de] uppercase md:text-5xl">
              Akçakoca Plajı
            </h2>
          </div>
        </div>
      )}

      {/* ACT 3: Deniz "NE YAPIYORSUN?!" Slam & Portrait */}
      {act === 'ambush' && denizShout && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-10 z-20 flex flex-col items-center px-4 text-center">
            <div className="animate-banner-slam -rotate-2 rounded-xl border-4 border-[#fff4de] bg-gradient-to-b from-[#f43f5e] to-[#9f1239] px-8 py-4 shadow-[0_10px_0_#3f0b1c,0_22px_50px_rgba(0,0,0,0.85)] md:px-12">
              <p className="text-xs font-black tracking-[0.3em] text-[#fde047] uppercase">
                Final Rakip · {deniz.name}
              </p>
              <h1 className="font-display arcade-title-shadow mt-1 text-5xl leading-none font-black tracking-wide text-[#fff7e6] uppercase md:text-7xl">
                NE YAPIYORSUN?!
              </h1>
            </div>
          </div>

          <div className="pointer-events-none absolute right-6 bottom-12 z-20 hidden overflow-hidden rounded-lg border-4 border-[#2dd4bf] bg-[#190b10] shadow-2xl md:block">
            <img
              src={deniz.portrait}
              alt={deniz.name}
              className={`h-36 w-36 ${deniz.portraitClass}`}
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
