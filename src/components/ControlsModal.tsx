import { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import {
  CONTROL_ACTION_LABELS,
  DEFAULT_BINDINGS,
  formatKeyCode,
} from '../game/storage';
import { ControlAction, ControlBindings } from '../game/types';

interface ControlsModalProps {
  bindings: ControlBindings;
  onChange: (next: ControlBindings) => void;
  onClose: () => void;
}

interface ListeningTarget {
  player: 'p1' | 'p2';
  action: ControlAction;
}

export function ControlsModal({ bindings, onChange, onClose }: ControlsModalProps) {
  const [listening, setListening] = useState<ListeningTarget | null>(null);

  useEffect(() => {
    if (!listening) return;

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.code === 'Escape') {
        setListening(null);
        return;
      }

      // Prevent binding pause key 'P' accidentally
      if (e.code === 'KeyP') {
        return;
      }

      const next: ControlBindings = {
        p1: { ...bindings.p1 },
        p2: { ...bindings.p2 },
      };

      // Clear any duplicate binding on the same key across both players so presses stay unambiguous
      const currentOldKey = next[listening.player][listening.action];
      for (const p of ['p1', 'p2'] as const) {
        for (const item of CONTROL_ACTION_LABELS) {
          if (
            !(p === listening.player && item.key === listening.action) &&
            next[p][item.key] === e.code
          ) {
            next[p][item.key] = currentOldKey;
          }
        }
      }

      next[listening.player][listening.action] = e.code;
      onChange(next);
      setListening(null);
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [listening, bindings, onChange]);

  const handleReset = () => {
    setListening(null);
    onChange({
      p1: { ...DEFAULT_BINDINGS.p1 },
      p2: { ...DEFAULT_BINDINGS.p2 },
    });
  };

  const renderColumn = (player: 'p1' | 'p2', title: string, accentClass: string) => (
    <div className="space-y-2">
      <h3 className={`font-display text-2xl font-black tracking-wide uppercase ${accentClass}`}>
        {title}
      </h3>
      <div className="divide-y divide-[#f5efe6]/10 rounded-md border border-[#f5efe6]/15 bg-[#120c0e]/75">
        {CONTROL_ACTION_LABELS.map(({ key, label }) => {
          const isListening = listening?.player === player && listening.action === key;
          const code = bindings[player][key];
          return (
            <div key={key} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="text-sm font-semibold text-[#e6d7c4]">{label}</span>
              <button
                type="button"
                onClick={() =>
                  setListening(isListening ? null : { player, action: key })
                }
                className={`font-mono-num min-h-[34px] min-w-[92px] rounded border px-3 py-1 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  isListening
                    ? 'border-[#f5a623] bg-[#f5a623] text-[#170e0a] ring-2 ring-[#ffe29a]/70'
                    : 'border-[#f5efe6]/25 bg-[#23191d] text-[#fff4de] hover:border-[#f5a623] hover:text-[#f5a623]'
                }`}
              >
                {isListening ? 'Tuşa bas...' : formatKeyCode(code)}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0709]/82 px-4 py-4 backdrop-blur-[2px]">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border-2 border-[#f5a623]/80 bg-[#181114] p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#f5efe6]/12 pb-3">
          <div>
            <h2 className="font-display text-3xl leading-none font-black tracking-wide text-[#fff4de] uppercase">
              Tuş Ayarları
            </h2>
            <p className="mt-1 text-xs font-medium text-[#b9a794]">
              Değiştirmek istediğin tuşa tıkla ve yeni tuşa bas. İptal için ESC.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#f5efe6]/20 bg-[#23191d] text-[#f5efe6] hover:border-[#f5a623] hover:text-[#f5a623] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 rounded-md border border-[#f5a623]/35 bg-[#231710]/90 px-3.5 py-2 text-xs text-[#fde68a]">
          <span className="font-black uppercase">3 Özel Vuruş (Birlikte Bas):</span>{' '}
          <span className="font-bold text-[#fff4de]">Özel 1</span> = {formatKeyCode(bindings.p1.lightPunch)}+{formatKeyCode(bindings.p1.lightKick)} (veya 2 yumruk) ·{' '}
          <span className="font-bold text-[#38bdf8]">Özel 2</span> = {formatKeyCode(bindings.p1.mediumPunch)}+{formatKeyCode(bindings.p1.mediumKick)} (veya 2 tekme) ·{' '}
          <span className="font-bold text-[#f5a623]">Özel 3</span> = {formatKeyCode(bindings.p1.heavyPunch)}+{formatKeyCode(bindings.p1.heavyKick)} veya 3 tuş ({formatKeyCode(bindings.p1.lightPunch)}+{formatKeyCode(bindings.p1.lightKick)}+{formatKeyCode(bindings.p1.mediumKick)})
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {renderColumn('p1', '1. Oyuncu', 'text-[#f5a623]')}
          {renderColumn('p2', '2. Oyuncu', 'text-[#38bdf8]')}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#f5efe6]/12 pt-4">
          <button
            type="button"
            onClick={handleReset}
            className="flex min-h-[40px] items-center gap-2 rounded-md border border-[#f5efe6]/22 bg-[#23191d] px-4 py-2 text-sm font-bold text-[#e6d7c4] transition hover:border-[#f5a623] hover:text-[#f5a623] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Varsayılana Dön</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="font-display min-h-[42px] rounded-md bg-gradient-to-b from-[#f5a623] to-[#c2410c] px-8 py-1.5 text-xl font-black tracking-wide text-[#160b07] uppercase transition hover:brightness-110 cursor-pointer whitespace-nowrap"
          >
            Kaydet ve Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
