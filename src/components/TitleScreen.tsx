import { Keyboard, Volume2, VolumeX, Music, Shield } from 'lucide-react';
import { Difficulty, GameMode, StoredStats } from '../game/types';
import { STAGE_MAP } from '../game/roster';

interface TitleScreenProps {
  mode: GameMode;
  difficulty: Difficulty;
  stats: StoredStats;
  onModeChange: (mode: GameMode) => void;
  onDifficultyChange: (d: Difficulty) => void;
  onStart: () => void;
  onOpenControls: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleScanlines: () => void;
  onToggleImmortal: () => void;
}

export function TitleScreen({
  mode,
  difficulty,
  stats,
  onModeChange,
  onDifficultyChange,
  onStart,
  onOpenControls,
  onToggleMute,
  onToggleMusic,
  onToggleScanlines,
  onToggleImmortal,
}: TitleScreenProps) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#110f12]">
      {/* Live nostalgic Kahvehane stage backdrop */}
      <img
        src={STAGE_MAP.kahvehane.image}
        alt="Mahalle Savaşı Kahvehane Sokağı"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#110d0f]/95 via-[#171112]/62 to-[#120d10]/72" />
      {stats.scanlines && <div className="arcade-scanlines pointer-events-none absolute inset-0 opacity-35" />}
      <div className="arcade-vignette pointer-events-none absolute inset-0" />

      {/* Top utility strip */}
      <header className="relative z-10 flex w-full items-center justify-between gap-4 px-6 py-4 md:px-10">
        <div className="flex items-center gap-3 text-sm font-semibold tracking-wide text-[#e8d9c5]">
          <span className="whitespace-nowrap">En Yüksek Skor: <strong className="font-mono-num text-[#f5a623]">{stats.highScore}</strong></span>
          <span aria-hidden="true" className="text-[#8a7560]">·</span>
          <span className="whitespace-nowrap">En İyi Kombo: <strong className="font-mono-num text-[#f5efe6]">{stats.bestCombo}</strong></span>
          <span aria-hidden="true" className="hidden text-[#8a7560] sm:inline">·</span>
          <span className="hidden whitespace-nowrap sm:inline">Şampiyonluk: <strong className="font-mono-num text-[#f5efe6]">{stats.arcadeWins}</strong></span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenControls}
            className="flex min-h-[40px] items-center gap-2 rounded-md border border-[#f5efe6]/20 bg-[#181214]/80 px-3 py-1.5 text-sm font-semibold text-[#f5efe6] transition hover:border-[#f5a623] hover:text-[#f5a623] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f5a623]"
          >
            <Keyboard className="h-4 w-4" />
            <span>Tuş Ayarları</span>
          </button>
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={stats.musicEnabled ? 'Müziği kapat' : 'Müziği aç'}
            className={`flex h-10 w-10 items-center justify-center rounded-md border transition cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#f5a623] ${
              stats.musicEnabled
                ? 'border-[#f5a623]/60 bg-[#181214]/80 text-[#f5a623]'
                : 'border-[#f5efe6]/20 bg-[#181214]/80 text-[#a39485]'
            }`}
          >
            <Music className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={stats.muted ? 'Sesi aç' : 'Sesi kapat'}
            className="flex h-10 w-10 items-center justify-center rounded-md border border-[#f5efe6]/20 bg-[#181214]/80 text-[#f5efe6] transition hover:border-[#f5a623] hover:text-[#f5a623] cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#f5a623]"
          >
            {stats.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Center Hero Title Lockup */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-6 text-center">
        <p className="mb-2 text-base font-bold tracking-[0.26em] text-[#f5a623] uppercase arcade-text-shadow md:text-lg">
          1990’lar İstanbul Sokak Dövüşü
        </p>

        <h1 className="font-display arcade-title-shadow text-[clamp(4.2rem,12vw,8.4rem)] leading-[0.86] font-black tracking-tight text-[#fff4de] uppercase">
          Mahalle
          <span className="block bg-gradient-to-b from-[#ffd464] via-[#f59e0b] to-[#dc2626] bg-clip-text text-transparent">
            Savaşı
          </span>
        </h1>

        <p className="mt-4 max-w-xl text-lg font-medium text-[#e7d8c3] arcade-text-shadow md:text-xl">
          Kahvehane önünden Boğaz pazarına kadar dört efsane karakterle ringe çık.
        </p>

        {/* Mode & Difficulty selectors */}
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:gap-5">
          <div className="flex items-center gap-1 rounded-lg border border-[#f5efe6]/18 bg-[#161012]/85 p-1">
            <button
              type="button"
              onClick={() => onModeChange('1p')}
              className={`min-h-[42px] rounded-md px-5 py-2 text-base font-bold tracking-wide transition whitespace-nowrap shrink-0 cursor-pointer ${
                mode === '1p'
                  ? 'bg-[#f5a623] text-[#170e0a]'
                  : 'text-[#dfd1bf] hover:text-white'
              }`}
            >
              1 Oyuncu
            </button>
            <button
              type="button"
              onClick={() => onModeChange('2p')}
              className={`min-h-[42px] rounded-md px-5 py-2 text-base font-bold tracking-wide transition whitespace-nowrap shrink-0 cursor-pointer ${
                mode === '2p'
                  ? 'bg-[#f5a623] text-[#170e0a]'
                  : 'text-[#dfd1bf] hover:text-white'
              }`}
            >
              2 Oyuncu
            </button>
          </div>

          {mode === '1p' && (
            <div className="flex items-center gap-1 rounded-lg border border-[#f5efe6]/18 bg-[#161012]/85 p-1">
              {(['kolay', 'normal', 'usta'] as Difficulty[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => onDifficultyChange(level)}
                  className={`min-h-[42px] rounded-md px-4 py-2 text-sm font-bold tracking-wide capitalize transition whitespace-nowrap shrink-0 cursor-pointer ${
                    difficulty === level
                      ? 'bg-[#dc2626] text-white'
                      : 'text-[#dfd1bf] hover:text-white'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleImmortal}
            className={`flex min-h-[42px] items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-bold tracking-wide transition whitespace-nowrap shrink-0 cursor-pointer ${
              stats.immortalMode
                ? 'border-[#fde047] bg-[#14532d]/90 text-[#86efac] shadow-[0_0_16px_rgba(74,222,128,0.35)]'
                : 'border-[#f5efe6]/18 bg-[#161012]/85 text-[#dfd1bf] hover:border-[#f5a623]'
            }`}
          >
            <Shield className="h-4 w-4" />
            <span>Ölümsüz: {stats.immortalMode ? 'Açık' : 'Kapalı'}</span>
          </button>
        </div>

        {/* Single Dominant Primary CTA */}
        <button
          type="button"
          onClick={onStart}
          className="font-display mt-7 min-h-[56px] rounded-lg border-2 border-[#ffe29a] bg-gradient-to-b from-[#f5a623] to-[#c2410c] px-14 py-3 text-3xl font-black tracking-wider text-[#160b07] uppercase shadow-[0_6px_0_#4a1408,0_16px_32px_rgba(0,0,0,0.65)] transition hover:brightness-110 active:translate-y-1 active:shadow-[0_2px_0_#4a1408] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
        >
          Oyna
        </button>
      </main>

      {/* Quiet bottom footer */}
      <footer className="relative z-10 flex w-full items-center justify-between px-6 py-4 text-sm text-[#b9a794] md:px-10">
        <span>Geriye basılı tut: Blok · ↓ + Özel: Aparkat</span>
        <button
          type="button"
          onClick={onToggleScanlines}
          className="font-semibold text-[#e2d2be] transition hover:text-[#f5a623] cursor-pointer whitespace-nowrap"
        >
          CRT Çizgileri: {stats.scanlines ? 'Açık' : 'Kapalı'}
        </button>
      </footer>
    </div>
  );
}
