import type { ChartTileSpec, LaneIndex, LaneProfile } from '../types/game';
import { midiToPitch, type SegmentedRhythmEvent } from './rhythmSegmenter';

/**
 * ============================================================================
 * 四轨随机化无碰撞分配算法 (Randomized Non-Repeating 4-Lane Allocation)
 * ============================================================================
 *
 * 为切分后的音块分配四条轨道（0..3），遵循钢琴块 2 经典手感准则：
 * 1. 相邻异轨原则：当前音块轨道必须与上一拍音块轨道不同 (`lane !== prevLane`)；
 * 2. 长块锁轨防重叠：任一轨道在 `laneBusyUntil[lane]` 释放前绝不分配新块；
 * 3. 双键自然配对：同拍双键和弦严格仅分配 1+3 轨 ([0, 2]) 或 2+4 轨 ([1, 3])，避开上一拍轨道并防重复组合；
 * 4. 循环首尾安全：确保最后一拍音块轨道不与下一轮首块轨道碰撞或连击。
 *
 * 提供两种运行形态：
 * - `allocateChartLanes`：使用确定性 Mulberry32 伪随机种子生成静态谱面；
 * - `DynamicLaneAllocator`：供 `GameEngine` 在每局开局与每轮循环中实时 `Math.random()` 随机化。
 */

const ALL_LANES: readonly LaneIndex[] = [0, 1, 2, 3];
/** Simultaneous double tiles are strictly restricted to 1+3 ([0, 2]) or 2+4 ([1, 3]) */
const ALL_DOUBLE_PAIRS: ReadonlyArray<readonly [LaneIndex, LaneIndex]> = [
  [0, 2],
  [1, 3],
];
const LANE_ROLE_LABELS: readonly [string, string, string, string] = [
  '轨道 1',
  '轨道 2',
  '轨道 3',
  '轨道 4',
];

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashEventsToSeed(events: SegmentedRhythmEvent[]): number {
  let hash = 2166136261 >>> 0;
  hash = Math.imul(hash ^ events.length, 16777619) >>> 0;
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    hash = Math.imul(hash ^ ev.melodyMidi, 16777619) >>> 0;
    hash = Math.imul(hash ^ Math.round(ev.beat * 10), 16777619) >>> 0;
    hash = Math.imul(hash ^ (ev.type === 'hold' ? 3 : ev.type === 'double' ? 2 : 1), 16777619) >>> 0;
  }
  return hash === 0 ? 0x9e3779b9 : hash;
}

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  const index = Math.floor(rng() * items.length);
  return items[Math.min(items.length - 1, Math.max(0, index))];
}

function isSamePair(
  a: readonly [LaneIndex, LaneIndex],
  b: readonly [LaneIndex, LaneIndex] | null
): boolean {
  return b !== null && a[0] === b[0] && a[1] === b[1];
}

/**
 * Static deterministic 4-lane randomizer used when generating a SongDefinition chart.
 */
export function allocateChartLanes(events: SegmentedRhythmEvent[]): {
  tiles: ChartTileSpec[];
  laneProfiles: LaneProfile[];
} {
  if (events.length === 0) {
    return {
      tiles: [],
      laneProfiles: ALL_LANES.map((lane) => ({
        lane,
        roleLabel: LANE_ROLE_LABELS[lane],
        pitchRange: '—',
        tileCount: 0,
        ratio: 0,
      })),
    };
  }

  const rng = createMulberry32(hashEventsToSeed(events));
  const laneBusyUntil: [number, number, number, number] = [-99, -99, -99, -99];
  const laneMinMidi: [number, number, number, number] = [Infinity, Infinity, Infinity, Infinity];
  const laneMaxMidi: [number, number, number, number] = [-Infinity, -Infinity, -Infinity, -Infinity];
  const laneTileCounts: [number, number, number, number] = [0, 0, 0, 0];

  const tiles: ChartTileSpec[] = [];
  let prevLanes: LaneIndex[] = [];
  let prevPrimaryLane: LaneIndex | null = null;
  let prevDoublePair: readonly [LaneIndex, LaneIndex] | null = null;
  let firstTileLanes: LaneIndex[] = [];

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const isLastEvent = i === events.length - 1;
    const freeLanes = ALL_LANES.filter((l) => ev.beat >= laneBusyUntil[l] - 1e-6);

    if (ev.type === 'double' && ev.doubleLeftNotes && ev.doubleRightNotes) {
      let validPairs = ALL_DOUBLE_PAIRS.filter(
        ([l1, l2]) => ev.beat >= laneBusyUntil[l1] - 1e-6 && ev.beat >= laneBusyUntil[l2] - 1e-6
      );
      if (validPairs.length === 0) {
        validPairs = [...ALL_DOUBLE_PAIRS];
      }

      let preferred = validPairs.filter(
        (pair) =>
          !isSamePair(pair, prevDoublePair) &&
          !prevLanes.includes(pair[0]) &&
          !prevLanes.includes(pair[1])
      );
      if (preferred.length === 0) {
        preferred = validPairs.filter((pair) => !isSamePair(pair, prevDoublePair));
      }
      if (preferred.length === 0) {
        preferred = validPairs;
      }

      if (isLastEvent && firstTileLanes.length > 0) {
        const wrapSafe = preferred.filter(
          (pair) => !firstTileLanes.includes(pair[0]) && !firstTileLanes.includes(pair[1])
        );
        if (wrapSafe.length > 0) preferred = wrapSafe;
      }

      const chosenPair = pickRandom(preferred, rng);
      const [leftLane, rightLane] = chosenPair;

      tiles.push(
        {
          beat: ev.beat,
          durationBeats: ev.durationBeats,
          lane: leftLane,
          type: 'double',
          notes: ev.doubleLeftNotes,
          section: ev.section,
        },
        {
          beat: ev.beat,
          durationBeats: ev.durationBeats,
          lane: rightLane,
          type: 'double',
          notes: ev.doubleRightNotes,
          section: ev.section,
        }
      );

      laneBusyUntil[leftLane] = ev.beat + ev.durationBeats;
      laneBusyUntil[rightLane] = ev.beat + ev.durationBeats;
      laneTileCounts[leftLane]++;
      laneTileCounts[rightLane]++;

      const hMidi = ev.harmonyMidi ?? ev.melodyMidi;
      laneMinMidi[leftLane] = Math.min(laneMinMidi[leftLane], hMidi);
      laneMaxMidi[leftLane] = Math.max(laneMaxMidi[leftLane], hMidi);
      laneMinMidi[rightLane] = Math.min(laneMinMidi[rightLane], ev.melodyMidi);
      laneMaxMidi[rightLane] = Math.max(laneMaxMidi[rightLane], ev.melodyMidi);

      prevLanes = [leftLane, rightLane];
      prevPrimaryLane = rightLane;
      prevDoublePair = chosenPair;
      if (i === 0) firstTileLanes = [leftLane, rightLane];
      continue;
    }

    const candidates = freeLanes.length > 0 ? freeLanes : [...ALL_LANES];
    let nonRepeating = candidates.filter((l) => !prevLanes.includes(l));
    if (nonRepeating.length === 0 && prevPrimaryLane !== null) {
      nonRepeating = candidates.filter((l) => l !== prevPrimaryLane);
    }
    let pool = nonRepeating.length > 0 ? nonRepeating : candidates;

    if (isLastEvent && firstTileLanes.length > 0) {
      const wrapSafe = pool.filter((l) => !firstTileLanes.includes(l));
      if (wrapSafe.length > 0) pool = wrapSafe;
    }

    const chosenLane = pickRandom(pool, rng);
    tiles.push({
      beat: ev.beat,
      durationBeats: ev.durationBeats,
      lane: chosenLane,
      type: ev.type,
      notes: ev.notes,
      section: ev.section,
    });

    laneBusyUntil[chosenLane] = ev.beat + ev.durationBeats;
    laneTileCounts[chosenLane]++;
    laneMinMidi[chosenLane] = Math.min(laneMinMidi[chosenLane], ev.melodyMidi);
    laneMaxMidi[chosenLane] = Math.max(laneMaxMidi[chosenLane], ev.melodyMidi);

    prevLanes = [chosenLane];
    prevPrimaryLane = chosenLane;
    if (i === 0) firstTileLanes = [chosenLane];
  }

  const totalTiles = Math.max(1, tiles.length);
  const laneProfiles: LaneProfile[] = ALL_LANES.map((lane) => {
    const count = laneTileCounts[lane];
    const hasPitch = Number.isFinite(laneMinMidi[lane]) && Number.isFinite(laneMaxMidi[lane]);
    const pitchRange = hasPitch
      ? laneMinMidi[lane] === laneMaxMidi[lane]
        ? midiToPitch(laneMinMidi[lane])
        : `${midiToPitch(laneMinMidi[lane])}–${midiToPitch(laneMaxMidi[lane])}`
      : '—';
    return {
      lane,
      roleLabel: LANE_ROLE_LABELS[lane],
      pitchRange,
      tileCount: count,
      ratio: Math.round((count / totalTiles) * 1000) / 1000,
    };
  });

  return { tiles, laneProfiles };
}

/**
 * Live runtime randomizer used by GameEngine so every playthrough and endless loop
 * receives fresh randomized non-repeating 4-lane placements via `Math.random()`.
 */
export class DynamicLaneAllocator {
  private lastAssignedLanes: LaneIndex[] = [];
  private lastDoublePair: readonly [LaneIndex, LaneIndex] | null = null;
  private laneBusyUntilBeat: [number, number, number, number] = [-999, -999, -999, -999];

  public reset(): void {
    this.lastAssignedLanes = [];
    this.lastDoublePair = null;
    this.laneBusyUntilBeat = [-999, -999, -999, -999];
  }

  public assignForGroup(
    groupSpecs: ReadonlyArray<Pick<ChartTileSpec, 'durationBeats' | 'type'>>,
    worldBeat: number
  ): LaneIndex[] {
    const count = Math.min(groupSpecs.length, 4);
    const freeLanes = ALL_LANES.filter((l) => worldBeat >= this.laneBusyUntilBeat[l] - 1e-4);
    const preferredLanes = freeLanes.filter((l) => !this.lastAssignedLanes.includes(l));

    const shuffle = <T,>(arr: T[]): T[] => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    };

    const chosen: LaneIndex[] = [];

    if (count === 1) {
      const pool =
        preferredLanes.length > 0
          ? preferredLanes
          : freeLanes.length > 0
            ? freeLanes
            : ALL_LANES.filter((l) => !this.lastAssignedLanes.includes(l));
      const finalPool = pool.length > 0 ? pool : [...ALL_LANES];
      chosen.push(finalPool[Math.floor(Math.random() * finalPool.length)]);
    } else if (count === 2) {
      // Strictly enforce 1+3 ([0, 2]) or 2+4 ([1, 3]) for simultaneous double tiles
      let validPairs = ALL_DOUBLE_PAIRS.filter(
        ([l1, l2]) =>
          worldBeat >= this.laneBusyUntilBeat[l1] - 1e-4 &&
          worldBeat >= this.laneBusyUntilBeat[l2] - 1e-4
      );
      if (validPairs.length === 0) {
        validPairs = [...ALL_DOUBLE_PAIRS];
      }

      let preferredPairs = validPairs.filter(
        (pair) =>
          !isSamePair(pair, this.lastDoublePair) &&
          !this.lastAssignedLanes.includes(pair[0]) &&
          !this.lastAssignedLanes.includes(pair[1])
      );
      if (preferredPairs.length === 0) {
        preferredPairs = validPairs.filter(
          (pair) =>
            !this.lastAssignedLanes.includes(pair[0]) &&
            !this.lastAssignedLanes.includes(pair[1])
        );
      }
      if (preferredPairs.length === 0) {
        preferredPairs = validPairs.filter((pair) => !isSamePair(pair, this.lastDoublePair));
      }
      const pairPool = preferredPairs.length > 0 ? preferredPairs : validPairs;
      const pickedPair = pairPool[Math.floor(Math.random() * pairPool.length)];
      chosen.push(pickedPair[0], pickedPair[1]);
      this.lastDoublePair = pickedPair;
    } else {
      const shuffledPreferred = shuffle(preferredLanes);
      for (let i = 0; i < shuffledPreferred.length && chosen.length < count; i++) {
        chosen.push(shuffledPreferred[i]);
      }

      if (chosen.length < count) {
        const remainingFree = shuffle(freeLanes.filter((l) => !chosen.includes(l)));
        for (let i = 0; i < remainingFree.length && chosen.length < count; i++) {
          chosen.push(remainingFree[i]);
        }
      }

      if (chosen.length < count) {
        const fallback = shuffle(ALL_LANES.filter((l) => !chosen.includes(l)));
        for (let i = 0; i < fallback.length && chosen.length < count; i++) {
          chosen.push(fallback[i]);
        }
      }

      chosen.sort((a, b) => a - b);
    }

    for (let i = 0; i < chosen.length; i++) {
      const lane = chosen[i];
      const spec = groupSpecs[i];
      const dur = Math.max(0.5, spec.durationBeats);
      this.laneBusyUntilBeat[lane] = worldBeat + dur;
    }

    this.lastAssignedLanes = [...chosen];
    return chosen;
  }
}
