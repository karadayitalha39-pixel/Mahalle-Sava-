import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Compass, MapPin, Volume2, VolumeX } from 'lucide-react';
import { audio } from '../game/audio';
import { FIGHTER_MAP, SELECTABLE_FIGHTERS, STAGE_MAP } from '../game/roster';
import { preloadFighterSprites } from '../game/spriteLoader';
import { ControlBindings, FighterId } from '../game/types';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const ROOM_W = 1280;
const WALK_MIN_Y = 594;
const WALK_MAX_Y = 682;
const ENCOUNTER_DIST_X = 126;
const ENCOUNTER_DIST_Y = 52;
const TRANSITION_DURATION = 0.36;

export interface StreetZone {
  id: string;
  label: string;
  shortLabel: string;
  image: string;
  steamSpots?: number[];
  catRange?: [number, number];
  hasTramGlow?: boolean;
  hasWaterShimmer?: boolean;
  hasAirportLights?: boolean;
}

export const STREET_ZONES: StreetZone[] = [
  {
    id: 'firin',
    label: 'Balat Taş Fırını',
    shortLabel: 'Balat',
    image: '/src/assets/images/stage_firin_1797675101694.jpg',
    steamSpots: [260, 790],
  },
  {
    id: 'galata',
    label: 'Galata · İstiklal Sokağı',
    shortLabel: 'Galata',
    image: '/src/assets/images/street_galata_1797676360519.jpg',
    catRange: [260, 960],
    hasTramGlow: true,
  },
  {
    id: 'kasetci',
    label: 'Beşiktaş Pasajı',
    shortLabel: 'Beşiktaş',
    image: '/src/assets/images/stage_kasetci_1797675103790.jpg',
    catRange: [280, 920],
  },
  {
    id: 'bogaz',
    label: 'Boğaz Sahili · Köprü Altı',
    shortLabel: 'Boğaz',
    image: '/src/assets/images/street_bogaz_1797676359986.jpg',
    hasWaterShimmer: true,
    steamSpots: [890],
    catRange: [240, 820],
  },
  {
    id: 'cayhane',
    label: 'Üsküdar Çayhanesi',
    shortLabel: 'Üsküdar',
    image: '/src/assets/images/stage_cayhane_1797675102445.jpg',
    steamSpots: [240, 960],
    hasWaterShimmer: true,
  },
  {
    id: 'liman',
    label: 'Kadıköy Limanı',
    shortLabel: 'Kadıköy',
    image: '/src/assets/images/stage_liman_1797675621611.jpg',
    hasWaterShimmer: true,
    catRange: [260, 880],
  },
  {
    id: 'havalimani',
    label: 'İstanbul Havalimanı',
    shortLabel: 'Havalimanı',
    image: '/src/assets/images/stage_havalimani_1797677372724.jpg',
    hasAirportLights: true,
  },
];

export const WORLD_W = STREET_ZONES.length * ROOM_W;

// Exact room & local X/Y standing positions of each fighter inside their Istanbul neighborhood
export const FIGHTER_STREET_POS: Record<
  FighterId,
  { zoneIdx: number; x: number; y: number; quote: string; defeatedQuote: string }
> = {
  kemal: {
    zoneIdx: 0,
    x: 640,
    y: 638,
    quote: 'Fırından yeni çıktı, gel bakalım!',
    defeatedQuote: 'Eline sağlık usta, bi pide ikram!',
  },
  ruzgar: {
    zoneIdx: 2,
    x: 640,
    y: 638,
    quote: 'Pasajda yeni ritim zamanı!',
    defeatedQuote: 'Kaseti başa sardırdın bana...',
  },
  huseyin: {
    zoneIdx: 4,
    x: 640,
    y: 638,
    quote: 'Çaylar demlendi, hazır mısın?',
    defeatedQuote: 'Helal olsun, bi çay iç de dinlen.',
  },
  ece: {
    zoneIdx: 5,
    x: 660,
    y: 638,
    quote: 'Liman rüzgarı sert eser!',
    defeatedQuote: 'İyi kapıştık, tebrikler!',
  },
  mehmet: {
    zoneIdx: 2,
    x: 640,
    y: 638,
    quote: 'NE YAPIYON LAN?!',
    defeatedQuote: 'İyi kapıştın yeğen...',
  },
  pilot: {
    zoneIdx: 6,
    x: 690,
    y: 642,
    quote: 'Piste izinsiz giremezsin! (3m Boss)',
    defeatedQuote: 'İniş izni verildi, geçebilirsin!',
  },
  bisikletli: {
    zoneIdx: 6,
    x: 920,
    y: 642,
    quote: 'NE YAPIYON?!',
    defeatedQuote: 'Bir daha otobana uçak indirme!',
  },
  deniz: {
    zoneIdx: 6,
    x: 1020,
    y: 642,
    quote: 'NE YAPIYORSUN?!',
    defeatedQuote: 'Kumumu temizlemeden gitme!',
  },
  siyasetci: {
    zoneIdx: 6,
    x: 1120,
    y: 642,
    quote: 'Yığılca hepimizin, meydan benim!',
    defeatedQuote: 'Oylarınızı bekliyorum gençler...',
  },
  boxcu: {
    zoneIdx: 6,
    x: 1180,
    y: 642,
    quote: 'Bu ringe çıkan ayakta kalamaz!',
    defeatedQuote: 'Hüseyin Usta beni nasıl devirdi?!',
  },
  simitci: {
    zoneIdx: 6,
    x: 1210,
    y: 642,
    quote: "Başkent'e hoş geldin!",
    defeatedQuote: 'Çıtır simitler benden!',
  },
  angara: {
    zoneIdx: 6,
    x: 1240,
    y: 642,
    quote: 'Hayde Angara! Kaşıklar çalsın!',
    defeatedQuote: 'Helal olsun, başkent senin!',
  },
  selin: {
    zoneIdx: 6,
    x: 1245,
    y: 642,
    quote: 'Tatil başladı, sahile hoş geldin!',
    defeatedQuote: 'İyi kapıştık, denize girelim!',
  },
  derya: {
    zoneIdx: 6,
    x: 1250,
    y: 642,
    quote: 'Plaj voleybolu sırası bende!',
    defeatedQuote: 'Harika smaçtın!',
  },
  kerem: {
    zoneIdx: 6,
    x: 1255,
    y: 642,
    quote: 'Dalgalara hazır mısın?',
    defeatedQuote: 'Büyük sörfçüymüşsün!',
  },
  sahil: {
    zoneIdx: 6,
    x: 1260,
    y: 642,
    quote: 'İskelede kural var! Kaptan Bora görevde!',
    defeatedQuote: 'Bodrum senin, iyi tatiller!',
  },
};

export function getPlayerStreetSpawn(playerId: FighterId): { x: number; y: number } {
  const home = FIGHTER_STREET_POS[playerId];
  const worldX = home.zoneIdx * ROOM_W + home.x;
  return {
    x: worldX / WORLD_W,
    y: home.y / VIEW_H,
  };
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

interface StreetCat {
  x: number;
  y: number;
  dir: 1 | -1;
  minX: number;
  maxX: number;
  speed: number;
  pauseTimer: number;
}

interface ZoneTransition {
  fromIdx: number;
  toIdx: number;
  dir: 1 | -1; // 1 = moving right to next zone, -1 = moving left to previous zone
  progress: number;
}

interface IstanbulExploreProps {
  playerId: FighterId;
  defeatedRivals: FighterId[];
  pilotDefeated: boolean;
  initialPos: { x: number; y: number };
  bindings: ControlBindings;
  muted: boolean;
  scanlines: boolean;
  onToggleMute: () => void;
  onBackToSelect: () => void;
  onEncounter: (rivalId: FighterId, playerPos: { x: number; y: number }) => void;
}

export function IstanbulExplore({
  playerId,
  defeatedRivals,
  pilotDefeated,
  initialPos,
  bindings,
  muted,
  scanlines,
  onToggleMute,
  onBackToSelect,
  onEncounter,
}: IstanbulExploreProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const initialWorldX = Math.max(84, Math.min(WORLD_W - 84, initialPos.x * WORLD_W));
  const initialZoneIdx = Math.max(
    0,
    Math.min(STREET_ZONES.length - 1, Math.floor(initialWorldX / ROOM_W)),
  );
  const initialLocalX = Math.max(90, Math.min(ROOM_W - 90, initialWorldX - initialZoneIdx * ROOM_W));
  const initialY = Math.max(WALK_MIN_Y, Math.min(WALK_MAX_Y, initialPos.y * VIEW_H));

  const zoneIdxRef = useRef(initialZoneIdx);
  const posRef = useRef({ x: initialLocalX, y: initialY, z: 0, vz: 0 });
  const facingRef = useRef<1 | -1>(initialZoneIdx >= 4 ? -1 : 1);
  const walkAnimRef = useRef(0);
  const dustRef = useRef<DustPuff[]>([]);
  const lastStepIdxRef = useRef(-1);
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  const transitionRef = useRef<ZoneTransition | null>(null);
  const arrivalBannerRef = useRef<{ label: string; timer: number }>({
    label: STREET_ZONES[initialZoneIdx].label,
    timer: 2.0,
  });
  const keysDownRef = useRef<Set<string>>(new Set());
  const touchDirRef = useRef({ left: false, right: false, up: false, down: false, jump: false });
  const encounterRef = useRef<{ rivalId: FighterId; timer: number } | null>(null);
  const triggeredRef = useRef(false);
  const bindingsRef = useRef(bindings);
  bindingsRef.current = bindings;
  const onEncounterRef = useRef(onEncounter);
  onEncounterRef.current = onEncounter;

  const playerConfig = FIGHTER_MAP[playerId];
  const rivals = useMemo(() => SELECTABLE_FIGHTERS.filter((f) => f.id !== playerId), [playerId]);
  const streetRivals = useMemo(() => [...rivals, FIGHTER_MAP.pilot], [rivals]);
  const defeatedSet = useMemo(() => new Set(defeatedRivals), [defeatedRivals]);
  const regularDoneCount = useMemo(
    () => defeatedRivals.filter((id) => id !== 'pilot').length,
    [defeatedRivals],
  );
  const pilotGateOpen = regularDoneCount >= 3;
  const pilotGateWarnRef = useRef<number>(0);
  const [bossLockedMsg, setBossLockedMsg] = useState<string | null>(null);

  const [hudState, setHudState] = useState<{
    worldX: number;
    zoneIdx: number;
    zoneLabel: string;
    nearestId: FighterId | null;
    nearestZoneDelta: number;
    nearestDistMeters: number;
    foundRival: FighterId | null;
    arrivalBanner: string | null;
  }>({
    worldX: initialWorldX,
    zoneIdx: initialZoneIdx,
    zoneLabel: STREET_ZONES[initialZoneIdx].label,
    nearestId: null,
    nearestZoneDelta: 0,
    nearestDistMeters: 0,
    foundRival: null,
    arrivalBanner: STREET_ZONES[initialZoneIdx].label,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      audio.unlock();
      keysDownRef.current.add(e.code);
      targetRef.current = null;

      if (
        e.code === 'Space' &&
        !encounterRef.current &&
        !transitionRef.current &&
        posRef.current.z <= 0.5
      ) {
        posRef.current.vz = 560;
      }

      if (
        encounterRef.current &&
        !triggeredRef.current &&
        (e.code === 'Enter' || e.code === 'Space' || e.code === bindingsRef.current.p1.lightPunch)
      ) {
        triggeredRef.current = true;
        onEncounterRef.current(encounterRef.current.rivalId, {
          x: (zoneIdxRef.current * ROOM_W + posRef.current.x) / WORLD_W,
          y: posRef.current.y / VIEW_H,
        });
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.code);
    };
    const onBlur = () => {
      keysDownRef.current.clear();
      touchDirRef.current = { left: false, right: false, up: false, down: false, jump: false };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    const zoneImages: HTMLImageElement[] = STREET_ZONES.map((z) => {
      const img = new Image();
      img.src = z.image;
      return img;
    });

    // Warm fighter sprite cache
    SELECTABLE_FIGHTERS.forEach((f) => preloadFighterSprites(f));

    // Per-zone wandering Istanbul street cats
    const zoneCats: (StreetCat | null)[] = STREET_ZONES.map((z, i) =>
      z.catRange
        ? {
            x: (z.catRange[0] + z.catRange[1]) * 0.5,
            y: WALK_MIN_Y + 4 + (i % 2) * 8,
            dir: i % 2 === 0 ? 1 : -1,
            minX: z.catRange[0],
            maxX: z.catRange[1],
            speed: 28 + (i % 3) * 8,
            pauseTimer: 0,
          }
        : null,
    );

    const drawZoneBackground = (
      ctx: CanvasRenderingContext2D,
      zi: number,
      offsetX: number,
      elapsed: number,
    ) => {
      const z = STREET_ZONES[zi];
      const img = zoneImages[zi];
      ctx.save();
      ctx.translate(Math.round(offsetX), 0);

      if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, 0, 0, ROOM_W, VIEW_H);
      } else {
        ctx.fillStyle = '#1d1418';
        ctx.fillRect(0, 0, ROOM_W, VIEW_H);
      }

      // Gentle steam wisps in bakery & teahouse streets
      if (z.steamSpots) {
        for (const wx of z.steamSpots) {
          for (let p = 0; p < 3; p++) {
            const ph = (elapsed * 0.48 + p * 0.33) % 1;
            const sy = 505 - ph * 88;
            const drift = Math.sin(elapsed * 2 + p * 2.1) * 10;
            ctx.fillStyle = `rgba(255, 240, 214, ${(1 - ph) * 0.14})`;
            ctx.beginPath();
            ctx.arc(wx + drift, sy, 12 + ph * 18, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Sparkling golden sunset water reflections
      if (z.hasWaterShimmer) {
        ctx.fillStyle = 'rgba(255, 218, 148, 0.12)';
        for (let i = 0; i < 8; i++) {
          const waveX = (i * 165 + elapsed * 22) % ROOM_W;
          const waveY = 472 + (i % 4) * 18;
          ctx.fillRect(waveX, waveY, 26 + Math.sin(elapsed * 3 + i) * 10, 3);
        }
      }

      // Warm nostalgic Galata tram headlight pulse
      if (z.hasTramGlow) {
        const pulse = 0.16 + Math.sin(elapsed * 4.2) * 0.05;
        const glow = ctx.createRadialGradient(755, 495, 6, 755, 495, 110);
        glow.addColorStop(0, `rgba(255, 224, 130, ${pulse})`);
        glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(755, 495, 110, 0, Math.PI * 2);
        ctx.fill();
      }

      // Blinking airport runway beacons & distant rising airplane silhouette
      if (z.hasAirportLights) {
        const beaconOn = Math.sin(elapsed * 4.8) > 0;
        if (beaconOn) {
          ctx.fillStyle = 'rgba(255, 210, 90, 0.85)';
          [630, 560, 740, 860].forEach((rx) => {
            ctx.beginPath();
            ctx.arc(rx, 548, 4.5, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        // Subtle departing plane gliding across the golden sky
        const px = ((elapsed * 42) % (ROOM_W + 220)) - 110;
        const py = 185 - px * 0.06;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-0.07);
        ctx.fillStyle = 'rgba(42, 24, 28, 0.55)';
        ctx.fillRect(-16, -2, 30, 4);
        ctx.beginPath();
        ctx.moveTo(-4, -2);
        ctx.lineTo(-10, -10);
        ctx.lineTo(2, -2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-16, -2);
        ctx.lineTo(-21, -8);
        ctx.lineTo(-12, -2);
        ctx.fill();
        ctx.restore();
      }

      // Subtle Istanbul sky seagulls
      ctx.strokeStyle = 'rgba(28, 18, 16, 0.5)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const bx = ((elapsed * (30 + i * 6) + i * 330 + zi * 90) % (ROOM_W + 120)) - 60;
        const by = 88 + (i % 3) * 44 + Math.sin(elapsed * 2 + i) * 9;
        const flap = Math.sin(elapsed * 7 + i * 1.4) * 4.5;
        ctx.beginPath();
        ctx.moveTo(bx - 11, by + flap);
        ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
        ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawZoneRivals = (
      ctx: CanvasRenderingContext2D,
      zi: number,
      offsetX: number,
      elapsed: number,
      interactive: boolean,
    ) => {
      for (const r of streetRivals) {
        const rp = FIGHTER_STREET_POS[r.id];
        if (rp.zoneIdx !== zi) continue;

        const isBoss = r.id === 'pilot';
        const sx = rp.x + offsetX;
        const defeated = isBoss ? pilotDefeated : defeatedSet.has(r.id);
        const isLocked = interactive && encounterRef.current?.rivalId === r.id;
        const sizeMult = r.renderScale ?? 1;
        const depthScale = 0.9 + ((rp.y - WALK_MIN_Y) / (WALK_MAX_Y - WALK_MIN_Y)) * 0.14;
        const rSet = preloadFighterSprites(r);

        // Contact shadow scaled for 3-meter giant boss
        ctx.fillStyle = 'rgba(12, 8, 10, 0.46)';
        ctx.beginPath();
        ctx.ellipse(
          sx,
          rp.y,
          48 * depthScale * sizeMult,
          12 * depthScale * Math.min(1.4, sizeMult),
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();

        if (!defeated) {
          const pulse = (elapsed * 1.3) % 1;
          ctx.strokeStyle = isLocked
            ? `rgba(245, 166, 35, ${1 - pulse})`
            : isBoss
              ? `rgba(239, 68, 68, ${0.9 * (1 - pulse)})`
              : `rgba(56, 189, 248, ${0.82 * (1 - pulse)})`;
          ctx.lineWidth = isLocked || isBoss ? 4 : 2.5;
          ctx.beginPath();
          ctx.ellipse(
            sx,
            rp.y,
            (52 + pulse * 42) * depthScale * Math.min(1.35, sizeMult),
            (13 + pulse * 10) * depthScale * Math.min(1.3, sizeMult),
            0,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }

        if (rSet.idle.ready) {
          const h = Math.round(236 * depthScale * sizeMult);
          const w = Math.round((rSet.idle.width / rSet.idle.height) * h);
          const face: 1 | -1 = interactive && posRef.current.x < rp.x ? -1 : 1;
          const breath = Math.sin(elapsed * (isBoss ? 2.1 : 3.1) + rp.x * 0.01) * (isBoss ? 3.5 : 2.5);
          ctx.save();
          ctx.translate(Math.round(sx), Math.round(rp.y));
          ctx.scale(face, 1);
          ctx.globalAlpha = defeated ? 0.62 : 1;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            rSet.idle.canvas,
            Math.round(-w * rSet.idle.anchorX),
            Math.round(-h + breath),
            w,
            h,
          );
          ctx.imageSmoothingEnabled = true;
          ctx.restore();
        }

        // Nameplate floating cleanly above giant head (clamped inside top frame!)
        const rawTagY = rp.y - Math.round(256 * depthScale * sizeMult);
        const tagY = Math.max(122, rawTagY);
        ctx.font = isBoss
          ? '900 18px "Barlow Condensed", sans-serif'
          : '800 16px "Barlow Condensed", sans-serif';
        const baseName = isBoss ? `${r.name} · 3M BOSS` : r.name;
        const nameText = defeated ? `${r.name} ✓` : baseName;
        const tw = Math.max(112, ctx.measureText(nameText).width + 26);
        ctx.fillStyle = defeated
          ? 'rgba(18, 46, 30, 0.92)'
          : isLocked
            ? '#f5a623'
            : isBoss
              ? 'rgba(127, 29, 29, 0.95)'
              : 'rgba(18, 12, 16, 0.92)';
        ctx.strokeStyle = defeated ? '#4ade80' : isLocked ? '#fff4de' : isBoss ? '#fde047' : '#38bdf8';
        ctx.lineWidth = isBoss ? 2.5 : 2;
        ctx.beginPath();
        ctx.roundRect(sx - tw / 2, tagY - 28, tw, 30, 6);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = defeated ? '#86efac' : isLocked ? '#170e0a' : isBoss ? '#fde047' : '#fff4de';
        ctx.fillText(nameText, sx, tagY - 7);

        if (interactive) {
          const dist = Math.abs(posRef.current.x - rp.x);
          if (dist < 360 || isLocked) {
            const quote = defeated
              ? rp.defeatedQuote
              : isBoss && !pilotGateOpen
                ? `Önce 3 rakibi yen! (${regularDoneCount}/3)`
                : rp.quote;
            ctx.font = '700 14px "Inter", sans-serif';
            const qw = Math.min(340, Math.max(160, ctx.measureText(quote).width + 26));
            const qy = Math.max(54, tagY - 70);
            ctx.fillStyle = isBoss && !defeated ? 'rgba(255, 240, 210, 0.98)' : 'rgba(255, 248, 232, 0.96)';
            ctx.strokeStyle = isBoss && !defeated ? '#dc2626' : '#1b1114';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(sx - qw / 2, qy, qw, 34, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#1b1114';
            ctx.fillText(quote, sx, qy + 22);
          }
        }
      }
    };

    const drawCat = (
      ctx: CanvasRenderingContext2D,
      cat: StreetCat | null,
      offsetX: number,
      elapsed: number,
    ) => {
      if (!cat) return;
      const sx = cat.x + offsetX;
      const bob = cat.pauseTimer > 0 ? 0 : Math.abs(Math.sin(elapsed * 9)) * 2;
      ctx.save();
      ctx.translate(Math.round(sx), Math.round(cat.y - bob));
      ctx.scale(cat.dir, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 2 + bob, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9772b';
      ctx.fillRect(-10, -13, 18, 10);
      ctx.fillRect(6, -19, 9, 9);
      ctx.fillRect(7, -23, 3, 4);
      ctx.fillRect(12, -23, 3, 4);
      ctx.fillRect(-13, -21 + Math.sin(elapsed * 5) * 2, 4, 10);
      ctx.fillStyle = '#7c3412';
      ctx.fillRect(-4, -13, 3, 5);
      ctx.fillRect(2, -13, 3, 5);
      ctx.fillStyle = '#f5e7ce';
      ctx.fillRect(-8, -3, 4, 5);
      ctx.fillRect(4, -3, 4, 5);
      ctx.restore();
    };

    const beginZoneTransition = (toIdx: number, dir: 1 | -1) => {
      if (transitionRef.current || toIdx < 0 || toIdx >= STREET_ZONES.length) return;
      audio.playUiMove();
      transitionRef.current = {
        fromIdx: zoneIdxRef.current,
        toIdx,
        dir,
        progress: 0,
      };
      targetRef.current = null;
      dustRef.current = [];
    };

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastHudUpdate = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (arrivalBannerRef.current.timer > 0) {
        arrivalBannerRef.current.timer = Math.max(0, arrivalBannerRef.current.timer - dt);
      }

      // Advance clean horizontal room-slide transition (zero alpha ghosting!)
      const activeTr = transitionRef.current;
      if (activeTr) {
        activeTr.progress += dt / TRANSITION_DURATION;
        if (activeTr.progress >= 1) {
          zoneIdxRef.current = activeTr.toIdx;
          posRef.current.x = activeTr.dir === 1 ? 112 : ROOM_W - 112;
          facingRef.current = activeTr.dir;
          arrivalBannerRef.current = {
            label: STREET_ZONES[activeTr.toIdx].label,
            timer: 1.85,
          };
          transitionRef.current = null;
        }
      }

      const k = keysDownRef.current;
      const b = bindingsRef.current.p1;
      const td = touchDirRef.current;
      let dx = 0;
      let dy = 0;
      const sprinting = k.has('ShiftLeft') || k.has('ShiftRight');

      if (!encounterRef.current && !transitionRef.current) {
        if (k.has(b.left) || k.has('ArrowLeft') || k.has('KeyA') || td.left) dx -= 1;
        if (k.has(b.right) || k.has('ArrowRight') || k.has('KeyD') || td.right) dx += 1;
        if (k.has(b.up) || k.has('ArrowUp') || k.has('KeyW') || td.up) dy -= 1;
        if (k.has(b.down) || k.has('ArrowDown') || k.has('KeyS') || td.down) dy += 1;

        if (td.jump && posRef.current.z <= 0.5) {
          posRef.current.vz = 560;
          td.jump = false;
        }

        if (dx === 0 && dy === 0 && targetRef.current) {
          const tdx = targetRef.current.x - posRef.current.x;
          const tdy = targetRef.current.y - posRef.current.y;
          const dist = Math.hypot(tdx, tdy);
          if (dist > 14) {
            dx = tdx / dist;
            dy = tdy / dist;
          } else {
            targetRef.current = null;
          }
        }
      }

      const moving = !transitionRef.current && (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05);
      if (moving) {
        const mag = Math.hypot(dx, dy) || 1;
        const speedX = sprinting ? 480 : 320;
        const speedY = sprinting ? 210 : 145;
        posRef.current.x += (dx / mag) * speedX * dt;
        posRef.current.y = Math.max(
          WALK_MIN_Y,
          Math.min(WALK_MAX_Y, posRef.current.y + (dy / mag) * speedY * dt),
        );
        if (Math.abs(dx) > 0.06) {
          facingRef.current = dx >= 0 ? 1 : -1;
        }
        walkAnimRef.current += dt * (sprinting ? 12.5 : 8.5);

        // Edge room exits: smoothly slide into the adjacent Istanbul street!
        if (posRef.current.x < 42) {
          if (zoneIdxRef.current > 0) {
            beginZoneTransition(zoneIdxRef.current - 1, -1);
          } else {
            posRef.current.x = 42;
          }
        } else if (posRef.current.x > ROOM_W - 42) {
          if (zoneIdxRef.current < STREET_ZONES.length - 1) {
            beginZoneTransition(zoneIdxRef.current + 1, 1);
          } else {
            posRef.current.x = ROOM_W - 42;
          }
        }

        const stepIdx = Math.floor(walkAnimRef.current) % 4;
        if (
          !transitionRef.current &&
          posRef.current.z <= 1 &&
          (stepIdx === 0 || stepIdx === 2) &&
          stepIdx !== lastStepIdxRef.current
        ) {
          lastStepIdxRef.current = stepIdx;
          dustRef.current.push({
            x: posRef.current.x - facingRef.current * 14,
            y: posRef.current.y - 2,
            vx: -facingRef.current * (35 + Math.random() * 25),
            vy: -14 - Math.random() * 14,
            r: 5 + Math.random() * 4,
            life: 0.34,
            maxLife: 0.34,
          });
        }
      } else {
        lastStepIdxRef.current = -1;
      }

      // Gravity for hopping on the sidewalk
      if (posRef.current.z > 0 || posRef.current.vz !== 0) {
        posRef.current.vz -= 1750 * dt;
        posRef.current.z += posRef.current.vz * dt;
        if (posRef.current.z <= 0) {
          posRef.current.z = 0;
          posRef.current.vz = 0;
        }
      }

      // Update current zone cat
      const activeCat = zoneCats[zoneIdxRef.current];
      if (activeCat) {
        if (activeCat.pauseTimer > 0) {
          activeCat.pauseTimer -= dt;
        } else {
          activeCat.x += activeCat.dir * activeCat.speed * dt;
          if (activeCat.x <= activeCat.minX) {
            activeCat.x = activeCat.minX;
            activeCat.dir = 1;
            activeCat.pauseTimer = 1.6 + Math.random() * 1.4;
          } else if (activeCat.x >= activeCat.maxX) {
            activeCat.x = activeCat.maxX;
            activeCat.dir = -1;
            activeCat.pauseTimer = 1.6 + Math.random() * 1.4;
          }
        }
      }

      // Update dust puffs
      for (let i = dustRef.current.length - 1; i >= 0; i--) {
        const d = dustRef.current[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt;
        if (d.life <= 0) dustRef.current.splice(i, 1);
      }

      const worldX = zoneIdxRef.current * ROOM_W + posRef.current.x;

      // Nearest undefeated rival (skip Pilot Boss until all 3 regular rivals are beaten)
      let nearestId: FighterId | null = null;
      let nearestZoneDelta = 0;
      let nearestDist = Infinity;
      for (const r of streetRivals) {
        const isBoss = r.id === 'pilot';
        if (isBoss && !pilotGateOpen) continue;
        if (isBoss ? pilotDefeated : defeatedSet.has(r.id)) continue;
        const rp = FIGHTER_STREET_POS[r.id];
        const rWorldX = rp.zoneIdx * ROOM_W + rp.x;
        const d = Math.abs(rWorldX - worldX);
        if (d < nearestDist) {
          nearestDist = d;
          nearestId = r.id;
          nearestZoneDelta = rp.zoneIdx - zoneIdxRef.current;
        }
      }

      if (pilotGateWarnRef.current > 0) {
        pilotGateWarnRef.current = Math.max(0, pilotGateWarnRef.current - dt);
        if (pilotGateWarnRef.current === 0) setBossLockedMsg(null);
      }

      // Check encounter inside current district (Pilot Boss requires 3 defeated regular rivals!)
      if (!encounterRef.current && !transitionRef.current) {
        for (const r of streetRivals) {
          const isBoss = r.id === 'pilot';
          if (isBoss ? pilotDefeated : defeatedSet.has(r.id)) continue;
          const rp = FIGHTER_STREET_POS[r.id];
          const reachX = isBoss ? ENCOUNTER_DIST_X + 34 : ENCOUNTER_DIST_X;
          if (
            rp.zoneIdx === zoneIdxRef.current &&
            Math.abs(posRef.current.x - rp.x) < reachX &&
            Math.abs(posRef.current.y - rp.y) < ENCOUNTER_DIST_Y
          ) {
            if (isBoss && !pilotGateOpen) {
              if (pilotGateWarnRef.current <= 0.1) {
                audio.playBlock();
                setBossLockedMsg(
                  `Önce İstanbul'daki 3 rakibi yenmelisin! (${regularDoneCount}/3)`,
                );
              }
              pilotGateWarnRef.current = 2.0;
              // Gently nudge player back left from the locked runway gate
              posRef.current.x = Math.min(posRef.current.x, rp.x - reachX - 8);
              break;
            }
            encounterRef.current = { rivalId: r.id, timer: isBoss ? 1.15 : 0.92 };
            targetRef.current = null;
            facingRef.current = rp.x >= posRef.current.x ? 1 : -1;
            if (isBoss) audio.playBossAmbush();
            else audio.playSuperFlash();
            break;
          }
        }
      }

      if (encounterRef.current && !triggeredRef.current) {
        encounterRef.current.timer -= dt;
        if (encounterRef.current.timer <= 0) {
          triggeredRef.current = true;
          onEncounterRef.current(encounterRef.current.rivalId, {
            x: (zoneIdxRef.current * ROOM_W + posRef.current.x) / WORLD_W,
            y: posRef.current.y / VIEW_H,
          });
          return;
        }
      }

      // ===== RENDER FRAME =====
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.clearRect(0, 0, VIEW_W, VIEW_H);

        const tr = transitionRef.current;
        if (tr) {
          // Crisp side-by-side cinema wipe with a solid dark-gold frame bar between rooms (NO ghosting!)
          const e = easeInOutCubic(Math.min(1, tr.progress));
          const fromOffset = -tr.dir * e * ROOM_W;
          const toOffset = tr.dir * (1 - e) * ROOM_W;

          drawZoneBackground(ctx, tr.fromIdx, fromOffset, elapsed);
          drawZoneRivals(ctx, tr.fromIdx, fromOffset, elapsed, false);
          drawCat(ctx, zoneCats[tr.fromIdx], fromOffset, elapsed);

          drawZoneBackground(ctx, tr.toIdx, toOffset, elapsed);
          drawZoneRivals(ctx, tr.toIdx, toOffset, elapsed, false);
          drawCat(ctx, zoneCats[tr.toIdx], toOffset, elapsed);

          // Crisp classic arcade black/gold pillar seam wiping cleanly between scenes
          const dividerX = tr.dir === 1 ? toOffset : fromOffset + ROOM_W;
          ctx.fillStyle = '#0e090c';
          ctx.fillRect(dividerX - 18, 0, 36, VIEW_H);
          ctx.fillStyle = '#f5a623';
          ctx.fillRect(dividerX - 2, 0, 4, VIEW_H);
        } else {
          const zi = zoneIdxRef.current;
          drawZoneBackground(ctx, zi, 0, elapsed);

          // Click-to-walk ring
          if (targetRef.current) {
            const p = 1 + Math.sin(elapsed * 9) * 0.14;
            ctx.strokeStyle = 'rgba(245, 166, 35, 0.9)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(
              targetRef.current.x,
              targetRef.current.y,
              20 * p,
              7 * p,
              0,
              0,
              Math.PI * 2,
            );
            ctx.stroke();
          }

          // Depth-sorted actors inside current district
          type DrawActor = { sortY: number; draw: () => void };
          const actors: DrawActor[] = [];

          if (zoneCats[zi]) {
            actors.push({
              sortY: zoneCats[zi]!.y,
              draw: () => drawCat(ctx, zoneCats[zi], 0, elapsed),
            });
          }

          for (const r of streetRivals) {
            const rp = FIGHTER_STREET_POS[r.id];
            if (rp.zoneIdx === zi) {
              actors.push({
                sortY: rp.y,
                draw: () => drawZoneRivals(ctx, zi, 0, elapsed, true),
              });
            }
          }

          const pDepthScale =
            0.9 + ((posRef.current.y - WALK_MIN_Y) / (WALK_MAX_Y - WALK_MIN_Y)) * 0.14;
          actors.push({
            sortY: posRef.current.y,
            draw: () => {
              const sx = Math.round(posRef.current.x);
              const sy = Math.round(posRef.current.y);
              const pSet = preloadFighterSprites(playerConfig);

              const shadowScale = Math.max(0.55, 1 - posRef.current.z / 260);
              ctx.fillStyle = 'rgba(10, 7, 8, 0.45)';
              ctx.beginPath();
              ctx.ellipse(
                sx,
                sy,
                52 * pDepthScale * shadowScale,
                13 * pDepthScale * shadowScale,
                0,
                0,
                Math.PI * 2,
              );
              ctx.fill();

              ctx.strokeStyle = 'rgba(245, 166, 35, 0.65)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(sx, sy, 56 * pDepthScale, 14 * pDepthScale, 0, 0, Math.PI * 2);
              ctx.stroke();

              const useWalk =
                moving && pSet.walkA.ready && pSet.walkB.ready && pSet.walkC.ready;
              const frame = useWalk
                ? [pSet.walkA, pSet.walkB, pSet.walkC, pSet.walkB][
                    Math.floor(walkAnimRef.current) % 4
                  ]
                : pSet.idle;

              if (frame.ready) {
                const h = Math.round(244 * pDepthScale);
                const w = Math.round((frame.width / frame.height) * h);
                const breath = moving ? 0 : Math.sin(elapsed * 3.4) * 2.5;
                ctx.save();
                ctx.translate(sx, Math.round(sy - posRef.current.z));
                ctx.scale(facingRef.current, 1);
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(
                  frame.canvas,
                  Math.round(-w * frame.anchorX),
                  Math.round(-h + breath),
                  w,
                  h,
                );
                ctx.imageSmoothingEnabled = true;
                ctx.restore();
              }

              const tagY = sy - Math.round(posRef.current.z + 258 * pDepthScale);
              ctx.font = '800 13px "Barlow Condensed", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillStyle = '#f5a623';
              ctx.strokeStyle = '#140b08';
              ctx.lineWidth = 3.5;
              ctx.strokeText(`▼ ${playerConfig.name.toUpperCase()}`, sx, tagY);
              ctx.fillText(`▼ ${playerConfig.name.toUpperCase()}`, sx, tagY);
            },
          });

          actors.sort((a, b2) => a.sortY - b2.sortY);
          actors.forEach((a) => a.draw());

          // Footstep dust puffs
          for (const d of dustRef.current) {
            const alpha = d.life / d.maxLife;
            ctx.fillStyle = `rgba(232, 214, 184, ${alpha * 0.65})`;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r * (1.2 - alpha * 0.3), 0, Math.PI * 2);
            ctx.fill();
          }

          // Subtle glowing left/right district doorway portals right at screen edges
          const pulse = 0.72 + Math.sin(elapsed * 5) * 0.25;
          if (zi > 0) {
            const nearLeft = posRef.current.x < 220;
            const label = `◄ ${STREET_ZONES[zi - 1].shortLabel.toUpperCase()}`;
            const grad = ctx.createLinearGradient(0, 0, 74, 0);
            grad.addColorStop(0, `rgba(245, 166, 35, ${nearLeft ? 0.34 : 0.14})`);
            grad.addColorStop(1, 'rgba(245, 166, 35, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, WALK_MIN_Y - 110, 74, 195);

            ctx.font = '800 15px "Barlow Condensed", sans-serif';
            const pw = Math.max(88, ctx.measureText(label).width + 22);
            ctx.fillStyle = nearLeft ? '#f5a623' : 'rgba(20, 14, 18, 0.86)';
            ctx.strokeStyle = nearLeft ? '#fff4de' : `rgba(245, 166, 35, ${pulse})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(14, 520, pw, 30, 6);
            ctx.fill();
            ctx.stroke();
            ctx.textAlign = 'center';
            ctx.fillStyle = nearLeft ? '#170e0a' : '#fff4de';
            ctx.fillText(label, 14 + pw / 2, 540);
          }

          if (zi < STREET_ZONES.length - 1) {
            const nearRight = posRef.current.x > ROOM_W - 220;
            const label = `${STREET_ZONES[zi + 1].shortLabel.toUpperCase()} ►`;
            const grad = ctx.createLinearGradient(ROOM_W, 0, ROOM_W - 74, 0);
            grad.addColorStop(0, `rgba(245, 166, 35, ${nearRight ? 0.34 : 0.14})`);
            grad.addColorStop(1, 'rgba(245, 166, 35, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(ROOM_W - 74, WALK_MIN_Y - 110, 74, 195);

            ctx.font = '800 15px "Barlow Condensed", sans-serif';
            const pw = Math.max(88, ctx.measureText(label).width + 22);
            ctx.fillStyle = nearRight ? '#f5a623' : 'rgba(20, 14, 18, 0.86)';
            ctx.strokeStyle = nearRight ? '#fff4de' : `rgba(245, 166, 35, ${pulse})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(ROOM_W - 14 - pw, 520, pw, 30, 6);
            ctx.fill();
            ctx.stroke();
            ctx.textAlign = 'center';
            ctx.fillStyle = nearRight ? '#170e0a' : '#fff4de';
            ctx.fillText(label, ROOM_W - 14 - pw / 2, 540);
          }
        }

        ctx.restore();
      }

      if (now - lastHudUpdate >= 65) {
        lastHudUpdate = now;
        const zi = zoneIdxRef.current;
        setHudState({
          worldX: zi * ROOM_W + posRef.current.x,
          zoneIdx: zi,
          zoneLabel: STREET_ZONES[zi].label,
          nearestId,
          nearestZoneDelta,
          nearestDistMeters: nearestDist < Infinity ? Math.round(nearestDist * 0.25) : 0,
          foundRival: encounterRef.current?.rivalId ?? null,
          arrivalBanner: arrivalBannerRef.current.timer > 0 ? arrivalBannerRef.current.label : null,
        });
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [playerConfig, rivals, streetRivals, defeatedSet, pilotDefeated, pilotGateOpen, regularDoneCount]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (encounterRef.current || transitionRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const vx = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const vy = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    audio.unlock();
    targetRef.current = {
      x: Math.max(18, Math.min(ROOM_W - 18, vx)),
      y: Math.max(WALK_MIN_Y, Math.min(WALK_MAX_Y, vy)),
    };
  };

  const handleJumpToZone = (targetIdx: number) => {
    if (encounterRef.current || transitionRef.current || targetIdx === zoneIdxRef.current) return;
    audio.unlock();
    audio.playUiMove();
    const dir: 1 | -1 = targetIdx > zoneIdxRef.current ? 1 : -1;
    transitionRef.current = {
      fromIdx: zoneIdxRef.current,
      toIdx: targetIdx,
      dir,
      progress: 0,
    };
    targetRef.current = null;
    dustRef.current = [];
  };

  const nearestFighter = hudState.nearestId ? FIGHTER_MAP[hudState.nearestId] : null;
  const foundFighter = hudState.foundRival ? FIGHTER_MAP[hudState.foundRival] : null;
  const currentZone = STREET_ZONES[hudState.zoneIdx] ?? STREET_ZONES[0];

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#0e0a0d]">
      <img
        src={currentZone.image}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-30 blur-md"
      />
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={VIEW_W}
          height={VIEW_H}
          onClick={handleCanvasClick}
          className="relative z-10 h-full w-full cursor-pointer object-contain"
        />

        {scanlines && (
          <div className="arcade-scanlines pointer-events-none absolute inset-0 z-10 opacity-18" />
        )}
        <div className="arcade-vignette pointer-events-none absolute inset-0 z-10" />

        {/* Top-left: Current Istanbul District & Progress */}
        <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
          <div className="flex items-center gap-2.5 rounded-lg border-2 border-[#f5a623]/75 bg-[#140e12]/88 px-3.5 py-2 shadow-xl backdrop-blur-sm">
            <MapPin className="h-4 w-4 shrink-0 text-[#f5a623]" />
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] text-[#cbb8a4] uppercase">
                İstanbul Sokakları · Konumun
              </p>
              <p className="font-display text-xl leading-none font-black text-[#fff4de] uppercase">
                {hudState.zoneLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-[#f5efe6]/20 bg-[#140e12]/82 px-3 py-1.5 text-xs font-bold text-[#e7d8c3]">
            <span>Rakipler:</span>
            <span className="font-mono-num text-[#f5a623]">
              {defeatedRivals.length}/{rivals.length}
            </span>
            <div className="ml-1 flex flex-wrap items-center gap-1">
              {rivals.map((r) => {
                const done = defeatedSet.has(r.id);
                return (
                  <span
                    key={r.id}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                      done
                        ? 'bg-[#22c55e]/25 text-[#86efac]'
                        : 'bg-[#38bdf8]/20 text-[#bae6fd]'
                    }`}
                  >
                    {r.name.split(' ')[0]}
                    {done ? ' ✓' : ''}
                  </span>
                );
              })}
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                  pilotDefeated
                    ? 'bg-[#22c55e]/25 text-[#86efac]'
                    : pilotGateOpen
                      ? 'bg-[#ef4444]/30 text-[#fecaca]'
                      : 'bg-[#27272a] text-[#a1a1aa]'
                }`}
              >
                {pilotDefeated
                  ? 'Boss ✓'
                  : pilotGateOpen
                    ? 'Boss Açık!'
                    : `Boss (${regularDoneCount}/3)`}
              </span>
            </div>
          </div>
        </div>

        {/* Top-center: Subtle Cinematic District Arrival Card */}
        {hudState.arrivalBanner && !foundFighter && (
          <div className="pointer-events-none absolute top-5 left-1/2 z-20 hidden -translate-x-1/2 rounded-md border border-[#f5a623]/70 bg-[#120c10]/85 px-5 py-1.5 text-center shadow-lg md:block">
            <p className="font-display text-xl font-black tracking-wider text-[#ffe27a] uppercase">
              {hudState.arrivalBanner}
            </p>
          </div>
        )}

        {/* Top-right: Utilities */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToSelect}
            className="flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#f5efe6]/20 bg-[#140e12]/85 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-[#f5efe6] transition hover:border-[#f5a623] hover:text-[#f5a623] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Seçim Ekranı</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
            className="flex h-[38px] w-[38px] items-center justify-center rounded-md border border-[#f5efe6]/20 bg-[#140e12]/85 text-[#f5efe6] transition hover:border-[#f5a623] hover:text-[#f5a623] cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>

        {/* Bottom Horizontal Istanbul Street Map Bar + Clickable Districts */}
        <div className="absolute inset-x-4 bottom-3 z-20 flex flex-col gap-2">
          <div className="pointer-events-auto flex items-center justify-between md:hidden">
            <div className="flex items-center gap-1.5">
              {(['left', 'down', 'up', 'right'] as const).map((dir) => {
                const sym = dir === 'left' ? '←' : dir === 'right' ? '→' : dir === 'up' ? '↑' : '↓';
                return (
                  <button
                    key={dir}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      targetRef.current = null;
                      touchDirRef.current[dir] = true;
                    }}
                    onPointerUp={() => {
                      touchDirRef.current[dir] = false;
                    }}
                    onPointerLeave={() => {
                      touchDirRef.current[dir] = false;
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-md border border-[#f5efe6]/35 bg-[#140e12]/85 text-lg font-black text-[#fff4de] select-none active:scale-95"
                  >
                    {sym}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                touchDirRef.current.jump = true;
              }}
              className="flex h-11 items-center justify-center rounded-md border border-[#f5a623] bg-[#f5a623]/88 px-4 text-xs font-black text-[#170e0a] uppercase select-none active:scale-95"
            >
              Zıpla
            </button>
          </div>

          <div className="mx-auto w-full max-w-[920px] rounded-lg border-2 border-[#f5a623]/75 bg-[#110c10]/90 px-3 py-2 shadow-2xl backdrop-blur-sm">
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
              <span className="flex items-center gap-1 text-[#f5a623]">
                <Compass className="h-3.5 w-3.5" />
                İstanbul Güzergâh Haritası
              </span>
              <span className="hidden text-[#d6c5b2] sm:inline">
                Yön / WASD yürü · Kenarlardan semt değiştir · Semte tıkla
              </span>
              {nearestFighter && (
                <span className="font-mono-num text-[#38bdf8]">
                  En yakın: {nearestFighter.name.split(' ')[0]}
                  {hudState.nearestZoneDelta < 0
                    ? ' ◄'
                    : hudState.nearestZoneDelta > 0
                      ? ' ►'
                      : ''}{' '}
                  ({hudState.nearestDistMeters}m)
                </span>
              )}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {STREET_ZONES.map((z, idx) => {
                const isHere = idx === hudState.zoneIdx;
                const zoneRival = streetRivals.find((r) => FIGHTER_STREET_POS[r.id].zoneIdx === idx);
                const isBossZone = zoneRival?.id === 'pilot';
                const rivalDone = zoneRival
                  ? isBossZone
                    ? pilotDefeated
                    : defeatedSet.has(zoneRival.id)
                  : false;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => handleJumpToZone(idx)}
                    className={`relative flex items-center justify-center gap-1 rounded border px-1.5 py-1 text-[10px] font-black uppercase transition cursor-pointer ${
                      isHere
                        ? 'border-[#fff4de] bg-[#f5a623] text-[#170e0a]'
                        : isBossZone && !rivalDone
                          ? 'border-[#ef4444]/80 bg-[#3a1216] text-[#fecaca] hover:border-[#fde047]'
                          : 'border-[#f5efe6]/18 bg-[#23191e] text-[#e7d8c3] hover:border-[#f5a623]/70'
                    }`}
                  >
                    <span className="truncate">
                      {isBossZone && !pilotGateOpen && !rivalDone ? '🔒 ' : ''}
                      {z.shortLabel}
                    </span>
                    {zoneRival && (
                      <span
                        className={`inline-block h-2 w-2 shrink-0 rounded-full ${
                          rivalDone
                            ? 'bg-[#4ade80]'
                            : isBossZone
                              ? pilotGateOpen
                                ? 'animate-pulse bg-[#ef4444]'
                                : 'bg-[#71717a]'
                              : 'animate-pulse bg-[#38bdf8]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Locked Boss Warning Toast */}
        {bossLockedMsg && (
          <div className="pointer-events-none absolute top-24 left-1/2 z-30 -translate-x-1/2 rounded-lg border-2 border-[#ef4444] bg-[#2a0a0e]/95 px-5 py-2 text-center shadow-2xl">
            <p className="font-display text-xl font-black tracking-wide text-[#fef08a] uppercase">
              {bossLockedMsg}
            </p>
          </div>
        )}

        {/* Encounter Slam Banner */}
        {foundFighter && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/45">
            <div
              className={`animate-banner-slam flex flex-col items-center rounded-xl border-4 px-8 py-5 text-center shadow-2xl ${
                foundFighter.id === 'pilot'
                  ? 'border-[#ef4444] bg-[#1f0a0c]/95'
                  : 'border-[#f5a623] bg-[#160f12]/95'
              }`}
            >
              <p
                className={`text-xs font-black tracking-[0.28em] uppercase ${
                  foundFighter.id === 'pilot' ? 'text-[#ef4444]' : 'text-[#f5a623]'
                }`}
              >
                {foundFighter.id === 'pilot' ? 'Havalimanı Bossu · 3 Metre!' : 'Rakip Bulundu!'}
              </p>
              <h2 className="font-display arcade-title-shadow mt-1 text-5xl font-black text-[#fff4de] uppercase">
                {foundFighter.name}
              </h2>
              <p className="mt-1 text-sm font-bold text-[#38bdf8]">
                {STAGE_MAP[foundFighter.homeStage].name} ·{' '}
                {STAGE_MAP[foundFighter.homeStage].subtitle}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
