import type { PianoNoteSpec, TileType } from '../types/game';
import { midiToPitch, type RhythmSegmentationResult, type SegmentedRhythmEvent } from './rhythmSegmenter';

// Keep the generated score compact. The first voice carries the lead.
type RecordedNote = [midi: number, velocityPercent: number, durationMs: number];
export type RecordedAttack = [timeMs: number, lead: RecordedNote, ...otherVoices: RecordedNote[]];

function strength([, lead, ...other]: RecordedAttack): number {
  const [midi, velocity] = lead;
  return (velocity / 100) ** 2 + Math.min(other.length, 2) * 0.11 + (midi >= 60 ? 0.12 : 0);
}

/**
 * Maximum-weight set of playable attacks. A weak pickup must not automatically
 * displace a nearby accented melody note. Always retain the first attack and
 * reserve space for the first tile of the next loop.
 */
function selectAnchors(attacks: RecordedAttack[], weights: number[], bps: number, endMs: number): number[] {
  const minGap = 1000 / bps;
  const start = attacks[0][0];
  const best = [0, weights[0]];
  const previous = [-1];
  const take = [true];
  let compatible = -1;
  let phraseStart = 0;

  for (let i = 1; i < attacks.length; i++) {
    const time = attacks[i][0];
    while (compatible + 1 < i && time - attacks[compatible + 1][0] >= minGap) compatible++;
    const include = best[compatible + 1] + weights[i];
    // After a rest, the first sound needs its own tap. Otherwise an accent
    // just after it can make that sound a delayed note on a distant tile.
    const fitsLoop = endMs + start - time >= minGap;
    take[i] = compatible >= phraseStart && fitsLoop && include > best[i];
    if (take[i] && time - attacks[i - 1][0] >= 1.6 * minGap) phraseStart = i;
    previous[i] = compatible;
    best.push(take[i] ? include : best[i]);
  }

  const result = [];
  for (let i = attacks.length - 1; i >= 0; ) {
    if (take[i]) {
      result.push(i);
      i = previous[i];
    } else {
      i--;
    }
  }
  return result.reverse();
}

/** Keep the recording's clock and all its voices independent of tile density. */
export function segmentRecording(
  attacks: RecordedAttack[],
  bps: number,
  durationSec: number
): RhythmSegmentationResult {
  if (!attacks.length || bps <= 0 || durationSec <= 0) {
    throw new Error('Invalid recorded score');
  }
  const weights = attacks.map(strength);
  const anchors = selectAnchors(attacks, weights, bps, durationSec * 1000);
  const ranked = anchors.map((i) => weights[i]).sort((a, b) => a - b);
  const accent = ranked[Math.floor(ranked.length * 0.93)];
  const total = durationSec * bps;
  const events: SegmentedRhythmEvent[] = [];
  let phraseCount = 1;

  for (let k = 0; k < anchors.length; k++) {
    const first = anchors[k];
    const next = anchors[k + 1] ?? attacks.length;
    const [time, lead, ...other] = attacks[first];
    const beat = time * bps / 1000;
    const nextBeat = next < attacks.length
      ? attacks[next][0] * bps / 1000
      : total + attacks[0][0] * bps / 1000;
    const ioi = nextBeat - beat;
    const notes: PianoNoteSpec[] = [];
    for (let j = first; j < next; j++) {
      const [onset, ...chord] = attacks[j];
      for (const [midi, velocity, length] of chord) {
        notes.push({
          pitch: midiToPitch(midi),
          velocity: velocity / 100,
          durationBeats: length * bps / 1000,
          delayBeats: (onset - time) * bps / 1000,
        });
      }
    }

    const phraseEnd = next === first + 1 && ioi >= 2;
    if (phraseEnd && next < attacks.length) phraseCount++;
    const sustain = lead[2] * bps / 1000;
    const hold = phraseEnd && sustain >= 1.6;
    const double = !hold && k >= 4 && events[k - 1].type !== 'double' &&
      other.length > 0 && weights[first] >= accent && ioi >= 1.1;
    const type: TileType = hold ? 'hold' : double ? 'double' : 'single';
    events.push({
      beat,
      rawBeat: beat,
      durationBeats: hold ? Math.min(ioi, 3.5, Math.max(2, sustain)) : 1,
      ioi,
      type,
      melodyPitch: notes[0].pitch,
      melodyMidi: lead[0],
      harmonyPitch: other.length ? notes[1].pitch : undefined,
      harmonyMidi: other[0]?.[0],
      notes,
      // Only the anchor chord is split. Every subsequent attack belongs
      // to one hand, so hitting both lanes cannot duplicate a fast run.
      doubleLeftNotes: double ? notes.slice(1, 1 + other.length) : undefined,
      doubleRightNotes: double ? [notes[0], ...notes.slice(1 + other.length)] : undefined,
      phraseEnd,
      emphasis: double,
    });
  }

  return {
    events,
    gridUnit: 1,
    totalScoreBeats: total,
    totalGridBeats: total,
    phraseCount,
    notesPerScoreBeat: events.length / total,
  };
}
