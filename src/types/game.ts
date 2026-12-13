export type TileType = 'single' | 'hold' | 'double';

export type LaneIndex = 0 | 1 | 2 | 3;

export type GameMode = 'normal' | 'speed_test';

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
  /** Slight arpeggio roll offset in seconds */
  delay?: number;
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
  /** Average musical density in tiles per beat */
  avgDensityPerBeat: number;
  /** Auto-computed 4-lane pitch & role profiles */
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

export interface SpeedProfile {
  /** Initial gameplay falling speed in tiles/sec (typically 3.0 - 4.0) */
  initialBps: number;
  /** Target gameplay speed upon reaching 3 Stars in tiles/sec (typically 4.65 - 5.45) */
  threeStarBps: number;
  /** Target gameplay speed upon reaching 3 Crowns in tiles/sec (typically 6.0 - 7.2) */
  threeCrownBps: number;
  /** Continuous speed increment per endless loop after 3 Crowns (tiles/sec) */
  endlessGrowthPerLoop: number;
  /** Upper speed safety cap in endless mode (tiles/sec) */
  maxEndlessBps: number;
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
  /** Musical preview playback speed in beats per second */
  baseBeatsPerSecond: number;
  /** Per-song gameplay speed curve (Initial -> 3 Stars -> 3 Crowns -> Endless) */
  speedProfile?: SpeedProfile;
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
