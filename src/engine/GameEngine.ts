import { pianoEngine } from '../audio/pianoEngine';
import { originalAudioEngine } from '../audio/originalAudioEngine';
import {
  deriveTempoModel,
  DynamicLaneAllocator,
  evaluateTempoAtProgress,
} from '../algorithms';
import { DEFAULT_SKIN_ID, getSkinTheme, type SkinTheme } from '../theme/skins';
import type {
  ActiveTile,
  AudioMode,
  ChartTileSpec,
  GameMode,
  GamePhase,
  HudSnapshot,
  LaneIndex,
  SongDefinition,
  StageTier,
  TempoModel,
} from '../types/game';
import {
  triggerErrorHaptic,
  triggerMilestoneHaptic,
  triggerTileHaptic,
} from '../utils/nativeBridge';
import {
  PianoTilesRenderer,
  type RenderState,
  type WrongTapEffect,
} from './PianoTilesRenderer';

export interface GameEngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onGameOver: (hud: HudSnapshot) => void;
}

interface FailSequenceState {
  reason: 'wrong_tile' | 'missed_tile';
  startedAt: number;
  durationMs: number;
  wrongTap: WrongTapEffect | null;
  missedTileId: number | null;
  targetRollbackPx: number;
}

const LOOKAHEAD_BEATS = 22;
const HUD_THROTTLE_MS = 80;
const HOLD_SPARKLE_INTERVAL_MS = 42;
const RECENT_HIT_DEBOUNCE_MS = 95;
const WRONG_FAIL_DURATION_MS = 560;
const MISSED_FAIL_DURATION_MS = 580;
const GROUP_BEAT_EPSILON = 0.001;
const EARLIEST_BEAT_EPSILON = 0.02;

const SPEED_TEST_MULTIPLIER_PER_SCORE_BEAT = 0.015;
const SPEED_TEST_MAX_MULTIPLIER = 3.2;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function roundTps(value: number): number {
  return Math.round(value * 100) / 100;
}

function easeOutCubic(t: number): number {
  const inv = 1 - clamp(t, 0, 1);
  return 1 - inv * inv * inv;
}

export class GameEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly songId: string;
  private readonly audioUrl?: string;
  private readonly chartBeatsPerSec?: number;
  private readonly audioMode: AudioMode;
  private readonly tempoModel: TempoModel;
  private readonly holdTickBeats: number;
  private readonly mode: GameMode;
  private readonly sortedSpecs: ChartTileSpec[];
  private readonly totalBeats: number;
  private readonly initialBeat: number;
  private readonly callbacks: GameEngineCallbacks;
  private readonly renderer: PianoTilesRenderer;
  private readonly laneAllocator = new DynamicLaneAllocator();

  private usingOriginalAudio = false;
  private originalAudioPrepareStarted = false;

  private width = 390;
  private height = 760;
  private dpr = 1;

  private rafId: number | null = null;
  private destroyed = false;
  private lastFrameTime = 0;
  private lastHudEmitAt = 0;
  private lastHoldSparkleAt = 0;

  private phase: GamePhase = 'ready';
  private currentBeat = 0;
  private score = 0;
  private combo = 0;
  private maxCombo = 0;
  private stars = 0;
  private crowns = 0;
  private tier: StageTier = 'stars';
  private tierProgress = 0;
  private speedMultiplier = 1.0;
  private currentGridBps = 3.0;
  private currentEffectiveNotesPerSec = 3.0;
  private peakTilesPerSecond = 0;
  private loopCount = 0;
  private lastAnnouncedLoop = 0;
  private lastAnnouncedSpeedInt = 3;
  private tilesHit = 0;
  private shortTilesHit = 0;
  private longTilesHit = 0;
  private accuracySum = 0;
  private accuracyCount = 0;
  private failReason?: 'wrong_tile' | 'missed_tile';

  private tiles: ActiveTile[] = [];
  private nextTileId = 1;
  private spawnLoopIndex = 0;
  private spawnSpecIndex = 0;

  private laneFlashes: [number, number, number, number] = [0, 0, 0, 0];
  private laneHeld: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  private pressedKeys = new Set<LaneIndex>();

  private failState: FailSequenceState | null = null;
  private gameOverEmitted = false;

  constructor(
    canvas: HTMLCanvasElement,
    song: SongDefinition,
    callbacks: GameEngineCallbacks,
    mode: GameMode = 'normal',
    skin: SkinTheme = getSkinTheme(DEFAULT_SKIN_ID),
    audioMode: AudioMode = 'piano'
  ) {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Failed to initialize 2D canvas context for PianoTiles GameEngine');
    }

    this.canvas = canvas;
    this.ctx = context;
    this.songId = song.id;
    this.audioUrl = song.audioUrl;
    this.chartBeatsPerSec = song.chartBeatsPerSec;
    this.audioMode = audioMode;
    this.tempoModel =
      song.tempoModel ??
      deriveTempoModel(song.bpm, song.rhythmReport, song.chartBeatsPerSec);
    this.holdTickBeats = this.tempoModel.gridUnit < 0.75 ? 1.0 : 0.5;
    this.mode = mode;
    this.callbacks = callbacks;
    this.renderer = new PianoTilesRenderer(skin);

    this.sortedSpecs = [...song.tiles].sort((a, b) => {
      if (a.beat !== b.beat) return a.beat - b.beat;
      return a.lane - b.lane;
    });

    this.totalBeats = Math.max(song.totalBeats, 4);
    this.initialBeat = this.sortedSpecs.length > 0 ? this.sortedSpecs[0].beat : 0;

    this.initDimensionsFromCanvas();
    this.resetRunState();
    this.prepareOriginalAudio();
  }

  public start(): void {
    if (this.destroyed) return;
    this.initDimensionsFromCanvas();
    this.resetRunState();
    if (
      this.audioMode === 'original' &&
      !this.usingOriginalAudio &&
      !this.originalAudioPrepareStarted
    ) {
      this.prepareOriginalAudio();
    }
    this.emitHud(true, performance.now());
    this.ensureLoopRunning();
  }

  public setSkin(skin: SkinTheme): void {
    this.renderer.setSkin(skin);
  }

  public resize(width: number, height: number, dpr?: number): void {
    if (width <= 0 || height <= 0) return;
    const resolvedDpr =
      dpr ?? (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);

    this.width = width;
    this.height = height;
    this.dpr = clamp(resolvedDpr, 1, 3);

    const pixelW = Math.max(1, Math.round(this.width * this.dpr));
    const pixelH = Math.max(1, Math.round(this.height * this.dpr));
    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW;
      this.canvas.height = pixelH;
    }
  }

  public pause(): void {
    if (this.destroyed) return;
    if (this.phase !== 'playing' || this.failState !== null) return;

    this.phase = 'paused';
    if (this.usingOriginalAudio) {
      originalAudioEngine.pause();
    } else {
      pianoEngine.stopNotes();
    }
    this.releaseAllHolds(performance.now());
    this.pressedKeys.clear();
    this.emitHud(true, performance.now());
  }

  public resume(): void {
    if (this.destroyed) return;
    if (this.phase !== 'paused') return;

    this.phase = 'playing';
    if (this.usingOriginalAudio) {
      originalAudioEngine.resume();
    }
    this.lastFrameTime = performance.now();
    this.emitHud(true, this.lastFrameTime);
    this.ensureLoopRunning();
  }

  public restart(): void {
    if (this.destroyed) return;
    pianoEngine.stopNotes();
    originalAudioEngine.stop();
    this.resetRunState();
    if (this.audioMode === 'original' && !this.usingOriginalAudio) {
      this.prepareOriginalAudio();
    }
    this.emitHud(true, performance.now());
    this.ensureLoopRunning();
  }

  public destroy(): void {
    this.destroyed = true;
    pianoEngine.stopNotes();
    originalAudioEngine.stop();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.tiles = [];
    this.pressedKeys.clear();
  }

  public handlePointerDown(
    clientX: number,
    clientY: number,
    pointerId: number | string
  ): void {
    if (this.destroyed || this.failState !== null) return;
    if (this.phase !== 'ready' && this.phase !== 'playing') return;

    const coords = this.clientToCanvas(clientX, clientY);
    if (!coords) return;

    const { x, y } = coords;
    const lane = this.xToLane(x);
    const now = performance.now();

    if (this.phase === 'ready') {
      this.tryStartFromLane(lane, y, pointerId, now, false);
      return;
    }

    this.processLaneTap(lane, y, pointerId, now, false);
  }

  public handlePointerMove(
    clientX: number,
    clientY: number,
    pointerId: number | string
  ): void {
    if (this.destroyed || this.phase !== 'playing' || this.failState !== null) return;

    const holdingTile = this.tiles.find(
      (t) => t.state === 'holding' && t.activePointerId === pointerId
    );
    if (!holdingTile) return;

    const coords = this.clientToCanvas(clientX, clientY);
    if (!coords) return;

    const laneWidth = this.width / 4;
    const laneCenterX = (holdingTile.lane + 0.5) * laneWidth;
    // Allow generous horizontal finger drift before releasing a hold tile
    if (Math.abs(coords.x - laneCenterX) > laneWidth * 0.92) {
      this.handlePointerUp(pointerId);
    }
  }

  public handlePointerUp(pointerId: number | string): void {
    if (this.destroyed) return;
    const now = performance.now();
    let changed = false;

    for (let i = 0; i < this.tiles.length; i++) {
      const tile = this.tiles[i];
      if (tile.state === 'holding' && tile.activePointerId === pointerId) {
        tile.state = 'hit';
        tile.activePointerId = undefined;
        tile.stateChangedAt = now;
        changed = true;
      }
    }

    if (changed) {
      this.updateLaneHeldFlags();
    }
  }

  public handleLaneKeyDown(lane: LaneIndex): void {
    if (this.destroyed || this.failState !== null) return;
    if (this.phase !== 'ready' && this.phase !== 'playing') return;

    // Prevent browser key auto-repeat from triggering false wrong-tile failures
    if (this.pressedKeys.has(lane)) return;
    this.pressedKeys.add(lane);

    const now = performance.now();
    const pointerId = `key-${lane}`;

    if (this.phase === 'ready') {
      this.tryStartFromLane(lane, this.getHitLineY() - this.getTileUnitHeight() * 0.5, pointerId, now, true);
      return;
    }

    this.processLaneTap(
      lane,
      this.getHitLineY() - this.getTileUnitHeight() * 0.5,
      pointerId,
      now,
      true
    );
  }

  public handleLaneKeyUp(lane: LaneIndex): void {
    this.pressedKeys.delete(lane);
    this.handlePointerUp(`key-${lane}`);
  }

  public getHudSnapshot(): HudSnapshot {
    const accuracy =
      this.accuracyCount > 0
        ? Math.round(clamp(this.accuracySum / this.accuracyCount, 0, 100))
        : 100;
    const liveTps = this.getLiveTilesPerSecond();

    return {
      mode: this.mode,
      phase: this.phase,
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      stars: this.stars,
      crowns: this.crowns,
      tierProgress: this.tierProgress,
      tier: this.tier,
      speedMultiplier: this.speedMultiplier,
      tilesPerSecond: roundTps(liveTps),
      peakTilesPerSecond: roundTps(this.peakTilesPerSecond),
      loopCount: this.loopCount,
      accuracy,
      tilesHit: this.tilesHit,
      shortTilesHit: this.shortTilesHit,
      longTilesHit: this.longTilesHit,
      audioMode: this.audioMode,
      usingOriginalAudio: this.usingOriginalAudio,
      failReason: this.failReason,
    };
  }

  private prepareOriginalAudio(): void {
    if (this.audioMode !== 'original') {
      this.usingOriginalAudio = false;
      this.originalAudioPrepareStarted = false;
      return;
    }

    if (originalAudioEngine.isReadyForSong(this.songId)) {
      this.usingOriginalAudio = true;
      this.originalAudioPrepareStarted = true;
      return;
    }

    this.originalAudioPrepareStarted = true;
    void originalAudioEngine.prepareSong(this.songId, this.audioUrl).then((ok) => {
      if (!this.destroyed && this.phase === 'ready') {
        this.usingOriginalAudio = ok;
        this.emitHud(true, performance.now());
      }
    });
  }

  private getLiveTilesPerSecond(): number {
    return this.currentEffectiveNotesPerSec;
  }

  private getLiveGridScrollSpeed(): number {
    return this.currentGridBps;
  }

  private initDimensionsFromCanvas(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width > 0 ? rect.width : this.canvas.clientWidth || this.width;
    const h = rect.height > 0 ? rect.height : this.canvas.clientHeight || this.height;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    this.resize(w, h, dpr);
  }

  private resetRunState(): void {
    const startMult = this.mode === 'normal' && this.chartBeatsPerSec
      ? 1 : this.tempoModel.startMultiplier;
    const startEffectiveTps = this.tempoModel.naturalNotesPerSec * startMult;

    this.phase = 'ready';
    this.currentBeat = this.initialBeat;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.stars = 0;
    this.crowns = 0;
    this.tier = this.mode === 'speed_test' ? 'endless' : 'stars';
    this.tierProgress = 0;
    this.speedMultiplier = startMult;
    this.currentGridBps = this.tempoModel.naturalGridBps * startMult;
    this.currentEffectiveNotesPerSec = startEffectiveTps;
    this.peakTilesPerSecond = 0;
    this.loopCount = 0;
    this.lastAnnouncedLoop = 0;
    this.lastAnnouncedSpeedInt = Math.floor(startEffectiveTps);
    this.tilesHit = 0;
    this.shortTilesHit = 0;
    this.longTilesHit = 0;
    this.accuracySum = 0;
    this.accuracyCount = 0;
    this.failReason = undefined;

    this.tiles = [];
    this.nextTileId = 1;
    this.spawnLoopIndex = 0;
    this.spawnSpecIndex = 0;
    this.laneAllocator.reset();
    this.laneFlashes = [0, 0, 0, 0];
    this.laneHeld = [false, false, false, false];
    this.pressedKeys.clear();
    this.failState = null;
    this.gameOverEmitted = false;

    this.lastFrameTime = performance.now();
    this.lastHudEmitAt = 0;
    this.lastHoldSparkleAt = 0;

    this.renderer.reset();
    this.spawnUpcomingTiles();
  }

  private ensureLoopRunning(): void {
    if (this.rafId !== null || this.destroyed) return;
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    if (this.destroyed) {
      this.rafId = null;
      return;
    }

    const rawDt = this.lastFrameTime > 0 ? now - this.lastFrameTime : 16.67;
    const dtMs = clamp(rawDt, 0, 50);
    this.lastFrameTime = now;

    this.update(dtMs, now);
    this.renderFrame(now);

    this.rafId = requestAnimationFrame(this.tick);
  };

  private update(dtMs: number, now: number): void {
    // Handle fail animation sequence (flashing red tile / rollback before gameover)
    if (this.failState !== null) {
      const elapsed = now - this.failState.startedAt;
      if (elapsed >= this.failState.durationMs && !this.gameOverEmitted) {
        this.gameOverEmitted = true;
        this.phase = 'gameover';
        const finalHud = this.getHudSnapshot();
        this.callbacks.onHudUpdate(finalHud);
        this.callbacks.onGameOver(finalHud);
      }

      const renderState = this.buildRenderState(now);
      this.renderer.update(dtMs, now, renderState);
      return;
    }

    if (this.phase === 'playing') {
      const dtSec = dtMs / 1000;
      const gridScrollSpeed = this.getLiveGridScrollSpeed();
      const dtBeats = gridScrollSpeed * dtSec;

      this.currentBeat += dtBeats;

      // Soft audio-clock phase-lock for real audio-extracted charts so falling tiles
      // follow the audio clock across tempo ramps and loops.
      if (this.usingOriginalAudio && this.chartBeatsPerSec && this.chartBeatsPerSec > 0) {
        const audioSec = originalAudioEngine.getCurrentTime();
        if (audioSec !== null && audioSec > 0.08) {
          const beatInLoop = this.currentBeat - this.loopCount * this.totalBeats;
          const targetBeatInLoop = audioSec * this.chartBeatsPerSec;
          const drift = targetBeatInLoop - beatInLoop;
          // Gently correct drift when safely inside the song body (away from loop wrap seam)
          if (Math.abs(drift) > 0.1 && Math.abs(drift) < 2.5) {
            this.currentBeat += drift * 0.18;
          }
        }
      }

      this.updateProgression(now);

      const updatedTps = this.getLiveTilesPerSecond();
      if (updatedTps > this.peakTilesPerSecond) {
        this.peakTilesPerSecond = updatedTps;
      }

      this.spawnUpcomingTiles();
      this.updateActiveHolds(dtBeats, now);
      this.checkMissedTiles(now);
      this.pruneOffscreenTiles();
      this.emitHud(false, now);
    }

    const renderState = this.buildRenderState(now);
    this.renderer.update(dtMs, now, renderState);
  }

  private renderFrame(now: number): void {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const renderState = this.buildRenderState(now);
    this.renderer.render(this.ctx, renderState);
  }

  private buildRenderState(now: number): RenderState {
    let rollbackOffsetPx = 0;
    let shakeOffsetX = 0;
    let shakeOffsetY = 0;
    let wrongTap: WrongTapEffect | null = null;
    let missedTileId: number | null = null;

    if (this.failState !== null) {
      const elapsed = Math.max(0, now - this.failState.startedAt);
      wrongTap = this.failState.wrongTap;
      missedTileId = this.failState.missedTileId;

      if (this.failState.reason === 'wrong_tile') {
        if (elapsed < 280) {
          const decay = 1 - elapsed / 280;
          shakeOffsetX = Math.sin(elapsed * 0.085) * 6.5 * decay;
          shakeOffsetY = Math.cos(elapsed * 0.06) * 2.0 * decay;
        }
      } else if (this.failState.reason === 'missed_tile') {
        const rollT = easeOutCubic(elapsed / 260);
        rollbackOffsetPx = this.failState.targetRollbackPx * rollT;
      }
    }

    return {
      now,
      width: this.width,
      height: this.height,
      mode: this.mode,
      tilesPerSecond: this.getLiveTilesPerSecond(),
      currentBeat: this.currentBeat,
      tileUnitHeight: this.getTileUnitHeight(),
      hitLineY: this.getHitLineY(),
      phase: this.phase,
      loopCount: this.loopCount,
      stars: this.stars,
      crowns: this.crowns,
      combo: this.combo,
      tiles: this.tiles,
      laneFlashes: this.laneFlashes,
      laneHeld: this.laneHeld,
      wrongTap,
      missedTileId,
      rollbackOffsetPx,
      shakeOffsetX,
      shakeOffsetY,
    };
  }

  private getTileUnitHeight(): number {
    // Keep visual tile proportions crisp whether the song uses 0.5-beat or 1.0-beat grid slots
    return this.tempoModel.gridUnit < 0.75 ? this.height / 5.2 : this.height / 4.25;
  }

  private getHitLineY(): number {
    return this.height * 0.78;
  }

  private getTileBoundsY(tile: ActiveTile): { topY: number; bottomY: number } {
    const tileUnitHeight = this.getTileUnitHeight();
    const bottomY = this.getHitLineY() + (this.currentBeat - tile.beat) * tileUnitHeight;
    const topY = bottomY - tile.durationBeats * tileUnitHeight;
    return { topY, bottomY };
  }

  private clientToCanvas(clientX: number, clientY: number): { x: number; y: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = ((clientX - rect.left) / rect.width) * this.width;
    const y = ((clientY - rect.top) / rect.height) * this.height;
    return { x, y };
  }

  private xToLane(x: number): LaneIndex {
    const laneWidth = this.width / 4;
    const raw = Math.floor(x / laneWidth);
    return clamp(raw, 0, 3) as LaneIndex;
  }

  private assignRandomLanesForGroup(
    groupSpecs: readonly ChartTileSpec[],
    worldBeat: number
  ): LaneIndex[] {
    return this.laneAllocator.assignForGroup(groupSpecs, worldBeat);
  }

  private spawnUpcomingTiles(): void {
    if (this.sortedSpecs.length === 0) return;

    const horizonBeat = this.currentBeat + LOOKAHEAD_BEATS;
    let safety = 0;

    while (safety < 256) {
      safety++;
      const firstSpec = this.sortedSpecs[this.spawnSpecIndex];
      const groupLoopIndex = this.spawnLoopIndex;
      const groupBeat = firstSpec.beat;
      const worldBeat = groupLoopIndex * this.totalBeats + groupBeat;

      if (worldBeat > horizonBeat) {
        break;
      }

      // Collect all simultaneous specs sharing this exact onset beat (e.g. double tiles)
      const groupSpecs: ChartTileSpec[] = [];
      const groupSpecIndices: number[] = [];

      while (
        this.spawnSpecIndex < this.sortedSpecs.length &&
        Math.abs(this.sortedSpecs[this.spawnSpecIndex].beat - groupBeat) <= GROUP_BEAT_EPSILON
      ) {
        groupSpecs.push(this.sortedSpecs[this.spawnSpecIndex]);
        groupSpecIndices.push(this.spawnSpecIndex);
        this.spawnSpecIndex++;
      }

      if (this.spawnSpecIndex >= this.sortedSpecs.length) {
        this.spawnSpecIndex = 0;
        this.spawnLoopIndex++;
      }

      const assignedLanes = this.assignRandomLanesForGroup(groupSpecs, worldBeat);
      const isStartTile =
        groupLoopIndex === 0 && Math.abs(groupBeat - this.initialBeat) < GROUP_BEAT_EPSILON;

      for (let i = 0; i < groupSpecs.length; i++) {
        const spec = groupSpecs[i];
        this.tiles.push({
          id: this.nextTileId++,
          specIndex: groupSpecIndices[i],
          loopIndex: groupLoopIndex,
          beat: worldBeat,
          durationBeats: Math.max(0.5, spec.durationBeats),
          lane: assignedLanes[i],
          type: spec.type,
          notes: spec.notes,
          isStartTile,
          state: 'active',
          holdProgress: 0,
          holdTicksAwarded: 0,
          stateChangedAt: 0,
        });
      }
    }
  }

  private pruneOffscreenTiles(): void {
    const tileUnitHeight = this.getTileUnitHeight();
    const pruneThreshold = this.height + tileUnitHeight * 1.25;

    let writeIdx = 0;
    for (let i = 0; i < this.tiles.length; i++) {
      const tile = this.tiles[i];
      const { topY } = this.getTileBoundsY(tile);
      const shouldPrune = tile.state === 'hit' && topY > pruneThreshold;
      if (!shouldPrune) {
        this.tiles[writeIdx++] = tile;
      }
    }
    this.tiles.length = writeIdx;
  }

  private tryStartFromLane(
    lane: LaneIndex,
    tapY: number,
    pointerId: number | string,
    now: number,
    isKeyboard: boolean
  ): void {
    const tileUnitHeight = this.getTileUnitHeight();
    const startTile = this.tiles.find(
      (t) => t.isStartTile && t.state === 'active' && t.lane === lane
    );
    if (!startTile) return;

    if (!isKeyboard) {
      const { topY, bottomY } = this.getTileBoundsY(startTile);
      if (tapY < topY - tileUnitHeight * 0.9 || tapY > bottomY + tileUnitHeight * 0.9) {
        return;
      }
    }

    void pianoEngine.unlock().catch(() => undefined);

    if (
      this.audioMode === 'original' &&
      (this.usingOriginalAudio || originalAudioEngine.isReadyForSong(this.songId))
    ) {
      this.usingOriginalAudio = true;
      // Lock Pass 1 of Original Audio to exact 1.00x studio pitch (no WSOLA stretch warble!)
      this.speedMultiplier = 1.0;
      this.currentGridBps = this.tempoModel.naturalGridBps;
      this.currentEffectiveNotesPerSec = this.tempoModel.naturalNotesPerSec;
      // Seek just before the detected attack to preserve the first transient.
      const startOffsetSec =
        this.chartBeatsPerSec && this.chartBeatsPerSec > 0
          ? Math.max(0, this.initialBeat / this.chartBeatsPerSec - 0.035)
          : 0;
      originalAudioEngine.startPlayback(1.0, startOffsetSec);
    }

    this.phase = 'playing';
    this.lastFrameTime = now;
    this.peakTilesPerSecond = Math.max(this.peakTilesPerSecond, this.getLiveTilesPerSecond());
    this.laneFlashes[lane] = now;
    this.hitTile(startTile, pointerId, now, tapY);
    this.emitHud(true, now);
  }

  private processLaneTap(
    lane: LaneIndex,
    tapY: number,
    pointerId: number | string,
    now: number,
    isKeyboard: boolean
  ): void {
    const tileUnitHeight = this.getTileUnitHeight();

    // 1. Strict sequential order (不允许跨着点): find the earliest active (unhit) tile beat
    let earliestBeat = Infinity;
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      if (t.state === 'active' && t.beat < earliestBeat) {
        earliestBeat = t.beat;
      }
    }

    // 2. Only active tiles at earliestBeat (within 0.02 beats for simultaneous double tiles) are eligible
    let matchedTile: ActiveTile | null = null;
    if (earliestBeat !== Infinity) {
      const touchForgiveness = tileUnitHeight * 0.45;
      for (let i = 0; i < this.tiles.length; i++) {
        const tile = this.tiles[i];
        if (tile.state !== 'active' || tile.lane !== lane) continue;
        if (Math.abs(tile.beat - earliestBeat) > EARLIEST_BEAT_EPSILON) continue;

        const { topY, bottomY } = this.getTileBoundsY(tile);
        const isVisible = bottomY > 0 && topY < this.height;
        if (!isVisible) continue;

        if (isKeyboard) {
          matchedTile = tile;
          break;
        }

        if (tapY >= topY - touchForgiveness && tapY <= bottomY + touchForgiveness) {
          matchedTile = tile;
          break;
        }
      }
    }

    if (matchedTile) {
      this.laneFlashes[lane] = now;
      this.hitTile(matchedTile, pointerId, now, tapY);
      return;
    }

    // Prevent accidental touch-bounce right on a tile that was just hit (< 95ms)
    if (!isKeyboard && this.isRecentHitDebounce(lane, tapY, now, tileUnitHeight * 0.16)) {
      return;
    }

    // Wrong tap or illegal skip ahead over an earlier unhit tile!
    const wrongTopY = isKeyboard
      ? clamp(this.getHitLineY() - tileUnitHeight * 0.9, 0, Math.max(0, this.height - tileUnitHeight))
      : clamp(tapY - tileUnitHeight * 0.5, 0, Math.max(0, this.height - tileUnitHeight));

    this.beginFailSequence('wrong_tile', lane, wrongTopY, tileUnitHeight, null, now);
  }

  private isRecentHitDebounce(
    lane: LaneIndex,
    tapY: number,
    now: number,
    margin: number
  ): boolean {
    for (let i = 0; i < this.tiles.length; i++) {
      const tile = this.tiles[i];
      if (tile.lane !== lane) continue;
      if (tile.state !== 'hit' && tile.state !== 'holding') continue;
      if (now - tile.stateChangedAt > RECENT_HIT_DEBOUNCE_MS) continue;

      const { topY, bottomY } = this.getTileBoundsY(tile);
      if (tapY >= topY - margin && tapY <= bottomY + margin) {
        return true;
      }
    }
    return false;
  }

  private hitTile(
    tile: ActiveTile,
    pointerId: number | string,
    now: number,
    tapY: number
  ): void {
    const laneWidth = this.width / 4;
    const laneCenterX = (tile.lane + 0.5) * laneWidth;
    const { topY, bottomY } = this.getTileBoundsY(tile);
    const effectY = clamp(tapY, topY + 12, bottomY - 12);

    // Musical audio playback: pure uninterrupted original track when active,
    // otherwise live-tempo-synced concert-grand piano synthesis
    if (!(this.audioMode === 'original' && this.usingOriginalAudio)) {
      pianoEngine.playNotes(tile.notes, 1, this.currentGridBps);
    }

    // Scoring & combo (authentic Piano Tiles 2: +1 per tile, +1 per hold segment)
    this.score += 1;
    this.tilesHit += 1;
    if (tile.type === 'hold') {
      this.longTilesHit += 1;
    } else {
      this.shortTilesHit += 1;
    }
    this.combo += 1;
    if (this.combo > this.maxCombo) {
      this.maxCombo = this.combo;
    }

    // Rhythm accuracy tracking
    const beatDelta = Math.abs(this.currentBeat - tile.beat);
    const hitQuality = beatDelta <= 0.45 ? 100 : beatDelta <= 0.85 ? 92 : 82;
    this.accuracySum += hitQuality;
    this.accuracyCount += 1;

    tile.stateChangedAt = now;

    if (tile.type === 'hold') {
      tile.state = 'holding';
      tile.activePointerId = pointerId;
      const initialRatio = (this.currentBeat - tile.beat) / Math.max(0.25, tile.durationBeats);
      tile.holdProgress = clamp(initialRatio, 0.08, 0.35);
      tile.holdTicksAwarded = 0;
      this.updateLaneHeldFlags();

      this.renderer.spawnTileHitEffect(laneCenterX, bottomY - 24, now, {
        isStart: tile.isStartTile,
        isHoldStart: true,
      });
    } else {
      tile.state = 'hit';
      this.renderer.spawnTileHitEffect(laneCenterX, effectY, now, {
        isDouble: tile.type === 'double',
        isStart: tile.isStartTile,
      });

      if (tile.type === 'double') {
        this.renderer.spawnScorePopup(laneCenterX, effectY - 14, now, '+1', true);
      }
    }

    triggerTileHaptic();
    this.emitHud(true, now);
  }

  private updateActiveHolds(dtBeats: number, now: number): void {
    const laneWidth = this.width / 4;
    const emitAmbientSparkle = now - this.lastHoldSparkleAt >= HOLD_SPARKLE_INTERVAL_MS;
    let emittedAnySparkle = false;
    let scoreChanged = false;
    let holdsChanged = false;

    for (let i = 0; i < this.tiles.length; i++) {
      const tile = this.tiles[i];
      if (tile.state !== 'holding') continue;

      const safeDuration = Math.max(0.25, tile.durationBeats);
      const deltaProgress = dtBeats / safeDuration;
      const beatBasedProgress = (this.currentBeat - tile.beat) / safeDuration;
      tile.holdProgress = clamp(
        Math.max(tile.holdProgress + deltaProgress, beatBasedProgress),
        0,
        1
      );

      const { topY, bottomY } = this.getTileBoundsY(tile);
      const tileHeight = bottomY - topY;
      const fillTopY = bottomY - tileHeight * tile.holdProgress;
      const laneCenterX = (tile.lane + 0.5) * laneWidth;

      // Award +1 bonus per rhythmic hold segment
      const maxTicks = Math.max(1, Math.floor(tile.durationBeats / this.holdTickBeats));
      const earnedTicks = Math.min(
        maxTicks,
        Math.floor((tile.holdProgress * tile.durationBeats) / this.holdTickBeats)
      );

      if (earnedTicks > tile.holdTicksAwarded) {
        const gained = earnedTicks - tile.holdTicksAwarded;
        tile.holdTicksAwarded = earnedTicks;
        this.score += gained;
        scoreChanged = true;
        this.renderer.spawnHoldTickEffect(laneCenterX, fillTopY, now, gained);
      }

      if (emitAmbientSparkle) {
        this.renderer.spawnHoldAmbientSparkle(laneCenterX, fillTopY);
        emittedAnySparkle = true;
      }

      if (tile.holdProgress >= 1) {
        // Ensure full completion bonus ticks are credited
        if (tile.holdTicksAwarded < maxTicks) {
          const remaining = maxTicks - tile.holdTicksAwarded;
          tile.holdTicksAwarded = maxTicks;
          this.score += remaining;
          scoreChanged = true;
          this.renderer.spawnHoldTickEffect(laneCenterX, topY, now, remaining);
        }

        tile.holdProgress = 1;
        tile.state = 'hit';
        tile.activePointerId = undefined;
        tile.stateChangedAt = now;
        holdsChanged = true;

        this.renderer.spawnHoldCompleteEffect(laneCenterX, topY, now);
        triggerTileHaptic();
      }
    }

    if (emittedAnySparkle) {
      this.lastHoldSparkleAt = now;
    }
    if (holdsChanged) {
      this.updateLaneHeldFlags();
    }
    if (scoreChanged) {
      this.emitHud(true, now);
    }
  }

  private checkMissedTiles(now: number): void {
    const missBottomMargin = 4;

    for (let i = 0; i < this.tiles.length; i++) {
      const tile = this.tiles[i];
      if (tile.state !== 'active') continue;

      const { topY, bottomY } = this.getTileBoundsY(tile);
      if (topY > this.height + missBottomMargin) {
        tile.state = 'missed';
        tile.stateChangedAt = now;
        const tileHeight = bottomY - topY;
        this.beginFailSequence('missed_tile', tile.lane, topY, tileHeight, tile.id, now);
        return;
      }
    }
  }

  private updateProgression(now: number): void {
    if (this.mode === 'speed_test') {
      this.updateSpeedTestProgression(now);
    } else {
      this.updateNormalProgression(now);
    }

    if (this.usingOriginalAudio) {
      originalAudioEngine.setPlaybackRate(this.speedMultiplier);
    }
  }

  private updateNormalProgression(now: number): void {
    const elapsedBeats = Math.max(0, this.currentBeat - this.initialBeat);
    const u = elapsedBeats / this.totalBeats;
    const newLoopCount = Math.max(0, Math.floor(u));
    const loopFrac = clamp(u - newLoopCount, 0, 1);

    this.loopCount = newLoopCount;

    // Recorded scores share one tempo in both audio modes, including piano fallback.
    if (this.usingOriginalAudio || this.chartBeatsPerSec) {
      const targetMult =
        newLoopCount === 0
          ? 1.0
          : newLoopCount === 1
            ? 1.12
            : newLoopCount === 2
              ? 1.24
              : Math.min(2.0, 1.24 + (newLoopCount - 2) * 0.1);
      this.speedMultiplier = targetMult;
      this.currentGridBps = this.tempoModel.naturalGridBps * targetMult;
      this.currentEffectiveNotesPerSec = this.tempoModel.naturalNotesPerSec * targetMult;
    } else {
      const liveTempo = evaluateTempoAtProgress(this.tempoModel, u);
      this.speedMultiplier = liveTempo.multiplier;
      this.currentGridBps = liveTempo.gridBps;
      this.currentEffectiveNotesPerSec = liveTempo.effectiveNotesPerSec;
    }

    let milestoneTriggered = false;

    if (u < 1) {
      // 第 1 遍 (0 -> 3★): 1★@1/3, 2★@2/3, 3★@1.0
      this.tier = 'stars';
      this.tierProgress = loopFrac;

      if (this.stars < 1 && loopFrac >= 1 / 3) {
        this.stars = 1;
        milestoneTriggered = true;
        triggerMilestoneHaptic();
      } else if (this.stars < 2 && loopFrac >= 2 / 3) {
        this.stars = 2;
        milestoneTriggered = true;
        triggerMilestoneHaptic();
      }
    } else if (u < 2) {
      // 第 2 遍 (0 -> 2♛): 第一冠的点和第一星的点完全一致 (u = 1 + 1/3)，弹完第 2 遍拿第二冠!
      if (this.stars < 3) {
        this.stars = 3;
        milestoneTriggered = true;
        triggerMilestoneHaptic();
      }

      this.tier = 'crowns';
      if (loopFrac < 1 / 3) {
        // 0 -> 1♛ occupies [0 .. 1/3] of the top crown bar
        this.tierProgress = loopFrac;
      } else {
        // 1♛ -> 2♛ occupies [1/3 .. 2/3] of the top crown bar
        this.tierProgress = 1 / 3 + ((loopFrac - 1 / 3) / (2 / 3)) * (1 / 3);
        if (this.crowns < 1) {
          this.crowns = 1;
          milestoneTriggered = true;
          triggerMilestoneHaptic();
        }
      }
    } else if (u < 3) {
      // 第 3 遍 (2 -> 3♛): 整遍冲第三冠，进度条填充 [2/3 .. 1.0]
      if (this.stars < 3) {
        this.stars = 3;
      }
      if (this.crowns < 2) {
        this.crowns = 2;
        this.lastAnnouncedLoop = newLoopCount;
        milestoneTriggered = true;
        triggerMilestoneHaptic();
      }

      this.tier = 'crowns';
      this.tierProgress = 2 / 3 + loopFrac * (1 / 3);
    } else {
      // 第 4 遍起 (u >= 3): 达成三星三冠 -> 正式进入 ∞ 无尽模式!
      if (this.stars < 3) {
        this.stars = 3;
      }

      this.tier = 'endless';
      this.tierProgress = loopFrac;

      if (this.crowns < 3) {
        this.crowns = 3;
        this.lastAnnouncedLoop = newLoopCount;
        milestoneTriggered = true;
        triggerMilestoneHaptic();
      } else if (newLoopCount >= 4 && newLoopCount > this.lastAnnouncedLoop) {
        this.lastAnnouncedLoop = newLoopCount;
        milestoneTriggered = true;
        triggerMilestoneHaptic();
      }
    }

    if (milestoneTriggered) {
      this.emitHud(true, now);
    }
  }

  private updateSpeedTestProgression(now: number): void {
    const elapsedGridBeats = Math.max(0, this.currentBeat - this.initialBeat);
    const elapsedScoreBeats = elapsedGridBeats * this.tempoModel.gridUnit;
    const multiplier = Math.min(
      SPEED_TEST_MAX_MULTIPLIER,
      this.tempoModel.startMultiplier + elapsedScoreBeats * SPEED_TEST_MULTIPLIER_PER_SCORE_BEAT
    );

    const liveTps = this.tempoModel.naturalNotesPerSec * multiplier;
    this.speedMultiplier = multiplier;
    this.currentGridBps = this.tempoModel.naturalGridBps * multiplier;
    this.currentEffectiveNotesPerSec = liveTps;
    this.loopCount = Math.max(0, Math.floor(elapsedGridBeats / this.totalBeats));
    this.tier = 'endless';
    this.tierProgress = clamp((liveTps - 2.0) / 6.0, 0, 1);

    let milestoneTriggered = false;

    // Bonus crowns unlock cleanly at 5.0, 6.2, 7.5 块/秒
    const targetCrowns = liveTps >= 7.5 ? 3 : liveTps >= 6.2 ? 2 : liveTps >= 5.0 ? 1 : 0;
    const earnedNewCrown = targetCrowns > this.crowns;
    if (earnedNewCrown) {
      this.crowns = targetCrowns;
    }

    // Integer speed milestones: 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0 块/秒!
    const currentSpeedInt = Math.floor(liveTps);
    const crossedIntegerSpeed =
      currentSpeedInt > this.lastAnnouncedSpeedInt &&
      currentSpeedInt >= 4 &&
      currentSpeedInt <= 10;
    if (crossedIntegerSpeed) {
      this.lastAnnouncedSpeedInt = currentSpeedInt;
    }

    if (crossedIntegerSpeed || earnedNewCrown) {
      milestoneTriggered = true;
      triggerMilestoneHaptic();
    }

    if (milestoneTriggered) {
      this.emitHud(true, now);
    }
  }

  private beginFailSequence(
    reason: 'wrong_tile' | 'missed_tile',
    lane: LaneIndex,
    topY: number,
    height: number,
    missedTileId: number | null,
    now: number
  ): void {
    if (this.failState !== null) return;

    originalAudioEngine.stop();
    pianoEngine.stopNotes();
    this.releaseAllHolds(now);
    this.pressedKeys.clear();
    this.combo = 0;
    this.failReason = reason;

    // Count failure in accuracy
    this.accuracyCount += 1;

    pianoEngine.playErrorSound();
    triggerErrorHaptic();

    const tileUnitHeight = this.getTileUnitHeight();
    const targetRollbackPx =
      reason === 'missed_tile'
        ? Math.min(tileUnitHeight * 0.92, this.height * 0.24)
        : 0;

    this.failState = {
      reason,
      startedAt: now,
      durationMs: reason === 'wrong_tile' ? WRONG_FAIL_DURATION_MS : MISSED_FAIL_DURATION_MS,
      wrongTap:
        reason === 'wrong_tile'
          ? {
              lane,
              topY,
              height,
              createdAt: now,
            }
          : null,
      missedTileId,
      targetRollbackPx,
    };

    this.emitHud(true, now);
  }

  private releaseAllHolds(now: number): void {
    for (let i = 0; i < this.tiles.length; i++) {
      const tile = this.tiles[i];
      if (tile.state === 'holding') {
        tile.state = 'hit';
        tile.activePointerId = undefined;
        tile.stateChangedAt = now;
      }
    }
    this.laneHeld = [false, false, false, false];
  }

  private updateLaneHeldFlags(): void {
    const held: [boolean, boolean, boolean, boolean] = [false, false, false, false];
    for (let i = 0; i < this.tiles.length; i++) {
      const tile = this.tiles[i];
      if (tile.state === 'holding') {
        held[tile.lane] = true;
      }
    }
    this.laneHeld = held;
  }

  private emitHud(force: boolean, now: number): void {
    if (!force && now - this.lastHudEmitAt < HUD_THROTTLE_MS) {
      return;
    }
    this.lastHudEmitAt = now;
    this.callbacks.onHudUpdate(this.getHudSnapshot());
  }
}
