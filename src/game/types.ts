export type FighterId =
  | 'kemal'
  | 'ece'
  | 'huseyin'
  | 'ruzgar'
  | 'mehmet'
  | 'pilot'
  | 'bisikletli'
  | 'deniz'
  | 'siyasetci'
  | 'boxcu'
  | 'simitci'
  | 'angara'
  | 'selin'
  | 'derya'
  | 'kerem'
  | 'sahil';
export type StageId =
  | 'firin'
  | 'liman'
  | 'cayhane'
  | 'kasetci'
  | 'kahvehane'
  | 'pazar'
  | 'havalimani'
  | 'otoban'
  | 'akcakoca'
  | 'yigilca'
  | 'ring'
  | 'kizilay'
  | 'atakule'
  | 'bodrum'
  | 'iskele';
export type GameMode = '1p' | '2p';
export type Difficulty = 'kolay' | 'normal' | 'usta';

export type ScreenPhase =
  | 'TITLE'
  | 'SELECT'
  | 'EXPLORE'
  | 'MEHMET_INTRO'
  | 'DUZCE_INTRO'
  | 'AKCAKOCA_INTRO'
  | 'YIGILCA_DRIVE'
  | 'HUSEYIN_RESCUE'
  | 'ANKARA_INTRO'
  | 'BODRUM_INTRO'
  | 'VS_INTRO'
  | 'FIGHTING'
  | 'PAUSED'
  | 'MATCH_OVER'
  | 'CHAMPION';

export type RoundPhase = 'INTRO' | 'FIGHT' | 'KO' | 'TIME_OVER' | 'ROUND_END';

export type FighterAction =
  | 'idle'
  | 'walkForward'
  | 'walkBack'
  | 'crouch'
  | 'jump'
  | 'block'
  | 'crouchBlock'
  | 'lightPunch'
  | 'mediumPunch'
  | 'heavyPunch'
  | 'lightKick'
  | 'mediumKick'
  | 'heavyKick'
  | 'special'
  | 'special2'
  | 'special3'
  | 'uppercut'
  | 'super'
  | 'hit'
  | 'knockdown'
  | 'getUp'
  | 'ko'
  | 'victory';

export interface FighterStats {
  power: number; // 1-10
  speed: number; // 1-10
  reach: number; // 1-10
}

export interface FighterPalette {
  skin: string;
  skinShade: string;
  hair: string;
  primary: string;
  primaryShade: string;
  secondary: string;
  accent: string;
  pants: string;
  shoes: string;
  glow: string;
}

export interface FighterConfig {
  id: FighterId;
  name: string;
  nickname: string;
  district: string;
  portrait: string;
  portraitClass: string;
  sprite: string;
  crouchSprite: string;
  poseSheet: string;
  walkSheet: string;
  koSheet: string;
  flipKoDown?: boolean;
  chromaKey: 'green' | 'magenta';
  specialName: string;
  specialMoves: [string, string, string];
  uppercutName: string;
  superName: string;
  victoryQuote: string;
  stats: FighterStats;
  palette: FighterPalette;
  walkSpeed: number;
  jumpForce: number;
  maxHp: number;
  attackScale: number;
  projectileType:
    | 'pide'
    | 'wave'
    | 'beam'
    | 'tea'
    | 'cassette'
    | 'keys'
    | 'plane'
    | 'roar'
    | 'wheel'
    | 'beachball'
    | 'scroll'
    | 'ballot'
    | 'guard'
    | 'glove'
    | 'miniboxer'
    | 'simit'
    | 'ayran'
    | 'kasik'
    | 'shell'
    | 'volleyball'
    | 'surfwave'
    | 'lifebuoy'
    | 'whistle';
  homeStage: StageId;
  hidden?: boolean;
  renderScale?: number;
  beachPaletteSwap?: boolean;
  selinBikiniTrim?: boolean;
}

export interface StageConfig {
  id: StageId;
  name: string;
  subtitle: string;
  ownerId?: FighterId;
  image: string;
  groundYRatio: number;
  ambientColor: string;
  lightingTint: string;
}

export type AttackButtonKey =
  | 'lightPunch'
  | 'mediumPunch'
  | 'heavyPunch'
  | 'lightKick'
  | 'mediumKick'
  | 'heavyKick';

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  lightPunch: boolean;
  mediumPunch: boolean;
  heavyPunch: boolean;
  lightKick: boolean;
  mediumKick: boolean;
  heavyKick: boolean;
  super: boolean;
}

export type ControlAction = keyof InputState;

export type PlayerKeyBindings = Record<ControlAction, string>;

export interface ControlBindings {
  p1: PlayerKeyBindings;
  p2: PlayerKeyBindings;
}

export interface AttackDef {
  action: FighterAction;
  startup: number; // frames
  active: number; // frames
  recovery: number; // frames
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  knockbackX: number;
  knockbackY: number;
  rangeX: number;
  rangeY: number;
  offsetY: number;
  isLow?: boolean;
  isOverhead?: boolean;
  isKnockdown?: boolean;
  meterGain: number;
  cancelableToSpecial?: boolean;
  hitstop: number;
  shake: number;
  isHeavy?: boolean;
  lungeX?: number;
}

export interface RewindSnapshot {
  x: number;
  y: number;
  hp: number;
  time: number;
}

export interface AyranPuddle {
  id: number;
  ownerSlot: 0 | 1;
  x: number;
  width: number;
  life: number;
  maxLife: number;
}

export interface FighterRuntime {
  slot: 0 | 1;
  config: FighterConfig;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  displayHp: number; // delayed yellow drain bar
  superMeter: number; // 0..100
  action: FighterAction;
  actionFrame: number;
  actionDuration: number;
  hitApplied: boolean;
  hitstunFrames: number;
  blockstunFrames: number;
  invulnFrames: number;
  landingSquashFrames: number;
  buffPowerFrames: number;
  shirtRipped: boolean;
  ripAnimFrames: number;
  buffSpeedFrames: number;
  buffGiantFrames: number;
  phaseFrames: number;
  slipFrames: number;
  rewindFlashFrames: number;
  superJumpActive: boolean;
  rewindHistory: RewindSnapshot[];
  altPalette: boolean;
  altVariant: number;
  comboCount: number;
  comboTimer: number;
  roundsWon: number;
  flashFrames: number;
  moveCooldown: number;
  prevAttackState: Record<AttackButtonKey, boolean>;
  lastAttackTaps: Record<AttackButtonKey, number>;
  lastSuperTap: number;
  lastJumpTap: number;
  lastSpecialTrigger: number;
  specialHitsMask: number;
  motionBuffer: Array<{ dir: string; time: number }>;
  isAI: boolean;
  aiThinkTimer: number;
  aiIntent: 'idle' | 'approach' | 'retreat' | 'block' | 'crouch' | 'jumpIn' | 'pressure';
}

export interface Projectile {
  id: number;
  ownerSlot: 0 | 1;
  type: FighterConfig['projectileType'];
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  chipDamage: number;
  life: number;
  isSuper: boolean;
  rotation: number;
  color: string;
  accentColor: string;
  hitsRemaining: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'spark' | 'ring' | 'steam';
}

export interface FloatingCallout {
  id: number;
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  scale: number;
}

export interface StoredStats {
  highScore: number;
  arcadeWins: number;
  bestCombo: number;
  muted: boolean;
  musicEnabled: boolean;
  scanlines: boolean;
  immortalMode: boolean;
  duzceUnlocked: boolean;
  pilotUnlocked: boolean;
  ankaraUnlocked: boolean;
  bodrumUnlocked: boolean;
}

export interface FightHudSnapshot {
  p1Hp: number;
  p1DisplayHp: number;
  p1MaxHp: number;
  p1Meter: number;
  p1Rounds: number;
  p1Combo: number;
  p1Action: FighterAction;
  p2Hp: number;
  p2DisplayHp: number;
  p2MaxHp: number;
  p2Meter: number;
  p2Rounds: number;
  p2Combo: number;
  p2Action: FighterAction;
  timer: number;
  roundNumber: number;
  roundPhase: RoundPhase;
  bannerText: string;
  bannerSubtext: string;
  score: number;
  matchWinner: 0 | 1 | 'draw' | null;
  lastRoundWinner: 0 | 1 | 'draw' | null;
  superFlashSlot: 0 | 1 | null;
}
