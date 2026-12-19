import { Pause, Volume2, VolumeX, RotateCcw, Home, Keyboard, Shield } from 'lucide-react';
import { formatKeyCode } from '../game/storage';
import {
  ControlBindings,
  FighterConfig,
  FightHudSnapshot,
  GameMode,
  InputState,
  ScreenPhase,
} from '../game/types';

interface FightHudProps {
  p1: FighterConfig;
  p2: FighterConfig;
  snapshot: FightHudSnapshot;
  phase: ScreenPhase;
  mode: GameMode;
  stageName: string;
  ladderIndex: number;
  ladderTotal: number;
  muted: boolean;
  immortalMode: boolean;
  pilotDefeated: boolean;
  bindings: ControlBindings;
  onToggleMute: () => void;
  onToggleImmortal: () => void;
  onPause: () => void;
  onResume: () => void;
  onOpenControls: () => void;
  onRematch: () => void;
  onNextOpponent: () => void;
  onBackToSelect: () => void;
  onBackToTitle: () => void;
  onTouchInput: (key: keyof InputState, pressed: boolean) => void;
}

function HealthBar({
  hp,
  displayHp,
  maxHp,
  reverse = false,
}: {
  hp: number;
  displayHp: number;
  maxHp: number;
  reverse?: boolean;
}) {
  const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  const drainPct = Math.max(hpPct, Math.min(100, (displayHp / maxHp) * 100));
  const isDanger = hpPct <= 25;

  return (
    <div className="relative h-5 w-full overflow-hidden rounded-sm border-2 border-[#f5e7ce]/85 bg-[#2a0c0c] shadow-[inset_0_2px_6px_rgba(0,0,0,0.75)] md:h-6">
      {/* Delayed crimson damage trail */}
      <div
        className={`absolute inset-y-0 bg-[#dc2626] transition-none ${reverse ? 'left-0' : 'right-0'}`}
        style={{ width: `${drainPct}%` }}
      />
      {/* Active golden-amber fill */}
      <div
        className={`absolute inset-y-0 transition-none ${reverse ? 'left-0' : 'right-0'} ${
          isDanger
            ? 'bg-gradient-to-b from-[#ff6b4a] to-[#b91c1c]'
            : 'bg-gradient-to-b from-[#ffe26a] via-[#f5a623] to-[#d97706]'
        }`}
        style={{ width: `${hpPct}%` }}
      />
    </div>
  );
}

function RoundDots({ won, reverse = false }: { won: number; reverse?: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 ${reverse ? 'flex-row-reverse' : ''}`}>
      {[0, 1].map((idx) => {
        const filled = idx < won;
        return (
          <span
            key={idx}
            aria-label={filled ? 'Kazanılan raunt' : 'Boş raunt'}
            className={`h-3.5 w-3.5 rounded-full border-2 ${
              filled
                ? 'border-[#fff3c4] bg-[#f5a623] shadow-[0_0_8px_rgba(245,166,35,0.85)]'
                : 'border-[#f5efe6]/45 bg-[#1b1214]/80'
            }`}
          />
        );
      })}
    </div>
  );
}

export function FightHud({
  p1,
  p2,
  snapshot,
  phase,
  mode,
  stageName,
  ladderIndex,
  ladderTotal,
  muted,
  immortalMode,
  pilotDefeated,
  bindings,
  onToggleMute,
  onToggleImmortal,
  onPause,
  onResume,
  onOpenControls,
  onRematch,
  onNextOpponent,
  onBackToSelect,
  onBackToTitle,
  onTouchInput,
}: FightHudProps) {
  const showSuperP1 = snapshot.p1Meter >= 100;
  const showSuperP2 = snapshot.p2Meter >= 100;
  const isP1Winner = snapshot.matchWinner === 0;
  const needsBossFight =
    phase === 'MATCH_OVER' && mode === '1p' && isP1Winner && ladderIndex >= ladderTotal && !pilotDefeated;
  const hasNextOpponent =
    phase === 'MATCH_OVER' &&
    mode === '1p' &&
    isP1Winner &&
    (ladderIndex < ladderTotal || !pilotDefeated);

  return (
    <>
      {/* TOP ARCADE HUD BAR */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-3 pt-3 md:px-6 md:pt-4">
        <div className="mx-auto grid max-w-[1280px] grid-cols-[1fr_auto_1fr] items-start gap-2 md:gap-4">
          {/* P1 Side */}
          <div className="flex items-start gap-2.5">
            <div className="hidden h-14 w-14 shrink-0 overflow-hidden rounded border-2 border-[#f5a623] bg-[#1a1316] shadow-lg sm:block">
              <img
                src={p1.portrait}
                alt={p1.name}
                referrerPolicy="no-referrer"
                className={`h-full w-full ${p1.portraitClass}`}
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="mb-1 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-display arcade-text-shadow truncate text-xl leading-none font-black text-[#fff6e5] uppercase md:text-2xl">
                    {p1.name}
                  </span>
                  <span className="font-mono-num text-xs font-bold text-[#fde68a] hidden sm:inline">
                    {snapshot.p1Hp}/{snapshot.p1MaxHp}
                  </span>
                </div>
                <RoundDots won={snapshot.p1Rounds} />
              </div>
              <HealthBar hp={snapshot.p1Hp} displayHp={snapshot.p1DisplayHp} maxHp={snapshot.p1MaxHp} />
            </div>
          </div>

          {/* Center Timer */}
          <div className="flex flex-col items-center px-1">
            <div className="font-mono-num arcade-text-shadow flex h-12 min-w-[60px] items-center justify-center rounded border-2 border-[#f5e7ce]/80 bg-[#181012]/92 px-2 text-2xl font-bold text-[#fff4de] shadow-lg md:h-14 md:min-w-[72px] md:text-4xl">
              {String(snapshot.timer).padStart(2, '0')}
            </div>
            <span className="mt-1 text-[11px] font-bold tracking-wider text-[#f5efe6]/90 arcade-text-shadow uppercase whitespace-nowrap">
              {snapshot.roundNumber}. Raunt · {stageName}
            </span>
          </div>

          {/* P2 Side */}
          <div className="flex items-start gap-2.5">
            <div className="flex-1 min-w-0">
              <div className="mb-1 flex items-center justify-between gap-2">
                <RoundDots won={snapshot.p2Rounds} reverse />
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-num text-xs font-bold text-[#bae6fd] hidden sm:inline">
                    {snapshot.p2Hp}/{snapshot.p2MaxHp}
                  </span>
                  <span className="font-display arcade-text-shadow truncate text-xl leading-none font-black text-[#fff6e5] uppercase md:text-2xl">
                    {p2.name}
                  </span>
                </div>
              </div>
              <HealthBar
                hp={snapshot.p2Hp}
                displayHp={snapshot.p2DisplayHp}
                maxHp={snapshot.p2MaxHp}
                reverse
              />
            </div>
            <div className="hidden h-14 w-14 shrink-0 overflow-hidden rounded border-2 border-[#38bdf8] bg-[#1a1316] shadow-lg sm:block">
              <img
                src={p2.portrait}
                alt={p2.name}
                referrerPolicy="no-referrer"
                className={`h-full w-full scale-x-[-1] ${p2.portraitClass}`}
              />
            </div>
          </div>
        </div>

        {/* Utility action buttons (top-right subtle cluster below portraits) */}
        <div className="pointer-events-auto mx-auto mt-2 flex max-w-[1280px] items-center justify-between">
          <div className="flex items-center gap-3 font-mono-num text-xs font-bold text-[#fff4de]/90 arcade-text-shadow">
            <span>
              SKOR: <span className="text-[#f5a623]">{snapshot.score}</span>
            </span>
            {immortalMode && (
              <span className="flex items-center gap-1 rounded bg-[#14532d]/90 px-2 py-0.5 text-[10px] font-black tracking-wider text-[#86efac] uppercase">
                <Shield className="h-3 w-3" />
                Ölümsüz
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
              className="flex h-8 w-8 items-center justify-center rounded border border-[#f5efe6]/25 bg-[#161012]/80 text-[#f5efe6] hover:border-[#f5a623] hover:text-[#f5a623] cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Duraklat"
              className="flex h-8 w-8 items-center justify-center rounded border border-[#f5efe6]/25 bg-[#161012]/80 text-[#f5efe6] hover:border-[#f5a623] hover:text-[#f5a623] cursor-pointer"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* CENTER ANNOUNCER BANNER (1. RAUNT / BAŞLA! / NAKAVT!) */}
      {snapshot.bannerText && phase === 'FIGHTING' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-4 text-center">
          <div
            key={snapshot.bannerText}
            className="animate-banner-slam font-display arcade-title-shadow text-[clamp(3.6rem,11vw,7.4rem)] leading-none font-black tracking-wider text-[#ffe27a] uppercase"
          >
            {snapshot.bannerText}
          </div>
          {snapshot.bannerSubtext && (
            <p className="mt-2 text-lg font-bold tracking-widest text-[#fff4de] arcade-text-shadow uppercase md:text-2xl">
              {snapshot.bannerSubtext}
            </p>
          )}
        </div>
      )}

      {/* BOTTOM SUPER / GAZ METER STRIP */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-3 pb-3 md:px-6 md:pb-4">
        <div className="mx-auto flex max-w-[1280px] items-end justify-between gap-4">
          {/* P1 Super Gauge */}
          <div className="w-40 sm:w-56">
            <div className="mb-1 flex items-center justify-between text-xs font-bold arcade-text-shadow">
              <span className={showSuperP1 ? 'text-[#fde047]' : 'text-[#e5d5c3]'}>
                {showSuperP1 ? `GAZ DOLU · [${formatKeyCode(bindings.p1.super)}]` : 'GAZ'}
              </span>
              <span className="font-mono-num text-[#f5efe6]">{snapshot.p1Meter}%</span>
            </div>
            <div className="h-3 overflow-hidden rounded-sm border border-[#f5e7ce]/70 bg-[#1a1013]">
              <div
                className={`h-full transition-all duration-100 ${
                  showSuperP1
                    ? 'bg-gradient-to-r from-[#f59e0b] via-[#fef08a] to-[#ef4444]'
                    : 'bg-gradient-to-r from-[#0ea5e9] to-[#38bdf8]'
                }`}
                style={{ width: `${snapshot.p1Meter}%` }}
              />
            </div>
          </div>

          {/* Subtle keyboard hint center desktop */}
          <div className="hidden text-center text-[11px] font-semibold text-[#e6d7c4]/90 arcade-text-shadow lg:block">
            Oklar: Hareket · Yumruk: {formatKeyCode(bindings.p1.lightPunch)}/{formatKeyCode(bindings.p1.mediumPunch)}/{formatKeyCode(bindings.p1.heavyPunch)} · Tekme: {formatKeyCode(bindings.p1.lightKick)}/{formatKeyCode(bindings.p1.mediumKick)}/{formatKeyCode(bindings.p1.heavyKick)} · Özel: {formatKeyCode(bindings.p1.lightPunch)}+{formatKeyCode(bindings.p1.lightKick)} · {formatKeyCode(bindings.p1.mediumPunch)}+{formatKeyCode(bindings.p1.mediumKick)} · {formatKeyCode(bindings.p1.lightPunch)}+{formatKeyCode(bindings.p1.lightKick)}+{formatKeyCode(bindings.p1.mediumKick)} · Süper: {formatKeyCode(bindings.p1.super)}
          </div>

          {/* P2 Super Gauge */}
          <div className="w-40 sm:w-56">
            <div className="mb-1 flex items-center justify-between text-xs font-bold arcade-text-shadow">
              <span className="font-mono-num text-[#f5efe6]">{snapshot.p2Meter}%</span>
              <span className={showSuperP2 ? 'text-[#fde047]' : 'text-[#e5d5c3]'}>
                {showSuperP2 ? 'GAZ DOLU' : 'GAZ'}
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-sm border border-[#f5e7ce]/70 bg-[#1a1013]">
              <div
                className={`ml-auto h-full transition-all duration-100 ${
                  showSuperP2
                    ? 'bg-gradient-to-l from-[#f59e0b] via-[#fef08a] to-[#ef4444]'
                    : 'bg-gradient-to-l from-[#0ea5e9] to-[#38bdf8]'
                }`}
                style={{ width: `${snapshot.p2Meter}%` }}
              />
            </div>
          </div>
        </div>

        {/* Touch controls visible only on narrow/touch screens */}
        {phase === 'FIGHTING' && (
          <div className="pointer-events-auto mt-3 flex items-end justify-between gap-2 md:hidden">
            <div className="flex items-center gap-1">
              <TouchPadButton label="←" onChange={(v) => onTouchInput('left', v)} />
              <TouchPadButton label="↓" onChange={(v) => onTouchInput('down', v)} />
              <TouchPadButton label="↑" onChange={(v) => onTouchInput('up', v)} />
              <TouchPadButton label="→" onChange={(v) => onTouchInput('right', v)} />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1">
                <TouchPadButton label="A" accent onChange={(v) => onTouchInput('lightPunch', v)} />
                <TouchPadButton label="S" accent onChange={(v) => onTouchInput('mediumPunch', v)} />
                <TouchPadButton label="D" accent onChange={(v) => onTouchInput('heavyPunch', v)} />
                <TouchPadButton label="SÜP" accent onChange={(v) => onTouchInput('super', v)} />
              </div>
              <div className="flex items-center gap-1">
                <TouchPadButton label="Z" accent onChange={(v) => onTouchInput('lightKick', v)} />
                <TouchPadButton label="X" accent onChange={(v) => onTouchInput('mediumKick', v)} />
                <TouchPadButton label="C" accent onChange={(v) => onTouchInput('heavyKick', v)} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PAUSED MODAL */}
      {phase === 'PAUSED' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d090b]/78 px-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-lg border-2 border-[#f5a623]/70 bg-[#1a1316] p-7 text-center shadow-2xl">
            <h2 className="font-display text-5xl font-black tracking-wide text-[#fff4de] uppercase">
              Duraklatıldı
            </h2>
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={onResume}
                className="font-display min-h-[48px] rounded-md bg-[#f5a623] px-6 py-2 text-2xl font-black text-[#170e0a] uppercase transition hover:brightness-110 cursor-pointer"
              >
                Devam Et
              </button>
              <button
                type="button"
                onClick={onRematch}
                className="min-h-[44px] rounded-md border border-[#f5efe6]/25 bg-[#251b1f] px-6 py-2 text-base font-bold text-[#f5efe6] transition hover:border-[#f5a623] cursor-pointer"
              >
                Yeniden Başlat
              </button>
              <button
                type="button"
                onClick={onToggleImmortal}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-md border px-6 py-2 text-base font-bold transition cursor-pointer ${
                  immortalMode
                    ? 'border-[#4ade80] bg-[#14532d]/85 text-[#86efac]'
                    : 'border-[#f5efe6]/25 bg-[#251b1f] text-[#f5efe6] hover:border-[#f5a623]'
                }`}
              >
                <Shield className="h-4 w-4" />
                <span>Ölümsüz Mod: {immortalMode ? 'Açık' : 'Kapalı'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenControls}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#f5efe6]/25 bg-[#251b1f] px-6 py-2 text-base font-bold text-[#f5efe6] transition hover:border-[#f5a623] cursor-pointer"
              >
                <Keyboard className="h-4 w-4" />
                <span>Tuş Ayarları</span>
              </button>
              <button
                type="button"
                onClick={onBackToSelect}
                className="min-h-[44px] rounded-md border border-[#f5efe6]/25 bg-[#251b1f] px-6 py-2 text-base font-bold text-[#f5efe6] transition hover:border-[#f5a623] cursor-pointer"
              >
                Karakter Seçimi
              </button>
              <button
                type="button"
                onClick={onBackToTitle}
                className="min-h-[40px] rounded-md px-6 py-2 text-sm font-semibold text-[#b9a794] transition hover:text-white cursor-pointer"
              >
                Ana Menü
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MATCH OVER / CHAMPION OVERLAY */}
      {(phase === 'MATCH_OVER' || phase === 'CHAMPION') && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d090b]/82 px-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-lg border-2 border-[#f5a623] bg-[#181114] p-7 text-center shadow-2xl">
            <p className="text-sm font-bold tracking-[0.22em] text-[#f5a623] uppercase">
              {phase === 'CHAMPION' ? 'Mahallenin Şampiyonu' : 'Maç Bitti'}
            </p>
            <h2 className="font-display arcade-text-shadow mt-1 text-5xl leading-none font-black text-[#fff4de] uppercase">
              {phase === 'CHAMPION'
                ? `${p1.name} Zirvede!`
                : snapshot.matchWinner === 0
                  ? `${p1.name} Kazandı`
                  : `${p2.name} Kazandı`}
            </h2>

            <p className="mt-3 text-lg font-medium text-[#dfd0bc]">
              “{(snapshot.matchWinner === 0 ? p1 : p2).victoryQuote}”
            </p>

            <div className="mt-5 flex justify-center gap-6 border-y border-[#f5efe6]/15 py-3 text-sm">
              <div>
                <p className="text-xs text-[#b9a794]">Skor</p>
                <p className="font-mono-num text-xl font-bold text-[#f5a623]">{snapshot.score}</p>
              </div>
              <div>
                <p className="text-xs text-[#b9a794]">Rauntlar</p>
                <p className="font-mono-num text-xl font-bold text-[#fff4de]">
                  {snapshot.p1Rounds} - {snapshot.p2Rounds}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              {hasNextOpponent ? (
                <button
                  type="button"
                  onClick={onNextOpponent}
                  className={`font-display min-h-[50px] rounded-md px-6 py-2.5 text-2xl font-black uppercase shadow-lg transition hover:brightness-110 cursor-pointer ${
                    needsBossFight
                      ? 'border-2 border-[#fde047] bg-gradient-to-b from-[#dc2626] to-[#7f1d1d] text-[#fff4de]'
                      : 'bg-gradient-to-b from-[#f5a623] to-[#c2410c] text-[#160b07]'
                  }`}
                >
                  {needsBossFight
                    ? 'Havalimanı Boss’una Git (3m)'
                    : `Haritaya Dön (${ladderIndex}/${ladderTotal})`}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onRematch}
                    className="font-display flex min-h-[50px] items-center justify-center gap-2 rounded-md bg-gradient-to-b from-[#f5a623] to-[#c2410c] px-6 py-2.5 text-2xl font-black text-[#160b07] uppercase shadow-lg transition hover:brightness-110 cursor-pointer"
                  >
                    <RotateCcw className="h-5 w-5" />
                    <span>Yeniden Oyna</span>
                  </button>
                  {phase === 'MATCH_OVER' && mode === '1p' && (
                    <button
                      type="button"
                      onClick={onNextOpponent}
                      className="min-h-[42px] rounded-md border border-[#f5a623]/60 bg-[#2a1c15] px-4 py-2 text-sm font-bold text-[#fde68a] hover:border-[#f5a623] cursor-pointer"
                    >
                      Haritaya Dön
                    </button>
                  )}
                </>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onBackToSelect}
                  className="min-h-[42px] rounded-md border border-[#f5efe6]/25 bg-[#251b1f] px-4 py-2 text-sm font-bold text-[#f5efe6] hover:border-[#f5a623] cursor-pointer"
                >
                  Karakter Seç
                </button>
                <button
                  type="button"
                  onClick={onBackToTitle}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-md border border-[#f5efe6]/25 bg-[#251b1f] px-4 py-2 text-sm font-bold text-[#f5efe6] hover:border-[#f5a623] cursor-pointer"
                >
                  <Home className="h-4 w-4" />
                  <span>Ana Menü</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function TouchPadButton({
  label,
  accent = false,
  onChange,
}: {
  label: string;
  accent?: boolean;
  onChange: (pressed: boolean) => void;
}) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        onChange(true);
      }}
      onPointerUp={() => onChange(false)}
      onPointerLeave={() => onChange(false)}
      onPointerCancel={() => onChange(false)}
      className={`flex h-11 min-w-[40px] items-center justify-center rounded-md border px-2 text-xs font-black select-none active:scale-95 ${
        accent
          ? 'border-[#f5a623] bg-[#f5a623]/85 text-[#170e0a]'
          : 'border-[#f5efe6]/35 bg-[#181214]/82 text-[#fff4de]'
      }`}
    >
      {label}
    </button>
  );
}
