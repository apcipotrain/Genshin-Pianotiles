export type TileType = 'single' | 'hold' | 'double';

export type LaneIndex = 0 | 1 | 2 | 3;

export type GameMode = 'normal' | 'speed_test';

export type AudioMode = 'piano' | 'original';

export type PlaylistId = 'pure-music' | 'genshin';

export interface PlaylistDefinition {
  id: PlaylistId;
  name: string;
  subtitle: string;
  badge: string;
  description: string;
  sourceUrl: string;
  sourceLabel: string;
}

export interface PianoNoteSpec {
  /** Scientific pitch notation, e.g. "A5", "G#5", "F#3" */
  pitch: string;
  /** Velocity in [0, 1] */
  velocity?: number;
  /** Note sustain duration in seconds */
  duration?: number;
  /** Measured note length for recorded scores, following the live tempo. */
  durationBeats?: number;
  /** Static arpeggio roll offset in seconds */
  delay?: number;
  /** Tempo-locked rhythmic delay in musical beats (scaled live by current song speed) */
  delayBeats?: number;
}

/**
 * Raw musical event before rhythm segmentation & automatic 4-lane assignment.
 * Contains pure musical pitch, onset beat, duration, and accompaniment — NO hardcoded lane or tile type.
 */
export interface RawMusicEvent {
  /** Musical onset position in beats (0-based) */
  beat: number;
  /** Musical note duration in beats */
  durationBeats: number;
  /** Primary melody pitch in scientific notation, e.g. "A5" */
  melodyPitch: string;
  /** Optional secondary harmony pitch (eligible for automatic double-tile chord) */
  harmonyPitch?: string;
  /** Optional left-hand accompaniment notes sounded together */
  accompaniment?: PianoNoteSpec[];
  /** Musical dynamics velocity [0, 1] */
  velocity?: number;
  /** Marks a phrase cadence / sustained musical breath */
  phraseEnd?: boolean;
  /** Marks an expressive downbeat / climax accent */
  emphasis?: boolean;
  /** Section name (e.g. "Intro", "Theme A", "Climax") */
  section?: string;
}

export interface LaneProfile {
  lane: LaneIndex;
  /** Human-readable musical role assigned automatically */
  roleLabel: string;
  /** Pitch range covered by this lane, e.g. "F#4–B4" */
  pitchRange: string;
  /** Number of generated tiles assigned to this lane */
  tileCount: number;
  /** Ratio [0, 1] of total tiles */
  ratio: number;
}

export interface RhythmSegmentationReport {
  totalRawEvents: number;
  totalTiles: number;
  shortTileCount: number;
  longTileCount: number;
  doubleTileCount: number;
  phraseCount: number;
  /** Fundamental rhythmic grid unit in score beats (e.g. 0.5 for 16th-note runs, 1.0 for 8th-note flow) */
  gridUnit: number;
  /** Total span in original score beats before grid normalization */
  totalScoreBeats: number;
  /** Average musical note onsets per original score beat */
  notesPerScoreBeat: number;
  /** Average tile count per normalized grid unit */
  avgDensityPerBeat: number;
  /** 4-lane summary profiles */
  laneProfiles: LaneProfile[];
}

export interface ChartTileSpec {
  /** Position in beats from the start of the song (0-based) */
  beat: number;
  /** Visual & gameplay duration in beats (1.0 = standard short tile, >=1.6 = long hold tile) */
  durationBeats: number;
  /** Auto-assigned lane index 0..3 */
  lane: LaneIndex;
  /** Tile kind determined by rhythm segmentation algorithm */
  type: TileType;
  /** Musical notes played when this tile is hit */
  notes: PianoNoteSpec[];
  /** Optional phrase label */
  section?: string;
}

/**
 * Rhythm-derived tempo model computed purely from the song's musical BPM,
 * segmented gridUnit, and melodic note density — no hardcoded speed tables.
 */
export interface TempoModel {
  bpm: number;
  gridUnit: number;
  notesPerScoreBeat: number;
  /** Natural score-beats per second at 1.00x musical tempo */
  naturalScoreBps: number;
  /** Natural normalized grid-units per second at 1.00x musical tempo */
  naturalGridBps: number;
  /** Average actual tiles tapped per second at 1.00x musical tempo */
  naturalNotesPerSec: number;
  /** Starting proportional tempo multiplier at beat 0 (default 0.80x for smooth warm-up) */
  startMultiplier: number;
  /** Tempo multiplier upon completing 3 Stars (Pass 1) */
  threeStarMultiplier: number;
  /** Tempo multiplier upon completing 3 Crowns (Pass 4) */
  threeCrownMultiplier: number;
  /** Multiplier growth per endless loop after 3 Crowns */
  endlessMultiplierPerLoop: number;
  /** Upper safety multiplier ceiling in endless mode */
  maxMultiplier: number;
}

export interface SongDefinition {
  id: string;
  playlistId: PlaylistId;
  /** 1-based stage/level index within its playlist (1..15) */
  levelNumber?: number;
  /** Optional category or region tag (e.g. "蒙德 · 雪山", "古典名曲") */
  tag?: string;
  title: string;
  subtitle: string;
  artist: string;
  bpm: number;
  /** Reference musical beat rate (retained for compatibility) */
  baseBeatsPerSecond: number;
  /** Automatically derived rhythm-driven tempo model */
  tempoModel?: TempoModel;
  /** Built-in original audio track URL (e.g. "./audio/pure-music/1.twinkle-star.mp3") */
  audioUrl?: string;
  /** Exact trimmed duration of the original audio track in seconds */
  audioDurationSec?: number;
  /** Exact beat-to-second conversion rate for audio-extracted charts (beat = sec * chartBeatsPerSec) */
  chartBeatsPerSec?: number;
  /** Total beats in one full loop of the song */
  totalBeats: number;
  difficulty: 'easy' | 'medium' | 'hard';
  difficultyLabel: string;
  /** Preview highlight beat range (for quick preview playback in song select) */
  previewRange: { startBeat: number; endBeat: number };
  /** Accent gradient colors for song card & stage theme */
  themeColors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  /** Auto-generated ordered chart tiles for one full pass of the song */
  tiles: ChartTileSpec[];
  /** Auto-generated rhythm segmentation & 4-lane mapping metadata */
  rhythmReport: RhythmSegmentationReport;
  /** Optional reference info (e.g., Bilibili link) */
  sourceUrl?: string;
}

export type GamePhase = 'ready' | 'playing' | 'paused' | 'gameover';

export type StageTier = 'stars' | 'crowns' | 'endless';

export interface ActiveTile {
  id: number;
  specIndex: number;
  loopIndex: number;
  beat: number;
  durationBeats: number;
  lane: LaneIndex;
  type: TileType;
  notes: PianoNoteSpec[];
  /** Whether this is the very first "START / 开始" tile */
  isStartTile: boolean;
  /** Current state */
  state: 'active' | 'holding' | 'hit' | 'missed';
  /** Normalized progress [0, 1] for hold tiles */
  holdProgress: number;
  /** Total hold bonus ticks already awarded */
  holdTicksAwarded: number;
  /** Timestamp (ms) when hit or missed for fade/ripple animation */
  stateChangedAt: number;
  /** Pointer / keyboard ID currently holding this tile */
  activePointerId?: string | number;
}

export interface HudSnapshot {
  mode: GameMode;
  phase: GamePhase;
  score: number;
  combo: number;
  maxCombo: number;
  /** 0..3 stars earned */
  stars: number;
  /** 0..3 crowns earned (endless accelerated loops) */
  crowns: number;
  /** Normalized progress [0, 1] inside current tier (stars 0..1 or crowns 0..1, or speed tier progress) */
  tierProgress: number;
  /** Current tier displayed in the top progress bar */
  tier: StageTier;
  /** Current speed multiplier (1.0x initially, increases in crown loops / speed test) */
  speedMultiplier: number;
  /** Live speed in tiles per second (块/秒) */
  tilesPerSecond: number;
  /** Peak speed reached during this run in tiles per second (块/秒) */
  peakTilesPerSecond: number;
  /** Current endless loop count (0 = first pass, 1+ = endless speed-up) */
  loopCount: number;
  /** Accuracy percentage 0..100 */
  accuracy: number;
  /** Total tiles hit */
  tilesHit: number;
  /** Short tiles hit */
  shortTilesHit: number;
  /** Long hold tiles completed/engaged */
  longTilesHit: number;
  /** Active playback audio mode */
  audioMode?: AudioMode;
  /** Whether original audio resource is actively playing (vs fallback piano) */
  usingOriginalAudio?: boolean;
  /** Reason for gameover if phase === 'gameover' */
  failReason?: 'wrong_tile' | 'missed_tile';
}

export interface GameResult {
  songId: string;
  mode: GameMode;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  stars: number;
  crowns: number;
  maxCombo: number;
  accuracy: number;
  tilesHit: number;
  shortTilesHit: number;
  longTilesHit: number;
  maxSpeed: number;
  peakTilesPerSecond: number;
  bestTilesPerSecond: number;
  speedRank: string;
  failReason?: 'wrong_tile' | 'missed_tile';
}

export interface SongRecord {
  bestScore: number;
  stars: number; // 0..3
  crowns: number; // 0..3
  bestCombo: number;
  bestTilesPerSecond: number;
  playCount: number;
  lastPlayedAt: number;
}

export interface SpeedTestRecord {
  bestTilesPerSecond: number;
  bestScore: number;
  bestCombo: number;
  playCount: number;
  lastPlayedAt: number;
}

export type KeyBindings = [string, string, string, string];
