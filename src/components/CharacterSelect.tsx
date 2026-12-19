import { useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import {
  ANKARA_FIGHTER_IDS,
  ANKARA_FIGHTERS,
  BODRUM_FIGHTER_IDS,
  BODRUM_FIGHTERS,
  DUZCE_FIGHTER_IDS,
  DUZCE_FIGHTERS,
  FIGHTER_MAP,
  SELECTABLE_FIGHTERS,
  STAGE_MAP,
} from '../game/roster';
import { FighterConfig, FighterId, GameMode } from '../game/types';

interface CharacterSelectProps {
  mode: GameMode;
  p1Id: FighterId;
  p2Id: FighterId;
  pilotUnlocked: boolean;
  duzceUnlocked: boolean;
  ankaraUnlocked: boolean;
  bodrumUnlocked: boolean;
  scanlines: boolean;
  onSelectP1: (id: FighterId) => void;
  onSelectP2: (id: FighterId) => void;
  onBack: () => void;
  onStartFight: () => void;
}

function FighterPreview({
  fighter,
  label,
  accentClass,
  alignRight = false,
}: {
  fighter: FighterConfig;
  label: string;
  accentClass: string;
  alignRight?: boolean;
}) {
  return (
    <div className={`flex flex-col gap-3 ${alignRight ? 'items-end text-right' : 'items-start text-left'}`}>
      <div className="relative h-36 w-36 overflow-hidden rounded-lg border-2 border-[#f5efe6]/25 bg-[#1a1316] shadow-xl lg:h-44 lg:w-44">
        <img
          src={fighter.portrait}
          alt={fighter.name}
          referrerPolicy="no-referrer"
          className={`h-full w-full ${fighter.portraitClass}`}
        />
      </div>

      <div>
        <p className={`text-sm font-bold tracking-wider uppercase ${accentClass}`}>
          {label} · {fighter.district}
        </p>
        <h2 className="font-display text-4xl leading-none font-black text-[#fff6e5] uppercase">
          {fighter.name}
        </h2>
        <p className="mt-1 text-sm font-medium text-[#d4c3b0]">{fighter.nickname}</p>
      </div>

      <div className="w-full max-w-[200px] space-y-1.5 text-sm">
        <StatBar label="Güç" value={fighter.stats.power} color="#f5a623" reverse={alignRight} />
        <StatBar label="Hız" value={fighter.stats.speed} color="#38bdf8" reverse={alignRight} />
        <StatBar label="Menzil" value={fighter.stats.reach} color="#e11d48" reverse={alignRight} />
      </div>

      <div className="space-y-0.5 text-[11px] font-semibold text-[#c7b6a3]">
        <p>
          <span className="text-[#f5a623]">A+Z:</span>{' '}
          <span className="text-[#f5efe6]">{fighter.specialMoves[0]}</span>
        </p>
        <p>
          <span className="text-[#38bdf8]">S+X:</span>{' '}
          <span className="text-[#f5efe6]">{fighter.specialMoves[1]}</span>
        </p>
        <p>
          <span className="text-[#fde047]">A+Z+X / D+C:</span>{' '}
          <span className="text-[#fff4de]">{fighter.specialMoves[2]}</span>
        </p>
        <p className="pt-0.5 text-[#b9a794]">
          Süper: <span className="text-[#f5a623]">{fighter.superName}</span>
        </p>
      </div>
    </div>
  );
}

function StatBar({
  label,
  value,
  color,
  reverse,
}: {
  label: string;
  value: number;
  color: string;
  reverse: boolean;
}) {
  return (
    <div className={`flex items-center gap-2 ${reverse ? 'flex-row-reverse' : ''}`}>
      <span className="w-12 text-xs font-bold text-[#c7b6a3]">{label}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-sm bg-[#2b2024]">
        <div
          className={`h-full transition-all duration-200 ${reverse ? 'ml-auto' : ''}`}
          style={{ width: `${value * 10}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export function CharacterSelect({
  mode,
  p1Id,
  p2Id,
  pilotUnlocked,
  duzceUnlocked,
  ankaraUnlocked,
  bodrumUnlocked,
  scanlines,
  onSelectP1,
  onSelectP2,
  onBack,
  onStartFight,
}: CharacterSelectProps) {
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);

  const unlockedExtras: FighterConfig[] = [
    ...(pilotUnlocked ? [FIGHTER_MAP.pilot] : []),
    ...(duzceUnlocked ? DUZCE_FIGHTERS : []),
    ...(ankaraUnlocked ? ANKARA_FIGHTERS : []),
    ...(bodrumUnlocked ? BODRUM_FIGHTERS : []),
  ];

  const visibleFighters = [...SELECTABLE_FIGHTERS, ...unlockedExtras];

  const isAllowed = (id: FighterId) => visibleFighters.some((f) => f.id === id);

  const p1 = isAllowed(p1Id) ? FIGHTER_MAP[p1Id] : SELECTABLE_FIGHTERS[0];
  const p2 =
    isAllowed(p2Id) && (mode === '2p' || p2Id !== p1.id)
      ? FIGHTER_MAP[p2Id]
      : visibleFighters.find((f) => f.id !== p1.id) ?? SELECTABLE_FIGHTERS[1];

  const previewStage = STAGE_MAP[p2.homeStage];

  const handleCardClick = (id: FighterId) => {
    if (mode === '1p') {
      onSelectP1(id);
      if (id === p2Id) {
        const next = visibleFighters.find((f) => f.id !== id);
        if (next) onSelectP2(next.id);
      }
    } else {
      if (activeSlot === 0) {
        onSelectP1(id);
        setActiveSlot(1);
      } else {
        onSelectP2(id);
        setActiveSlot(0);
      }
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-y-auto bg-[#120d10] px-5 py-4 md:px-8">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,#3c1f1a_0%,#120d10_68%)]" />
      {scanlines && <div className="arcade-scanlines pointer-events-none fixed inset-0 opacity-28" />}

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[40px] items-center gap-2 rounded-md border border-[#f5efe6]/20 bg-[#1a1316]/85 px-4 py-1.5 text-sm font-bold text-[#f5efe6] transition hover:border-[#f5a623] hover:text-[#f5a623] cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Geri</span>
        </button>

        <h1 className="font-display arcade-text-shadow text-3xl font-black tracking-wide text-[#fff4de] uppercase md:text-5xl">
          Dövüşçünü Seç
        </h1>

        <div className="flex items-center gap-1 rounded-md border border-[#f5efe6]/18 bg-[#181214]/90 p-1">
          {mode === '2p' ? (
            <>
              <button
                type="button"
                onClick={() => setActiveSlot(0)}
                className={`rounded px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  activeSlot === 0 ? 'bg-[#f5a623] text-[#170e0a]' : 'text-[#c9b7a2]'
                }`}
              >
                1P Seç
              </button>
              <button
                type="button"
                onClick={() => setActiveSlot(1)}
                className={`rounded px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  activeSlot === 1 ? 'bg-[#38bdf8] text-[#0c141d]' : 'text-[#c9b7a2]'
                }`}
              >
                2P Seç
              </button>
            </>
          ) : (
            <span className="px-3 py-1.5 text-xs font-bold text-[#d4c3b0] whitespace-nowrap">
              {unlockedExtras.length > 0 ? 'İstanbul + Açılanlar' : 'Hikaye Modu'}
            </span>
          )}
        </div>
      </header>

      {/* Main Split: P1 Preview | Center Grid | P2 Preview */}
      <main className="relative z-10 mx-auto my-auto grid w-full max-w-6xl grid-cols-1 items-center gap-5 py-4 lg:grid-cols-[210px_1fr_210px]">
        <div className="hidden lg:block">
          <FighterPreview fighter={p1} label="1. Oyuncu" accentClass="text-[#f5a623]" />
        </div>

        {/* Center Fighter Roster Grid + Stage Preview + Start CTA */}
        <div className="flex flex-col items-center gap-4">
          {/* Row 1: Core Istanbul Fighters */}
          <div className="grid w-full max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
            {SELECTABLE_FIGHTERS.map((f) => {
              const isP1 = f.id === p1.id;
              const isP2 = f.id === p2.id;
              const borderClass =
                isP1 && isP2
                  ? 'border-[#f5a623] ring-2 ring-[#38bdf8]'
                  : isP1
                    ? 'border-[#f5a623] ring-2 ring-[#f5a623]/45'
                    : isP2
                      ? 'border-[#38bdf8] ring-2 ring-[#38bdf8]/45'
                      : 'border-[#f5efe6]/20 hover:border-[#f5efe6]/55';
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleCardClick(f.id)}
                  className={`group relative flex flex-col overflow-hidden rounded-lg border-2 bg-[#1a1316] text-left transition cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f5a623] ${borderClass}`}
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-[#161013]">
                    <img
                      src={f.portrait}
                      alt={f.name}
                      referrerPolicy="no-referrer"
                      className={`h-full w-full transition duration-200 group-hover:scale-105 ${f.portraitClass}`}
                    />
                    {(isP1 || isP2) && (
                      <div className="absolute inset-x-0 top-0 flex justify-between px-1.5 pt-1.5 text-[10px] font-black tracking-wide">
                        {isP1 ? (
                          <span className="rounded bg-[#f5a623] px-1.5 py-0.5 text-[#170e0a]">1P</span>
                        ) : (
                          <span />
                        )}
                        {isP2 ? (
                          <span className="rounded bg-[#38bdf8] px-1.5 py-0.5 text-[#08121a]">
                            {mode === '1p' ? 'RAKİP' : '2P'}
                          </span>
                        ) : null}
                      </div>
                    )}
                  </div>
                  <div className="px-2 py-1.5">
                    <p className="font-display truncate text-base leading-none font-black text-[#fff4de] uppercase">
                      {f.name}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-[#b9a794]">{f.specialName}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Row 2: Unlocked Pilot Boss & Düzce Roster */}
          {unlockedExtras.length > 0 ? (
            <div className="w-full max-w-2xl">
              <p className="mb-2 text-center text-[11px] font-black tracking-[0.2em] text-[#f5a623] uppercase">
                Açılan Karakterler · {[
                  pilotUnlocked ? 'Büyük Pilot' : null,
                  duzceUnlocked ? 'Düzce' : null,
                  ankaraUnlocked ? 'Ankara' : null,
                  bodrumUnlocked ? 'Bodrum' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
                {unlockedExtras.map((f) => {
                  const isP1 = f.id === p1.id;
                  const isP2 = f.id === p2.id;
                  const isBoss =
                    f.id === 'pilot' || f.id === 'boxcu' || f.id === 'angara' || f.id === 'sahil';
                  const isDuzce = DUZCE_FIGHTER_IDS.includes(f.id);
                  const isAnkara = ANKARA_FIGHTER_IDS.includes(f.id);
                  const isBodrum = BODRUM_FIGHTER_IDS.includes(f.id);
                  const borderClass =
                    isP1 && isP2
                      ? 'border-[#f5a623] ring-2 ring-[#38bdf8]'
                      : isP1
                        ? 'border-[#f5a623] ring-2 ring-[#f5a623]/45'
                        : isP2
                          ? 'border-[#38bdf8] ring-2 ring-[#38bdf8]/45'
                          : isBoss
                            ? 'border-[#ef4444]/60 hover:border-[#fde047]'
                            : isBodrum
                              ? 'border-[#22d3ee]/55 hover:border-[#fde047]'
                              : isAnkara
                                ? 'border-[#f59e0b]/50 hover:border-[#fde047]'
                                : 'border-[#f5a623]/35 hover:border-[#f5a623]';
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => handleCardClick(f.id)}
                      className={`group relative flex flex-col overflow-hidden rounded-lg border-2 bg-[#1e1512] text-left transition cursor-pointer ${borderClass}`}
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-[#140e10]">
                        <img
                          src={f.portrait}
                          alt={f.name}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full transition duration-200 group-hover:scale-105 ${f.portraitClass}`}
                        />
                        {(isP1 || isP2) && (
                          <span
                            className={`absolute top-1 left-1 rounded px-1.5 py-0.5 text-[9px] font-black leading-none ${
                              isP1 ? 'bg-[#f5a623] text-[#170e0a]' : 'bg-[#38bdf8] text-[#08121a]'
                            }`}
                          >
                            {isP1 ? '1P' : mode === '1p' ? 'RAKİP' : '2P'}
                          </span>
                        )}
                        {isBoss && (
                          <span className="absolute right-1 bottom-1 rounded bg-[#dc2626] px-1 py-0.5 text-[8px] font-black text-[#fef08a] uppercase">
                            BOSS
                          </span>
                        )}
                        {!isBoss && isDuzce && (
                          <span className="absolute right-1 bottom-1 rounded bg-[#0d9488] px-1 py-0.5 text-[8px] font-black text-white uppercase">
                            DÜZCE
                          </span>
                        )}
                        {!isBoss && isAnkara && (
                          <span className="absolute right-1 bottom-1 rounded bg-[#b91c1c] px-1 py-0.5 text-[8px] font-black text-[#fef08a] uppercase">
                            ANKARA
                          </span>
                        )}
                        {!isBoss && isBodrum && (
                          <span className="absolute right-1 bottom-1 rounded bg-[#0891b2] px-1 py-0.5 text-[8px] font-black text-white uppercase">
                            BODRUM
                          </span>
                        )}
                      </div>
                      <div className="px-2 py-1">
                        <p className="font-display truncate text-sm leading-none font-black text-[#fff4de] uppercase">
                          {f.name}
                        </p>
                        <p className="mt-0.5 truncate text-[9px] text-[#b9a794]">{f.specialName}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-[#f5efe6]/15 bg-[#181215]/85 px-4 py-2 text-xs font-semibold text-[#cbb8a4]">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#f5a623]" />
              <span>
                İstanbul&apos;daki 3 rakibi ve Havalimanı Bossu&apos;nu yenerek Büyük Pilot ve Düzce
                karakterlerini aç!
              </span>
            </div>
          )}

          {/* Read-only opponent home stage preview */}
          <div className="relative h-16 w-full max-w-2xl overflow-hidden rounded-lg border-2 border-[#f5a623]/75 bg-[#1a1316] shadow-lg">
            <img
              src={previewStage.image}
              alt={previewStage.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-black/25" />
            <div className="absolute inset-0 flex items-center justify-between px-4">
              <div>
                <p className="font-display text-xl leading-none font-black text-[#fff6e5] uppercase">
                  {mode === '1p' ? 'İstanbul Sokakları · Hikaye' : previewStage.name}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#f5a623]">
                  {mode === '1p'
                    ? 'İstanbul → Havalimanı → Düzce → Ankara → Bodrum & Sahil Güvenlik'
                    : previewStage.subtitle}
                </p>
              </div>
              <span className="rounded bg-[#f5a623] px-2.5 py-0.5 text-[10px] font-black tracking-wide text-[#160b07] uppercase whitespace-nowrap">
                {mode === '1p' ? 'Bölüm 1' : 'Arena'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartFight}
            className="font-display min-h-[50px] rounded-lg border-2 border-[#ffe29a] bg-gradient-to-b from-[#f5a623] to-[#c2410c] px-12 py-2 text-2xl font-black tracking-wider text-[#160b07] uppercase shadow-[0_5px_0_#4a1408,0_14px_26px_rgba(0,0,0,0.6)] transition hover:brightness-110 active:translate-y-1 cursor-pointer whitespace-nowrap md:text-3xl"
          >
            {mode === '1p' ? 'İstanbul Keşfine Çık' : 'Dövüşe Başla'}
          </button>
        </div>

        <div className="hidden lg:block">
          <FighterPreview
            fighter={p2}
            label={mode === '1p' ? 'İlk Rakip' : '2. Oyuncu'}
            accentClass="text-[#38bdf8]"
            alignRight
          />
        </div>
      </main>

      {/* Compact mobile summary */}
      <footer className="relative z-10 flex items-center justify-center gap-3 pb-1 text-xs font-semibold text-[#c7b6a3] lg:hidden">
        <span>
          1P: <strong className="text-[#f5a623]">{p1.name}</strong>
        </span>
        <span>·</span>
        <span>
          {mode === '1p' ? 'Rakip' : '2P'}: <strong className="text-[#38bdf8]">{p2.name}</strong>
        </span>
      </footer>
    </div>
  );
}
