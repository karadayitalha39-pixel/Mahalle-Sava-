/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { audio } from './game/audio';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  EMPTY_INPUT,
  FightingEngine,
} from './game/engine';
import { ArenaRenderer } from './game/renderer';
import { FIGHTER_MAP, SELECTABLE_FIGHTERS, STAGE_MAP } from './game/roster';
import { getAltPortraitDataUrl, getMatchAltVariant } from './game/spriteLoader';
import {
  loadStoredBindings,
  loadStoredStats,
  saveStoredBindings,
  saveStoredStats,
} from './game/storage';
import {
  ControlBindings,
  Difficulty,
  FighterId,
  FightHudSnapshot,
  GameMode,
  InputState,
  ScreenPhase,
  StageId,
  StoredStats,
} from './game/types';
import { TitleScreen } from './components/TitleScreen';
import { CharacterSelect } from './components/CharacterSelect';
import { FightHud } from './components/FightHud';
import { ControlsModal } from './components/ControlsModal';
import { getPlayerStreetSpawn, IstanbulExplore } from './components/IstanbulExplore';
import { MehmetAmbush } from './components/MehmetAmbush';
import { DuzceIntro } from './components/DuzceIntro';
import { AkcakocaIntro } from './components/AkcakocaIntro';
import { YigilcaDrive } from './components/YigilcaDrive';
import { HuseyinRescue } from './components/HuseyinRescue';
import { AnkaraIntro } from './components/AnkaraIntro';
import { BodrumIntro } from './components/BodrumIntro';

const INITIAL_SNAPSHOT: FightHudSnapshot = {
  p1Hp: 110,
  p1DisplayHp: 110,
  p1MaxHp: 110,
  p1Meter: 0,
  p1Rounds: 0,
  p1Combo: 0,
  p1Action: 'idle',
  p2Hp: 100,
  p2DisplayHp: 100,
  p2MaxHp: 100,
  p2Meter: 0,
  p2Rounds: 0,
  p2Combo: 0,
  p2Action: 'idle',
  timer: 99,
  roundNumber: 1,
  roundPhase: 'INTRO',
  bannerText: '',
  bannerSubtext: '',
  score: 0,
  matchWinner: null,
  lastRoundWinner: null,
  superFlashSlot: null,
};

export default function App() {
  const [phase, setPhase] = useState<ScreenPhase>('TITLE');
  const [mode, setMode] = useState<GameMode>('1p');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [p1Id, setP1Id] = useState<FighterId>('kemal');
  const [p2Id, setP2Id] = useState<FighterId>('huseyin');
  const [selectedStageId, setSelectedStageId] = useState<StageId>(FIGHTER_MAP.huseyin.homeStage);
  const stageId: StageId = selectedStageId;
  const [ladder, setLadder] = useState<FighterId[]>([]);
  const [ladderIndex, setLadderIndex] = useState(0);
  const [defeatedRivals, setDefeatedRivals] = useState<FighterId[]>([]);
  const [pilotDefeated, setPilotDefeated] = useState(false);
  const [explorePos, setExplorePos] = useState<{ x: number; y: number }>({ x: 0.44, y: 0.54 });
  const [hud, setHud] = useState<FightHudSnapshot>(INITIAL_SNAPSHOT);
  const [stats, setStats] = useState<StoredStats>(() => loadStoredStats());
  const [bindings, setBindings] = useState<ControlBindings>(() => loadStoredBindings());
  const [controlsOpen, setControlsOpen] = useState(false);
  const [mirrorAltVariant, setMirrorAltVariant] = useState(0);
  const [altP2PortraitUrl, setAltP2PortraitUrl] = useState<string | null>(null);
  const mirrorCounterRef = useRef(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FightingEngine | null>(null);
  const rendererRef = useRef<ArenaRenderer | null>(null);
  const phaseRef = useRef<ScreenPhase>('TITLE');
  const stageRef = useRef<StageId>(stageId);
  const statsRef = useRef<StoredStats>(stats);
  const bindingsRef = useRef<ControlBindings>(bindings);
  const controlsOpenRef = useRef(false);
  const cumulativeScoreRef = useRef<number>(0);
  const defeatedRivalsRef = useRef<FighterId[]>([]);
  const mehmetDefeatedRef = useRef<boolean>(false);
  const pilotDefeatedRef = useRef<boolean>(false);
  const bisikletliDefeatedRef = useRef<boolean>(false);
  const denizDefeatedRef = useRef<boolean>(false);
  const siyasetciDefeatedRef = useRef<boolean>(false);
  const boxcuDefeatedRef = useRef<boolean>(false);
  const simitciDefeatedRef = useRef<boolean>(false);
  const angaraDefeatedRef = useRef<boolean>(false);
  const selinDefeatedRef = useRef<boolean>(false);
  const deryaDefeatedRef = useRef<boolean>(false);
  const siyasetciBodrumDefeatedRef = useRef<boolean>(false);
  const sahilDefeatedRef = useRef<boolean>(false);

  const p1InputRef = useRef<InputState>({ ...EMPTY_INPUT });
  const p2InputRef = useRef<InputState>({ ...EMPTY_INPUT });
  const keysDownRef = useRef<Set<string>>(new Set());

  phaseRef.current = phase;
  stageRef.current = stageId;
  statsRef.current = stats;
  bindingsRef.current = bindings;
  controlsOpenRef.current = controlsOpen;
  defeatedRivalsRef.current = defeatedRivals;

  useEffect(() => {
    audio.setMuted(stats.muted);
    audio.setMusicEnabled(stats.musicEnabled);
    saveStoredStats(stats);
  }, [stats]);

  useEffect(() => {
    saveStoredBindings(bindings);
  }, [bindings]);

  const updateTouchInput = useCallback((key: keyof InputState, pressed: boolean) => {
    p1InputRef.current[key] = pressed;
  }, []);

  // Preload images for zero flicker on screen transitions
  useEffect(() => {
    const renderer = new ArenaRenderer();
    rendererRef.current = renderer;
    Object.values(STAGE_MAP).forEach((st) => renderer.preloadStage(st));
    return () => {
      audio.stopMusic();
    };
  }, []);

  // Global keyboard bindings for both P1 and P2 using customizable mappings
  useEffect(() => {
    const syncKeys = () => {
      const k = keysDownRef.current;
      const b = bindingsRef.current;
      p1InputRef.current = {
        left: k.has(b.p1.left),
        right: k.has(b.p1.right),
        up: k.has(b.p1.up),
        down: k.has(b.p1.down),
        lightPunch: k.has(b.p1.lightPunch),
        mediumPunch: k.has(b.p1.mediumPunch),
        heavyPunch: k.has(b.p1.heavyPunch),
        lightKick: k.has(b.p1.lightKick),
        mediumKick: k.has(b.p1.mediumKick),
        heavyKick: k.has(b.p1.heavyKick),
        super: k.has(b.p1.super),
      };
      p2InputRef.current = {
        left: k.has(b.p2.left),
        right: k.has(b.p2.right),
        up: k.has(b.p2.up),
        down: k.has(b.p2.down),
        lightPunch: k.has(b.p2.lightPunch),
        mediumPunch: k.has(b.p2.mediumPunch),
        heavyPunch: k.has(b.p2.heavyPunch),
        lightKick: k.has(b.p2.lightKick),
        mediumKick: k.has(b.p2.mediumKick),
        heavyKick: k.has(b.p2.heavyKick),
        super: k.has(b.p2.super),
      };
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (controlsOpenRef.current) {
        return;
      }
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
      ) {
        e.preventDefault();
      }
      audio.unlock();

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phaseRef.current === 'FIGHTING') {
          audio.playUiMove();
          audio.stopMusic();
          setPhase('PAUSED');
        } else if (phaseRef.current === 'PAUSED') {
          audio.playUiConfirm();
          audio.startMusic();
          setPhase('FIGHTING');
        }
        return;
      }

      keysDownRef.current.add(e.code);
      syncKeys();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.code);
      syncKeys();
    };

    const onBlur = () => {
      keysDownRef.current.clear();
      syncKeys();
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

  // Main 60fps canvas animation & fighting loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const engine = engineRef.current;
      const renderer = rendererRef.current;
      const canvas = canvasRef.current;

      if (engine && renderer && canvas) {
        if (phaseRef.current === 'FIGHTING') {
          engine.step(dt, p1InputRef.current, p2InputRef.current);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderer.render(ctx, engine.state, STAGE_MAP[stageRef.current]);
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const launchMatch = useCallback(
    (
      selectedP1: FighterId,
      selectedP2: FighterId,
      selectedStage: StageId,
      currentMode: GameMode,
      currentDiff: Difficulty,
      currentLadderIdx: number,
      ladderList: FighterId[],
    ) => {
      audio.unlock();
      audio.playUiConfirm();
      setP1Id(selectedP1);
      setP2Id(selectedP2);
      setSelectedStageId(selectedStage);
      stageRef.current = selectedStage;
      const nextVariant =
        selectedP1 === selectedP2
          ? getMatchAltVariant(selectedP2, mirrorCounterRef.current++)
          : 0;
      setMirrorAltVariant(nextVariant);
      if (selectedP1 === selectedP2) {
        setAltP2PortraitUrl(null);
        getAltPortraitDataUrl(selectedP2, FIGHTER_MAP[selectedP2].portrait, nextVariant).then(
          (url) => setAltP2PortraitUrl(url),
        );
      } else {
        setAltP2PortraitUrl(null);
      }
      setPhase('VS_INTRO');

      const engine = new FightingEngine(
        FIGHTER_MAP[selectedP1],
        FIGHTER_MAP[selectedP2],
        currentMode === '1p',
        currentDiff,
        (winner, matchScore, bestCombo) => {
          const totalScore = cumulativeScoreRef.current + matchScore;
          let nextDefeatedCount = defeatedRivalsRef.current.length;
          if (winner === 0) {
            cumulativeScoreRef.current = totalScore;
            if (currentMode === '1p') {
              if (selectedP2 === 'mehmet') {
                mehmetDefeatedRef.current = true;
              } else if (selectedP2 === 'pilot') {
                pilotDefeatedRef.current = true;
                setPilotDefeated(true);
                cumulativeScoreRef.current += 5000;
              } else if (selectedP2 === 'bisikletli') {
                bisikletliDefeatedRef.current = true;
                cumulativeScoreRef.current += 7500;
              } else if (selectedP2 === 'deniz') {
                denizDefeatedRef.current = true;
                cumulativeScoreRef.current += 10000;
              } else if (selectedP2 === 'siyasetci' && selectedStage === 'bodrum') {
                siyasetciBodrumDefeatedRef.current = true;
                cumulativeScoreRef.current += 50000;
              } else if (selectedP2 === 'siyasetci') {
                siyasetciDefeatedRef.current = true;
                cumulativeScoreRef.current += 15000;
              } else if (selectedP2 === 'boxcu') {
                boxcuDefeatedRef.current = true;
                cumulativeScoreRef.current += 25000;
              } else if (selectedP2 === 'simitci') {
                simitciDefeatedRef.current = true;
                cumulativeScoreRef.current += 20000;
              } else if (selectedP2 === 'angara') {
                angaraDefeatedRef.current = true;
                cumulativeScoreRef.current += 35000;
              } else if (selectedP2 === 'selin') {
                selinDefeatedRef.current = true;
                cumulativeScoreRef.current += 40000;
              } else if (selectedP2 === 'derya') {
                deryaDefeatedRef.current = true;
                cumulativeScoreRef.current += 45000;
              } else if (selectedP2 === 'sahil') {
                sahilDefeatedRef.current = true;
                cumulativeScoreRef.current += 75000;
              } else if (!defeatedRivalsRef.current.includes(selectedP2)) {
                const updated = [...defeatedRivalsRef.current, selectedP2];
                defeatedRivalsRef.current = updated;
                nextDefeatedCount = updated.length;
                setDefeatedRivals(updated);
                setLadderIndex(updated.length);
              }
            }
          }

          const triggerMehmetAmbush =
            currentMode === '1p' &&
            winner === 0 &&
            selectedP2 === 'ruzgar' &&
            !mehmetDefeatedRef.current;

          const triggerDuzceIntro =
            currentMode === '1p' &&
            winner === 0 &&
            selectedP2 === 'pilot' &&
            !bisikletliDefeatedRef.current;

          const triggerAkcakocaIntro =
            currentMode === '1p' &&
            winner === 0 &&
            selectedP2 === 'bisikletli' &&
            !denizDefeatedRef.current;

          const triggerYigilcaDrive =
            currentMode === '1p' &&
            winner === 0 &&
            selectedP2 === 'deniz' &&
            !siyasetciDefeatedRef.current;

          const triggerBoxcuBoss =
            currentMode === '1p' &&
            winner === 0 &&
            selectedP2 === 'siyasetci' &&
            selectedStage !== 'bodrum' &&
            !boxcuDefeatedRef.current;

          const triggerAnkaraIntro =
            currentMode === '1p' &&
            winner === 0 &&
            selectedP2 === 'boxcu' &&
            !simitciDefeatedRef.current;

          const triggerAngaraBoss =
            currentMode === '1p' &&
            winner === 0 &&
            selectedP2 === 'simitci' &&
            !angaraDefeatedRef.current;

          const triggerBodrumIntro =
            currentMode === '1p' &&
            winner === 0 &&
            selectedP2 === 'angara' &&
            !selinDefeatedRef.current;

          const triggerDerya =
            currentMode === '1p' &&
            winner === 0 &&
            selectedP2 === 'selin' &&
            !deryaDefeatedRef.current;

          const triggerBodrumSiyasetci =
            currentMode === '1p' &&
            winner === 0 &&
            selectedP2 === 'derya' &&
            !siyasetciBodrumDefeatedRef.current;

          const triggerSahilBoss =
            currentMode === '1p' &&
            winner === 0 &&
            selectedP2 === 'siyasetci' &&
            selectedStage === 'bodrum' &&
            !sahilDefeatedRef.current;

          const unlockedByPilot = currentMode === '1p' && winner === 0 && selectedP2 === 'pilot';
          const unlockedAnkara =
            currentMode === '1p' &&
            winner === 0 &&
            (selectedP2 === 'boxcu' || selectedP2 === 'simitci' || selectedP2 === 'angara');
          const unlockedBodrum =
            currentMode === '1p' &&
            winner === 0 &&
            (selectedP2 === 'angara' ||
              selectedP2 === 'selin' ||
              selectedP2 === 'derya' ||
              (selectedP2 === 'siyasetci' && selectedStage === 'bodrum') ||
              selectedP2 === 'sahil');

          const totalRegularRivals = SELECTABLE_FIGHTERS.length - 1;
          const isChampion =
            currentMode === '1p' &&
            winner === 0 &&
            !triggerMehmetAmbush &&
            !triggerDuzceIntro &&
            !triggerAkcakocaIntro &&
            !triggerYigilcaDrive &&
            !triggerBoxcuBoss &&
            !triggerAnkaraIntro &&
            !triggerAngaraBoss &&
            !triggerBodrumIntro &&
            !triggerDerya &&
            !triggerBodrumSiyasetci &&
            !triggerSahilBoss &&
            nextDefeatedCount >= totalRegularRivals &&
            (selectedP1 === 'ruzgar' || mehmetDefeatedRef.current) &&
            pilotDefeatedRef.current &&
            bisikletliDefeatedRef.current &&
            denizDefeatedRef.current &&
            siyasetciDefeatedRef.current &&
            boxcuDefeatedRef.current &&
            simitciDefeatedRef.current &&
            angaraDefeatedRef.current &&
            selinDefeatedRef.current &&
            deryaDefeatedRef.current &&
            siyasetciBodrumDefeatedRef.current &&
            sahilDefeatedRef.current;

          setStats((prev) => ({
            ...prev,
            highScore: Math.max(prev.highScore, totalScore),
            bestCombo: Math.max(prev.bestCombo, bestCombo),
            arcadeWins: isChampion ? prev.arcadeWins + 1 : prev.arcadeWins,
            pilotUnlocked: prev.pilotUnlocked || unlockedByPilot,
            duzceUnlocked:
              prev.duzceUnlocked ||
              unlockedByPilot ||
              triggerDuzceIntro ||
              triggerAkcakocaIntro ||
              triggerYigilcaDrive ||
              triggerBoxcuBoss,
            ankaraUnlocked: prev.ankaraUnlocked || unlockedAnkara,
            bodrumUnlocked: prev.bodrumUnlocked || unlockedBodrum,
          }));

          audio.stopMusic();
          const nextRivals = SELECTABLE_FIGHTERS.filter((f) => f.id !== selectedP1).map((f) => f.id);
          if (triggerMehmetAmbush) {
            setPhase('MEHMET_INTRO');
          } else if (triggerDuzceIntro) {
            setPhase('DUZCE_INTRO');
          } else if (triggerAkcakocaIntro) {
            setPhase('AKCAKOCA_INTRO');
          } else if (triggerYigilcaDrive) {
            setPhase('YIGILCA_DRIVE');
          } else if (triggerBoxcuBoss) {
            launchMatch(selectedP1, 'boxcu', 'ring', '1p', currentDiff, defeatedRivalsRef.current.length, nextRivals);
          } else if (triggerAnkaraIntro) {
            setPhase('ANKARA_INTRO');
          } else if (triggerAngaraBoss) {
            launchMatch(selectedP1, 'angara', 'atakule', '1p', currentDiff, defeatedRivalsRef.current.length, nextRivals);
          } else if (triggerBodrumIntro) {
            setPhase('BODRUM_INTRO');
          } else if (triggerDerya) {
            launchMatch(selectedP1, 'derya', 'bodrum', '1p', currentDiff, defeatedRivalsRef.current.length, nextRivals);
          } else if (triggerBodrumSiyasetci) {
            launchMatch(selectedP1, 'siyasetci', 'bodrum', '1p', currentDiff, defeatedRivalsRef.current.length, nextRivals);
          } else if (triggerSahilBoss) {
            launchMatch(selectedP1, 'sahil', 'iskele', '1p', currentDiff, defeatedRivalsRef.current.length, nextRivals);
          } else {
            setPhase(isChampion ? 'CHAMPION' : 'MATCH_OVER');
          }
        },
        (snapshot) => {
          setHud({
            ...snapshot,
            score: cumulativeScoreRef.current + snapshot.score,
          });
        },
        () => {
          // Giant 5m Boxer is about to KO player -> Hüseyin Usta flies in to save the day!
          audio.stopMusic();
          boxcuDefeatedRef.current = true;
          const totalScore = cumulativeScoreRef.current + 25000;
          cumulativeScoreRef.current = totalScore;
          setStats((prev) => ({
            ...prev,
            highScore: Math.max(prev.highScore, totalScore),
            ankaraUnlocked: true,
          }));
          setPhase('HUSEYIN_RESCUE');
        },
        nextVariant,
      );

      engine.setImmortalP1(statsRef.current.immortalMode);
      engineRef.current = engine;
      setHud(engine.getSnapshot());

      window.setTimeout(() => {
        if (phaseRef.current === 'VS_INTRO') {
          setPhase('FIGHTING');
          audio.startMusic();
        }
      }, 1650);
    },
    [],
  );

  const handleStartFromSelect = () => {
    cumulativeScoreRef.current = 0;
    if (mode === '1p') {
      const rivals = SELECTABLE_FIGHTERS.filter((f) => f.id !== p1Id).map((f) => f.id);
      setLadder(rivals);
      setLadderIndex(0);
      audio.unlock();
      audio.playUiConfirm();
      setDefeatedRivals([]);
      defeatedRivalsRef.current = [];
      mehmetDefeatedRef.current = false;
      pilotDefeatedRef.current = false;
      bisikletliDefeatedRef.current = false;
      denizDefeatedRef.current = false;
      siyasetciDefeatedRef.current = false;
      boxcuDefeatedRef.current = false;
      simitciDefeatedRef.current = false;
      angaraDefeatedRef.current = false;
      selinDefeatedRef.current = false;
      deryaDefeatedRef.current = false;
      siyasetciBodrumDefeatedRef.current = false;
      sahilDefeatedRef.current = false;
      setPilotDefeated(false);
      setExplorePos(getPlayerStreetSpawn(p1Id));
      setPhase('EXPLORE');
    } else {
      const stageForP2 = FIGHTER_MAP[p2Id].homeStage;
      setSelectedStageId(stageForP2);
      setLadder([p2Id]);
      setLadderIndex(0);
      launchMatch(p1Id, p2Id, stageForP2, mode, difficulty, 0, [p2Id]);
    }
  };

  const handleEncounter = useCallback(
    (rivalId: FighterId, pos: { x: number; y: number }) => {
      setExplorePos(pos);
      const nextStage = FIGHTER_MAP[rivalId].homeStage;
      const rivals = SELECTABLE_FIGHTERS.filter((f) => f.id !== p1Id).map((f) => f.id);
      launchMatch(
        p1Id,
        rivalId,
        nextStage,
        '1p',
        difficulty,
        defeatedRivalsRef.current.length,
        rivals,
      );
    },
    [p1Id, difficulty, launchMatch],
  );

  const handleStartMehmetFight = useCallback(() => {
    const rivals = SELECTABLE_FIGHTERS.filter((f) => f.id !== p1Id).map((f) => f.id);
    launchMatch(
      p1Id,
      'mehmet',
      'kasetci',
      '1p',
      difficulty,
      defeatedRivalsRef.current.length,
      rivals,
    );
  }, [p1Id, difficulty, launchMatch]);

  const handleStartBisikletliFight = useCallback(() => {
    const rivals = SELECTABLE_FIGHTERS.filter((f) => f.id !== p1Id).map((f) => f.id);
    launchMatch(
      p1Id,
      'bisikletli',
      'otoban',
      '1p',
      difficulty,
      defeatedRivalsRef.current.length,
      rivals,
    );
  }, [p1Id, difficulty, launchMatch]);

  const handleStartDenizFight = useCallback(() => {
    const rivals = SELECTABLE_FIGHTERS.filter((f) => f.id !== p1Id).map((f) => f.id);
    launchMatch(
      p1Id,
      'deniz',
      'akcakoca',
      '1p',
      difficulty,
      defeatedRivalsRef.current.length,
      rivals,
    );
  }, [p1Id, difficulty, launchMatch]);

  const handleStartSiyasetciFight = useCallback(() => {
    const rivals = SELECTABLE_FIGHTERS.filter((f) => f.id !== p1Id).map((f) => f.id);
    launchMatch(
      p1Id,
      'siyasetci',
      'yigilca',
      '1p',
      difficulty,
      defeatedRivalsRef.current.length,
      rivals,
    );
  }, [p1Id, difficulty, launchMatch]);

  const handleStartSimitciFight = useCallback(() => {
    const rivals = SELECTABLE_FIGHTERS.filter((f) => f.id !== p1Id).map((f) => f.id);
    launchMatch(
      p1Id,
      'simitci',
      'kizilay',
      '1p',
      difficulty,
      defeatedRivalsRef.current.length,
      rivals,
    );
  }, [p1Id, difficulty, launchMatch]);

  const handleStartSelinFight = useCallback(() => {
    const rivals = SELECTABLE_FIGHTERS.filter((f) => f.id !== p1Id).map((f) => f.id);
    launchMatch(
      p1Id,
      'selin',
      'bodrum',
      '1p',
      difficulty,
      defeatedRivalsRef.current.length,
      rivals,
    );
  }, [p1Id, difficulty, launchMatch]);

  const handleNextOpponent = () => {
    if (mode === '1p') {
      audio.stopMusic();
      audio.playUiConfirm();
      const allRegularDone = defeatedRivalsRef.current.length >= SELECTABLE_FIGHTERS.length - 1;
      if (allRegularDone && !pilotDefeatedRef.current) {
        // Drop player directly onto İstanbul Havalimanı runway entrance facing the 3m boss!
        setExplorePos({ x: (6 * 1280 + 230) / (7 * 1280), y: 642 / 720 });
      }
      setPhase('EXPLORE');
      return;
    }
    const nextIdx = ladderIndex + 1;
    const nextOpp = ladder[nextIdx];
    if (!nextOpp) return;
    const nextStage: StageId = FIGHTER_MAP[nextOpp].homeStage;
    setLadderIndex(nextIdx);
    launchMatch(p1Id, nextOpp, nextStage, mode, difficulty, nextIdx, ladder);
  };

  const handleRematch = () => {
    launchMatch(p1Id, p2Id, stageId, mode, difficulty, ladderIndex, ladder);
  };

  const toggleMute = () => {
    setStats((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const toggleMusic = () => {
    setStats((prev) => {
      const next = !prev.musicEnabled;
      if (next && phaseRef.current === 'FIGHTING') {
        audio.unlock();
        audio.setMusicEnabled(true);
        audio.startMusic();
      }
      return { ...prev, musicEnabled: next };
    });
  };

  const toggleScanlines = () => {
    setStats((prev) => ({ ...prev, scanlines: !prev.scanlines }));
  };

  const toggleImmortal = () => {
    setStats((prev) => {
      const next = !prev.immortalMode;
      engineRef.current?.setImmortalP1(next);
      return { ...prev, immortalMode: next };
    });
  };

  const resetHiddenSelection = () => {
    setP2Id((prev) => {
      const f = FIGHTER_MAP[prev];
      if (!f.hidden) return prev;
      if (prev === 'pilot' && statsRef.current.pilotUnlocked) return prev;
      if (
        (prev === 'bisikletli' || prev === 'deniz' || prev === 'siyasetci' || prev === 'boxcu') &&
        statsRef.current.duzceUnlocked
      ) {
        return prev;
      }
      if ((prev === 'simitci' || prev === 'angara') && statsRef.current.ankaraUnlocked) {
        return prev;
      }
      if (
        (prev === 'selin' || prev === 'derya' || prev === 'kerem' || prev === 'sahil') &&
        statsRef.current.bodrumUnlocked
      ) {
        return prev;
      }
      return SELECTABLE_FIGHTERS.find((x) => x.id !== p1Id)?.id ?? 'huseyin';
    });
  };

  const p1 = FIGHTER_MAP[p1Id];
  const p2 = FIGHTER_MAP[p2Id];
  const stage = STAGE_MAP[stageId];
  const showArena =
    phase === 'VS_INTRO' ||
    phase === 'FIGHTING' ||
    phase === 'PAUSED' ||
    phase === 'MATCH_OVER' ||
    phase === 'CHAMPION';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#110f12]">
      {phase === 'TITLE' && (
        <TitleScreen
          mode={mode}
          difficulty={difficulty}
          stats={stats}
          onModeChange={(m) => {
            audio.unlock();
            audio.playUiMove();
            setMode(m);
          }}
          onDifficultyChange={(d) => {
            audio.unlock();
            audio.playUiMove();
            setDifficulty(d);
          }}
          onStart={() => {
            audio.unlock();
            audio.playUiConfirm();
            setPhase('SELECT');
          }}
          onOpenControls={() => {
            audio.unlock();
            audio.playUiMove();
            setControlsOpen(true);
          }}
          onToggleMute={toggleMute}
          onToggleMusic={toggleMusic}
          onToggleScanlines={toggleScanlines}
          onToggleImmortal={toggleImmortal}
        />
      )}

      {phase === 'SELECT' && (
        <CharacterSelect
          mode={mode}
          p1Id={p1Id}
          p2Id={p2Id}
          pilotUnlocked={stats.pilotUnlocked}
          duzceUnlocked={stats.duzceUnlocked}
          ankaraUnlocked={stats.ankaraUnlocked}
          bodrumUnlocked={stats.bodrumUnlocked}
          scanlines={stats.scanlines}
          onSelectP1={(id) => {
            audio.unlock();
            audio.playUiMove();
            setP1Id(id);
          }}
          onSelectP2={(id) => {
            audio.unlock();
            audio.playUiMove();
            setP2Id(id);
            setSelectedStageId(FIGHTER_MAP[id].homeStage);
          }}
          onBack={() => {
            audio.playUiMove();
            setPhase('TITLE');
          }}
          onStartFight={handleStartFromSelect}
        />
      )}

      {phase === 'EXPLORE' && (
        <IstanbulExplore
          playerId={p1Id}
          defeatedRivals={defeatedRivals}
          pilotDefeated={pilotDefeated}
          initialPos={explorePos}
          bindings={bindings}
          muted={stats.muted}
          scanlines={stats.scanlines}
          onToggleMute={toggleMute}
          onBackToSelect={() => {
            audio.playUiMove();
            resetHiddenSelection();
            setPhase('SELECT');
          }}
          onEncounter={handleEncounter}
        />
      )}

      {phase === 'MEHMET_INTRO' && (
        <MehmetAmbush
          playerId={p1Id}
          scanlines={stats.scanlines}
          onComplete={handleStartMehmetFight}
        />
      )}

      {phase === 'DUZCE_INTRO' && (
        <DuzceIntro
          playerId={p1Id}
          scanlines={stats.scanlines}
          onComplete={handleStartBisikletliFight}
        />
      )}

      {phase === 'AKCAKOCA_INTRO' && (
        <AkcakocaIntro
          playerId={p1Id}
          scanlines={stats.scanlines}
          onComplete={handleStartDenizFight}
        />
      )}

      {phase === 'YIGILCA_DRIVE' && (
        <YigilcaDrive
          playerId={p1Id}
          scanlines={stats.scanlines}
          onComplete={handleStartSiyasetciFight}
        />
      )}

      {phase === 'HUSEYIN_RESCUE' && (
        <HuseyinRescue
          playerId={p1Id}
          scanlines={stats.scanlines}
          onComplete={() => setPhase('ANKARA_INTRO')}
        />
      )}

      {phase === 'ANKARA_INTRO' && (
        <AnkaraIntro
          playerId={p1Id}
          scanlines={stats.scanlines}
          onComplete={handleStartSimitciFight}
        />
      )}

      {phase === 'BODRUM_INTRO' && (
        <BodrumIntro
          playerId={p1Id}
          scanlines={stats.scanlines}
          onComplete={handleStartSelinFight}
        />
      )}

      {showArena && (
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#0c080a]">
          {/* Soft ambient backdrop for non-16:9 screens so no hard black bars appear */}
          <img
            src={stage.image}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-35 blur-md"
          />
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
            <canvas
              ref={canvasRef}
              width={ARENA_WIDTH}
              height={ARENA_HEIGHT}
              className="relative z-10 h-full w-full object-contain"
            />
            {stats.scanlines && (
              <div className="arcade-scanlines pointer-events-none absolute inset-0 z-10 opacity-24" />
            )}
            <div className="arcade-vignette pointer-events-none absolute inset-0 z-10" />

            {/* VS INTRO FACE-OFF */}
            {phase === 'VS_INTRO' && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-gradient-to-b from-[#110a0d]/85 via-[#181014]/75 to-[#110a0d]/92 px-6">
                <div className="flex w-full max-w-4xl flex-col items-center justify-center gap-6 sm:flex-row sm:justify-between">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className="h-36 w-36 overflow-hidden rounded-lg border-4 border-[#f5a623] shadow-2xl sm:h-48 sm:w-48">
                      <img
                        src={p1.portrait}
                        alt={p1.name}
                        referrerPolicy="no-referrer"
                        className={`h-full w-full ${p1.portraitClass}`}
                      />
                    </div>
                    <h2 className="font-display text-4xl font-black text-[#fff4de] uppercase">
                      {p1.name}
                    </h2>
                    <p className="text-sm font-bold text-[#f5a623]">{p1.district}</p>
                  </div>

                  <div className="flex flex-col items-center">
                    <span className="animate-vs-pulse font-display arcade-title-shadow text-7xl font-black text-[#f5a623] sm:text-8xl">
                      VS
                    </span>
                    <span className="mt-1 text-sm font-bold tracking-[0.2em] text-[#e7d8c3] uppercase">
                      {stage.name}
                    </span>
                    <span className="mt-0.5 text-xs font-medium text-[#f5a623]">
                      {stage.subtitle}
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-2 text-center">
                    <div
                      className={`h-36 w-36 overflow-hidden rounded-lg border-4 shadow-2xl sm:h-48 sm:w-48 ${
                        p2.hidden ? 'border-[#ef4444]' : 'border-[#38bdf8]'
                      }`}
                    >
                      <img
                        src={p1Id === p2Id && altP2PortraitUrl ? altP2PortraitUrl : p2.portrait}
                        alt={p2.name}
                        referrerPolicy="no-referrer"
                        className={`h-full w-full scale-x-[-1] ${p2.portraitClass}`}
                        data-alt-variant={p1Id === p2Id ? mirrorAltVariant : undefined}
                      />
                    </div>
                    <h2 className="font-display text-4xl font-black text-[#fff4de] uppercase">
                      {p2.name}
                    </h2>
                    <p
                      className={`text-sm font-bold ${
                        p2.hidden ? 'text-[#ef4444]' : 'text-[#38bdf8]'
                      }`}
                    >
                      {p2.id === 'pilot'
                        ? '3M Havalimanı Bossu · '
                        : p2.id === 'bisikletli'
                          ? 'Düzce Otobanı · '
                          : p2.id === 'deniz'
                            ? 'Akçakoca Plajı · '
                            : p2.id === 'siyasetci'
                              ? stageId === 'bodrum'
                                ? 'Bodrum Sahili · '
                                : 'Yığılca Meydanı · '
                              : p2.id === 'boxcu'
                                ? '5M Dev Boss · '
                                : p2.id === 'simitci'
                                  ? 'Kızılay Meydanı · '
                                  : p2.id === 'angara'
                                    ? 'Ankara Final Bossu · '
                                    : p2.id === 'selin' || p2.id === 'derya'
                                      ? 'Bodrum Sahili · '
                                      : p2.id === 'sahil'
                                        ? 'Sahil Güvenlik Bossu · '
                                        : p2.hidden
                                          ? 'Gizli Rakip · '
                                          : ''}
                      {p2.district}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {phase !== 'VS_INTRO' && (
              <FightHud
                p1={p1}
                p2={p2}
                snapshot={hud}
                phase={phase}
                mode={mode}
                stageName={stage.name}
                ladderIndex={ladderIndex}
                ladderTotal={ladder.length}
                muted={stats.muted}
                immortalMode={stats.immortalMode}
                pilotDefeated={pilotDefeated}
                bindings={bindings}
                onToggleMute={toggleMute}
                onToggleImmortal={toggleImmortal}
                onPause={() => {
                  audio.playUiMove();
                  audio.stopMusic();
                  setPhase('PAUSED');
                }}
                onResume={() => {
                  audio.playUiConfirm();
                  audio.startMusic();
                  setPhase('FIGHTING');
                }}
                onOpenControls={() => {
                  audio.playUiMove();
                  setControlsOpen(true);
                }}
                onRematch={handleRematch}
                onNextOpponent={handleNextOpponent}
                onBackToSelect={() => {
                  audio.stopMusic();
                  audio.playUiMove();
                  resetHiddenSelection();
                  setPhase('SELECT');
                }}
                onBackToTitle={() => {
                  audio.stopMusic();
                  audio.playUiMove();
                  resetHiddenSelection();
                  setPhase('TITLE');
                }}
                onTouchInput={updateTouchInput}
              />
            )}
          </div>
        </div>
      )}

      {controlsOpen && (
        <ControlsModal
          bindings={bindings}
          onChange={(next) => {
            audio.playUiConfirm();
            setBindings(next);
          }}
          onClose={() => {
            audio.playUiMove();
            setControlsOpen(false);
          }}
        />
      )}
    </div>
  );
}
