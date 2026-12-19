import { ControlAction, ControlBindings, PlayerKeyBindings, StoredStats } from './types';

const STORAGE_KEY = 'mahalle_savasi_stats_v1';
const BINDINGS_KEY = 'mahalle_savasi_controls_v2';

const DEFAULT_STATS: StoredStats = {
  highScore: 0,
  arcadeWins: 0,
  bestCombo: 0,
  muted: false,
  musicEnabled: true,
  scanlines: true,
  immortalMode: false,
  duzceUnlocked: false,
  pilotUnlocked: false,
  ankaraUnlocked: false,
  bodrumUnlocked: false,
};

export const DEFAULT_BINDINGS: ControlBindings = {
  p1: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp',
    down: 'ArrowDown',
    lightPunch: 'KeyA',
    mediumPunch: 'KeyS',
    heavyPunch: 'KeyD',
    lightKick: 'KeyZ',
    mediumKick: 'KeyX',
    heavyKick: 'KeyC',
    super: 'Space',
  },
  p2: {
    left: 'KeyJ',
    right: 'KeyL',
    up: 'KeyI',
    down: 'KeyK',
    lightPunch: 'KeyT',
    mediumPunch: 'KeyY',
    heavyPunch: 'KeyU',
    lightKick: 'KeyG',
    mediumKick: 'KeyH',
    heavyKick: 'KeyB',
    super: 'Enter',
  },
};

export const CONTROL_ACTION_LABELS: Array<{ key: ControlAction; label: string }> = [
  { key: 'left', label: 'Sola Git' },
  { key: 'right', label: 'Sağa Git' },
  { key: 'up', label: 'Zıpla' },
  { key: 'down', label: 'Eğil' },
  { key: 'lightPunch', label: 'Kısa Yumruk' },
  { key: 'mediumPunch', label: 'Orta Yumruk' },
  { key: 'heavyPunch', label: 'Uzun Yumruk' },
  { key: 'lightKick', label: 'Kısa Tekme' },
  { key: 'mediumKick', label: 'Orta Tekme' },
  { key: 'heavyKick', label: 'Uzun Tekme' },
  { key: 'super', label: 'Süper (Gaz)' },
];

export function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `N${code.slice(6)}`;
  switch (code) {
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'Space':
      return 'Boşluk';
    case 'ShiftLeft':
      return 'Sol Shift';
    case 'ShiftRight':
      return 'Sağ Shift';
    case 'ControlLeft':
      return 'Sol Ctrl';
    case 'ControlRight':
      return 'Sağ Ctrl';
    case 'AltLeft':
      return 'Sol Alt';
    case 'AltRight':
      return 'Sağ Alt';
    case 'Enter':
      return 'Enter';
    case 'Backspace':
      return 'Sil';
    case 'Tab':
      return 'Tab';
    case 'Comma':
      return ',';
    case 'Period':
      return '.';
    case 'Slash':
      return '/';
    case 'Semicolon':
      return ';';
    case 'Quote':
      return "'";
    case 'BracketLeft':
      return '[';
    case 'BracketRight':
      return ']';
    default:
      return code;
  }
}

export function loadStoredStats(): StoredStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_STATS };
    }
    const parsed = JSON.parse(raw) as Partial<StoredStats>;
    return {
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      arcadeWins: typeof parsed.arcadeWins === 'number' ? parsed.arcadeWins : 0,
      bestCombo: typeof parsed.bestCombo === 'number' ? parsed.bestCombo : 0,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      scanlines: typeof parsed.scanlines === 'boolean' ? parsed.scanlines : true,
      immortalMode: typeof parsed.immortalMode === 'boolean' ? parsed.immortalMode : false,
      duzceUnlocked: typeof parsed.duzceUnlocked === 'boolean' ? parsed.duzceUnlocked : false,
      pilotUnlocked: typeof parsed.pilotUnlocked === 'boolean' ? parsed.pilotUnlocked : false,
      ankaraUnlocked: typeof parsed.ankaraUnlocked === 'boolean' ? parsed.ankaraUnlocked : false,
      bodrumUnlocked: typeof parsed.bodrumUnlocked === 'boolean' ? parsed.bodrumUnlocked : false,
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveStoredStats(stats: StoredStats): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}

function mergePlayerBindings(
  base: PlayerKeyBindings,
  incoming?: Partial<PlayerKeyBindings>,
): PlayerKeyBindings {
  if (!incoming) return { ...base };
  return {
    left: typeof incoming.left === 'string' ? incoming.left : base.left,
    right: typeof incoming.right === 'string' ? incoming.right : base.right,
    up: typeof incoming.up === 'string' ? incoming.up : base.up,
    down: typeof incoming.down === 'string' ? incoming.down : base.down,
    lightPunch: typeof incoming.lightPunch === 'string' ? incoming.lightPunch : base.lightPunch,
    mediumPunch: typeof incoming.mediumPunch === 'string' ? incoming.mediumPunch : base.mediumPunch,
    heavyPunch: typeof incoming.heavyPunch === 'string' ? incoming.heavyPunch : base.heavyPunch,
    lightKick: typeof incoming.lightKick === 'string' ? incoming.lightKick : base.lightKick,
    mediumKick: typeof incoming.mediumKick === 'string' ? incoming.mediumKick : base.mediumKick,
    heavyKick: typeof incoming.heavyKick === 'string' ? incoming.heavyKick : base.heavyKick,
    super: typeof incoming.super === 'string' ? incoming.super : base.super,
  };
}

export function loadStoredBindings(): ControlBindings {
  try {
    const raw = window.localStorage.getItem(BINDINGS_KEY);
    if (!raw) {
      return {
        p1: { ...DEFAULT_BINDINGS.p1 },
        p2: { ...DEFAULT_BINDINGS.p2 },
      };
    }
    const parsed = JSON.parse(raw) as Partial<ControlBindings>;
    return {
      p1: mergePlayerBindings(DEFAULT_BINDINGS.p1, parsed.p1),
      p2: mergePlayerBindings(DEFAULT_BINDINGS.p2, parsed.p2),
    };
  } catch {
    return {
      p1: { ...DEFAULT_BINDINGS.p1 },
      p2: { ...DEFAULT_BINDINGS.p2 },
    };
  }
}

export function saveStoredBindings(bindings: ControlBindings): void {
  try {
    window.localStorage.setItem(BINDINGS_KEY, JSON.stringify(bindings));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}
