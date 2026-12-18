import type { PianoNoteSpec, SongDefinition } from '../types/game';

interface ActiveVoice {
  midi: number;
  startTime: number;
  isAccompaniment: boolean;
  stopAt: number;
  fadeOut: (now: number, releaseSec?: number) => void;
}

type AudioContextConstructor = typeof AudioContext;

const NOTE_OFFSETS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const PITCH_REGEX = /^([A-Ga-g])([#b]?)(-?\d+)$/;
const MAX_ACTIVE_VOICES = 28;
const REVERB_SECONDS = 1.45;
const REVERB_WET_MIX = 0.22;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as Window & { webkitAudioContext?: AudioContextConstructor };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

export class PianoEngine {
  private ctx: AudioContext | null = null;
  private masterInput: GainNode | null = null;
  private masterMuteGain: GainNode | null = null;
  private hammerBuffer: AudioBuffer | null = null;

  private bassWave: PeriodicWave | null = null;
  private midWave: PeriodicWave | null = null;
  private trebleWave: PeriodicWave | null = null;

  private readonly midiCache = new Map<string, number | null>();
  private readonly activeVoices = new Set<ActiveVoice>();
  private lastBassPitchClass: number | null = null;

  private muted = false;
  private unlocked = false;

  private previewSongId: string | null = null;
  private previewTimers: number[] = [];

  public async unlock(): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Ignore browser autoplay rejection before user gesture
      }
    }

    if (!this.unlocked && ctx.state === 'running') {
      this.unlocked = true;
      // Trigger a 1-sample silent buffer to firmly unlock iOS/Capacitor WebView audio
      try {
        const silentBuf = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // Safe to ignore
      }
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterMuteGain) {
      const now = this.ctx.currentTime;
      this.masterMuteGain.gain.cancelScheduledValues(now);
      this.masterMuteGain.gain.setTargetAtTime(muted ? 0 : 1, now, 0.015);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playNote(
    pitch: string,
    velocity = 0.78,
    duration = 1.6,
    delay = 0,
    isAccompaniment = false,
    measured = false
  ): void {
    if (this.muted) {
      return;
    }

    const midi = this.pitchToMidi(pitch);
    if (midi === null) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterInput) {
      return;
    }

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const clampedVel = Math.max(0.08, Math.min(1, velocity));
    // Exact 12-TET concert pitch (A4 = 440.00 Hz)
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const now = ctx.currentTime;
    const startTime = now + Math.max(0, delay);

    // Re-strike damping: softly damp any already-ringing voice of the exact same MIDI pitch
    // to prevent comb-filtering / phase cancellation that warps perceived pitch!
    this.dampSamePitchVoices(midi, startTime);
    this.enforceVoiceLimit(now);

    // Register-dependent piano acoustic characteristics
    // Lower strings decay moderately without bleeding across chords; treble sings cleanly
    const registerNorm = Math.max(0, Math.min(1, (midi - 36) / 60));
    const registerDecayScale = 1.18 - registerNorm * 0.42;
    const maxAllowedSustain = isAccompaniment ? 2.1 : 3.2;
    const baseSustain = measured
      ? Math.max(0.05, duration)
      : Math.max(0.48, Math.min(maxAllowedSustain, duration * registerDecayScale));
    const releaseTime = measured
      ? Math.min(0.26, baseSustain * 0.4 + 0.08)
      : 0.16 + (1 - registerNorm) * 0.09;
    const endTime = startTime + baseSustain + releaseTime;

    // Select register-appropriate harmonic wave
    const wave =
      midi < 52
        ? this.bassWave
        : midi < 72
          ? this.midWave
          : this.trebleWave;

    // Voice output stage (ADSR gain + subtle pianist stereo field)
    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(0.72, startTime);

    // Velocity-sensitive warm brightness envelope (bright strike -> mellow sustain)
    const brightFactor = 2.8 + clampedVel * 5.0 - registerNorm * 0.9;
    const startCutoff = Math.max(900, Math.min(11500, freq * brightFactor));
    const sustainCutoff = Math.max(580, Math.min(4200, freq * (1.45 + clampedVel * 1.25)));
    const filterDecayTime = 0.24 + (1 - registerNorm) * 0.36;

    filter.frequency.setValueAtTime(startCutoff, startTime);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(200, sustainCutoff),
      startTime + filterDecayTime
    );

    // Optional StereoPannerNode (bass slightly left, treble slightly right)
    let voiceOutput: AudioNode = voiceGain;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      const pan = Math.max(-0.28, Math.min(0.28, (registerNorm - 0.5) * 0.54));
      panner.pan.setValueAtTime(pan, startTime);
      voiceGain.connect(panner);
      voiceOutput = panner;
    }
    // Damp independently of the attack envelope. A scheduled re-strike
    // must not sample gain.value while the first note is still silent.
    const damper = ctx.createGain();
    voiceOutput.connect(damper);
    damper.connect(this.masterInput);
    filter.connect(voiceGain);

    // Ultra-pure concert-tuned symmetric unison pair (±0.35 cents max -> zero sour beating!)
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    if (wave) {
      oscA.setPeriodicWave(wave);
      oscB.setPeriodicWave(wave);
    } else {
      oscA.type = 'triangle';
      oscB.type = 'sine';
    }

    const detuneCents = 0.25 + registerNorm * 0.15;
    oscA.frequency.setValueAtTime(freq, startTime);
    oscA.detune.setValueAtTime(-detuneCents, startTime);
    oscB.frequency.setValueAtTime(freq, startTime);
    oscB.detune.setValueAtTime(detuneCents, startTime);

    const oscAGain = ctx.createGain();
    const oscBGain = ctx.createGain();
    oscAGain.gain.setValueAtTime(0.5, startTime);
    oscBGain.gain.setValueAtTime(0.5, startTime);

    oscA.connect(oscAGain);
    oscB.connect(oscBGain);
    oscAGain.connect(filter);
    oscBGain.connect(filter);

    // Exact pure harmonic octave reinforcement (2.0000x — zero sharp inharmonic pitch pull)
    const shimmerOsc = ctx.createOscillator();
    shimmerOsc.type = 'sine';
    const shimmerRatio = midi < 48 ? 2.0 : 2.0;
    shimmerOsc.frequency.setValueAtTime(Math.min(11000, freq * shimmerRatio), startTime);

    const shimmerGain = ctx.createGain();
    const shimmerLevel = (0.085 + clampedVel * 0.055) * (1 - registerNorm * 0.45);
    shimmerGain.gain.setValueAtTime(0.0001, startTime);
    shimmerGain.gain.linearRampToValueAtTime(shimmerLevel, startTime + 0.006);
    shimmerGain.gain.exponentialRampToValueAtTime(
      0.0001,
      startTime + Math.min(baseSustain * 0.52, 0.72)
    );

    shimmerOsc.connect(shimmerGain);
    shimmerGain.connect(filter);

    // Felt hammer strike transient (crisp tactile onset without harsh clicks)
    if (this.hammerBuffer) {
      const hammerSrc = ctx.createBufferSource();
      hammerSrc.buffer = this.hammerBuffer;

      const hammerFilter = ctx.createBiquadFilter();
      hammerFilter.type = 'bandpass';
      hammerFilter.frequency.setValueAtTime(
        Math.max(650, Math.min(4600, freq * 2.8)),
        startTime
      );
      hammerFilter.Q.setValueAtTime(1.4, startTime);

      const hammerGain = ctx.createGain();
      const strikeAmp = Math.pow(clampedVel, 1.35) * (0.11 + registerNorm * 0.05);
      hammerGain.gain.setValueAtTime(strikeAmp, startTime);
      hammerGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.024);

      hammerSrc.connect(hammerFilter);
      hammerFilter.connect(hammerGain);
      hammerGain.connect(voiceGain);
      hammerSrc.start(startTime);
      hammerSrc.stop(startTime + 0.032);
    }

    // Natural piano amplitude ADSR envelope
    // Balance loudness across pitch registers so melody sings cleanly above bass
    const registerGainComp = 0.88 + registerNorm * 0.24;
    const peakGain = Math.pow(clampedVel, 1.15) * 0.31 * registerGainComp;
    const attackTime = 0.0075 - clampedVel * 0.002;
    const initialDecayEnd = startTime + Math.min(
      baseSustain * 0.75,
      attackTime + 0.14 + (1 - registerNorm) * 0.14
    );
    const sustainLevel = Math.max(0.001, peakGain * (0.52 - registerNorm * 0.12));

    voiceGain.gain.linearRampToValueAtTime(peakGain, startTime + attackTime);
    voiceGain.gain.exponentialRampToValueAtTime(sustainLevel, initialDecayEnd);
    // For recorded gates the key is still down until note-off. Let the
    // string decay naturally, then release it when the gate actually ends.
    const gateLevel = measured
      ? sustainLevel * Math.exp(-(0.85 + registerNorm * 1.4) * (startTime + baseSustain - initialDecayEnd))
      : 0.0012;
    voiceGain.gain.exponentialRampToValueAtTime(gateLevel, startTime + baseSustain);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, endTime);

    oscA.start(startTime);
    oscB.start(startTime);
    shimmerOsc.start(startTime);

    const stopAt = endTime + 0.03;
    oscA.stop(stopAt);
    oscB.stop(stopAt);
    shimmerOsc.stop(stopAt);

    let cleanedUp = false;
    const cleanup = (): void => {
      if (cleanedUp) {
        return;
      }
      cleanedUp = true;
      this.activeVoices.delete(voiceRecord);
      try {
        voiceOutput.disconnect();
        damper.disconnect();
        voiceGain.disconnect();
        filter.disconnect();
      } catch {
        // Already disconnected
      }
    };

    const voiceRecord: ActiveVoice = {
      midi,
      startTime,
      isAccompaniment,
      stopAt,
      fadeOut: (fadeNow: number, releaseSec = 0.04) => {
        if (cleanedUp) {
          return;
        }
        try {
          const safeFadeStart = Math.max(ctx.currentTime, fadeNow);
          const quickStop = safeFadeStart + releaseSec + 0.015;
          if (quickStop >= voiceRecord.stopAt) return;
          voiceRecord.stopAt = quickStop;
          damper.gain.cancelScheduledValues(safeFadeStart);
          damper.gain.setValueAtTime(safeFadeStart < startTime ? 0.0001 : 1, safeFadeStart);
          damper.gain.exponentialRampToValueAtTime(0.0001, safeFadeStart + releaseSec);
          oscA.stop(quickStop);
          oscB.stop(quickStop);
          shimmerOsc.stop(quickStop);
        } catch {
          // Ignore if oscillator already stopped
        }
      },
    };

    this.activeVoices.add(voiceRecord);
    oscA.onended = cleanup;
  }

  public playNotes(notes: PianoNoteSpec[], volumeScale = 1, beatsPerSec = 2.5, offsetSec = 0): void {
    if (this.muted || notes.length === 0) {
      return;
    }

    const ctx = this.ensureContext();
    const now = ctx ? ctx.currentTime : 0;
    const safeBps = Math.max(0.5, beatsPerSec);

    const slices = new Map<number, PianoNoteSpec[]>();
    for (const note of notes) {
      const delay = offsetSec + (note.delay ?? 0) + (note.delayBeats ?? 0) / safeBps;
      const chord = slices.get(delay);
      if (chord) chord.push(note);
      else slices.set(delay, [note]);
    }

    for (const [delay, chord] of [...slices].sort(([a], [b]) => a - b)) {
      const midis = chord.map((note) => this.pitchToMidi(note.pitch) ?? Infinity);
      const lowest = Math.min(...midis);
      const highest = Math.max(...midis);
      if (chord.length > 1 && lowest < 58) {
        const bassPc = lowest % 12;
        if (this.lastBassPitchClass !== null && bassPc !== this.lastBassPitchClass) {
          this.dampAccompanimentVoices(now + delay, 0.11);
        }
        this.lastBassPitchClass = bassPc;
      }
      const scale = chord.length > 3 ? 0.86 : chord.length > 1 ? 0.93 : 1;
      for (const [index, note] of chord.entries()) {
        const { durationBeats } = note;
        const measured = durationBeats !== undefined;
        const duration = measured ? durationBeats / safeBps : note.duration ?? 1.65;
        const velocity = (note.velocity ?? 0.78) * volumeScale * scale;
        this.playNote(note.pitch, velocity, duration, delay, midis[index] < highest, measured);
      }
    }
  }

  public stopNotes(): void {
    const now = this.ctx?.currentTime ?? 0;
    for (const voice of this.activeVoices) voice.fadeOut(now, 0.025);
    this.activeVoices.clear();
    this.lastBassPitchClass = null;
  }

  public playErrorSound(): void {
    if (this.muted) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterMuteGain) {
      return;
    }

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    // Iconic Piano Tiles 2 low dissonant piano slam (F2 + F#2 + B2 cluster)
    const freqs = [87.31, 92.5, 123.47, 174.61];

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(0.38, now + 0.008);
    bus.gain.exponentialRampToValueAtTime(0.16, now + 0.09);
    bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.34);
    filter.Q.setValueAtTime(1.8, now);

    filter.connect(bus);
    bus.connect(this.masterMuteGain);

    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freqs[i], now);
      // Slight downward pitch droop for muted slam feel
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.94, now + 0.34);

      const g = ctx.createGain();
      g.gain.setValueAtTime(i < 2 ? 0.36 : 0.22, now);
      osc.connect(g);
      g.connect(filter);

      osc.start(now);
      osc.stop(now + 0.41);
      if (i === 0) {
        osc.onended = () => {
          try {
            filter.disconnect();
            bus.disconnect();
          } catch {
            // Safe to ignore
          }
        };
      }
    }
  }

  public playMilestoneSound(isCrown: boolean): void {
    if (this.muted) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterInput) {
      return;
    }

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    // Sparkling ascending A-major chime (matches River Flows In You tonality!)
    const pitches = isCrown
      ? ['A5', 'C#6', 'E6', 'G#6', 'A6', 'C#7']
      : ['A5', 'C#6', 'E6', 'A6'];
    const step = isCrown ? 0.055 : 0.068;

    for (let i = 0; i < pitches.length; i++) {
      const midi = this.pitchToMidi(pitches[i]);
      if (midi === null) {
        continue;
      }
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      const t = now + i * step;
      const isLast = i === pitches.length - 1;
      const dur = isLast ? (isCrown ? 1.1 : 0.85) : 0.55;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 2, t);

      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      const amp = isCrown ? 0.16 : 0.14;

      g1.gain.setValueAtTime(0.0001, t);
      g1.gain.linearRampToValueAtTime(amp, t + 0.006);
      g1.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.linearRampToValueAtTime(amp * 0.28, t + 0.005);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.45);

      osc1.connect(g1);
      osc2.connect(g2);
      g1.connect(this.masterInput);
      g2.connect(this.masterInput);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + dur + 0.04);
      osc2.stop(t + dur + 0.04);

      osc1.onended = () => {
        try {
          g1.disconnect();
          g2.disconnect();
        } catch {
          // Safe to ignore
        }
      };
    }
  }

  public playUiClick(): void {
    if (this.muted) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterMuteGain) {
      return;
    }

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.036);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    osc.connect(gain);
    gain.connect(this.masterMuteGain);

    osc.start(now);
    osc.stop(now + 0.05);
    osc.onended = () => {
      try {
        gain.disconnect();
      } catch {
        // Safe to ignore
      }
    };
  }

  public startPreview(song: SongDefinition, onEnd?: () => void): void {
    this.stopPreview();
    void this.unlock();

    const { startBeat, endBeat } = song.previewRange;
    const previewTiles = song.tiles.filter(
      (tile) => tile.beat >= startBeat && tile.beat <= endBeat
    );

    if (previewTiles.length === 0) {
      onEnd?.();
      return;
    }

    this.previewSongId = song.id;
    const bps = Math.max(0.5, song.tempoModel?.naturalGridBps ?? song.baseBeatsPerSecond);

    const groups = new Map<number, PianoNoteSpec[]>();
    for (const tile of previewTiles) {
      const notes = groups.get(tile.beat) ?? [];
      notes.push(...tile.notes.filter(n => tile.beat + (n.delayBeats ?? 0) <= endBeat));
      groups.set(tile.beat, notes);
    }

    // Queue a little ahead of each attack. Let the audio clock handle the
    // remaining time so timer jitter doesn't separate chords or move accents.
    const startTime = this.ctx?.currentTime ?? 0;
    for (const [beat, notes] of groups) {
      const targetSec = (beat - startBeat) / bps;
      const timerId = window.setTimeout(() => {
        if (this.previewSongId !== song.id) return;
        const lead = startTime + targetSec - (this.ctx?.currentTime ?? 0);
        this.playNotes(notes, 0.92, bps, Math.max(0, lead));
      }, Math.max(0, targetSec * 1000 - 80));

      this.previewTimers.push(timerId);
    }

    // Allow the final preview phrase to bloom cleanly before signalling end
    const lastTile = previewTiles[previewTiles.length - 1];
    const tailBeats = Math.max(1.5, lastTile.durationBeats);
    const finishDelayMs = song.chartBeatsPerSec
      ? (endBeat - startBeat) * 1000 / bps
      : (lastTile.beat - startBeat + tailBeats) * 1000 / bps + 450;

    const endTimerId = window.setTimeout(() => {
      if (this.previewSongId === song.id) {
        this.stopPreview();
        onEnd?.();
      }
    }, finishDelayMs);

    this.previewTimers.push(endTimerId);
  }

  public stopPreview(): void {
    if (this.previewSongId !== null) this.stopNotes();
    for (let i = 0; i < this.previewTimers.length; i++) {
      window.clearTimeout(this.previewTimers[i]);
    }
    this.previewTimers = [];
    this.previewSongId = null;
  }

  public isPreviewingSong(songId: string): boolean {
    return this.previewSongId === songId;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      return this.ctx;
    }

    const Ctor = getAudioContextConstructor();
    if (!Ctor) {
      return null;
    }

    const ctx = new Ctor();
    this.ctx = ctx;

    // Build warm acoustic piano master bus:
    // masterInput -> [dryGain + (preDelay -> reverbFilter -> convolver -> wetGain)] -> compressor -> masterMuteGain -> destination
    const masterInput = ctx.createGain();
    masterInput.gain.setValueAtTime(0.92, ctx.currentTime);

    const dryGain = ctx.createGain();
    dryGain.gain.setValueAtTime(1 - REVERB_WET_MIX * 0.65, ctx.currentTime);

    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(REVERB_WET_MIX, ctx.currentTime);

    const preDelay = ctx.createDelay(0.1);
    preDelay.delayTime.setValueAtTime(0.016, ctx.currentTime);

    const reverbTone = ctx.createBiquadFilter();
    reverbTone.type = 'lowpass';
    reverbTone.frequency.setValueAtTime(3200, ctx.currentTime);

    const convolver = ctx.createConvolver();
    convolver.buffer = this.createHallImpulseResponse(ctx, REVERB_SECONDS);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-13, ctx.currentTime);
    compressor.knee.setValueAtTime(18, ctx.currentTime);
    compressor.ratio.setValueAtTime(3.8, ctx.currentTime);
    compressor.attack.setValueAtTime(0.005, ctx.currentTime);
    compressor.release.setValueAtTime(0.16, ctx.currentTime);

    const masterMuteGain = ctx.createGain();
    masterMuteGain.gain.setValueAtTime(this.muted ? 0 : 1, ctx.currentTime);

    masterInput.connect(dryGain);
    dryGain.connect(compressor);

    masterInput.connect(preDelay);
    preDelay.connect(reverbTone);
    reverbTone.connect(convolver);
    convolver.connect(wetGain);
    wetGain.connect(compressor);

    compressor.connect(masterMuteGain);
    masterMuteGain.connect(ctx.destination);

    this.masterInput = masterInput;
    this.masterMuteGain = masterMuteGain;

    // Pre-build pure concert-grand harmonic PeriodicWaves (clean fundamental-dominant spectrum)
    this.bassWave = this.createPianoWave(ctx, [0, 1.0, 0.48, 0.26, 0.14, 0.075, 0.035]);
    this.midWave = this.createPianoWave(ctx, [0, 1.0, 0.36, 0.16, 0.07, 0.028]);
    this.trebleWave = this.createPianoWave(ctx, [0, 1.0, 0.22, 0.075, 0.02]);
    this.hammerBuffer = this.createHammerNoiseBuffer(ctx);

    return ctx;
  }

  private createPianoWave(ctx: AudioContext, harmonics: number[]): PeriodicWave {
    const real = new Float32Array(harmonics.length);
    const imag = new Float32Array(harmonics.length);
    for (let i = 1; i < harmonics.length; i++) {
      imag[i] = harmonics[i];
      real[i] = 0;
    }
    return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  private createHammerNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.045));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const white = Math.random() * 2 - 1;
      // Gentle one-pole smoothing for warm felt-hammer texture
      lp = lp * 0.55 + white * 0.45;
      const env = Math.pow(1 - t, 3.2);
      data[i] = lp * env;
    }
    return buffer;
  }

  private createHallImpulseResponse(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, sampleRate);

    // Subtle stereo early reflections for intimate concert-hall realism
    const earlyL = [0.013, 0.022, 0.034, 0.049];
    const earlyR = [0.016, 0.027, 0.039, 0.054];

    for (let ch = 0; ch < 2; ch++) {
      const channel = buffer.getChannelData(ch);
      const reflections = ch === 0 ? earlyL : earlyR;
      let lp = 0;

      for (let i = 0; i < length; i++) {
        const progress = i / length;
        const decay = Math.pow(1 - progress, 2.75) * Math.exp(-progress * 3.1);
        const white = Math.random() * 2 - 1;
        // Progressive high-frequency damping as hall tail decays
        const dampCoeff = 0.38 + progress * 0.48;
        lp = lp * dampCoeff + white * (1 - dampCoeff);
        channel[i] = lp * decay * 0.72;
      }

      for (let r = 0; r < reflections.length; r++) {
        const idx = Math.floor(reflections[r] * sampleRate);
        if (idx < length) {
          channel[idx] += (0.32 / (r + 1)) * (r % 2 === 0 ? 1 : -0.85);
        }
      }
    }

    return buffer;
  }

  private dampSamePitchVoices(midi: number, now: number): void {
    for (const voice of this.activeVoices) {
      if (voice.midi === midi && voice.startTime <= now) {
        voice.fadeOut(now, 0.045);
      }
    }
  }

  private dampAccompanimentVoices(now: number, releaseSec: number): void {
    for (const voice of this.activeVoices) {
      if (voice.isAccompaniment && voice.midi < 64 && voice.startTime < now) {
        voice.fadeOut(now, releaseSec);
      }
    }
  }

  private enforceVoiceLimit(now: number): void {
    // Prune already-finished voices first
    for (const voice of this.activeVoices) {
      if (voice.stopAt <= now) {
        this.activeVoices.delete(voice);
      }
    }

    if (this.activeVoices.size < MAX_ACTIVE_VOICES) {
      return;
    }

    // Steal oldest active voice gracefully
    const oldest = this.activeVoices.values().next().value;
    if (oldest) {
      oldest.fadeOut(now);
      this.activeVoices.delete(oldest);
    }
  }

  private pitchToMidi(pitch: string): number | null {
    const cached = this.midiCache.get(pitch);
    if (cached !== undefined) {
      return cached;
    }

    const match = PITCH_REGEX.exec(pitch.trim());
    if (!match) {
      this.midiCache.set(pitch, null);
      return null;
    }

    const letter = match[1].toUpperCase();
    const accidental = match[2];
    const octave = Number.parseInt(match[3], 10);
    const base = NOTE_OFFSETS[letter];

    if (base === undefined || Number.isNaN(octave)) {
      this.midiCache.set(pitch, null);
      return null;
    }

    const accOffset = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
    const midi = (octave + 1) * 12 + base + accOffset;
    this.midiCache.set(pitch, midi);
    return midi;
  }
}

export const pianoEngine = new PianoEngine();
