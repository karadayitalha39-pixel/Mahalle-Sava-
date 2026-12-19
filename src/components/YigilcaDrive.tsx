import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, FastForward } from 'lucide-react';
import { audio } from '../game/audio';
import { FIGHTER_MAP, STAGE_MAP } from '../game/roster';
import { FighterId } from '../game/types';

interface YigilcaDriveProps {
  playerId: FighterId;
  scanlines: boolean;
  onComplete: () => void;
}

type DriveAct = 'goodbye' | 'drive' | 'arrival';

type ObstacleKind = 'carBlue' | 'carWhite' | 'tractor' | 'cone' | 'hazelnutSack';

interface RoadObstacle {
  id: number;
  lane: number; // -1..1 normalized across road width
  y: number;
  speed: number;
  kind: ObstacleKind;
  w: number;
  h: number;
  hit: boolean;
}

interface RoadPickup {
  id: number;
  lane: number;
  y: number;
  collected: boolean;
}

interface RoadParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface Callout {
  text: string;
  x: number;
  y: number;
  life: number;
  color: string;
}

// True low-resolution 16-bit arcade pixel buffer (4x crisp integer scale -> 1280x720)
const PIX_W = 320;
const PIX_H = 180;
const ROAD_HALF_W = 60;
const TARGET_KM = 18;

export function YigilcaDrive({ playerId, scanlines, onComplete }: YigilcaDriveProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [act, setAct] = useState<DriveAct>('goodbye');
  const [km, setKm] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(95);
  const [turboActive, setTurboActive] = useState(false);

  const actRef = useRef<DriveAct>('goodbye');
  const completedRef = useRef(false);
  const inputRef = useRef({ left: false, right: false, up: false, down: false });

  const player = FIGHTER_MAP[playerId];
  const deniz = FIGHTER_MAP.deniz;
  const siyasetci = FIGHTER_MAP.siyasetci;
  const beachStage = STAGE_MAP.akcakoca;
  const yigilcaStage = STAGE_MAP.yigilca;

  actRef.current = act;

  const finishSequence = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    audio.playUiConfirm();
    onComplete();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') inputRef.current.up = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') inputRef.current.down = true;
      if (e.code === 'Enter' || e.code === 'Space') {
        if (actRef.current === 'goodbye') {
          audio.unlock();
          audio.playUiConfirm();
          setAct('drive');
        } else if (actRef.current === 'arrival') {
          finishSequence();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') inputRef.current.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') inputRef.current.down = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (act === 'goodbye') {
      const id = window.setTimeout(() => setAct('drive'), 4200);
      return () => window.clearTimeout(id);
    }
    if (act === 'arrival') {
      const id = window.setTimeout(() => finishSequence(), 3800);
      return () => window.clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act]);

  // True 16-bit low-res pixel-art top-down highway canvas loop
  useEffect(() => {
    if (act !== 'drive') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    let rafId = 0;
    let lastTime = performance.now();
    let distance = 0;
    const targetMeters = TARGET_KM * 1000;
    let scrollY = 0;
    let playerLane = 0;
    let steerShift = 0;
    let speed = 165; // pixel-space scroll speed (px/sec on 320x180 grid)
    let turboTimer = 0;
    let shakeTimer = 0;
    let bumpSlowTimer = 0;
    let spawnTimer = 0.55;
    let pickupTimer = 2.0;
    let nextId = 1;
    let uiTick = 0;
    let frameTick = 0;

    const obstacles: RoadObstacle[] = [];
    const pickups: RoadPickup[] = [];
    const particles: RoadParticle[] = [];
    const callouts: Callout[] = [];

    const px = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    const roadCenterX = (y: number, dist: number): number => {
      const phase = dist * 0.00055 - y * 0.0056;
      const curveAmp = 24 * Math.min(1, dist / 2400);
      return PIX_W / 2 + Math.sin(phase) * curveAmp + Math.sin(phase * 0.43) * curveAmp * 0.45;
    };

    // Crisp chunky pixel-art top-down car sprite (14x26 px)
    const drawPixelCar = (
      cx: number,
      cy: number,
      bodyMain: string,
      bodyLight: string,
      bodyDark: string,
      roof: string,
      isPlayer: boolean,
      lean: number,
    ) => {
      const x = Math.round(cx) - 7;
      const y = Math.round(cy) - 13;
      const bank = Math.round(lean);

      // Ground drop shadow
      px(x + 2, y + 2, 14, 26, 'rgba(10,8,12,0.55)');

      // Headlight cone pixels for player car
      if (isPlayer) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
        for (let row = 0; row < 10; row++) {
          const hw = 5 + row;
          ctx.fillRect(Math.round(cx) - hw + bank, y - 3 - row * 3, hw * 2, 3);
        }
      }

      // Tires (chunky pixel black rectangles)
      px(x - 1, y + 3, 2, 6, '#09090b');
      px(x + 13, y + 3, 2, 6, '#09090b');
      px(x - 1, y + 17, 2, 6, '#09090b');
      px(x + 13, y + 17, 2, 6, '#09090b');

      // Dark 1px arcade outline
      px(x + 1, y - 1, 12, 28, '#0b0709');
      px(x - 1 + 1, y, 14, 26, '#0b0709');

      // Body fill + side shading
      px(x + 1, y, 12, 26, bodyMain);
      px(x, y + 2, 14, 22, bodyMain);
      px(x + 1, y + 1, 2, 24, bodyLight);
      px(x + 11, y + 1, 2, 24, bodyDark);

      // Racing stripe for player's red sedan
      if (isPlayer) {
        px(x + 6 + bank, y, 2, 26, '#fef3c7');
      }

      // Windshields (pixel glass + cyan specular bar)
      px(x + 2, y + 6, 10, 4, '#0f172a');
      px(x + 3, y + 7, 3, 2, '#7dd3fc');
      px(x + 3, y + 17, 8, 3, '#0f172a');
      px(x + 4, y + 18, 2, 1, '#38bdf8');

      // Roof panel
      px(x + 2 + bank, y + 10, 10, 7, roof);
      px(x + 3 + bank, y + 11, 8, 5, bodyLight);

      if (isPlayer) {
        // Headlights
        px(x + 2, y, 3, 2, '#fef08a');
        px(x + 9, y, 3, 2, '#fef08a');
        // Brake lights
        const brk = inputRef.current.down ? '#ff3b30' : '#b91c1c';
        px(x + 2, y + 24, 3, 2, brk);
        px(x + 9, y + 24, 3, 2, brk);
        // Twin turbo flames
        if (turboTimer > 0) {
          const fl = 4 + (frameTick % 4) * 2;
          px(x + 3, y + 26, 2, fl, '#38bdf8');
          px(x + 3, y + 26, 1, Math.max(2, fl - 2), '#e0f2fe');
          px(x + 9, y + 26, 2, fl, '#38bdf8');
          px(x + 9, y + 26, 1, Math.max(2, fl - 2), '#e0f2fe');
        }
      } else {
        px(x + 2, y + 24, 3, 2, '#dc2626');
        px(x + 9, y + 24, 3, 2, '#dc2626');
      }
    };

    // Crisp pixel-art yellow Turkish tractor
    const drawPixelTractor = (cx: number, cy: number) => {
      const x = Math.round(cx) - 8;
      const y = Math.round(cy) - 12;
      px(x + 2, y + 2, 16, 24, 'rgba(10,8,12,0.55)');
      // Big chunky rear wheels + treads
      px(x - 2, y + 12, 4, 11, '#09090b');
      px(x + 14, y + 12, 4, 11, '#09090b');
      px(x - 2, y + 14 + (frameTick % 2), 4, 1, '#334155');
      px(x + 14, y + 14 + (frameTick % 2), 4, 1, '#334155');
      // Small front wheels
      px(x + 1, y + 2, 2, 5, '#09090b');
      px(x + 13, y + 2, 2, 5, '#09090b');
      // Outline & body
      px(x + 3, y, 10, 23, '#0b0709');
      px(x + 4, y + 1, 8, 21, '#eab308');
      px(x + 4, y + 1, 2, 12, '#fde047');
      px(x + 6, y + 3, 4, 3, '#713f12'); // hood grille
      // Cabin roof
      px(x + 2, y + 11, 12, 9, '#0b0709');
      px(x + 3, y + 12, 10, 7, '#f1f5f9');
      px(x + 4, y + 13, 8, 2, '#94a3b8');
    };

    // Pixel burlap hazelnut sack
    const drawPixelSack = (cx: number, cy: number) => {
      const x = Math.round(cx) - 6;
      const y = Math.round(cy) - 5;
      px(x + 1, y + 2, 12, 9, 'rgba(10,8,12,0.45)');
      px(x + 1, y, 10, 10, '#1c1917');
      px(x, y + 2, 12, 6, '#1c1917');
      px(x + 2, y + 1, 8, 8, '#a16207');
      px(x + 1, y + 3, 10, 4, '#ca8a04');
      px(x + 3, y + 3, 6, 2, '#fde68a');
      px(x + 4, y + 5, 4, 1, '#78350f');
    };

    // Pixel traffic cone
    const drawPixelCone = (cx: number, cy: number) => {
      const x = Math.round(cx) - 4;
      const y = Math.round(cy) - 4;
      px(x + 1, y + 1, 9, 9, 'rgba(10,8,12,0.45)');
      px(x, y, 8, 8, '#0b0709');
      px(x + 1, y + 1, 6, 6, '#ea580c');
      px(x + 2, y + 2, 4, 4, '#f8fafc');
      px(x + 3, y + 3, 2, 2, '#ea580c');
    };

    // Pixel lightning turbo pickup
    const drawPixelPickup = (cx: number, cy: number) => {
      const bob = Math.round(Math.sin(frameTick * 0.25) * 1.5);
      const x = Math.round(cx) - 5;
      const y = Math.round(cy) - 5 + bob;
      // Glow halo
      px(x - 1, y - 1, 12, 12, 'rgba(250, 204, 21, 0.35)');
      // Coin outline & body
      px(x + 1, y, 8, 10, '#0b0709');
      px(x, y + 1, 10, 8, '#0b0709');
      px(x + 1, y + 1, 8, 8, '#f59e0b');
      px(x + 2, y + 2, 6, 6, '#facc15');
      // Crisp pixel bolt icon
      px(x + 5, y + 2, 2, 2, '#fffbeb');
      px(x + 3, y + 4, 4, 2, '#fffbeb');
      px(x + 4, y + 6, 2, 2, '#fffbeb');
    };

    // Chunky pixel-art hazelnut / pine tree canopy
    const drawPixelTree = (cx: number, cy: number, isPine: boolean) => {
      const x = Math.round(cx);
      const y = Math.round(cy);
      // Shadow
      px(x - 7, y - 5, 16, 14, 'rgba(5,18,8,0.42)');
      // Outer dark canopy
      px(x - 6, y - 8, 12, 16, '#052e16');
      px(x - 8, y - 6, 16, 12, '#052e16');
      // Mid foliage
      px(x - 5, y - 7, 10, 14, isPine ? '#14532d' : '#166534');
      px(x - 7, y - 5, 14, 10, isPine ? '#14532d' : '#166534');
      // Sunlit pixel highlight clusters
      px(x - 4, y - 5, 4, 4, '#22c55e');
      px(x - 1, y - 3, 4, 3, isPine ? '#16a34a' : '#4ade80');
      // Tiny hazelnut dots on coastal/Düzce trees!
      if (!isPine) {
        px(x + 2, y + 1, 2, 2, '#f59e0b');
        px(x - 3, y + 2, 2, 2, '#d97706');
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      frameTick++;

      const steerDir = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0);
      playerLane = Math.max(-0.88, Math.min(0.88, playerLane + steerDir * 1.9 * dt));
      steerShift += (steerDir - steerShift) * Math.min(1, dt * 12);

      const targetBase = inputRef.current.up ? 235 : inputRef.current.down ? 110 : 172;
      const desiredSpeed =
        bumpSlowTimer > 0
          ? 90
          : turboTimer > 0
            ? Math.max(targetBase, 280)
            : targetBase;
      speed += (desiredSpeed - speed) * Math.min(1, dt * 5);

      if (turboTimer > 0) turboTimer = Math.max(0, turboTimer - dt);
      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
      if (bumpSlowTimer > 0) bumpSlowTimer = Math.max(0, bumpSlowTimer - dt);

      scrollY += speed * dt;
      distance += speed * 5.8 * dt;

      const playerY = PIX_H - 34;
      const playerCX = roadCenterX(playerY, distance);
      const playerX = playerCX + playerLane * (ROAD_HALF_W - 11);

      // Pixel exhaust puffs
      if (Math.random() < (turboTimer > 0 ? 0.9 : 0.35)) {
        particles.push({
          x: playerX + (Math.random() - 0.5) * 6,
          y: playerY + 13,
          vx: (Math.random() - 0.5) * 14,
          vy: 35 + Math.random() * 25,
          life: 0.32,
          maxLife: 0.32,
          size: turboTimer > 0 ? 3 : 2,
          color: turboTimer > 0 ? '#7dd3fc' : '#e7e5e4',
        });
      }

      // Spawn obstacles
      spawnTimer -= dt;
      if (spawnTimer <= 0 && distance < targetMeters - 1200) {
        const lanes = [-0.7, 0, 0.7];
        const lane = lanes[Math.floor(Math.random() * lanes.length)];
        const roll = Math.random();
        let kind: ObstacleKind = 'carBlue';
        let w = 14;
        let h = 25;
        let oSpeed = 65;
        if (roll < 0.25) {
          kind = 'carBlue';
          oSpeed = 66;
        } else if (roll < 0.48) {
          kind = 'carWhite';
          oSpeed = 74;
        } else if (roll < 0.68) {
          kind = 'tractor';
          w = 16;
          h = 23;
          oSpeed = 35;
        } else if (roll < 0.84) {
          kind = 'hazelnutSack';
          w = 12;
          h = 10;
          oSpeed = 0;
        } else {
          kind = 'cone';
          w = 8;
          h = 8;
          oSpeed = 0;
        }
        obstacles.push({
          id: nextId++,
          lane,
          y: -30,
          speed: oSpeed,
          kind,
          w,
          h,
          hit: false,
        });
        spawnTimer = Math.max(0.45, 0.9 - (distance / targetMeters) * 0.35) + Math.random() * 0.28;
      }

      // Spawn turbo pickups
      pickupTimer -= dt;
      if (pickupTimer <= 0 && distance < targetMeters - 1500) {
        const lanes = [-0.66, 0, 0.66];
        pickups.push({
          id: nextId++,
          lane: lanes[Math.floor(Math.random() * lanes.length)],
          y: -16,
          collected: false,
        });
        pickupTimer = 2.5 + Math.random() * 1.5;
      }

      // Update obstacles & collisions
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.y += (speed - o.speed) * dt;
        const cx = roadCenterX(o.y, distance);
        const ox = cx + o.lane * (ROAD_HALF_W - 11);
        if (!o.hit && Math.abs(ox - playerX) < (o.w + 11) * 0.46 && Math.abs(o.y - playerY) < (o.h + 22) * 0.42) {
          o.hit = true;
          shakeTimer = 0.28;
          bumpSlowTimer = 0.55;
          turboTimer = 0;
          audio.playBlock();
          callouts.push({
            text: o.kind === 'hazelnutSack' ? 'FINDIK!' : o.kind === 'tractor' ? 'TRAKTÖR!' : 'DİKKAT!',
            x: playerX,
            y: playerY - 18,
            life: 0.78,
            color: '#f97316',
          });
          for (let k = 0; k < 10; k++) {
            const ang = Math.random() * Math.PI * 2;
            particles.push({
              x: ox,
              y: o.y,
              vx: Math.cos(ang) * 52,
              vy: Math.sin(ang) * 52,
              life: 0.36,
              maxLife: 0.36,
              size: 2,
              color: k % 2 === 0 ? '#fef08a' : '#fb923c',
            });
          }
        }
        if (o.y > PIX_H + 40) obstacles.splice(i, 1);
      }

      // Update pickups
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i];
        p.y += speed * dt;
        const cx = roadCenterX(p.y, distance);
        const pxPos = cx + p.lane * (ROAD_HALF_W - 11);
        if (!p.collected && Math.hypot(pxPos - playerX, p.y - playerY) < 14) {
          p.collected = true;
          turboTimer = 2.1;
          bumpSlowTimer = 0;
          audio.playUiConfirm();
          callouts.push({
            text: 'TURBO!',
            x: playerX,
            y: playerY - 18,
            life: 0.85,
            color: '#38bdf8',
          });
        }
        if (p.collected || p.y > PIX_H + 20) pickups.splice(i, 1);
      }

      // Update particles & callouts
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      for (let i = callouts.length - 1; i >= 0; i--) {
        callouts[i].y -= 22 * dt;
        callouts[i].life -= dt;
        if (callouts[i].life <= 0) callouts.splice(i, 1);
      }

      // ===== RENDER 16-BIT PIXEL ART FRAME =====
      ctx.save();
      if (shakeTimer > 0) {
        ctx.translate(Math.round((Math.random() - 0.5) * 6), Math.round((Math.random() - 0.5) * 4));
      }

      const progress = Math.min(1, distance / targetMeters);
      // Terrain shifts: Akçakoca coastal grass -> Düzce hazelnut green -> Yığılca pine green
      const grassA = progress < 0.28 ? '#2f7a4f' : progress < 0.65 ? '#24683b' : '#1b5332';
      const grassB = progress < 0.28 ? '#286a44' : progress < 0.65 ? '#1f5a33' : '#17472b';

      px(0, 0, PIX_W, PIX_H, grassA);

      // Horizontal alternating retro grass bands + pixel tufts
      const stripeH = 18;
      const stripeOff = Math.floor(scrollY) % (stripeH * 2);
      for (let y = -stripeH * 2 + stripeOff; y < PIX_H + stripeH; y += stripeH * 2) {
        px(0, y, PIX_W, stripeH, grassB);
      }

      // Akçakoca sea on far left when leaving the beach
      if (progress < 0.34) {
        const seaW = Math.round(Math.max(0, 68 * (1 - progress / 0.34)));
        px(0, 0, seaW, PIX_H, '#0284c7');
        for (let y = -16 + (Math.floor(scrollY * 0.5) % 24); y < PIX_H + 16; y += 24) {
          px(4, y, Math.max(0, seaW - 14), 2, '#38bdf8');
          px(10, y + 6, Math.max(0, seaW - 22), 1, '#e0f2fe');
        }
        // Dithered sandy shoreline
        px(seaW, 0, 7, PIX_H, '#fde68a');
        px(seaW + 7, 0, 2, PIX_H, '#d97706');
      }

      // Winding pixel asphalt highway row-by-row (true OutRun/SNES strip look!)
      const stripH = 4;
      for (let y = 0; y < PIX_H; y += stripH) {
        const cx = Math.round(roadCenterX(y, distance));
        const band = Math.floor((y - scrollY) / 14);
        const curbCol = ((band % 2) + 2) % 2 === 0 ? '#dc2626' : '#f8fafc';

        // Dirt shoulder
        px(cx - ROAD_HALF_W - 6, y, (ROAD_HALF_W + 6) * 2, stripH, '#78350f');
        // Alternating red/white rally curbs
        px(cx - ROAD_HALF_W - 3, y, 3, stripH, curbCol);
        px(cx + ROAD_HALF_W, y, 3, stripH, curbCol);
        // Asphalt surface with slight texture stripes
        px(cx - ROAD_HALF_W, y, ROAD_HALF_W * 2, stripH, band % 2 === 0 ? '#27272a' : '#2f2f35');
        // Dashed yellow 3-lane markers
        if (((band % 2) + 2) % 2 === 0) {
          px(cx - 21, y, 2, stripH, '#facc15');
          px(cx + 19, y, 2, stripH, '#facc15');
        }
      }

      // Roadside pixel hazelnut & pine trees
      const treeStep = 32;
      const treeOff = Math.floor(scrollY) % treeStep;
      for (let y = -treeStep + treeOff; y < PIX_H + treeStep; y += treeStep) {
        const cx = roadCenterX(y, distance);
        const idx = Math.round((scrollY - y) / treeStep);
        const leftX = cx - ROAD_HALF_W - 22 - (Math.abs(idx * 17) % 26);
        const rightX = cx + ROAD_HALF_W + 22 + (Math.abs(idx * 23) % 26);
        if (leftX > 10 && progress > 0.08) drawPixelTree(leftX, y, progress > 0.58);
        if (rightX < PIX_W - 10) drawPixelTree(rightX, y, progress > 0.58);
      }

      // Pickups & Obstacles
      for (const p of pickups) {
        if (!p.collected) drawPixelPickup(roadCenterX(p.y, distance) + p.lane * (ROAD_HALF_W - 11), p.y);
      }
      for (const o of obstacles) {
        const ox = roadCenterX(o.y, distance) + o.lane * (ROAD_HALF_W - 11);
        if (o.kind === 'carBlue') {
          drawPixelCar(ox, o.y, '#2563eb', '#60a5fa', '#1e40af', '#1d4ed8', false, 0);
        } else if (o.kind === 'carWhite') {
          drawPixelCar(ox, o.y, '#e2e8f0', '#ffffff', '#94a3b8', '#cbd5e1', false, 0);
        } else if (o.kind === 'tractor') {
          drawPixelTractor(ox, o.y);
        } else if (o.kind === 'hazelnutSack') {
          drawPixelSack(ox, o.y);
        } else {
          drawPixelCone(ox, o.y);
        }
      }

      // Square pixel exhaust & hit spark particles
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        px(pt.x, pt.y, pt.size, pt.size, pt.color);
      }
      ctx.globalAlpha = 1;

      // Player's red arcade sedan
      drawPixelCar(playerX, playerY, '#dc2626', '#f87171', '#991b1b', '#b91c1c', true, steerShift);

      // Finish banner when approaching Yığılca
      if (progress > 0.91) {
        const bannerY = Math.round(((progress - 0.91) / 0.09) * (playerY - 6));
        const bcx = Math.round(roadCenterX(bannerY, distance));
        // Checkered pixel finish line
        for (let i = -ROAD_HALF_W; i < ROAD_HALF_W; i += 6) {
          px(bcx + i, bannerY - 4, 6, 4, (Math.floor(i / 6) % 2 === 0) ? '#ffffff' : '#111827');
          px(bcx + i, bannerY, 6, 4, (Math.floor(i / 6) % 2 === 0) ? '#111827' : '#ffffff');
        }
        px(bcx - 48, bannerY - 14, 96, 10, '#f5a623');
        px(bcx - 48, bannerY - 15, 96, 1, '#0b0709');
        px(bcx - 48, bannerY - 4, 96, 1, '#0b0709');
        ctx.fillStyle = '#160b07';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('YIGILCA MEYDANI', bcx, bannerY - 9);
      }

      // Crisp pixel callout labels
      for (const c of callouts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, c.life / 0.85);
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0b0709';
        ctx.fillText(c.text, Math.round(c.x) + 1, Math.round(c.y) + 1);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, Math.round(c.x), Math.round(c.y));
        ctx.restore();
      }

      // Turbo pixel speed streaks
      if (turboTimer > 0) {
        for (let i = 0; i < 8; i++) {
          const lx = Math.round((i * 41 + frameTick * 3) % PIX_W);
          const ly = Math.round((i * 53 + frameTick * 17) % PIX_H);
          px(lx, ly, 1, 18, 'rgba(224,242,254,0.55)');
        }
      }

      ctx.restore();

      uiTick += dt;
      if (uiTick > 0.08) {
        uiTick = 0;
        setKm(Math.min(TARGET_KM, distance / 1000));
        setSpeedKmh(Math.round(speed * 0.66));
        setTurboActive(turboTimer > 0);
      }

      if (distance >= targetMeters) {
        audio.playUiConfirm();
        setKm(TARGET_KM);
        setAct('arrival');
        return;
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [act]);

  const progressPct = Math.min(100, (km / TARGET_KM) * 100);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0c080a] select-none">
      {/* ACT 1: Deniz says goodbye! */}
      {act === 'goodbye' && (
        <div className="relative flex h-full w-full items-center justify-center px-6">
          <img
            src={beachStage.image}
            alt={beachStage.name}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/48 to-black/55" />
          <div className="relative z-10 flex w-full max-w-4xl flex-col items-center gap-6 rounded-xl border-2 border-[#f5a623]/75 bg-[#150f12]/90 p-6 shadow-2xl sm:flex-row sm:p-8">
            <div className="h-40 w-40 shrink-0 overflow-hidden rounded-lg border-4 border-[#38bdf8] shadow-xl sm:h-48 sm:w-48">
              <img
                src={deniz.portrait}
                alt={deniz.name}
                referrerPolicy="no-referrer"
                className={`h-full w-full ${deniz.portraitClass}`}
              />
            </div>
            <div className="flex flex-1 flex-col items-center gap-3 text-center sm:items-start sm:text-left">
              <span className="rounded bg-[#38bdf8] px-2.5 py-0.5 text-xs font-black tracking-wider text-[#08121a] uppercase">
                Akçakoca Plajı · Deniz
              </span>
              <h2 className="font-display text-4xl leading-none font-black text-[#fff4de] uppercase sm:text-5xl">
                "Tamam yeter, bay bay!"
              </h2>
              <p className="text-base font-medium text-[#e6d5c1]">
                Artık plajdan ayrılma vakti, {player.name}. Arabaya atla, fındıklıkların arasından
                <strong className="text-[#f5a623]"> Yığılca Meydanı</strong>'na sür!
              </p>
              <button
                type="button"
                onClick={() => {
                  audio.unlock();
                  audio.playUiConfirm();
                  setAct('drive');
                }}
                className="font-display mt-2 rounded-lg border-2 border-[#ffe29a] bg-gradient-to-b from-[#f5a623] to-[#c2410c] px-8 py-2.5 text-2xl font-black tracking-wider text-[#160b07] uppercase shadow-[0_4px_0_#4a1408] transition hover:brightness-110 cursor-pointer"
              >
                Arabaya Atla · Yola Çık!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACT 2: Retro 16-bit Pixel-Art Top-Down Car Drive to Yığılca */}
      {act === 'drive' && (
        <div className="relative flex h-full w-full items-center justify-center bg-[#09120b]">
          <canvas
            ref={canvasRef}
            width={PIX_W}
            height={PIX_H}
            className="h-full w-full object-contain [image-rendering:pixelated]"
          />

          {/* Top Route HUD */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 px-5 pt-4">
            <div className="flex max-w-xl flex-1 flex-col gap-1.5 rounded-none border-2 border-[#f5a623] bg-[#120d10]/92 px-4 py-2 shadow-[4px_4px_0_#000]">
              <div className="flex items-center justify-between font-mono text-xs font-black tracking-wider uppercase">
                <span className="text-[#38bdf8]">AKCAKOCA</span>
                <span className="text-[#f5a623]">
                  {km.toFixed(1)} / {TARGET_KM} KM
                </span>
                <span className="text-[#facc15]">YIGILCA</span>
              </div>
              <div className="relative h-3 w-full overflow-hidden border border-[#f5efe6]/40 bg-[#2b2024]">
                <div
                  className="h-full bg-[#f5a623] transition-all duration-100"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <div
                className={`rounded-none border-2 px-3 py-2 font-mono text-sm font-black shadow-[3px_3px_0_#000] ${
                  turboActive
                    ? 'border-[#38bdf8] bg-[#082f49] text-[#7dd3fc]'
                    : 'border-[#f5efe6]/40 bg-[#120d10]/92 text-[#fff4de]'
                }`}
              >
                {speedKmh} KM/H
              </div>
              <button
                type="button"
                onClick={() => setAct('arrival')}
                className="flex items-center gap-1.5 rounded-none border-2 border-[#f5efe6]/40 bg-[#1a1316]/92 px-3 py-2 font-mono text-xs font-bold text-[#f5efe6] shadow-[3px_3px_0_#000] transition hover:border-[#f5a623] hover:text-[#f5a623] cursor-pointer whitespace-nowrap"
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>Geç</span>
              </button>
            </div>
          </div>

          {/* Bottom Controls Hint + Touch Buttons */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-5 pb-4">
            <div className="hidden rounded-none border-2 border-[#f5efe6]/30 bg-[#120d10]/90 px-3 py-1.5 font-mono text-xs font-bold text-[#e6d5c1] shadow-[3px_3px_0_#000] sm:block">
              <span className="text-[#f5a623]">A/D</span> veya <span className="text-[#f5a623]">←/→</span> Direksiyon ·{' '}
              <span className="text-[#38bdf8]">W/↑</span> Gaz
            </div>

            <div className="pointer-events-auto flex w-full items-center justify-between gap-2 sm:hidden">
              <button
                type="button"
                onPointerDown={() => (inputRef.current.left = true)}
                onPointerUp={() => (inputRef.current.left = false)}
                onPointerLeave={() => (inputRef.current.left = false)}
                className="flex h-14 w-16 items-center justify-center rounded-none border-2 border-[#f5efe6]/40 bg-black/75 text-white active:bg-[#f5a623] active:text-black"
                aria-label="Sola"
              >
                <ArrowLeft className="h-7 w-7" />
              </button>
              <button
                type="button"
                onPointerDown={() => (inputRef.current.up = true)}
                onPointerUp={() => (inputRef.current.up = false)}
                onPointerLeave={() => (inputRef.current.up = false)}
                className="flex h-14 w-20 items-center justify-center rounded-none border-2 border-[#f5a623] bg-[#f5a623]/30 text-[#fde047] active:bg-[#f5a623] active:text-black"
                aria-label="Gaz"
              >
                <ArrowUp className="h-7 w-7" />
              </button>
              <button
                type="button"
                onPointerDown={() => (inputRef.current.right = true)}
                onPointerUp={() => (inputRef.current.right = false)}
                onPointerLeave={() => (inputRef.current.right = false)}
                className="flex h-14 w-16 items-center justify-center rounded-none border-2 border-[#f5efe6]/40 bg-black/75 text-white active:bg-[#f5a623] active:text-black"
                aria-label="Sağa"
              >
                <ArrowRight className="h-7 w-7" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACT 3: Arrived in Yığılca -> Siyasetçi Amca appears! */}
      {act === 'arrival' && (
        <div className="relative flex h-full w-full items-center justify-center px-6">
          <img
            src={yigilcaStage.image}
            alt={yigilcaStage.name}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/48 to-black/55" />
          <div className="relative z-10 flex w-full max-w-4xl flex-col items-center gap-6 rounded-xl border-2 border-[#f5a623] bg-[#150f12]/92 p-6 shadow-2xl sm:flex-row sm:p-8">
            <div className="h-40 w-40 shrink-0 overflow-hidden rounded-lg border-4 border-[#ef4444] shadow-xl sm:h-48 sm:w-48">
              <img
                src={siyasetci.portrait}
                alt={siyasetci.name}
                referrerPolicy="no-referrer"
                className={`h-full w-full ${siyasetci.portraitClass}`}
              />
            </div>
            <div className="flex flex-1 flex-col items-center gap-3 text-center sm:items-start sm:text-left">
              <span className="rounded bg-[#ef4444] px-2.5 py-0.5 text-xs font-black tracking-wider text-white uppercase">
                Düzce Final · Yığılca Meydanı
              </span>
              <h2 className="font-display text-4xl leading-none font-black text-[#fff4de] uppercase sm:text-5xl">
                {siyasetci.name}
              </h2>
              <p className="text-base font-medium text-[#e6d5c1]">
                "Hoş geldin evlat! Burada seçim konuşmam var, arabayı meydana park edemezsin!"
              </p>
              <button
                type="button"
                onClick={finishSequence}
                className="font-display mt-2 rounded-lg border-2 border-[#ffe29a] bg-gradient-to-b from-[#f5a623] to-[#c2410c] px-8 py-2.5 text-2xl font-black tracking-wider text-[#160b07] uppercase shadow-[0_4px_0_#4a1408] transition hover:brightness-110 cursor-pointer"
              >
                Dövüşe Başla!
              </button>
            </div>
          </div>
        </div>
      )}

      {scanlines && <div className="arcade-scanlines pointer-events-none fixed inset-0 z-30 opacity-24" />}
      <div className="arcade-vignette pointer-events-none fixed inset-0 z-30" />
    </div>
  );
}
