import { audio } from './audio';
import {
  AttackButtonKey,
  AttackDef,
  AyranPuddle,
  Difficulty,
  FighterAction,
  FighterConfig,
  FighterRuntime,
  FightHudSnapshot,
  FloatingCallout,
  InputState,
  Particle,
  Projectile,
  RoundPhase,
} from './types';

// Virtual arena coordinate space (16:9 arcade viewport)
export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 720;
export const GROUND_Y = 626;
export const STAGE_LEFT = 86;
export const STAGE_RIGHT = ARENA_WIDTH - 86;
const GRAVITY = 2250;
const PUSH_HALF_WIDTH = 44;
const COMBO_WINDOW_SEC = 0.13;

const ATTACK_KEYS: AttackButtonKey[] = [
  'lightPunch',
  'mediumPunch',
  'heavyPunch',
  'lightKick',
  'mediumKick',
  'heavyKick',
];

const ATTACK_DEFS: Record<string, AttackDef> = {
  lightPunch: {
    action: 'lightPunch',
    startup: 4,
    active: 4,
    recovery: 7,
    damage: 5,
    chipDamage: 0,
    hitstun: 13,
    blockstun: 7,
    knockbackX: 145,
    knockbackY: 0,
    rangeX: 102,
    rangeY: 54,
    offsetY: -138,
    meterGain: 6,
    cancelableToSpecial: true,
    hitstop: 3,
    shake: 4,
    lungeX: 30,
  },
  mediumPunch: {
    action: 'mediumPunch',
    startup: 6,
    active: 5,
    recovery: 11,
    damage: 9,
    chipDamage: 1,
    hitstun: 18,
    blockstun: 10,
    knockbackX: 215,
    knockbackY: 0,
    rangeX: 126,
    rangeY: 60,
    offsetY: -138,
    meterGain: 9,
    cancelableToSpecial: true,
    hitstop: 4,
    shake: 6,
    lungeX: 70,
  },
  heavyPunch: {
    action: 'heavyPunch',
    startup: 9,
    active: 6,
    recovery: 15,
    damage: 14,
    chipDamage: 2,
    hitstun: 24,
    blockstun: 14,
    knockbackX: 315,
    knockbackY: 0,
    rangeX: 152,
    rangeY: 68,
    offsetY: -136,
    meterGain: 12,
    cancelableToSpecial: true,
    hitstop: 6,
    shake: 10,
    isHeavy: true,
    lungeX: 125,
  },
  lightKick: {
    action: 'lightKick',
    startup: 5,
    active: 4,
    recovery: 9,
    damage: 6,
    chipDamage: 0,
    hitstun: 14,
    blockstun: 8,
    knockbackX: 170,
    knockbackY: 0,
    rangeX: 112,
    rangeY: 48,
    offsetY: -62,
    isLow: true,
    meterGain: 7,
    cancelableToSpecial: true,
    hitstop: 3,
    shake: 4,
    lungeX: 40,
  },
  mediumKick: {
    action: 'mediumKick',
    startup: 7,
    active: 5,
    recovery: 12,
    damage: 10,
    chipDamage: 1,
    hitstun: 20,
    blockstun: 11,
    knockbackX: 250,
    knockbackY: 0,
    rangeX: 138,
    rangeY: 58,
    offsetY: -96,
    meterGain: 10,
    cancelableToSpecial: true,
    hitstop: 4,
    shake: 7,
    lungeX: 90,
  },
  heavyKick: {
    action: 'heavyKick',
    startup: 10,
    active: 6,
    recovery: 16,
    damage: 16,
    chipDamage: 2,
    hitstun: 28,
    blockstun: 15,
    knockbackX: 365,
    knockbackY: -365,
    rangeX: 164,
    rangeY: 72,
    offsetY: -112,
    isKnockdown: true,
    meterGain: 14,
    cancelableToSpecial: true,
    hitstop: 6,
    shake: 12,
    isHeavy: true,
    lungeX: 150,
  },
  uppercut: {
    action: 'uppercut',
    startup: 6,
    active: 11,
    recovery: 18,
    damage: 17,
    chipDamage: 3,
    hitstun: 32,
    blockstun: 16,
    knockbackX: 250,
    knockbackY: -540,
    rangeX: 126,
    rangeY: 132,
    offsetY: -145,
    isKnockdown: true,
    meterGain: 16,
    hitstop: 7,
    shake: 13,
    isHeavy: true,
    lungeX: 160,
  },
  special: {
    action: 'special',
    startup: 8,
    active: 18,
    recovery: 16,
    damage: 13,
    chipDamage: 2,
    hitstun: 22,
    blockstun: 12,
    knockbackX: 280,
    knockbackY: 0,
    rangeX: 0,
    rangeY: 0,
    offsetY: -118,
    meterGain: 10,
    hitstop: 5,
    shake: 8,
  },
  special2: {
    action: 'special2',
    startup: 8,
    active: 18,
    recovery: 16,
    damage: 16,
    chipDamage: 3,
    hitstun: 26,
    blockstun: 14,
    knockbackX: 340,
    knockbackY: -320,
    rangeX: 0,
    rangeY: 0,
    offsetY: -120,
    meterGain: 12,
    hitstop: 6,
    shake: 10,
    isHeavy: true,
  },
  special3: {
    action: 'special3',
    startup: 9,
    active: 22,
    recovery: 18,
    damage: 21,
    chipDamage: 4,
    hitstun: 32,
    blockstun: 17,
    knockbackX: 430,
    knockbackY: -410,
    rangeX: 0,
    rangeY: 0,
    offsetY: -122,
    meterGain: 16,
    hitstop: 7,
    shake: 14,
    isHeavy: true,
  },
  super: {
    action: 'super',
    startup: 14,
    active: 20,
    recovery: 20,
    damage: 28,
    chipDamage: 6,
    hitstun: 38,
    blockstun: 20,
    knockbackX: 460,
    knockbackY: -480,
    rangeX: 195,
    rangeY: 130,
    offsetY: -118,
    isKnockdown: true,
    meterGain: 0,
    hitstop: 9,
    shake: 18,
    isHeavy: true,
    lungeX: 380,
  },
};

export interface FightingWorldState {
  fighters: [FighterRuntime, FighterRuntime];
  projectiles: Projectile[];
  puddles: AyranPuddle[];
  particles: Particle[];
  callouts: FloatingCallout[];
  roundNumber: number;
  roundPhase: RoundPhase;
  roundTimer: number;
  phaseTimer: number;
  hitstopFrames: number;
  shakeAmount: number;
  superFlashFrames: number;
  superFlashSlot: 0 | 1 | null;
  slowMoFrames: number;
  bannerText: string;
  bannerSubtext: string;
  score: number;
  matchWinner: 0 | 1 | 'draw' | null;
  lastRoundWinner: 0 | 1 | 'draw' | null;
  bestComboSeen: number;
  timeElapsed: number;
}

export class FightingEngine {
  public state: FightingWorldState;
  private difficulty: Difficulty;
  private p2IsAI: boolean;
  private nextId = 1;
  private onMatchComplete?: (winner: 0 | 1 | 'draw', score: number, bestCombo: number) => void;
  private onHudUpdate?: (snapshot: FightHudSnapshot) => void;
  private onRescueTrigger?: () => void;
  private rescueTriggered = false;
  private lastHudPush = 0;

  constructor(
    p1Config: FighterConfig,
    p2Config: FighterConfig,
    p2IsAI: boolean,
    difficulty: Difficulty,
    onMatchComplete?: (winner: 0 | 1 | 'draw', score: number, bestCombo: number) => void,
    onHudUpdate?: (snapshot: FightHudSnapshot) => void,
    onRescueTrigger?: () => void,
    altVariant = 0,
  ) {
    this.p2IsAI = p2IsAI;
    this.difficulty = difficulty;
    this.onMatchComplete = onMatchComplete;
    this.onHudUpdate = onHudUpdate;
    this.onRescueTrigger = onRescueTrigger;

    const isMirror = p1Config.id === p2Config.id;
    this.state = {
      fighters: [
        this.createFighter(0, p1Config, 330, 1, false, false, 0),
        this.createFighter(1, p2Config, ARENA_WIDTH - 330, -1, p2IsAI, isMirror, altVariant),
      ],
      projectiles: [],
      puddles: [],
      particles: [],
      callouts: [],
      roundNumber: 1,
      roundPhase: 'INTRO',
      roundTimer: 99,
      phaseTimer: 1.5,
      hitstopFrames: 0,
      shakeAmount: 0,
      superFlashFrames: 0,
      superFlashSlot: null,
      slowMoFrames: 0,
      bannerText: '1. RAUNT',
      bannerSubtext: 'HAZIR OL',
      score: 0,
      matchWinner: null,
      lastRoundWinner: null,
      bestComboSeen: 0,
      timeElapsed: 0,
    };
  }

  private immortalP1 = false;
  private effInputs: [InputState, InputState] = [EMPTY_INPUT, EMPTY_INPUT];

  public setImmortalP1(enabled: boolean): void {
    this.immortalP1 = enabled;
    if (enabled) {
      const p1 = this.state.fighters[0];
      p1.hp = p1.config.maxHp;
      p1.displayHp = p1.config.maxHp;
    }
  }

  private createFighter(
    slot: 0 | 1,
    config: FighterConfig,
    x: number,
    facing: 1 | -1,
    isAI: boolean,
    altPalette = false,
    altVariant = 0,
  ): FighterRuntime {
    return {
      slot,
      config,
      x,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      facing,
      hp: config.maxHp,
      displayHp: config.maxHp,
      superMeter: 0,
      action: 'idle',
      actionFrame: 0,
      actionDuration: 0,
      hitApplied: false,
      hitstunFrames: 0,
      blockstunFrames: 0,
      invulnFrames: 0,
      landingSquashFrames: 0,
      buffPowerFrames: 0,
      shirtRipped: false,
      ripAnimFrames: 0,
      buffSpeedFrames: 0,
      buffGiantFrames: 0,
      phaseFrames: 0,
      slipFrames: 0,
      rewindFlashFrames: 0,
      superJumpActive: false,
      rewindHistory: [{ x, y: GROUND_Y, hp: config.maxHp, time: 0 }],
      altPalette,
      altVariant,
      comboCount: 0,
      comboTimer: 0,
      roundsWon: 0,
      flashFrames: 0,
      moveCooldown: 0,
      prevAttackState: {
        lightPunch: false,
        mediumPunch: false,
        heavyPunch: false,
        lightKick: false,
        mediumKick: false,
        heavyKick: false,
      },
      lastAttackTaps: {
        lightPunch: -999,
        mediumPunch: -999,
        heavyPunch: -999,
        lightKick: -999,
        mediumKick: -999,
        heavyKick: -999,
      },
      lastSuperTap: -999,
      lastJumpTap: -999,
      lastSpecialTrigger: -999,
      specialHitsMask: 0,
      motionBuffer: [],
      isAI,
      aiThinkTimer: 0.25,
      aiIntent: 'approach',
    };
  }

  private resetRound(): void {
    const [p1, p2] = this.state.fighters;
    p1.x = 330;
    p1.y = GROUND_Y;
    p1.vx = 0;
    p1.vy = 0;
    p1.facing = 1;
    p1.hp = p1.config.maxHp;
    p1.displayHp = p1.config.maxHp;
    p1.action = 'idle';
    p1.actionFrame = 0;
    p1.hitstunFrames = 0;
    p1.blockstunFrames = 0;
    p1.invulnFrames = 0;
    p1.comboCount = 0;
    p1.comboTimer = 0;
    p1.hitApplied = false;
    p1.buffPowerFrames = 0;
    p1.shirtRipped = false;
    p1.ripAnimFrames = 0;
    p1.buffSpeedFrames = 0;
    p1.buffGiantFrames = 0;
    p1.phaseFrames = 0;
    p1.slipFrames = 0;
    p1.rewindFlashFrames = 0;
    p1.superJumpActive = false;
    p1.rewindHistory = [{ x: p1.x, y: GROUND_Y, hp: p1.config.maxHp, time: this.state.timeElapsed }];

    p2.x = ARENA_WIDTH - 330;
    p2.y = GROUND_Y;
    p2.vx = 0;
    p2.vy = 0;
    p2.facing = -1;
    p2.hp = p2.config.maxHp;
    p2.displayHp = p2.config.maxHp;
    p2.action = 'idle';
    p2.actionFrame = 0;
    p2.hitstunFrames = 0;
    p2.blockstunFrames = 0;
    p2.invulnFrames = 0;
    p2.comboCount = 0;
    p2.comboTimer = 0;
    p2.hitApplied = false;
    p2.buffPowerFrames = 0;
    p2.shirtRipped = false;
    p2.ripAnimFrames = 0;
    p2.buffSpeedFrames = 0;
    p2.buffGiantFrames = 0;
    p2.phaseFrames = 0;
    p2.slipFrames = 0;
    p2.rewindFlashFrames = 0;
    p2.superJumpActive = false;
    p2.rewindHistory = [{ x: p2.x, y: GROUND_Y, hp: p2.config.maxHp, time: this.state.timeElapsed }];

    this.state.projectiles = [];
    this.state.puddles = [];
    this.state.particles = [];
    this.state.callouts = [];
    this.state.roundTimer = 99;
    this.state.roundPhase = 'INTRO';
    this.state.phaseTimer = 1.45;
    this.state.hitstopFrames = 0;
    this.state.slowMoFrames = 0;
    this.state.superFlashFrames = 0;
    this.state.superFlashSlot = null;
    this.state.bannerText = `${this.state.roundNumber}. RAUNT`;
    this.state.bannerSubtext = 'HAZIR OL';
    this.pushHud(true);
  }

  public getSnapshot(): FightHudSnapshot {
    const [p1, p2] = this.state.fighters;
    return {
      p1Hp: Math.max(0, Math.round(p1.hp)),
      p1DisplayHp: Math.max(0, p1.displayHp),
      p1MaxHp: p1.config.maxHp,
      p1Meter: Math.floor(p1.superMeter),
      p1Rounds: p1.roundsWon,
      p1Combo: p1.comboCount,
      p1Action: p1.action,
      p2Hp: Math.max(0, Math.round(p2.hp)),
      p2DisplayHp: Math.max(0, p2.displayHp),
      p2MaxHp: p2.config.maxHp,
      p2Meter: Math.floor(p2.superMeter),
      p2Rounds: p2.roundsWon,
      p2Combo: p2.comboCount,
      p2Action: p2.action,
      timer: Math.max(0, Math.ceil(this.state.roundTimer)),
      roundNumber: this.state.roundNumber,
      roundPhase: this.state.roundPhase,
      bannerText: this.state.bannerText,
      bannerSubtext: this.state.bannerSubtext,
      score: Math.round(this.state.score),
      matchWinner: this.state.matchWinner,
      lastRoundWinner: this.state.lastRoundWinner,
      superFlashSlot: this.state.superFlashFrames > 0 ? this.state.superFlashSlot : null,
    };
  }

  private pushHud(force = false): void {
    if (!this.onHudUpdate) return;
    const now = performance.now();
    if (force || now - this.lastHudPush >= 40) {
      this.lastHudPush = now;
      this.onHudUpdate(this.getSnapshot());
    }
  }

  public step(dtRaw: number, p1Input: InputState, p2Input: InputState): void {
    const dt = Math.min(dtRaw, 0.033);
    this.state.timeElapsed += dt;

    // Update screen shake & callouts even during hitstop
    this.state.shakeAmount = Math.max(0, this.state.shakeAmount - dt * 52);

    if (this.state.superFlashFrames > 0) {
      this.state.superFlashFrames--;
      this.updateParticles(dt * 0.35);
      this.pushHud();
      return;
    }

    if (this.state.hitstopFrames > 0) {
      this.state.hitstopFrames--;
      this.updateParticles(dt * 0.25);
      return;
    }

    const timeScale = this.state.slowMoFrames > 0 ? 0.32 : 1;
    if (this.state.slowMoFrames > 0) {
      this.state.slowMoFrames--;
    }
    const scaledDt = dt * timeScale;

    this.updatePhase(dt);

    const [p1, p2] = this.state.fighters;
    const allowInput = this.state.roundPhase === 'FIGHT';

    const effP1Input: InputState = allowInput ? p1Input : EMPTY_INPUT;
    const effP2Input: InputState = allowInput
      ? p2.isAI
        ? this.computeAI(p2, p1, dt)
        : p2Input
      : EMPTY_INPUT;

    this.effInputs = [effP1Input, effP2Input];
    this.updateFighter(p1, p2, effP1Input, scaledDt);
    this.updateFighter(p2, p1, effP2Input, scaledDt);

    // Pushbox separation so fighters don't clip through each other
    this.resolvePushbox(p1, p2);

    // Auto-turn toward opponent when idle/walking/crouching
    this.updateFacing(p1, p2);
    this.updateFacing(p2, p1);

    // Melee hit detection
    if (this.state.roundPhase === 'FIGHT') {
      this.checkMeleeHit(p1, p2, effP2Input);
      this.checkMeleeHit(p2, p1, effP1Input);
    }

    // Update projectiles & projectile-vs-fighter / projectile-vs-projectile
    this.updateProjectiles(scaledDt, effP1Input, effP2Input);

    // Update spilled ayran slip puddles on the ground
    this.updatePuddles(scaledDt);

    // Update delayed yellow damage bars, buff timers & rewind snapshots
    for (const f of this.state.fighters) {
      if (f.displayHp > f.hp) {
        f.displayHp = Math.max(f.hp, f.displayHp - dt * 52);
      } else {
        f.displayHp = f.hp;
      }
      if (f.comboTimer > 0) {
        f.comboTimer -= dt;
        if (f.comboTimer <= 0) {
          f.comboCount = 0;
        }
      }
      if (f.flashFrames > 0) f.flashFrames--;
      if (f.invulnFrames > 0) f.invulnFrames--;
      if (f.landingSquashFrames > 0) f.landingSquashFrames--;
      if (f.moveCooldown > 0) f.moveCooldown--;
      if (f.ripAnimFrames > 0) f.ripAnimFrames--;
      if (f.buffPowerFrames > 0) {
        f.buffPowerFrames--;
        if (f.buffPowerFrames % 6 === 0) {
          this.state.particles.push({
            x: f.x + (Math.random() - 0.5) * 68,
            y: f.y - 30 - Math.random() * 145,
            vx: (Math.random() - 0.5) * 40,
            vy: -120 - Math.random() * 90,
            size: 5 + Math.random() * 5,
            color: Math.random() < 0.5 ? '#ef4444' : '#fde047',
            life: 0.3,
            maxLife: 0.3,
            gravity: -60,
            shape: 'circle',
          });
        }
      }
      if (f.buffSpeedFrames > 0) {
        f.buffSpeedFrames--;
        if (f.buffSpeedFrames % 5 === 0) {
          this.state.particles.push({
            x: f.x - f.facing * 20,
            y: f.y - 40 - Math.random() * 120,
            vx: -f.facing * (120 + Math.random() * 90),
            vy: (Math.random() - 0.5) * 30,
            size: 4 + Math.random() * 4,
            color: '#2dd4bf',
            life: 0.24,
            maxLife: 0.24,
            gravity: 0,
            shape: 'spark',
          });
        }
      }
      if (f.buffGiantFrames > 0) {
        f.buffGiantFrames--;
        if (f.buffGiantFrames % 8 === 0) {
          this.state.particles.push({
            x: f.x + (Math.random() - 0.5) * 110,
            y: f.y - 20 - Math.random() * 220,
            vx: 0,
            vy: -90 - Math.random() * 60,
            size: 6 + Math.random() * 5,
            color: Math.random() < 0.5 ? '#38bdf8' : '#fde047',
            life: 0.34,
            maxLife: 0.34,
            gravity: -40,
            shape: 'circle',
          });
        }
      }
      if (f.phaseFrames > 0) f.phaseFrames--;
      if (f.slipFrames > 0) f.slipFrames--;
      if (f.rewindFlashFrames > 0) f.rewindFlashFrames--;

      // Record cassette rewind history snapshots every ~0.12s (keeps last 3.6 seconds)
      const lastSnap = f.rewindHistory[f.rewindHistory.length - 1];
      if (
        this.state.roundPhase === 'FIGHT' &&
        (!lastSnap || this.state.timeElapsed - lastSnap.time >= 0.12)
      ) {
        f.rewindHistory.push({
          x: f.x,
          y: f.y,
          hp: f.hp,
          time: this.state.timeElapsed,
        });
        while (f.rewindHistory.length > 32) {
          f.rewindHistory.shift();
        }
      }
    }

    // Update visual effects
    this.updateParticles(scaledDt);
    this.updateCallouts(dt);

    // Check KO condition
    if (this.state.roundPhase === 'FIGHT') {
      this.state.roundTimer -= dt;
      if (p1.hp <= 0 || p2.hp <= 0) {
        this.triggerKO();
      } else if (this.state.roundTimer <= 0) {
        this.triggerTimeOver();
      }
    }

    this.pushHud();
  }

  private updatePhase(dt: number): void {
    const s = this.state;
    if (s.roundPhase === 'INTRO') {
      const prev = s.phaseTimer;
      s.phaseTimer -= dt;
      if (prev > 0.55 && s.phaseTimer <= 0.55) {
        s.bannerText = 'BAŞLA!';
        s.bannerSubtext = '';
        audio.playRoundBell();
      }
      if (s.phaseTimer <= 0) {
        s.roundPhase = 'FIGHT';
        s.bannerText = '';
        s.bannerSubtext = '';
        this.pushHud(true);
      }
    } else if (s.roundPhase === 'KO' || s.roundPhase === 'TIME_OVER') {
      s.phaseTimer -= dt;
      if (s.phaseTimer <= 0) {
        const [p1, p2] = s.fighters;
        if (p1.roundsWon >= 2 || p2.roundsWon >= 2) {
          s.roundPhase = 'ROUND_END';
          s.matchWinner = p1.roundsWon > p2.roundsWon ? 0 : 1;
          s.bannerText = s.matchWinner === 0 ? `${p1.config.name.toUpperCase()} KAZANDI` : `${p2.config.name.toUpperCase()} KAZANDI`;
          s.bannerSubtext = (s.matchWinner === 0 ? p1 : p2).config.victoryQuote;
          audio.playVictoryFanfare();
          this.pushHud(true);
          this.onMatchComplete?.(s.matchWinner, Math.round(s.score), s.bestComboSeen);
        } else {
          s.roundNumber++;
          this.resetRound();
        }
      }
    }
  }

  private triggerKO(): void {
    const s = this.state;
    const [p1, p2] = s.fighters;
    s.roundPhase = 'KO';
    s.phaseTimer = 2.6;
    s.slowMoFrames = 48;
    s.shakeAmount = 20;
    s.bannerText = 'NAKAVT!';
    audio.playKO();

    if (p1.hp <= 0 && p2.hp <= 0) {
      s.lastRoundWinner = 'draw';
      s.bannerSubtext = 'ÇİFTE NAKAVT!';
      p1.action = 'ko';
      p2.action = 'ko';
      p1.actionFrame = 0;
      p2.actionFrame = 0;
    } else if (p2.hp <= 0) {
      s.lastRoundWinner = 0;
      p1.roundsWon++;
      p2.action = 'ko';
      p2.actionFrame = 0;
      p2.vx = -p2.facing * 320;
      p2.vy = -420;
      p1.action = 'victory';
      p1.actionFrame = 0;
      const isPerfect = p1.hp >= p1.config.maxHp * 0.99;
      s.bannerSubtext = isPerfect ? 'MÜKEMMEL ZAFER!' : `${p1.config.name.toUpperCase()}!`;
      s.score += isPerfect ? 2500 : 1200 + Math.round(p1.hp * 15);
    } else {
      s.lastRoundWinner = 1;
      p2.roundsWon++;
      p1.action = 'ko';
      p1.actionFrame = 0;
      p1.vx = -p1.facing * 320;
      p1.vy = -420;
      p2.action = 'victory';
      p2.actionFrame = 0;
      const isPerfect = p2.hp >= p2.config.maxHp * 0.99;
      s.bannerSubtext = isPerfect ? 'MÜKEMMEL ZAFER!' : `${p2.config.name.toUpperCase()}!`;
    }
    this.pushHud(true);
  }

  private triggerTimeOver(): void {
    const s = this.state;
    const [p1, p2] = s.fighters;
    s.roundPhase = 'TIME_OVER';
    s.phaseTimer = 2.4;
    s.bannerText = 'SÜRE DOLDU!';
    audio.playRoundBell();

    if (p1.hp === p2.hp) {
      s.lastRoundWinner = 'draw';
      s.bannerSubtext = 'BERABERE';
    } else if (p1.hp / p1.config.maxHp > p2.hp / p2.config.maxHp) {
      s.lastRoundWinner = 0;
      p1.roundsWon++;
      p1.action = 'victory';
      p1.actionFrame = 0;
      s.bannerSubtext = `${p1.config.name.toUpperCase()} KAZANDI`;
      s.score += 1000;
    } else {
      s.lastRoundWinner = 1;
      p2.roundsWon++;
      p2.action = 'victory';
      p2.actionFrame = 0;
      s.bannerSubtext = `${p2.config.name.toUpperCase()} KAZANDI`;
    }
    this.pushHud(true);
  }

  private isAttackAction(action: FighterAction): boolean {
    return (
      action === 'lightPunch' ||
      action === 'mediumPunch' ||
      action === 'heavyPunch' ||
      action === 'lightKick' ||
      action === 'mediumKick' ||
      action === 'heavyKick' ||
      action === 'special' ||
      action === 'special2' ||
      action === 'special3' ||
      action === 'uppercut' ||
      action === 'super'
    );
  }

  private detectChordSpecial(f: FighterRuntime): 'special' | 'special2' | 'special3' | null {
    const now = this.state.timeElapsed;
    if (now - f.lastSpecialTrigger < 0.28) return null;
    const recent = (k: AttackButtonKey) => now - f.lastAttackTaps[k] <= COMBO_WINDOW_SEC;
    const lp = recent('lightPunch');
    const mp = recent('mediumPunch');
    const hp = recent('heavyPunch');
    const lk = recent('lightKick');
    const mk = recent('mediumKick');
    const hk = recent('heavyKick');
    const count = (lp ? 1 : 0) + (mp ? 1 : 0) + (hp ? 1 : 0) + (lk ? 1 : 0) + (mk ? 1 : 0) + (hk ? 1 : 0);
    if (count < 2) return null;

    // 3+ buttons together (e.g. A+Z+X) OR D+C -> special3
    if (count >= 3 || (hp && hk)) {
      return 'special3';
    }
    // S+X OR any 2 kicks (Z+X, X+C, Z+C) -> special2
    if ((mp && mk) || (lk && mk) || (mk && hk) || (lk && hk)) {
      return 'special2';
    }
    // A+Z OR any 2 punches (A+S, S+D, A+D) -> special1
    if ((lp && lk) || (lp && mp) || (mp && hp) || (lp && hp)) {
      return 'special';
    }
    // Any other simultaneous pair defaults cleanly to special / special2
    if ((hp && lk) || (hp && mk)) return 'special3';
    if ((lp && mk) || (lp && hk) || (mp && hk)) return 'special2';
    return 'special';
  }

  private clearAttackTaps(f: FighterRuntime): void {
    for (const k of ATTACK_KEYS) {
      f.lastAttackTaps[k] = -999;
    }
    f.lastSpecialTrigger = this.state.timeElapsed;
  }

  private isNormalAttack(action: FighterAction): boolean {
    return (
      action === 'lightPunch' ||
      action === 'mediumPunch' ||
      action === 'heavyPunch' ||
      action === 'lightKick' ||
      action === 'mediumKick' ||
      action === 'heavyKick'
    );
  }

  private updateFighter(
    f: FighterRuntime,
    opp: FighterRuntime,
    input: InputState,
    dt: number,
  ): void {
    f.actionFrame++;

    // Handle motion buffer for classic QCF (↓ → + Punch)
    const dirTag = input.down
      ? f.facing === 1 && input.right
        ? 'df'
        : f.facing === -1 && input.left
          ? 'df'
          : 'd'
      : (f.facing === 1 && input.right) || (f.facing === -1 && input.left)
        ? 'f'
        : 'n';
    const lastBuf = f.motionBuffer[f.motionBuffer.length - 1];
    if (!lastBuf || lastBuf.dir !== dirTag) {
      f.motionBuffer.push({ dir: dirTag, time: this.state.timeElapsed });
      if (f.motionBuffer.length > 8) f.motionBuffer.shift();
    }

    // Victory / KO / Knockdown states
    if (f.action === 'ko') {
      f.vy += GRAVITY * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.y >= GROUND_Y) {
        if (f.vy > 180) {
          this.spawnDust(f.x, GROUND_Y, 10);
          this.state.shakeAmount = Math.max(this.state.shakeAmount, 7);
          f.vy = -120;
        } else {
          f.y = GROUND_Y;
          f.vy = 0;
        }
        f.vx *= 0.82;
      }
      f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
      return;
    }

    if (f.action === 'victory') {
      f.vx *= 0.8;
      f.vy += GRAVITY * dt;
      f.y = Math.min(GROUND_Y, f.y + f.vy * dt);
      return;
    }

    if (f.action === 'knockdown') {
      f.vy += GRAVITY * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.y >= GROUND_Y) {
        if (f.actionFrame < 26 && Math.abs(f.vy) > 220) {
          this.spawnDust(f.x, GROUND_Y, 8);
          this.state.shakeAmount = Math.max(this.state.shakeAmount, 6);
          f.vy = -140;
          f.vx *= 0.55;
        } else {
          f.y = GROUND_Y;
          f.vy = 0;
          f.vx *= 0.72;
        }
      }
      if (f.actionFrame >= 40 && f.y >= GROUND_Y) {
        f.action = 'getUp';
        f.actionFrame = 0;
        f.invulnFrames = 18;
      }
      f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
      return;
    }

    if (f.action === 'getUp') {
      if (f.actionFrame >= 14) {
        f.action = 'idle';
        f.actionFrame = 0;
      }
      return;
    }

    if (f.hitstunFrames > 0) {
      f.hitstunFrames--;
      f.vx *= 0.84;
      if (f.hitstunFrames <= 0) {
        f.action = f.y < GROUND_Y ? 'jump' : 'idle';
        f.actionFrame = 0;
      }
      this.applyPhysics(f, dt);
      return;
    }

    if (f.blockstunFrames > 0) {
      f.blockstunFrames--;
      f.vx *= 0.8;
      if (f.blockstunFrames <= 0) {
        f.action = input.down ? 'crouch' : 'idle';
        f.actionFrame = 0;
      }
      this.applyPhysics(f, dt);
      return;
    }

    const onGround = f.y >= GROUND_Y - 1;
    const isAttacking = this.isAttackAction(f.action);

    // Check fresh edge-triggered button presses for all 6 arcade attack buttons
    const fresh: Record<AttackButtonKey, boolean> = {
      lightPunch: false,
      mediumPunch: false,
      heavyPunch: false,
      lightKick: false,
      mediumKick: false,
      heavyKick: false,
    };
    let anyFresh = false;
    for (const k of ATTACK_KEYS) {
      const pressed = input[k] && !f.prevAttackState[k];
      fresh[k] = pressed;
      if (pressed) {
        f.lastAttackTaps[k] = this.state.timeElapsed;
        anyFresh = true;
      }
      f.prevAttackState[k] = input[k];
    }

    const pressedSuper = input.super && this.state.timeElapsed - f.lastSuperTap > 0.25;
    if (input.super) f.lastSuperTap = this.state.timeElapsed;

    const chordSpecial = anyFresh ? this.detectChordSpecial(f) : null;

    // Attack state progression + early-startup chord upgrade + hit cancel windows
    if (isAttacking) {
      const def = ATTACK_DEFS[f.action];

      // Allow forgiving multi-button chord input (e.g. A+Z+X) during first 5 startup frames of a normal!
      if (chordSpecial && this.isNormalAttack(f.action) && f.actionFrame <= 5 && !f.hitApplied) {
        this.clearAttackTaps(f);
        this.startAttack(f, chordSpecial);
        return;
      }

      // Cancel normal attack into special/super on hit
      if (def?.cancelableToSpecial && f.hitApplied && f.actionFrame >= def.startup + 2) {
        if (pressedSuper && f.superMeter >= 100) {
          this.startSuper(f);
          return;
        }
        if (chordSpecial) {
          this.clearAttackTaps(f);
          this.startAttack(f, chordSpecial);
          return;
        }
        if (f.action === 'lightPunch' && fresh.mediumPunch) {
          this.startAttack(f, 'mediumPunch');
          return;
        }
        if (f.action === 'mediumPunch' && fresh.heavyPunch) {
          this.startAttack(f, 'heavyPunch');
          return;
        }
        if (f.action === 'lightKick' && fresh.mediumKick) {
          this.startAttack(f, 'mediumKick');
          return;
        }
        if (f.action === 'mediumKick' && fresh.heavyKick) {
          this.startAttack(f, 'heavyKick');
          return;
        }
      }

      // Execute all 3 distinct character-specific Special moves!
      if (f.action === 'special' || f.action === 'special2' || f.action === 'special3') {
        this.runSpecialLogic(f, opp, f.action, def);
      }

      // Uppercut rising hop
      if (f.action === 'uppercut' && f.actionFrame === def.startup) {
        f.vy = -560;
        f.vx = f.facing * 175;
        f.invulnFrames = 8;
        audio.playSpecial();
      }

      // Super rush & projectile burst
      if (f.action === 'super' && f.actionFrame === def.startup) {
        f.vx = f.facing * 420;
        this.spawnProjectile(f, true);
        audio.playSpecial();
      }

      if (f.action === 'super' && f.actionFrame > def.startup && f.actionFrame < def.startup + 12) {
        this.spawnTrailSpark(f);
      }

      const isMovingSpecial =
        (f.action === 'special' || f.action === 'special2' || f.action === 'special3') &&
        Math.abs(f.vx) > 220;
      if (onGround && f.action !== 'super' && !isMovingSpecial) {
        f.vx *= 0.82;
      }

      if (f.actionFrame >= f.actionDuration) {
        f.action = f.y < GROUND_Y - 1 ? 'jump' : input.down ? 'crouch' : 'idle';
        f.actionFrame = 0;
        f.hitApplied = false;
      }

      this.applyPhysics(f, dt);
      return;
    }

    // Trigger new attacks
    if (pressedSuper && f.superMeter >= 100) {
      this.startSuper(f);
      return;
    }

    if (chordSpecial) {
      this.clearAttackTaps(f);
      this.startAttack(f, chordSpecial);
      return;
    }

    const qcfDetected = this.detectQCF(f);
    if (qcfDetected && (fresh.lightPunch || fresh.mediumPunch || fresh.heavyPunch)) {
      this.clearAttackTaps(f);
      this.startAttack(f, fresh.heavyPunch ? 'special3' : fresh.mediumPunch ? 'special2' : 'special');
      return;
    }

    // Direct 6-button normal attacks: A/S/D punches, Z/X/C kicks
    if (fresh.heavyPunch) {
      this.startAttack(f, 'heavyPunch');
      return;
    }
    if (fresh.mediumPunch) {
      this.startAttack(f, 'mediumPunch');
      return;
    }
    if (fresh.lightPunch) {
      this.startAttack(f, 'lightPunch');
      return;
    }
    if (fresh.heavyKick) {
      this.startAttack(f, 'heavyKick');
      return;
    }
    if (fresh.mediumKick) {
      this.startAttack(f, 'mediumKick');
      return;
    }
    if (fresh.lightKick) {
      this.startAttack(f, 'lightKick');
      return;
    }

    // Movement & Guard
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (onGround) {
      if (input.up && this.state.timeElapsed - f.lastJumpTap > 0.12) {
        f.lastJumpTap = this.state.timeElapsed;
        f.vy = -f.config.jumpForce;
        const spdMult = f.buffSpeedFrames > 0 ? 1.65 : 1;
        f.vx = moveDir * f.config.walkSpeed * 1.1 * spdMult;
        f.action = 'jump';
        f.actionFrame = 0;
        f.landingSquashFrames = 0;
        this.spawnDust(f.x, GROUND_Y, 8);
        // Upward takeoff wind ring for custom jump animation
        this.state.particles.push({
          x: f.x,
          y: GROUND_Y - 6,
          vx: 0,
          vy: 0,
          size: 18,
          color: 'rgba(255, 244, 214, 0.72)',
          life: 0.24,
          maxLife: 0.24,
          gravity: 0,
          shape: 'ring',
        });
        audio.playWhoosh(false);
      } else if (input.down) {
        f.vx = 0;
        const holdingBack = moveDir === -f.facing;
        f.action = holdingBack && this.isOpponentThreatening(opp, f) ? 'crouchBlock' : 'crouch';
      } else if (moveDir !== 0) {
        const isForward = moveDir === f.facing;
        const spdMult = f.buffSpeedFrames > 0 ? 1.65 : 1;
        f.vx = moveDir * f.config.walkSpeed * spdMult * (isForward ? 1 : 0.8);
        if (!isForward && this.isOpponentThreatening(opp, f)) {
          if (f.action !== 'block') f.actionFrame = 0;
          f.action = 'block';
        } else {
          const nextWalk: FighterAction = isForward ? 'walkForward' : 'walkBack';
          if (f.action !== nextWalk) {
            f.action = nextWalk;
            f.actionFrame = 0;
          }
          const stepFrames = isForward ? 14 : 16;
          if (f.actionFrame > 0 && f.actionFrame % stepFrames === 0) {
            this.state.particles.push({
              x: f.x - moveDir * 24,
              y: GROUND_Y - 2,
              vx: -moveDir * (45 + Math.random() * 40),
              vy: -18 - Math.random() * 24,
              size: 6 + Math.random() * 5,
              color: 'rgba(228, 206, 174, 0.38)',
              life: 0.24,
              maxLife: 0.24,
              gravity: -14,
              shape: 'steam',
            });
          }
        }
      } else {
        f.vx = 0;
        f.action = 'idle';
      }
    } else {
      f.action = 'jump';
    }

    this.applyPhysics(f, dt);
  }

  private runSpecialLogic(
    f: FighterRuntime,
    opp: FighterRuntime,
    slot: 'special' | 'special2' | 'special3',
    def: AttackDef,
  ): void {
    const fid = f.config.id;
    const t = f.actionFrame;
    const moveLabel = f.config.specialMoves[slot === 'special' ? 0 : slot === 'special2' ? 1 : 2].toUpperCase();
    const callColor = slot === 'special3' ? '#fde047' : slot === 'special2' ? '#38bdf8' : f.config.palette.glow;

    // Helpers for reusable arcade special archetypes
    const doDashMulti = (speed: number, hitFrames: number[], perHitDmg: number, knockLast: boolean) => {
      if (t === def.startup) {
        f.vx = f.facing * speed;
        this.spawnCallout(moveLabel, f.x, f.y - 196, callColor, slot === 'special3' ? 1.32 : 1.2);
        audio.playSpecial();
        f.superMeter = Math.min(100, f.superMeter + def.meterGain);
      }
      if (t >= def.startup && t <= def.startup + 20) {
        f.vx = f.facing * (speed * 0.9);
        this.spawnTrailSpark(f);
        hitFrames.forEach((hf, idx) => {
          const bit = 1 << idx;
          if (t >= def.startup + hf && !(f.specialHitsMask & bit)) {
            if (Math.abs(opp.x - f.x) < 138 && Math.abs(opp.y - f.y) < 135) {
              f.specialHitsMask |= bit;
              const isLast = idx === hitFrames.length - 1;
              this.applyHit(
                f,
                opp,
                {
                  ...def,
                  damage: perHitDmg,
                  hitstun: isLast ? 28 : 18,
                  knockbackX: isLast && knockLast ? 400 : 120,
                  knockbackY: isLast && knockLast ? -360 : 0,
                  isKnockdown: isLast && knockLast,
                  meterGain: 3,
                  hitstop: isLast ? 6 : 3,
                  shake: isLast ? 12 : 6,
                  isHeavy: isLast && knockLast,
                },
                this.effInputs[opp.slot],
              );
            }
          }
        });
      }
    };

    const doFlyingStrike = (vx: number, vy: number, dmg: number) => {
      if (t === def.startup && !f.hitApplied) {
        f.vx = f.facing * vx;
        f.vy = vy;
        this.spawnCallout(moveLabel, f.x, f.y - 195, callColor, slot === 'special3' ? 1.3 : 1.2);
        audio.playSpecial();
        f.superMeter = Math.min(100, f.superMeter + def.meterGain);
      }
      if (t >= def.startup && t <= def.startup + 18 && !f.hitApplied) {
        this.spawnTrailSpark(f);
        if (Math.abs(opp.x - f.x) < 136 && Math.abs(opp.y - f.y) < 142) {
          f.hitApplied = true;
          this.applyHit(
            f,
            opp,
            {
              ...def,
              damage: dmg,
              hitstun: 28,
              knockbackX: 400,
              knockbackY: -390,
              isKnockdown: true,
              meterGain: 6,
              hitstop: 6,
              shake: 12,
              isHeavy: true,
            },
            this.effInputs[opp.slot],
          );
        }
      }
    };

    const doRisingUpper = (vx: number, vy: number, dmg: number) => {
      if (t === def.startup) {
        f.vx = f.facing * vx;
        f.vy = vy;
        f.invulnFrames = 10;
        this.spawnCallout(moveLabel, f.x, f.y - 205, callColor, 1.25);
        audio.playSpecial();
        f.superMeter = Math.min(100, f.superMeter + def.meterGain);
      }
      if (t >= def.startup && t <= def.startup + 14 && !f.hitApplied) {
        this.spawnTrailSpark(f);
        if (Math.abs(opp.x - f.x) < 132 && Math.abs(opp.y - f.y) < 155) {
          f.hitApplied = true;
          this.applyHit(
            f,
            opp,
            {
              ...def,
              damage: dmg,
              hitstun: 30,
              knockbackX: 280,
              knockbackY: -510,
              isKnockdown: true,
              meterGain: 7,
              hitstop: 7,
              shake: 13,
              isHeavy: true,
            },
            this.effInputs[opp.slot],
          );
        }
      }
    };

    const doProj = (
      overrideType?: FighterConfig['projectileType'],
      count = 1,
      speed = 610,
      dmg = 12,
      spreadY = 0,
    ) => {
      if (t === def.startup && !f.hitApplied) {
        f.hitApplied = true;
        this.spawnCallout(moveLabel, f.x, f.y - 196, callColor, slot === 'special3' ? 1.3 : 1.2);
        audio.playSpecial();
        f.superMeter = Math.min(100, f.superMeter + def.meterGain);
        if (!overrideType && count === 1) {
          this.spawnProjectile(f, slot === 'special3');
        } else {
          const pType = overrideType ?? f.config.projectileType;
          for (let i = 0; i < count; i++) {
            const idxOffset = count === 1 ? 0 : i - (count - 1) / 2;
            const sy = idxOffset * spreadY;
            this.state.projectiles.push({
              id: this.nextId++,
              ownerSlot: f.slot,
              type: pType,
              x:
                pType === 'guard'
                  ? Math.max(30, Math.min(ARENA_WIDTH - 30, f.x - f.facing * (250 + i * 95)))
                  : f.x + f.facing * (72 * (f.config.renderScale ?? 1)),
              y:
                pType === 'guard'
                  ? GROUND_Y - 78
                  : f.y - 118 * (f.config.renderScale ? Math.min(1.25, f.config.renderScale) : 1) + idxOffset * 26,
              vx: f.facing * (speed + i * 28),
              vy: sy,
              radius: pType === 'whistle' ? 30 : pType === 'lifebuoy' ? 30 : pType === 'guard' ? 38 : 24,
              damage: dmg * f.config.attackScale,
              chipDamage: slot === 'special3' ? 3 : 2,
              life: 2.3,
              isSuper: slot === 'special3',
              rotation: 0,
              color: f.config.palette.glow,
              accentColor: f.config.palette.accent,
              hitsRemaining: slot === 'special3' ? 2 : 1,
            });
          }
          this.spawnSparks(f.x + f.facing * 72, f.y - 122, callColor, 14);
        }
      }
    };

    // Route each fighter's 3 distinct signature specials (true non-projectile variety!)
    if (fid === 'kemal') {
      if (slot === 'special') {
        // Kemal Abi ACTUALLY tears off his white tank top & apron bib with a huge explosive flex!
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          f.buffPowerFrames = 480; // ~8s raging power buff
          f.shirtRipped = true; // stays bare-chested until the end of the round!
          f.ripAnimFrames = 34; // dramatic flying torn-shirt halves animation
          f.superMeter = Math.min(100, f.superMeter + def.meterGain + 8);
          this.state.shakeAmount = Math.max(this.state.shakeAmount, 16);
          this.spawnCallout('TİŞÖRTÜ YIRTTI! +GÜÇ!', f.x, f.y - 220, '#ef4444', 1.38);
          this.spawnSparks(f.x, f.y - 135, '#f59e0b', 28);
          // Burst of flying white & blue torn cloth confetti pixels!
          for (let i = 0; i < 20; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            const ang = (Math.random() - 0.5) * 1.4;
            const spd = 220 + Math.random() * 280;
            this.state.particles.push({
              x: f.x + side * 18,
              y: f.y - 145 + (Math.random() - 0.5) * 40,
              vx: side * Math.cos(ang) * spd,
              vy: Math.sin(ang) * 180 - 190 - Math.random() * 120,
              size: 8 + Math.random() * 8,
              color: i % 3 === 0 ? '#3f5166' : i % 2 === 0 ? '#f8fafc' : '#e2e8f0',
              life: 0.78,
              maxLife: 0.78,
              gravity: 560,
              shape: 'circle',
            });
          }
          this.state.particles.push({
            x: f.x,
            y: f.y - 135,
            vx: 0,
            vy: 0,
            size: 38,
            color: '#ef4444',
            life: 0.42,
            maxLife: 0.42,
            gravity: 0,
            shape: 'ring',
          });
          audio.playSuperFlash();
        }
      } else if (slot === 'special2') {
        doDashMulti(700, [3, 9, 15], 6, true);
      } else {
        doDashMulti(820, [2, 7, 12, 17], 7, true);
      }
    } else if (fid === 'ece') {
      if (slot === 'special') {
        // Ece shoots TWO crisp energy beams!
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          this.spawnCallout('ÇİFT IŞIN!', f.x, f.y - 196, '#38bdf8', 1.26);
          audio.playSpecial();
          f.superMeter = Math.min(100, f.superMeter + def.meterGain);
          for (const oy of [-152, -92]) {
            this.state.projectiles.push({
              id: this.nextId++,
              ownerSlot: f.slot,
              type: 'beam',
              x: f.x + f.facing * 88,
              y: f.y + oy,
              vx: f.facing * 940,
              vy: 0,
              radius: 22,
              damage: 10 * f.config.attackScale,
              chipDamage: 2,
              life: 1.5,
              isSuper: false,
              rotation: 0,
              color: '#38bdf8',
              accentColor: '#e0f2fe',
              hitsRemaining: 1,
            });
          }
          this.spawnSparks(f.x + f.facing * 80, f.y - 124, '#38bdf8', 18);
        }
      } else if (slot === 'special2') {
        doFlyingStrike(720, -420, 15);
      } else {
        // Super twin piercing beams!
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          this.spawnCallout('SÜPER ÇİFT IŞIN!', f.x, f.y - 205, '#fde047', 1.35);
          audio.playSuperFlash();
          f.superMeter = Math.min(100, f.superMeter + def.meterGain);
          for (const oy of [-158, -86]) {
            this.state.projectiles.push({
              id: this.nextId++,
              ownerSlot: f.slot,
              type: 'beam',
              x: f.x + f.facing * 92,
              y: f.y + oy,
              vx: f.facing * 1080,
              vy: 0,
              radius: 30,
              damage: 14 * f.config.attackScale,
              chipDamage: 4,
              life: 1.6,
              isSuper: true,
              rotation: 0,
              color: '#fde047',
              accentColor: '#38bdf8',
              hitsRemaining: 2,
            });
          }
          this.spawnSparks(f.x + f.facing * 86, f.y - 122, '#fde047', 24);
        }
      }
    } else if (fid === 'huseyin') {
      if (slot === 'special') doProj('tea', 1, 520, 11, 0);
      else if (slot === 'special2') doRisingUpper(210, -560, 16);
      else doProj('tea', 3, 620, 10, 68);
    } else if (fid === 'ruzgar') {
      if (slot === 'special') {
        // Rüzgar accelerates like the wind!
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          f.buffSpeedFrames = 380; // ~6.3s super wind speed
          f.vx = f.facing * 520;
          f.superMeter = Math.min(100, f.superMeter + def.meterGain);
          this.spawnCallout('RÜZGAR GİBİ HIZ!', f.x, f.y - 196, '#2dd4bf', 1.28);
          this.spawnSparks(f.x, f.y - 105, '#2dd4bf', 18);
          this.state.particles.push({
            x: f.x,
            y: f.y - 95,
            vx: 0,
            vy: 0,
            size: 24,
            color: '#2dd4bf',
            life: 0.3,
            maxLife: 0.3,
            gravity: 0,
            shape: 'ring',
          });
          audio.playSpecial();
        }
      } else if (slot === 'special2') {
        // Rüzgar grabs his cassette tape and REWINDS time (restores HP & position)!
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          const snap = f.rewindHistory.length > 0 ? f.rewindHistory[0] : null;
          const oldHp = f.hp;
          const targetHp = snap ? Math.max(f.hp, Math.min(f.config.maxHp, snap.hp + 12)) : Math.min(f.config.maxHp, f.hp + 24);
          const healed = Math.max(0, Math.round(Math.max(targetHp - f.hp, Math.min(26, f.config.maxHp - f.hp))));
          f.hp = Math.min(f.config.maxHp, oldHp + Math.max(12, healed));
          if (snap) {
            f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, snap.x));
            f.y = Math.min(GROUND_Y, snap.y);
          }
          f.vy = 0;
          f.vx = 0;
          f.invulnFrames = 24;
          f.rewindFlashFrames = 28;
          this.state.shakeAmount = Math.max(this.state.shakeAmount, 8);
          this.spawnCallout(`◄◄ GERİ SAR! +${Math.round(f.hp - oldHp)} CAN`, f.x, f.y - 210, '#38bdf8', 1.3);
          this.spawnSparks(f.x, f.y - 120, '#38bdf8', 22);
          audio.playSuperFlash();
        }
      } else {
        doFlyingStrike(680, -540, 17);
      }
    } else if (fid === 'mehmet') {
      if (slot === 'special') doProj('keys', 1, 610, 12, 0);
      else if (slot === 'special2') doRisingUpper(240, -550, 16);
      else doDashMulti(720, [3, 9, 15], 8, true);
    } else if (fid === 'pilot') {
      if (slot === 'special' || slot === 'special3') {
        // Büyük Pilot SCREAMS loudly — expanding sonic shockwave drains opponent HP directly!
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          const isBig = slot === 'special3';
          this.spawnCallout(isBig ? 'DEV ÇIĞLIK!' : 'BAĞIRDI! -CAN', f.x, f.y - 235, '#ef4444', isBig ? 1.4 : 1.28);
          this.state.shakeAmount = Math.max(this.state.shakeAmount, isBig ? 18 : 13);
          audio.playKO();
          f.superMeter = Math.min(100, f.superMeter + def.meterGain);

          // Expanding concentric sonic roar rings
          for (let rIdx = 0; rIdx < (isBig ? 4 : 3); rIdx++) {
            this.state.particles.push({
              x: f.x + f.facing * 50,
              y: f.y - 168,
              vx: f.facing * (rIdx * 36),
              vy: 0,
              size: 26 + rIdx * 24,
              color: rIdx % 2 === 0 ? '#ef4444' : '#fde047',
              life: 0.42 + rIdx * 0.08,
              maxLife: 0.5,
              gravity: 0,
              shape: 'ring',
            });
          }

          // Visible roar projectile wave across the screen + immediate sonic HP drain in range!
          this.state.projectiles.push({
            id: this.nextId++,
            ownerSlot: f.slot,
            type: 'roar',
            x: f.x + f.facing * 85,
            y: f.y - 145,
            vx: f.facing * (isBig ? 820 : 690),
            vy: 0,
            radius: isBig ? 64 : 48,
            damage: isBig ? 22 : 14,
            chipDamage: isBig ? 8 : 5,
            life: 1.5,
            isSuper: isBig,
            rotation: 0,
            color: '#ef4444',
            accentColor: '#fde047',
            hitsRemaining: isBig ? 2 : 1,
          });
          if (Math.abs(opp.x - f.x) < (isBig ? 540 : 390) && opp.invulnFrames <= 0) {
            const directDrain = isBig ? 14 : 9;
            if (!(this.immortalP1 && opp.slot === 0)) {
              opp.hp = Math.max(0, opp.hp - directDrain);
            }
            opp.flashFrames = 8;
            this.spawnCallout(`-${directDrain}`, opp.x, opp.y - 205, '#fb7185', 1.15);
          }
        }
      } else {
        doRisingUpper(260, -540, 17);
      }
    } else if (fid === 'bisikletli') {
      if (slot === 'special' || slot === 'special3') {
        // Bisikletli Adam SUPER JUMPS high into the sky & slams down with a shockwave!
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          const isMega = slot === 'special3';
          f.vy = isMega ? -1360 : -1180;
          const dirToOpp = opp.x >= f.x ? 1 : -1;
          f.vx = dirToOpp * (isMega ? 520 : 410);
          f.superJumpActive = true;
          f.invulnFrames = 14;
          f.superMeter = Math.min(100, f.superMeter + def.meterGain);
          this.spawnCallout(isMega ? 'MEGA ZIPLAMA!' : 'SÜPER ZIPLAMA!', f.x, f.y - 200, '#22d3ee', 1.32);
          this.spawnDust(f.x, GROUND_Y, 16);
          this.state.particles.push({
            x: f.x,
            y: GROUND_Y - 10,
            vx: 0,
            vy: 0,
            size: 28,
            color: '#22d3ee',
            life: 0.35,
            maxLife: 0.35,
            gravity: 0,
            shape: 'ring',
          });
          audio.playSpecial();
        }
      } else {
        doFlyingStrike(760, -140, 16);
      }
    } else if (fid === 'deniz') {
      if (slot === 'special') {
        // Deniz grows 1 meter taller & muscular for ~7s!
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          f.buffGiantFrames = 440; // ~7.3s
          f.superMeter = Math.min(100, f.superMeter + def.meterGain + 6);
          this.state.shakeAmount = Math.max(this.state.shakeAmount, 14);
          this.spawnCallout('1M BÜYÜDÜ! KAS GÜCÜ!', f.x, f.y - 240, '#38bdf8', 1.35);
          this.spawnSparks(f.x, f.y - 140, '#fde047', 24);
          this.state.particles.push({
            x: f.x,
            y: f.y - 130,
            vx: 0,
            vy: 0,
            size: 36,
            color: '#38bdf8',
            life: 0.4,
            maxLife: 0.4,
            gravity: 0,
            shape: 'ring',
          });
          audio.playSuperFlash();
        }
      } else if (slot === 'special2') {
        doProj('guard', 1, 610, 14, 0);
      } else {
        if (t === def.startup && !f.hitApplied) {
          f.buffGiantFrames = 440;
          this.state.shakeAmount = Math.max(this.state.shakeAmount, 14);
        }
        doProj('guard', 1, 680, 15, 0);
      }
    } else if (fid === 'siyasetci') {
      if (slot === 'special') doProj('ballot', 1, 620, 12, 0);
      else if (slot === 'special2') doRisingUpper(230, -560, 16);
      else doProj('ballot', 3, 680, 10, 72);
    } else if (fid === 'boxcu') {
      if (slot === 'special') {
        // Büyük Boksör summons a small pixel-art boxer minion!
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          this.spawnCallout('MİNİ BOKSÖR!', f.x, f.y - 230, '#facc15', 1.28);
          audio.playSpecial();
          f.superMeter = Math.min(100, f.superMeter + def.meterGain);
          this.state.projectiles.push({
            id: this.nextId++,
            ownerSlot: f.slot,
            type: 'miniboxer',
            x: f.x + f.facing * 92,
            y: GROUND_Y - 58,
            vx: f.facing * 520,
            vy: 0,
            radius: 34,
            damage: 14,
            chipDamage: 3,
            life: 2.8,
            isSuper: false,
            rotation: 0,
            color: '#ef4444',
            accentColor: '#facc15',
            hitsRemaining: 1,
          });
          this.spawnDust(f.x + f.facing * 92, GROUND_Y, 12);
        }
      } else if (slot === 'special2') {
        doRisingUpper(220, -580, 19);
      } else {
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          this.spawnCallout('ÇİFT MİNİ BOKSÖR!', f.x, f.y - 235, '#fde047', 1.35);
          audio.playSuperFlash();
          f.superMeter = Math.min(100, f.superMeter + def.meterGain);
          for (let i = 0; i < 2; i++) {
            this.state.projectiles.push({
              id: this.nextId++,
              ownerSlot: f.slot,
              type: 'miniboxer',
              x: f.x + f.facing * (76 + i * -96),
              y: GROUND_Y - 58,
              vx: f.facing * (540 + i * 70),
              vy: 0,
              radius: 36,
              damage: 15,
              chipDamage: 3,
              life: 3.1,
              isSuper: true,
              rotation: 0,
              color: '#fde047',
              accentColor: '#dc2626',
              hitsRemaining: 2,
            });
          }
          this.spawnDust(f.x + f.facing * 86, GROUND_Y, 16);
        }
      }
    } else if (fid === 'simitci') {
      if (slot === 'special' || slot === 'special3') {
        // Simitçi spills frothy white Turkish AYRAN on the ground — opponent slips & falls!
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          const isBig = slot === 'special3';
          this.spawnCallout(isBig ? 'BÜYÜK AYRAN SELİ!' : 'AYRAN DÖKTÜ!', f.x, f.y - 196, '#f8fafc', 1.26);
          audio.playWhoosh(false);
          f.superMeter = Math.min(100, f.superMeter + def.meterGain);
          const puddleX = Math.max(STAGE_LEFT + 70, Math.min(STAGE_RIGHT - 70, f.x + f.facing * (isBig ? 230 : 190)));
          this.state.puddles.push({
            id: this.nextId++,
            ownerSlot: f.slot,
            x: puddleX,
            width: isBig ? 290 : 190,
            life: isBig ? 7.5 : 5.5,
            maxLife: isBig ? 7.5 : 5.5,
          });
          // Frothy white ayran splash particles
          for (let i = 0; i < 16; i++) {
            this.state.particles.push({
              x: f.x + f.facing * (60 + Math.random() * 140),
              y: GROUND_Y - 12 - Math.random() * 45,
              vx: f.facing * (90 + Math.random() * 180),
              vy: -90 - Math.random() * 110,
              size: 6 + Math.random() * 6,
              color: '#f8fafc',
              life: 0.42,
              maxLife: 0.42,
              gravity: 520,
              shape: 'circle',
            });
          }
          if (isBig) {
            this.state.projectiles.push({
              id: this.nextId++,
              ownerSlot: f.slot,
              type: 'simit',
              x: f.x + f.facing * 72,
              y: f.y - 118,
              vx: f.facing * 640,
              vy: 0,
              radius: 30,
              damage: 12,
              chipDamage: 2,
              life: 2.0,
              isSuper: false,
              rotation: 0,
              color: '#f59e0b',
              accentColor: '#fde68a',
              hitsRemaining: 1,
            });
          }
        }
      } else {
        doProj('simit', 1, 620, 12, 0);
      }
    } else if (fid === 'angara') {
      if (slot === 'special') doProj('kasik', 2, 620, 9, 48);
      else if (slot === 'special2') doRisingUpper(240, -550, 17);
      else doProj('kasik', 3, 720, 11, 78);
    } else if (fid === 'selin') {
      if (slot === 'special') {
        // Selin turns translucent & phases through EVERYTHING (opponent, projectiles, edges)!
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          f.phaseFrames = 78; // ~1.3s ghost phase!
          f.invulnFrames = 65;
          f.vx = f.facing * 780;
          f.superMeter = Math.min(100, f.superMeter + def.meterGain);
          this.spawnCallout('HAYALET GEÇİŞ!', f.x, f.y - 196, '#22d3ee', 1.28);
          this.spawnSparks(f.x, f.y - 110, '#22d3ee', 18);
          audio.playSpecial();
        }
        if (t >= def.startup && t <= def.startup + 18) {
          f.vx = f.facing * 680;
          // Phase-wrap smoothly across screen edges so she truly passes everywhere!
          if (f.x <= STAGE_LEFT + 6 && f.facing === -1) {
            f.x = STAGE_RIGHT - 10;
          } else if (f.x >= STAGE_RIGHT - 6 && f.facing === 1) {
            f.x = STAGE_LEFT + 10;
          }
        }
      } else if (slot === 'special2') {
        doFlyingStrike(720, -430, 16);
      } else {
        // Blink/teleport cleanly right behind the opponent & strike!
        if (t === def.startup && !f.hitApplied) {
          f.hitApplied = true;
          f.phaseFrames = 45;
          f.invulnFrames = 32;
          this.spawnSparks(f.x, f.y - 110, '#22d3ee', 18);
          const behindX = opp.x - opp.facing * 112;
          f.x = Math.max(STAGE_LEFT + 16, Math.min(STAGE_RIGHT - 16, behindX));
          f.y = opp.y;
          f.facing = opp.x >= f.x ? 1 : -1;
          this.spawnCallout('IŞINLANDI!', f.x, f.y - 205, '#67e8f9', 1.32);
          this.spawnSparks(f.x, f.y - 110, '#fde047', 22);
          audio.playSuperFlash();
          if (Math.abs(opp.x - f.x) < 165) {
            this.applyHit(
              f,
              opp,
              {
                ...def,
                damage: 18,
                hitstun: 28,
                knockbackX: 340,
                knockbackY: -360,
                isKnockdown: true,
                hitstop: 6,
                shake: 12,
                isHeavy: true,
              },
              this.effInputs[opp.slot],
            );
          }
        }
      }
    } else if (fid === 'derya') {
      if (slot === 'special') doProj('volleyball', 1, 690, 14, 24);
      else if (slot === 'special2') doFlyingStrike(700, -480, 16);
      else doProj('volleyball', 3, 720, 10, 68);
    } else if (fid === 'kerem') {
      if (slot === 'special') doProj('surfwave', 1, 610, 13, 0);
      else if (slot === 'special2') doDashMulti(760, [3, 10, 16], 7, true);
      else doRisingUpper(250, -575, 18);
    } else if (fid === 'sahil') {
      if (slot === 'special') doProj('lifebuoy', 1, 640, 14, 0);
      else if (slot === 'special2') doProj('whistle', 2, 710, 11, 56);
      else doDashMulti(760, [3, 9, 15], 9, true);
    } else {
      doProj();
    }
  }

  private detectQCF(f: FighterRuntime): boolean {
    const recent = f.motionBuffer.filter((m) => this.state.timeElapsed - m.time < 0.34);
    const hasD = recent.some((m) => m.dir === 'd' || m.dir === 'df');
    const last = recent[recent.length - 1];
    return hasD && Boolean(last && (last.dir === 'f' || last.dir === 'df'));
  }

  private startAttack(f: FighterRuntime, action: FighterAction): void {
    const def = ATTACK_DEFS[action];
    if (!def) return;
    f.action = action;
    f.actionFrame = 0;
    f.actionDuration = def.startup + def.active + def.recovery;
    f.hitApplied = false;
    f.specialHitsMask = 0;
    f.moveCooldown = 14;
    if (def.lungeX && f.y >= GROUND_Y - 1) {
      f.vx = f.facing * def.lungeX;
    }
    if (
      action !== 'special' &&
      action !== 'special2' &&
      action !== 'special3' &&
      action !== 'uppercut' &&
      action !== 'super'
    ) {
      audio.playWhoosh(Boolean(def.isHeavy));
    }
  }

  private startSuper(f: FighterRuntime): void {
    f.superMeter = 0;
    f.invulnFrames = 26;
    this.state.superFlashFrames = 20;
    this.state.superFlashSlot = f.slot;
    this.state.shakeAmount = 14;
    audio.playSuperFlash();
    this.spawnCallout(`SÜPER! ${f.config.superName.toUpperCase()}`, f.x, f.y - 210, '#f5a623', 1.25);
    this.startAttack(f, 'super');
    this.pushHud(true);
  }

  private isOpponentThreatening(opp: FighterRuntime, me: FighterRuntime): boolean {
    const dist = Math.abs(opp.x - me.x);
    if (this.isAttackAction(opp.action) && dist < 240) return true;
    return this.state.projectiles.some((p) => p.ownerSlot !== me.slot && Math.abs(p.x - me.x) < 260);
  }

  private applyPhysics(f: FighterRuntime, dt: number): void {
    const wasAirborne = f.y < GROUND_Y - 1;
    f.x += f.vx * dt;
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;

    if (f.y >= GROUND_Y) {
      if (wasAirborne && f.vy > 220) {
        this.spawnDust(f.x, GROUND_Y, f.superJumpActive ? 18 : 7);
        f.landingSquashFrames = 8;
        if (f.superJumpActive) {
          f.superJumpActive = false;
          this.state.shakeAmount = Math.max(this.state.shakeAmount, 15);
          this.state.particles.push({
            x: f.x,
            y: GROUND_Y - 8,
            vx: 0,
            vy: 0,
            size: 30,
            color: '#22d3ee',
            life: 0.4,
            maxLife: 0.4,
            gravity: 0,
            shape: 'ring',
          });
          audio.playHit(true, 1);
          const opp = this.state.fighters[f.slot === 0 ? 1 : 0];
          if (Math.abs(opp.x - f.x) < 220 && opp.invulnFrames <= 0 && opp.action !== 'ko') {
            this.applyHit(
              f,
              opp,
              {
                ...ATTACK_DEFS.heavyKick,
                damage: 16,
                knockbackX: 340,
                knockbackY: -390,
                isKnockdown: true,
                shake: 14,
              },
              this.effInputs[opp.slot],
            );
          }
        }
      }
      f.y = GROUND_Y;
      f.vy = 0;
    }

    if (f.x < STAGE_LEFT) f.x = STAGE_LEFT;
    if (f.x > STAGE_RIGHT) f.x = STAGE_RIGHT;
  }

  private resolvePushbox(p1: FighterRuntime, p2: FighterRuntime): void {
    // Allow Selin's ghost/phase ability to pass cleanly through the opponent!
    if (p1.phaseFrames > 0 || p2.phaseFrames > 0) return;
    if (Math.abs(p1.y - p2.y) > 125) return;
    const dx = p2.x - p1.x;
    const minSep = PUSH_HALF_WIDTH * 2;
    const absDx = Math.abs(dx);
    if (absDx < minSep) {
      const overlap = (minSep - absDx) / 2;
      const dir = dx === 0 ? (p1.slot === 0 ? 1 : -1) : Math.sign(dx);
      p1.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, p1.x - dir * overlap));
      p2.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, p2.x + dir * overlap));
    }
  }

  private updateFacing(f: FighterRuntime, opp: FighterRuntime): void {
    if (
      f.action === 'idle' ||
      f.action === 'walkForward' ||
      f.action === 'walkBack' ||
      f.action === 'crouch' ||
      f.action === 'block' ||
      f.action === 'crouchBlock'
    ) {
      if (Math.abs(opp.x - f.x) > 8) {
        f.facing = opp.x >= f.x ? 1 : -1;
      }
    }
  }

  private checkMeleeHit(atk: FighterRuntime, def: FighterRuntime, defInput: InputState): void {
    if (
      !this.isAttackAction(atk.action) ||
      atk.action === 'special' ||
      atk.action === 'special2' ||
      atk.action === 'special3'
    ) {
      return;
    }
    if (atk.hitApplied || def.invulnFrames > 0 || def.action === 'ko' || def.action === 'knockdown') return;

    const move = ATTACK_DEFS[atk.action];
    if (!move) return;
    if (atk.actionFrame < move.startup || atk.actionFrame > move.startup + move.active) return;

    const hitCenterX = atk.x + atk.facing * (move.rangeX * 0.56);
    const hitCenterY = atk.y + move.offsetY;

    const defHalfW = 40;
    const defHeight = def.action === 'crouch' || def.action === 'crouchBlock' ? 112 : 172;
    const defTop = def.y - defHeight;
    const defBottom = def.y;

    const xOverlap = Math.abs(hitCenterX - def.x) <= move.rangeX * 0.52 + defHalfW;
    const yOverlap =
      hitCenterY + move.rangeY * 0.5 >= defTop && hitCenterY - move.rangeY * 0.5 <= defBottom;

    if (!xOverlap || !yOverlap) return;

    atk.hitApplied = true;
    this.applyHit(atk, def, move, defInput);
  }

  private applyHit(
    atk: FighterRuntime,
    def: FighterRuntime,
    move: AttackDef,
    defInput: InputState,
  ): void {
    if (def.invulnFrames > 0 || def.action === 'ko' || def.action === 'knockdown') return;

    const defHeight = def.action === 'crouch' || def.action === 'crouchBlock' ? 112 : 172;
    const defTop = def.y - defHeight;
    const defBottom = def.y;
    const hitCenterY = atk.y + move.offsetY;
    const hitX = (atk.x + def.x) * 0.5 + atk.facing * 18;
    const hitY = Math.max(defTop + 20, Math.min(defBottom - 20, hitCenterY));

    const holdingBack = (def.facing === 1 && defInput.left) || (def.facing === -1 && defInput.right);
    const canBlock =
      holdingBack &&
      def.y >= GROUND_Y - 6 &&
      !this.isAttackAction(def.action) &&
      def.hitstunFrames <= 0 &&
      !(move.isLow && !defInput.down);

    if (canBlock) {
      if (!(this.immortalP1 && def.slot === 0)) {
        def.hp = Math.max(1, def.hp - move.chipDamage);
      }
      def.blockstunFrames = move.blockstun;
      def.action = defInput.down ? 'crouchBlock' : 'block';
      def.actionFrame = 0;
      def.vx = atk.facing * move.knockbackX * 0.65;
      def.superMeter = Math.min(100, def.superMeter + 5);
      atk.superMeter = Math.min(100, atk.superMeter + 4);
      this.state.hitstopFrames = Math.max(2, move.hitstop - 2);
      this.spawnSparks(hitX, hitY, '#60a5fa', 10);
      this.spawnCallout('BLOK', hitX, hitY - 40, '#93c5fd', 0.9);
      audio.playBlock();
      return;
    }

    // Successful hit!
    atk.comboCount++;
    atk.comboTimer = 1.65;
    if (atk.slot === 0 && atk.comboCount > this.state.bestComboSeen) {
      this.state.bestComboSeen = atk.comboCount;
    }

    const comboScale = Math.max(0.55, 1 - (atk.comboCount - 1) * 0.09);
    const isCounter = this.isAttackAction(def.action);
    const powerBuffMult = (atk.buffPowerFrames > 0 ? 1.45 : 1) * (atk.buffGiantFrames > 0 ? 1.45 : 1);
    const dmg = Math.round(
      move.damage * atk.config.attackScale * comboScale * powerBuffMult * (isCounter ? 1.2 : 1),
    );
    if (this.immortalP1 && def.slot === 0) {
      def.hp = def.config.maxHp;
      def.displayHp = def.config.maxHp;
    } else {
      def.hp = Math.max(0, def.hp - dmg);
      // Scripted rescue when 5m Giant Boxer is about to finish the player!
      if (
        def.slot === 0 &&
        atk.config.id === 'boxcu' &&
        !this.rescueTriggered &&
        this.onRescueTrigger &&
        def.hp <= Math.round(def.config.maxHp * 0.28)
      ) {
        this.rescueTriggered = true;
        def.hp = Math.max(12, def.hp);
        this.onRescueTrigger();
        return;
      }
    }
    def.flashFrames = 6;

    atk.superMeter = Math.min(100, atk.superMeter + move.meterGain);
    def.superMeter = Math.min(100, def.superMeter + Math.round(move.meterGain * 0.65));

    if (atk.slot === 0) {
      this.state.score += dmg * 10 * atk.comboCount;
    }

    if (move.isKnockdown || def.hp <= 0) {
      def.action = 'knockdown';
      def.actionFrame = 0;
      def.vx = atk.facing * move.knockbackX;
      def.vy = move.knockbackY || -360;
      def.hitstunFrames = 0;
    } else {
      def.action = 'hit';
      def.actionFrame = 0;
      def.hitstunFrames = move.hitstun;
      def.vx = atk.facing * move.knockbackX;
      if (move.knockbackY < 0) def.vy = move.knockbackY;
    }

    this.state.hitstopFrames = move.hitstop;
    this.state.shakeAmount = Math.max(this.state.shakeAmount, move.shake);
    this.spawnSparks(hitX, hitY, move.isHeavy || atk.action === 'super' ? '#f59e0b' : '#fef08a', move.isHeavy ? 18 : 11);
    audio.playHit(Boolean(move.isHeavy || atk.action === 'super'), atk.comboCount);

    if (isCounter) {
      this.spawnCallout('KARŞI ATAK!', hitX, hitY - 48, '#f97316', 1.0);
    } else if (atk.comboCount >= 2) {
      this.spawnCallout(`${atk.comboCount} VURUŞ!`, hitX, hitY - 52, '#fbbf24', 1.05);
    }
  }

  private spawnProjectile(f: FighterRuntime, isSuper: boolean): void {
    const type = f.config.projectileType;
    // Hüseyin Usta pours a triple scalding hot çay splash stream!
    if (type === 'tea' && !isSuper) {
      const sprays = [
        { vx: 440, vy: -190 },
        { vx: 520, vy: -105 },
        { vx: 600, vy: -25 },
      ];
      for (const s of sprays) {
        this.state.projectiles.push({
          id: this.nextId++,
          ownerSlot: f.slot,
          type: 'tea',
          x: f.x + f.facing * 72,
          y: f.y - 122,
          vx: f.facing * s.vx,
          vy: s.vy,
          radius: 22,
          damage: 7 * f.config.attackScale,
          chipDamage: 1,
          life: 1.9,
          isSuper: false,
          rotation: 0,
          color: '#f97316',
          accentColor: '#fbbf24',
          hitsRemaining: 1,
        });
      }
      this.spawnSparks(f.x + f.facing * 72, f.y - 122, '#f97316', 14);
      return;
    }

    // Deniz calls a running security guard from behind her!
    if (type === 'guard') {
      this.state.projectiles.push({
        id: this.nextId++,
        ownerSlot: f.slot,
        type: 'guard',
        x: Math.max(30, Math.min(ARENA_WIDTH - 30, f.x - f.facing * 260)),
        y: GROUND_Y - 78,
        vx: f.facing * (isSuper ? 780 : 610),
        vy: 0,
        radius: isSuper ? 44 : 36,
        damage: isSuper ? 22 : 14 * f.config.attackScale,
        chipDamage: isSuper ? 4 : 2,
        life: 2.8,
        isSuper,
        rotation: 0,
        color: '#facc15',
        accentColor: '#0f172a',
        hitsRemaining: isSuper ? 2 : 1,
      });
      this.spawnCallout('DAĞILIN!', f.x - f.facing * 120, GROUND_Y - 140, '#facc15', 1.1);
      return;
    }

    // Angaralı Dayı hurls spinning wooden folk spoons (kaşık)!
    if (type === 'kasik') {
      const throws = isSuper
        ? [
            { vx: 660, vy: -90, oy: -145 },
            { vx: 720, vy: 0, oy: -115 },
            { vx: 660, vy: 85, oy: -85 },
          ]
        : [
            { vx: 610, vy: -55, oy: -135 },
            { vx: 640, vy: 28, oy: -102 },
          ];
      for (const th of throws) {
        this.state.projectiles.push({
          id: this.nextId++,
          ownerSlot: f.slot,
          type: 'kasik',
          x: f.x + f.facing * 82,
          y: f.y + th.oy,
          vx: f.facing * th.vx,
          vy: th.vy,
          radius: isSuper ? 26 : 22,
          damage: (isSuper ? 12 : 9) * f.config.attackScale,
          chipDamage: isSuper ? 3 : 2,
          life: 2.1,
          isSuper,
          rotation: 0,
          color: '#fbbf24',
          accentColor: '#92400e',
          hitsRemaining: isSuper ? 2 : 1,
        });
      }
      this.spawnSparks(f.x + f.facing * 82, f.y - 118, '#fbbf24', isSuper ? 18 : 11);
      return;
    }

    const speed = isSuper
      ? 720
      : type === 'plane' || type === 'volleyball'
        ? 640
        : type === 'wheel' || type === 'ballot' || type === 'lifebuoy'
          ? 620
          : type === 'simit' || type === 'shell'
            ? 615
            : type === 'glove'
              ? 640
              : type === 'whistle'
                ? 680
                : type === 'beachball'
                  ? 560
                  : type === 'wave' || type === 'surfwave'
                    ? 590
                    : 510;
    this.state.projectiles.push({
      id: this.nextId++,
      ownerSlot: f.slot,
      type,
      x: f.x + f.facing * (72 * (f.config.renderScale ?? 1)),
      y: f.y - 118 * (f.config.renderScale ? Math.min(1.3, f.config.renderScale) : 1),
      vx: f.facing * speed,
      vy: 0,
      radius: isSuper
        ? 38
        : type === 'glove'
          ? 34
          : type === 'simit' || type === 'lifebuoy' || type === 'surfwave'
            ? 30
            : 24,
      damage: isSuper ? 18 : 11 * f.config.attackScale,
      chipDamage: isSuper ? 4 : 2,
      life: 2.2,
      isSuper,
      rotation: 0,
      color: f.config.palette.glow,
      accentColor: f.config.palette.accent,
      hitsRemaining: isSuper ? 2 : 1,
    });
    this.spawnSparks(f.x + f.facing * 72, f.y - 118, f.config.palette.glow, isSuper ? 16 : 9);
  }

  private updateProjectiles(dt: number, p1Input: InputState, p2Input: InputState): void {
    const projs = this.state.projectiles;
    for (let i = projs.length - 1; i >= 0; i--) {
      const p = projs[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.type === 'tea' && !p.isSuper) {
        p.vy += 170 * dt;
      }
      p.rotation += dt * (p.vx > 0 ? 13 : -13);
      p.life -= dt;

      if (Math.random() < 0.65) {
        this.state.particles.push({
          x: p.x - Math.sign(p.vx) * 14,
          y: p.y + (Math.random() - 0.5) * 14,
          vx: -p.vx * 0.08,
          vy: -25 - Math.random() * 25,
          size: p.isSuper ? 12 : 7,
          color: p.type === 'tea' ? 'rgba(255,255,255,0.65)' : p.color,
          life: 0.25,
          maxLife: 0.25,
          gravity: -40,
          shape: p.type === 'tea' ? 'steam' : 'circle',
        });
      }

      if (p.life <= 0 || p.x < -80 || p.x > ARENA_WIDTH + 80 || p.y > GROUND_Y + 40) {
        projs.splice(i, 1);
        continue;
      }

      // Check projectile clash
      let destroyed = false;
      for (let j = i - 1; j >= 0; j--) {
        const other = projs[j];
        if (other.ownerSlot === p.ownerSlot) continue;
        if (Math.hypot(p.x - other.x, p.y - other.y) < p.radius + other.radius) {
          this.spawnSparks((p.x + other.x) * 0.5, (p.y + other.y) * 0.5, '#ffffff', 16);
          audio.playBlock();
          if (p.isSuper && !other.isSuper) {
            projs.splice(j, 1);
            i--;
          } else if (other.isSuper && !p.isSuper) {
            destroyed = true;
          } else {
            projs.splice(j, 1);
            i--;
            destroyed = true;
          }
          break;
        }
      }
      if (destroyed) {
        projs.splice(i, 1);
        continue;
      }

      // Check hit against opposing fighter
      const target = this.state.fighters[p.ownerSlot === 0 ? 1 : 0];
      const owner = this.state.fighters[p.ownerSlot];
      const targetInput = target.slot === 0 ? p1Input : p2Input;

      if (target.invulnFrames > 0 || target.phaseFrames > 0 || target.action === 'ko' || target.action === 'knockdown') continue;
      const baseH = target.action === 'crouch' || target.action === 'crouchBlock' ? 110 : 170;
      const tHeight = baseH * (target.config.renderScale ?? 1) * (target.buffGiantFrames > 0 ? 1.42 : 1);
      const closestY = Math.max(target.y - tHeight, Math.min(target.y, p.y));
      if (Math.hypot(p.x - target.x, p.y - closestY) < p.radius + 32) {
        const holdingBack =
          (target.facing === 1 && targetInput.left) || (target.facing === -1 && targetInput.right);
        const canBlock =
          p.type !== 'roar' &&
          holdingBack &&
          target.y >= GROUND_Y - 6 &&
          !this.isAttackAction(target.action);

        if (canBlock) {
          if (!(this.immortalP1 && target.slot === 0)) {
            target.hp = Math.max(1, target.hp - p.chipDamage);
          }
          target.blockstunFrames = 12;
          target.action = targetInput.down ? 'crouchBlock' : 'block';
          target.actionFrame = 0;
          target.vx = Math.sign(p.vx) * 180;
          this.spawnSparks(p.x, p.y, '#60a5fa', 10);
          this.spawnCallout('BLOK', p.x, p.y - 36, '#93c5fd', 0.9);
          audio.playBlock();
        } else {
          owner.comboCount++;
          owner.comboTimer = 1.6;
          if (this.immortalP1 && target.slot === 0) {
            target.hp = target.config.maxHp;
            target.displayHp = target.config.maxHp;
          } else {
            target.hp = Math.max(0, target.hp - Math.round(p.damage));
            if (
              target.slot === 0 &&
              owner.config.id === 'boxcu' &&
              !this.rescueTriggered &&
              this.onRescueTrigger &&
              target.hp <= Math.round(target.config.maxHp * 0.28)
            ) {
              this.rescueTriggered = true;
              target.hp = Math.max(12, target.hp);
              this.onRescueTrigger();
              return;
            }
          }
          target.flashFrames = 6;
          if (owner.slot === 0) {
            this.state.score += Math.round(p.damage) * 12;
            if (owner.comboCount > this.state.bestComboSeen) {
              this.state.bestComboSeen = owner.comboCount;
            }
          }
          if (p.isSuper || target.hp <= 0) {
            target.action = 'knockdown';
            target.actionFrame = 0;
            target.vx = Math.sign(p.vx) * 320;
            target.vy = -340;
          } else {
            target.action = 'hit';
            target.actionFrame = 0;
            target.hitstunFrames = 19;
            target.vx = Math.sign(p.vx) * 230;
          }
          owner.superMeter = Math.min(100, owner.superMeter + 7);
          this.state.hitstopFrames = 4;
          this.state.shakeAmount = Math.max(this.state.shakeAmount, p.isSuper ? 12 : 7);
          this.spawnSparks(p.x, p.y, p.color, p.isSuper ? 18 : 12);
          audio.playHit(p.isSuper, owner.comboCount);
        }

        p.hitsRemaining--;
        if (p.hitsRemaining <= 0) {
          projs.splice(i, 1);
        }
      }
    }
  }

  private updatePuddles(dt: number): void {
    const puddles = this.state.puddles;
    for (let i = puddles.length - 1; i >= 0; i--) {
      const pd = puddles[i];
      pd.life -= dt;
      if (pd.life <= 0) {
        puddles.splice(i, 1);
        continue;
      }
      // Make opposing grounded fighter slip & tumble on frothy white ayran!
      for (const f of this.state.fighters) {
        if (f.slot === pd.ownerSlot) continue;
        if (
          f.y >= GROUND_Y - 8 &&
          f.phaseFrames <= 0 &&
          f.invulnFrames <= 0 &&
          f.slipFrames <= 0 &&
          f.action !== 'knockdown' &&
          f.action !== 'ko' &&
          f.action !== 'getUp' &&
          Math.abs(f.x - pd.x) < pd.width * 0.45
        ) {
          f.slipFrames = 75;
          f.action = 'knockdown';
          f.actionFrame = 0;
          f.vy = -330;
          f.vx = (f.vx >= 0 ? 1 : -1) * 240;
          f.hitstunFrames = 0;
          if (!(this.immortalP1 && f.slot === 0)) {
            f.hp = Math.max(1, f.hp - 7);
          }
          this.spawnCallout('KAYDI! AYRAN!', f.x, f.y - 165, '#f8fafc', 1.24);
          this.spawnSparks(f.x, GROUND_Y - 12, '#f8fafc', 14);
          audio.playWhoosh(true);
        }
      }
    }
  }

  private computeAI(ai: FighterRuntime, player: FighterRuntime, dt: number): InputState {
    const out: InputState = { ...EMPTY_INPUT };
    const dist = Math.abs(player.x - ai.x);
    const dirToPlayer = player.x >= ai.x ? 1 : -1;

    const aggr = this.difficulty === 'kolay' ? 0.36 : this.difficulty === 'normal' ? 0.62 : 0.84;
    const blockChance = this.difficulty === 'kolay' ? 0.22 : this.difficulty === 'normal' ? 0.48 : 0.72;

    ai.aiThinkTimer -= dt;
    if (ai.aiThinkTimer <= 0) {
      ai.aiThinkTimer = 0.14 + Math.random() * (this.difficulty === 'usta' ? 0.18 : 0.34);
      const r = Math.random();
      if (this.isOpponentThreatening(player, ai) && r < blockChance) {
        ai.aiIntent = 'block';
      } else if (dist > 290) {
        ai.aiIntent = r < 0.38 ? 'jumpIn' : r < 0.78 ? 'approach' : 'pressure';
      } else if (dist > 135) {
        ai.aiIntent = r < 0.65 ? 'approach' : r < 0.85 ? 'retreat' : 'pressure';
      } else {
        ai.aiIntent = r < aggr ? 'pressure' : r < 0.82 ? 'block' : 'retreat';
      }
    }

    if (ai.aiIntent === 'approach') {
      if (dirToPlayer === 1) out.right = true;
      else out.left = true;
    } else if (ai.aiIntent === 'retreat' || ai.aiIntent === 'block') {
      if (dirToPlayer === 1) out.left = true;
      else out.right = true;
      if (ai.aiIntent === 'block' && Math.random() < 0.35) out.down = true;
    } else if (ai.aiIntent === 'jumpIn') {
      if (dirToPlayer === 1) out.right = true;
      else out.left = true;
      out.up = true;
      if (ai.y < GROUND_Y - 120 && dist < 170) out.heavyKick = true;
    }

    // Attack opportunities using 6-button normal attacks + simultaneous multi-button specials
    if (ai.superMeter >= 100 && dist < 240 && Math.random() < aggr * 0.08) {
      out.super = true;
      return out;
    }

    if (dist < 145 && Math.random() < aggr * 0.14) {
      const rAtk = Math.random();
      if (rAtk < 0.22) out.lightPunch = true;
      else if (rAtk < 0.42) out.mediumPunch = true;
      else if (rAtk < 0.56) out.heavyPunch = true;
      else if (rAtk < 0.72) out.lightKick = true;
      else if (rAtk < 0.87) out.mediumKick = true;
      else out.heavyKick = true;

      if (Math.random() < 0.18 && this.difficulty !== 'kolay') {
        const sp = Math.random();
        if (sp < 0.45) {
          out.lightPunch = true;
          out.lightKick = true;
        } else if (sp < 0.8) {
          out.mediumPunch = true;
          out.mediumKick = true;
        } else {
          out.lightPunch = true;
          out.lightKick = true;
          out.mediumKick = true;
        }
      }
    } else if (dist > 240 && dist < 620 && Math.random() < aggr * 0.05) {
      const sp = Math.random();
      if (sp < 0.42) {
        out.lightPunch = true;
        out.lightKick = true;
      } else if (sp < 0.78) {
        out.mediumPunch = true;
        out.mediumKick = true;
      } else {
        out.heavyPunch = true;
        out.heavyKick = true;
      }
    }

    return out;
  }

  private spawnSparks(x: number, y: number, color: string, count: number): void {
    this.state.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 16,
      color,
      life: 0.18,
      maxLife: 0.18,
      gravity: 0,
      shape: 'ring',
    });
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 160 + Math.random() * 440;
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        size: 3 + Math.random() * 5,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 0.16 + Math.random() * 0.2,
        maxLife: 0.36,
        gravity: 560,
        shape: 'spark',
      });
    }
  }

  private spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.state.particles.push({
        x: x + (Math.random() - 0.5) * 44,
        y: y - 4,
        vx: (Math.random() - 0.5) * 160,
        vy: -40 - Math.random() * 90,
        size: 8 + Math.random() * 12,
        color: 'rgba(232, 210, 180, 0.55)',
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.5,
        gravity: -20,
        shape: 'steam',
      });
    }
  }

  private spawnTrailSpark(f: FighterRuntime): void {
    this.state.particles.push({
      x: f.x - f.facing * 24 + (Math.random() - 0.5) * 20,
      y: f.y - 80 + (Math.random() - 0.5) * 60,
      vx: -f.facing * 140,
      vy: (Math.random() - 0.5) * 80,
      size: 6 + Math.random() * 6,
      color: f.config.palette.glow,
      life: 0.22,
      maxLife: 0.22,
      gravity: 0,
      shape: 'circle',
    });
  }

  private spawnCallout(text: string, x: number, y: number, color: string, scale = 1): void {
    this.state.callouts.push({
      id: this.nextId++,
      text,
      x: Math.max(120, Math.min(ARENA_WIDTH - 120, x)),
      y,
      vy: -55,
      life: 0.85,
      maxLife: 0.85,
      color,
      scale,
    });
  }

  private updateParticles(dt: number): void {
    for (let i = this.state.particles.length - 1; i >= 0; i--) {
      const pt = this.state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.life -= dt;
      if (pt.shape === 'ring') {
        pt.size += dt * 320;
      }
      if (pt.life <= 0) {
        this.state.particles.splice(i, 1);
      }
    }
  }

  private updateCallouts(dt: number): void {
    for (let i = this.state.callouts.length - 1; i >= 0; i--) {
      const c = this.state.callouts[i];
      c.y += c.vy * dt;
      c.vy *= 0.92;
      c.life -= dt;
      if (c.life <= 0) {
        this.state.callouts.splice(i, 1);
      }
    }
  }
}

export const EMPTY_INPUT: InputState = {
  left: false,
  right: false,
  up: false,
  down: false,
  lightPunch: false,
  mediumPunch: false,
  heavyPunch: false,
  lightKick: false,
  mediumKick: false,
  heavyKick: false,
  super: false,
};
