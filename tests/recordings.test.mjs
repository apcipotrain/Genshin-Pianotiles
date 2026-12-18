import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());
const { segmentRecording } = await vite.ssrLoadModule('/src/algorithms/recordingSegmenter.ts');
const { pitchToMidi } = await vite.ssrLoadModule('/src/algorithms/rhythmSegmenter.ts');
const { EXTRACTED_PURE_MUSIC_TRACKS: tracks } = await vite.ssrLoadModule('/src/songs/extractedPureMusicData.ts');
const { PURE_MUSIC_SONGS: songs } = await vite.ssrLoadModule('/src/songs/pureMusicPlaylist.ts');
const { PianoEngine } = await vite.ssrLoadModule('/src/audio/pianoEngine.ts');

test('prefer an accented chord over an earlier weak pickup without dropping its sound', () => {
  const { events } = segmentRecording([
    [0, [64, 70, 100]],
    [400, [65, 68, 100]],
    [800, [67, 71, 100]],
    [1200, [60, 85, 200]],
    [1580, [48, 38, 120]],
    [1700, [74, 96, 350], [55, 66, 220]],
    [1830, [72, 78, 110]],
    [2250, [69, 85, 250]],
  ], 3, 2.7);
  assert.deepEqual(events.map(e => e.melodyMidi), [64, 65, 67, 60, 74, 69]);
  assert.equal(events[4].type, 'double');
  assert.equal(events[3].notes[1].delayBeats, 1.14);
  assert.equal(events[4].doubleRightNotes[1].delayBeats, 0.39);
  assert.equal(events[4].doubleLeftNotes.length, 1);
});

test('a new phrase is never scheduled on a tile before a long rest', () => {
  const { events } = segmentRecording([
    [0, [60, 85, 200]],
    [4000, [48, 38, 120]],
    [4100, [74, 96, 350]],
  ], 3, 5);
  assert.deepEqual(events.map(e => e.beat), [0, 12]);
  assert.equal(events[1].notes[1].delayBeats, 0.3);
});

test('recorded durations and repeated notes follow the live tempo', () => {
  const piano = new PianoEngine();
  const scheduled = [];
  piano.playNote = (...args) => scheduled.push(args);
  piano.playNotes([
    { pitch: 'E5', durationBeats: 0.4 },
    { pitch: 'E5', durationBeats: 0.8, delayBeats: 0.6 },
    { pitch: 'A2', durationBeats: 1.2, delayBeats: 0.6 },
  ], 1, 4, 0.05);
  assert.deepEqual(scheduled.map(([pitch, , duration, delay, accompaniment]) =>
    [pitch, duration, delay, accompaniment]), [
    ['E5', 0.1, 0.05, false],
    ['E5', 0.2, 0.2, false],
    ['A2', 0.3, 0.2, true],
  ]);
});

test('recognizable opening phrases include the chromatic pickup and the low accompaniment', () => {
  const elise = tracks.find(t => t.id === 'fur-elise').events;
  assert.ok(elise[0][0] < 60);
  assert.deepEqual(elise.slice(0, 9).map(e => e[1][0]), [76, 75, 76, 75, 76, 71, 74, 72, 69]);
  const twinkle = tracks.find(t => t.id === 'twinkle-star').events;
  assert.deepEqual(twinkle.slice(0, 13).filter((_, i) => i % 2 === 0).map(e => e[1][0]),
    [60, 60, 67, 67, 69, 69, 67]);
  assert.equal(twinkle[0][2][0], 48);
});

test('every built-in recording has an MP3 source and level 15 has its own score', () => {
  for (const song of songs) {
    assert.match(song.audioUrl, /^\.\/audio\/pure-music\/[^/]+\.mp3$/);
    assert.ok(existsSync(new URL('../public/' + song.audioUrl, import.meta.url)), song.id);
  }
  const flower = tracks.find(t => t.id === 'flower-dance');
  const march = tracks.find(t => t.id === 'turkish-march');
  assert.notDeepEqual(march.events, flower.events);
});

for (const [index, song] of songs.entries()) {
  test(song.id + ' preserves each attack, pitch, gate and velocity exactly once across both hands', () => {
    const bps = song.chartBeatsPerSec;
    const source = tracks[index];
    assert.equal(song.id, source.id);
    assert.equal(song.totalBeats, source.audioDurationSec * bps);
    assert.equal(song.tempoModel.naturalGridBps, bps);
    assert.equal(song.rhythmReport.totalRawEvents, source.events.length);
    assert.ok(song.tiles.length > 0);
    const ms = beats => Math.round(beats * 1000 / bps);
    const expected = source.events.flatMap(([time, ...notes]) => notes.map(n => [time, ...n]));
    const actual = [];
    for (const [i, tile] of song.tiles.entries()) {
      assert.ok(tile.notes.length > 0);
      const next = song.tiles[i + 1];
      if (next?.beat === tile.beat) {
        assert.equal(tile.type, 'double');
        assert.notEqual(tile.lane, next.lane);
      } else {
        const limit = next?.beat ?? song.totalBeats + song.tiles[0].beat;
        assert.ok(tile.beat + tile.durationBeats <= limit + 1e-7);
      }
      for (const note of tile.notes) {
        const time = ms(tile.beat + note.delayBeats);
        assert.ok(time >= 0 && time < source.audioDurationSec * 1000);
        assert.ok(note.durationBeats > 0 && note.velocity > 0 && note.velocity <= 1);
        actual.push([time, pitchToMidi(note.pitch), Math.round(note.velocity * 100), ms(note.durationBeats)]);
      }
    }
    assert.deepEqual(actual.sort(), expected.sort());
  });
}
