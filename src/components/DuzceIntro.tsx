import { useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { FIGHTER_MAP, STAGE_MAP } from '../game/roster';
import { preloadFighterSprites } from '../game/spriteLoader';
import { FighterId } from '../game/types';

const VIEW_W = 1280;
const VIEW_H = 720;

type CutsceneAct = 'dialogue' | 'landing' | 'cyclist';

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface DuzceIntroProps {
  playerId: FighterId;
  scanlines: boolean;
  onComplete: () => void;
}

export function DuzceIntro({ playerId, scanlines, onComplete }: DuzceIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const actRef = useRef<CutsceneAct>('dialogue');
  const dialogueIdxRef = useRef(0);
  const actElapsedRef = useRef(0);

  const [act, setAct] = useState<CutsceneAct>('dialogue');
  const [dialogueIdx, setDialogueIdx] = useState(0);
  const [cyclistShout, setCyclistShout] = useState(false);
  const [landingTag, setLandingTag] = useState<'approach' | 'touchdown' | 'hero'>('approach');

  const player = FIGHTER_MAP[playerId];
  const pilot = FIGHTER_MAP.pilot;
  const cyclist = FIGHTER_MAP.bisikletli;
  const airportStage = STAGE_MAP.havalimani;
  const highwayStage = STAGE_MAP.otoban;

  const dialogueLines = [
    {
      speaker: 'pilot' as const,
      name: pilot.name,
      role: '3M Havalimanı Bossu',
      portrait: pilot.portrait,
      portraitClass: pilot.portraitClass,
      accent: '#f5a623',
      text: 'Ne istiyorsun?!',
    },
    {
      speaker: 'player' as const,
      name: player.name,
      role: player.district,
      portrait: player.portrait,
      portraitClass: player.portraitClass,
      accent: '#38bdf8',
      text: "DÜZCE'YE GİTMEK!",
    },
    {
      speaker: 'pilot' as const,
      name: pilot.name,
      role: '3M Havalimanı Bossu',
      portrait: pilot.portrait,
      portraitClass: pilot.portraitClass,
      accent: '#f5a623',
      text: "Orada havalimanı yok ki! Mecbur Şifalı Su Otobanı'na ineceğiz...",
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
    if (next === 'landing') {
      setLandingTag('approach');
      audio.playUiConfirm();
    } else if (next === 'cyclist') {
      setCyclistShout(false);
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
        switchAct('landing');
      }
      return;
    }
    if (actRef.current === 'landing') {
      switchAct('cyclist');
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
    const airportImg = new Image();
    airportImg.src = airportStage.image;
    const highwayImg = new Image();
    highwayImg.src = highwayStage.image;

    const pSet = preloadFighterSprites(player);
    const pilotSet = preloadFighterSprites(pilot);
    const cSet = preloadFighterSprites(cyclist);

    const smoke: SmokePuff[] = [];
    const sparks: Spark[] = [];

    let touchdownSfx = false;
    let heroLeapt = false;
    let shoutTriggered = false;
    let lastTime = performance.now();
    let rafId = 0;

    const drawJetliner = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      angle: number,
      scale: number,
      elapsed: number,
      landingGear: boolean,
    ) => {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(angle);
      ctx.scale(scale, scale);

      // Engine afterburner / reverse thrust glow
      const flameLen = 36 + Math.sin(elapsed * 45) * 14;
      const flame = ctx.createLinearGradient(-150, 12, -150 - flameLen, 12);
      flame.addColorStop(0, 'rgba(255, 240, 150, 0.95)');
      flame.addColorStop(0.5, 'rgba(249, 115, 22, 0.8)');
      flame.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-132, 6);
      ctx.lineTo(-132 - flameLen, 14);
      ctx.lineTo(-132, 22);
      ctx.closePath();
      ctx.fill();

      // Rear horizontal stabilizer
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-135, -6);
      ctx.lineTo(-175, -18);
      ctx.lineTo(-162, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Red Turkish-inspired tail fin
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-105, -24);
      ctx.lineTo(-164, -96);
      ctx.lineTo(-142, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main white jet fuselage
      const hull = ctx.createLinearGradient(0, -34, 0, 28);
      hull.addColorStop(0, '#f8fafc');
      hull.addColorStop(0.65, '#e2e8f0');
      hull.addColorStop(1, '#94a3b8');
      ctx.fillStyle = hull;
      ctx.beginPath();
      ctx.moveTo(185, 6);
      ctx.quadraticCurveTo(155, -28, 70, -30);
      ctx.lineTo(-125, -24);
      ctx.lineTo(-155, -6);
      ctx.lineTo(-130, 22);
      ctx.lineTo(105, 26);
      ctx.quadraticCurveTo(160, 24, 185, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bold crimson cheatline stripe along fuselage
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-130, 2, 275, 8);

      // Cockpit windows
      ctx.fillStyle = '#0c4a6e';
      ctx.beginPath();
      ctx.moveTo(118, -16);
      ctx.lineTo(152, -10);
      ctx.lineTo(156, 0);
      ctx.lineTo(118, 0);
      ctx.closePath();
      ctx.fill();

      // Passenger cabin windows
      ctx.fillStyle = '#bae6fd';
      for (let i = 0; i < 11; i++) {
        ctx.fillRect(-102 + i * 19, -12, 10, 7);
      }

      // Main swept wing & engine pod
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.moveTo(40, 12);
      ctx.lineTo(-55, 58);
      ctx.lineTo(-82, 54);
      ctx.lineTo(-16, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(-18, 22, 48, 18, 6);
      ctx.fill();
      ctx.stroke();

      // Retractable landing gear wheels
      if (landingGear) {
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(118, 22);
        ctx.lineTo(118, 42);
        ctx.moveTo(-10, 26);
        ctx.lineTo(-10, 44);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(118, 46, 8, 0, Math.PI * 2);
        ctx.arc(-10, 48, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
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

      // Wheels (facing LEFT)
      drawWheel(-48, -34);
      drawWheel(48, -34);

      // Teal & yellow road-bike frame
      ctx.strokeStyle = '#0d9488';
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(48, -34); // rear hub
      ctx.lineTo(2, -34); // bottom bracket
      ctx.lineTo(-34, -78); // head tube top
      ctx.lineTo(-48, -34); // front fork
      ctx.moveTo(2, -34);
      ctx.lineTo(18, -82); // seat post
      ctx.lineTo(-34, -78); // top tube
      ctx.lineTo(18, -82);
      ctx.lineTo(48, -34); // seat stay
      ctx.stroke();

      // Seat & drop handlebars
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(8, -88);
      ctx.lineTo(30, -88);
      ctx.moveTo(-34, -78);
      ctx.lineTo(-44, -92);
      ctx.lineTo(-28, -92);
      ctx.stroke();

      ctx.restore();
    };

    const spawnLandingBurst = (x: number, y: number, heavy: boolean) => {
      const count = heavy ? 12 : 4;
      for (let i = 0; i < count; i++) {
        smoke.push({
          x: x + (Math.random() - 0.5) * 42,
          y: y - Math.random() * 10,
          vx: 80 + Math.random() * 200,
          vy: -25 - Math.random() * 90,
          r: 14 + Math.random() * 24,
          life: 0.65 + Math.random() * 0.45,
          maxLife: 1.0,
          color: 'rgba(248, 250, 252, 0.72)',
        });
      }
      const sc = heavy ? 18 : 6;
      for (let i = 0; i < sc; i++) {
        sparks.push({
          x: x + (Math.random() - 0.5) * 30,
          y,
          vx: 140 + Math.random() * 340,
          vy: -90 - Math.random() * 220,
          life: 0.28 + Math.random() * 0.25,
          maxLife: 0.5,
        });
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      actElapsedRef.current += dt;
      const t = actElapsedRef.current;
      const currentAct = actRef.current;

      // Update smoke & sparks
      for (let i = smoke.length - 1; i >= 0; i--) {
        const s = smoke[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.r += 18 * dt;
        s.life -= dt;
        if (s.life <= 0) smoke.splice(i, 1);
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 680 * dt;
        sp.life -= dt;
        if (sp.life <= 0) sparks.splice(i, 1);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.clearRect(0, 0, VIEW_W, VIEW_H);

        if (currentAct === 'dialogue') {
          // ===== ACT 1: POST-FIGHT CONVERSATION AT İSTANBUL HAVALİMANI =====
          if (airportImg.complete && airportImg.naturalWidth > 0) {
            ctx.drawImage(airportImg, 0, 0, VIEW_W, VIEW_H);
          } else {
            ctx.fillStyle = '#181014';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }
          ctx.fillStyle = 'rgba(14, 9, 12, 0.34)';
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);

          // Hero on the left
          if (pSet.idle.ready) {
            const ph = 258;
            const pw = Math.round((pSet.idle.width / pSet.idle.height) * ph);
            const bob = dialogueIdxRef.current === 1 ? Math.sin(t * 9) * 4 : Math.sin(t * 2.6) * 2;
            ctx.save();
            ctx.translate(310, 588);
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(0, 0, 62, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(pSet.idle.canvas, Math.round(-pw * pSet.idle.anchorX), Math.round(-ph + bob), pw, ph);
            ctx.imageSmoothingEnabled = true;
            ctx.restore();
          }

          // Towering defeated Büyük Pilot on the right (slightly bowed/panting)
          const pFrame = pilotSet.koHit.ready && dialogueIdxRef.current === 0 ? pilotSet.koHit : pilotSet.idle;
          if (pFrame.ready) {
            const bh = 372;
            const bw = Math.round((pFrame.width / pFrame.height) * bh);
            const bob = Math.sin(t * 2.2) * 3;
            ctx.save();
            ctx.translate(930, 590);
            ctx.fillStyle = 'rgba(0,0,0,0.52)';
            ctx.beginPath();
            ctx.ellipse(0, 0, 96, 18, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.scale(-1, 1);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(pFrame.canvas, Math.round(-bw * pFrame.anchorX), Math.round(-bh + bob), bw, bh);
            ctx.imageSmoothingEnabled = true;
            ctx.restore();
          }
        } else if (currentAct === 'landing') {
          // ===== ACT 2: JETLINER LANDING ON DÜZCE ŞİFALI SU OTOBANI =====
          let shake = 0;
          if (t >= 1.4 && t < 2.2) shake = 14 * (1 - (t - 1.4) / 0.8);
          ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

          if (highwayImg.complete && highwayImg.naturalWidth > 0) {
            ctx.drawImage(highwayImg, 0, 0, VIEW_W, VIEW_H);
          } else {
            ctx.fillStyle = '#2b1912';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }

          // Plane glides steeply from top-right to runway center-left asphalt!
          const descendT = Math.min(1, t / 1.45);
          const brakeT = Math.max(0, Math.min(1, (t - 1.45) / 1.55));
          const easeDesc = 1 - Math.pow(1 - descendT, 2.2);
          const easeBrake = 1 - Math.pow(1 - brakeT, 2.6);

          let planeX = 1420 - easeDesc * 540;
          let planeY = 120 + easeDesc * 425;
          let planeAngle = -0.18 * (1 - easeDesc);
          if (t >= 1.45) {
            planeX = 880 - easeBrake * 520;
            planeY = 545 - Math.sin(brakeT * Math.PI) * 5;
            planeAngle = Math.sin(brakeT * Math.PI * 2) * 0.025;
          }

          // Dynamic ground contact shadow under plane
          const shadowScale = Math.max(0.25, 1 - (545 - planeY) / 480);
          ctx.fillStyle = `rgba(14, 8, 6, ${0.46 * shadowScale})`;
          ctx.beginPath();
          ctx.ellipse(planeX, 608, 195 * shadowScale, 20 * shadowScale, 0, 0, Math.PI * 2);
          ctx.fill();

          // Touchdown burst SFX & smoke sparks!
          if (t >= 1.42 && !touchdownSfx) {
            touchdownSfx = true;
            audio.playKO();
            setLandingTag('touchdown');
            spawnLandingBurst(planeX + 100, 598, true);
          }
          if (t >= 1.45 && t < 2.75 && Math.random() < 0.72) {
            spawnLandingBurst(planeX + 110, 600, false);
          }
          if (t >= 2.8 && !heroLeapt) {
            heroLeapt = true;
            setLandingTag('hero');
          }

          drawJetliner(ctx, planeX, planeY, planeAngle, 1.18, t, true);

          // Skid marks fading on the Düzce highway asphalt
          if (t >= 1.45) {
            const skidLen = easeBrake * 520;
            ctx.fillStyle = 'rgba(20, 14, 12, 0.55)';
            ctx.fillRect(planeX + 10, 602, skidLen, 5);
            ctx.fillRect(planeX + 110, 608, skidLen * 0.9, 4);
          }

          // Player leaps down from the stopped plane onto the asphalt!
          if (t >= 2.8) {
            const leapT = Math.min(1, (t - 2.8) / 0.55);
            const lx = 340 + leapT * 50;
            const ly = 540 - Math.sin(leapT * Math.PI) * 110 + leapT * 102;
            if (pSet.idle.ready) {
              const ph = 246;
              const pw = Math.round((pSet.idle.width / pSet.idle.height) * ph);
              ctx.save();
              ctx.translate(Math.round(lx), Math.round(ly));
              ctx.fillStyle = 'rgba(0,0,0,0.45)';
              ctx.beginPath();
              ctx.ellipse(0, Math.max(0, 642 - ly), 52, 12, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(pSet.idle.canvas, Math.round(-pw * pSet.idle.anchorX), -ph, pw, ph);
              ctx.imageSmoothingEnabled = true;
              ctx.restore();
            }
          }

          // Tire smoke & asphalt sparks
          for (const s of smoke) {
            const a = Math.max(0, s.life / s.maxLife);
            ctx.fillStyle = s.color.replace('0.72', String((a * 0.68).toFixed(2)));
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
          }
          for (const sp of sparks) {
            const a = Math.max(0, sp.life / sp.maxLife);
            ctx.fillStyle = `rgba(254, 240, 138, ${a})`;
            ctx.fillRect(sp.x, sp.y, 7, 3);
          }

          // Auto-transition to Bisikletli Adam ambush!
          if (t >= 4.0) {
            switchAct('cyclist');
          }
        } else {
          // ===== ACT 3: BİSİKLETLİ ADAM BURSTS IN & SHOUTS "NE YAPIYON?!" =====
          const shouting = t >= 1.18;
          let shake = 0;
          if (t >= 0.72 && t < 1.18) shake = 9 * (1 - (t - 0.72) / 0.46);
          else if (shouting && t < 1.75) shake = 16 * (1 - (t - 1.18) / 0.57);
          ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

          if (highwayImg.complete && highwayImg.naturalWidth > 0) {
            ctx.drawImage(highwayImg, 0, 0, VIEW_W, VIEW_H);
          } else {
            ctx.fillStyle = '#2b1912';
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
          }

          // Parked jet nose peeking from the left edge of the highway
          drawJetliner(ctx, 130, 520, 0, 1.0, t, true);

          // Dramatic darkening + fiery speed lines during shout!
          if (shouting) {
            ctx.fillStyle = 'rgba(12, 8, 12, 0.52)';
            ctx.fillRect(-60, -60, VIEW_W + 120, VIEW_H + 120);

            const cx = 860;
            const cy = 430;
            for (let i = 0; i < 36; i++) {
              const ang = (i / 36) * Math.PI * 2 + t * 1.4;
              const len = 340 + ((i * 71) % 380);
              ctx.strokeStyle =
                i % 2 === 0 ? 'rgba(34, 211, 238, 0.72)' : 'rgba(250, 204, 21, 0.68)';
              ctx.lineWidth = i % 3 === 0 ? 7 : 3;
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(ang) * 140, cy + Math.sin(ang) * 140);
              ctx.lineTo(cx + Math.cos(ang) * len * 2.1, cy + Math.sin(ang) * len * 2.1);
              ctx.stroke();
            }

            const rt = Math.min(1, (t - 1.18) * 1.8);
            if (rt < 1) {
              ctx.strokeStyle = `rgba(250, 204, 21, ${(1 - rt) * 0.9})`;
              ctx.lineWidth = 10 * (1 - rt) + 2;
              ctx.beginPath();
              ctx.arc(cx, cy, 50 + rt * 520, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          // Hero standing on the left highway lane
          if (pSet.idle.ready) {
            const ph = 248;
            const pw = Math.round((pSet.idle.width / pSet.idle.height) * ph);
            const kb = shouting ? Math.min(26, (t - 1.18) * 80) : 0;
            ctx.save();
            ctx.translate(310 - kb, 646);
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(0, 0, 56, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(pSet.idle.canvas, Math.round(-pw * pSet.idle.anchorX), -ph, pw, ph);
            ctx.imageSmoothingEnabled = true;
            ctx.restore();
          }

          // Bisikletli Adam racing in from the right on his road bike, braking hard!
          const rideT = Math.min(1, t / 0.88);
          const rideEase = 1 - Math.pow(1 - rideT, 3);
          const bikeX = 1420 - rideEase * 560;
          const brakeLean = rideT >= 0.72 && !shouting ? 0.14 * (1 - (rideT - 0.72) / 0.28) : 0;

          if (rideT >= 0.7 && !shouting && Math.random() < 0.75) {
            spawnLandingBurst(bikeX + 20, 636, false);
          }
          if (shouting && !shoutTriggered) {
            shoutTriggered = true;
            audio.playSuperFlash();
            setCyclistShout(true);
          }

          // Draw road bike parked right beside/behind him
          drawBicycle(
            ctx,
            shouting ? 965 : bikeX,
            644,
            shouting ? 0 : -t * 16,
            shouting ? 0.08 : brakeLean,
          );

          const cFrame = shouting
            ? cSet.special.ready
              ? cSet.special
              : cSet.idle
            : cSet.idle;

          if (cFrame.ready) {
            const ch = 266;
            const cw = Math.round((cFrame.width / cFrame.height) * ch);
            const cxPos = shouting ? 860 : bikeX;
            const cyPos = shouting ? 644 : 582;

            if (shouting) {
              const aura = ctx.createRadialGradient(cxPos, cyPos - 130, 18, cxPos, cyPos - 130, 210);
              aura.addColorStop(0, 'rgba(34, 211, 238, 0.72)');
              aura.addColorStop(0.5, 'rgba(250, 204, 21, 0.36)');
              aura.addColorStop(1, 'rgba(34, 211, 238, 0)');
              ctx.fillStyle = aura;
              ctx.beginPath();
              ctx.arc(cxPos, cyPos - 130, 210, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.save();
            ctx.translate(Math.round(cxPos), Math.round(cyPos));
            if (shouting) {
              ctx.fillStyle = 'rgba(0,0,0,0.5)';
              ctx.beginPath();
              ctx.ellipse(0, 0, 68, 16, 0, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.scale(-1, 1); // Face LEFT directly toward player!
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(cFrame.canvas, Math.round(-cw * cFrame.anchorX), -ch, cw, ch);
            ctx.imageSmoothingEnabled = true;
            ctx.restore();
          }

          // Tire dust puffs & sparks
          for (const s of smoke) {
            const a = Math.max(0, s.life / s.maxLife);
            ctx.fillStyle = `rgba(248, 250, 252, ${a * 0.6})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
          }
          for (const sp of sparks) {
            const a = Math.max(0, sp.life / sp.maxLife);
            ctx.fillStyle = `rgba(254, 240, 138, ${a})`;
            ctx.fillRect(sp.x, sp.y, 7, 3);
          }

          // Bright flash right as "NE YAPIYON?!" slams in
          if (shouting && t < 1.38) {
            ctx.fillStyle = 'rgba(224, 242, 254, 0.5)';
            ctx.fillRect(-60, -60, VIEW_W + 120, VIEW_H + 120);
          }

          if (t >= 3.45) {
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
  }, [airportStage.image, highwayStage.image, player, pilot, cyclist]);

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

      {/* ACT 1: Dialogue Box */}
      {act === 'dialogue' && (
        <>
          <div className="pointer-events-none absolute top-5 left-1/2 z-20 -translate-x-1/2 rounded-md border-2 border-[#f5a623]/80 bg-[#140d11]/90 px-5 py-1.5 text-center shadow-lg">
            <p className="font-display text-lg font-black tracking-widest text-[#ffe27a] uppercase">
              İstanbul Havalimanı · Boss Zaferi Sonrası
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
              {dialogueIdx < dialogueLines.length - 1 ? 'Devam ►' : 'Uçağa Bin ►'}
            </span>
          </div>
        </>
      )}

      {/* ACT 2: Highway Landing Title */}
      {act === 'landing' && (
        <div className="pointer-events-none absolute inset-x-0 top-10 z-20 flex flex-col items-center px-4 text-center">
          <div className="animate-banner-slam rounded-lg border-y-4 border-[#f5a623] bg-[#140b0f]/90 px-8 py-3 shadow-2xl">
            <p className="text-xs font-black tracking-[0.28em] text-[#38bdf8] uppercase">
              {landingTag === 'approach'
                ? 'Acil İniş · Düzce İstikameti'
                : landingTag === 'touchdown'
                  ? 'Frenler Kilitlendi!'
                  : 'İniş Tamamlandı'}
            </p>
            <h2 className="font-display arcade-title-shadow mt-0.5 text-4xl font-black text-[#fff4de] uppercase md:text-5xl">
              Düzce · Şifalı Su Otobanı
            </h2>
          </div>
        </div>
      )}

      {/* ACT 3: Bisikletli Adam "NE YAPIYON?!" Slam */}
      {act === 'cyclist' && cyclistShout && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-10 z-20 flex flex-col items-center px-4 text-center">
            <div className="animate-banner-slam -rotate-2 rounded-xl border-4 border-[#fff4de] bg-gradient-to-b from-[#0d9488] to-[#115e59] px-8 py-4 shadow-[0_10px_0_#062c2b,0_22px_50px_rgba(0,0,0,0.85)] md:px-12">
              <p className="text-xs font-black tracking-[0.3em] text-[#fde047] uppercase">
                Sürpriz Rakip · {cyclist.name}
              </p>
              <h1 className="font-display arcade-title-shadow mt-1 text-5xl leading-none font-black tracking-wide text-[#fff7e6] uppercase md:text-7xl">
                NE YAPIYON?!
              </h1>
            </div>
          </div>

          <div className="pointer-events-none absolute right-6 bottom-12 z-20 hidden overflow-hidden rounded-lg border-4 border-[#facc15] bg-[#0b1f1e] shadow-2xl md:block">
            <img
              src={cyclist.portrait}
              alt={cyclist.name}
              className={`h-36 w-36 ${cyclist.portraitClass}`}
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
