import {
  deleteStoredAudioRecord,
  loadAllStoredAudioMeta,
  loadStoredAudioRecord,
  saveStoredAudioRecord,
  type StoredAudioRecord,
} from '../utils/audioStorage';

export interface OriginalTrackInfo {
  songId: string;
  source: 'file' | 'url' | 'static';
  label: string;
  updatedAt: number;
}

interface ResolvedAudioSource {
  src: string;
  objectUrl: string | null;
}

type PitchPreservingAudioElement = HTMLAudioElement & {
  preservesPitch?: boolean;
  webkitPreservesPitch?: boolean;
  mozPreservesPitch?: boolean;
};

const MIN_PLAYBACK_RATE = 0.55;
const MAX_PLAYBACK_RATE = 2.5;
const PREVIEW_DURATION_MS = 14_000;

function clampPlaybackRate(rate: number): number {
  if (!Number.isFinite(rate)) {
    return 1;
  }
  return Math.max(MIN_PLAYBACK_RATE, Math.min(MAX_PLAYBACK_RATE, rate));
}

function applyPitchPreservation(audio: HTMLAudioElement): void {
  const el = audio as PitchPreservingAudioElement;
  el.preservesPitch = true;
  el.webkitPreservesPitch = true;
  el.mozPreservesPitch = true;
}

function safeRevokeObjectUrl(url: string | null): void {
  if (!url) {
    return;
  }
  try {
    if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(url);
    }
  } catch {
    // Ignore revoke errors
  }
}

function deriveUrlLabel(rawUrl: string): string {
  try {
    const base = typeof window !== 'undefined' ? window.location.href : 'http://localhost/';
    const parsed = new URL(rawUrl, base);
    const segment = parsed.pathname.split('/').filter(Boolean).pop();
    if (segment) {
      return decodeURIComponent(segment);
    }
  } catch {
    // Fall back to raw URL snippet
  }
  return rawUrl.length > 48 ? `${rawUrl.slice(0, 45)}...` : rawUrl;
}

export class OriginalAudioEngine {
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  private boundTracks: Record<string, OriginalTrackInfo> = {};
  private staticTracks: Record<string, OriginalTrackInfo> = {};
  private readonly staticProbeCache = new Map<string, boolean>();
  private readonly memoryBlobs = new Map<string, Blob>();
  private readonly memoryUrls = new Map<string, string>();

  private muted = false;

  private playbackAudio: HTMLAudioElement | null = null;
  private playbackObjectUrl: string | null = null;
  private preparedSongId: string | null = null;
  private playbackRate = 1;
  private prepareToken = 0;

  private previewAudio: HTMLAudioElement | null = null;
  private previewObjectUrl: string | null = null;
  private previewSongId: string | null = null;
  private previewTimerId: number | null = null;
  private previewOnEnd: (() => void) | null = null;
  private previewToken = 0;

  public async init(): Promise<void> {
    if (this.initialized) {
      return;
    }
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      const storedMeta = await loadAllStoredAudioMeta();
      for (const [songId, meta] of Object.entries(storedMeta)) {
        if (!this.boundTracks[songId]) {
          this.boundTracks[songId] = {
            songId: meta.songId,
            source: meta.source,
            label: meta.label,
            updatedAt: meta.updatedAt,
          };
        }
        if (meta.source === 'url' && meta.url && !this.memoryUrls.has(songId)) {
          this.memoryUrls.set(songId, meta.url);
        }
      }
      this.initialized = true;
    })();

    return this.initPromise;
  }

  public getBoundTrackInfo(songId: string): OriginalTrackInfo | null {
    const userTrack = this.boundTracks[songId];
    if (userTrack) {
      return { ...userTrack };
    }
    const staticTrack = this.staticTracks[songId];
    if (staticTrack) {
      return { ...staticTrack };
    }
    return null;
  }

  public listBoundTracks(): Record<string, OriginalTrackInfo> {
    const result: Record<string, OriginalTrackInfo> = {};
    for (const [id, info] of Object.entries(this.staticTracks)) {
      result[id] = { ...info };
    }
    for (const [id, info] of Object.entries(this.boundTracks)) {
      result[id] = { ...info };
    }
    return result;
  }

  public async bindAudioFile(songId: string, file: File): Promise<OriginalTrackInfo> {
    if (!this.initialized) {
      await this.init();
    }

    const updatedAt = Date.now();
    const label = file.name.trim() || `${songId}.audio`;
    const record: StoredAudioRecord = {
      songId,
      source: 'file',
      label,
      blob: file,
      updatedAt,
    };

    await saveStoredAudioRecord(record);

    this.memoryBlobs.set(songId, file);
    this.memoryUrls.delete(songId);

    const info: OriginalTrackInfo = {
      songId,
      source: 'file',
      label,
      updatedAt,
    };
    this.boundTracks[songId] = info;

    if (this.preparedSongId === songId) {
      this.releasePlaybackAudio();
    }
    if (this.previewSongId === songId) {
      this.stopPreview();
    }

    return { ...info };
  }

  public async bindAudioUrl(
    songId: string,
    url: string,
    label?: string
  ): Promise<OriginalTrackInfo> {
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      throw new Error('Audio URL cannot be empty');
    }

    if (!this.initialized) {
      await this.init();
    }

    const updatedAt = Date.now();
    const resolvedLabel = label?.trim() || deriveUrlLabel(trimmedUrl);
    const record: StoredAudioRecord = {
      songId,
      source: 'url',
      label: resolvedLabel,
      url: trimmedUrl,
      updatedAt,
    };

    await saveStoredAudioRecord(record);

    this.memoryBlobs.delete(songId);
    this.memoryUrls.set(songId, trimmedUrl);

    const info: OriginalTrackInfo = {
      songId,
      source: 'url',
      label: resolvedLabel,
      updatedAt,
    };
    this.boundTracks[songId] = info;

    if (this.preparedSongId === songId) {
      this.releasePlaybackAudio();
    }
    if (this.previewSongId === songId) {
      this.stopPreview();
    }

    return { ...info };
  }

  public async unbindTrack(songId: string): Promise<void> {
    if (!this.initialized) {
      await this.init();
    }

    await deleteStoredAudioRecord(songId);
    delete this.boundTracks[songId];
    this.memoryBlobs.delete(songId);
    this.memoryUrls.delete(songId);

    if (this.preparedSongId === songId) {
      this.releasePlaybackAudio();
    }
    if (this.previewSongId === songId) {
      this.stopPreview();
    }
  }

  public async prepareSong(songId: string, defaultAudioUrl?: string): Promise<boolean> {
    const token = ++this.prepareToken;
    this.releasePlaybackAudio();

    if (typeof Audio === 'undefined') {
      return false;
    }

    const resolved = await this.resolveTrackSource(songId, defaultAudioUrl);
    if (token !== this.prepareToken) {
      safeRevokeObjectUrl(resolved?.objectUrl ?? null);
      return false;
    }

    if (!resolved) {
      this.preparedSongId = null;
      return false;
    }

    const audio = new Audio();
    audio.preload = 'auto';
    audio.loop = true;
    audio.muted = this.muted;
    audio.src = resolved.src;
    applyPitchPreservation(audio);
    audio.playbackRate = clampPlaybackRate(this.playbackRate);

    try {
      audio.load();
    } catch {
      // Safe to ignore in headless environments
    }

    this.playbackAudio = audio;
    this.playbackObjectUrl = resolved.objectUrl;
    this.preparedSongId = songId;
    return true;
  }

  public isReadyForSong(songId: string): boolean {
    return this.preparedSongId === songId && this.playbackAudio !== null;
  }

  public getCurrentTime(): number | null {
    if (!this.playbackAudio || this.playbackAudio.paused) {
      return null;
    }
    const t = this.playbackAudio.currentTime;
    return Number.isFinite(t) ? t : null;
  }

  public startPlayback(rate = 1, startOffsetSec = 0): void {
    if (!this.playbackAudio) {
      return;
    }

    this.stopPreview();

    const clamped = clampPlaybackRate(rate);
    this.playbackRate = clamped;

    applyPitchPreservation(this.playbackAudio);
    this.playbackAudio.muted = this.muted;
    this.playbackAudio.playbackRate = clamped;

    try {
      this.playbackAudio.currentTime = Math.max(0, startOffsetSec);
    } catch {
      // Ignore if media metadata has not loaded yet
    }

    void this.playbackAudio.play().catch(() => {});
  }

  public setPlaybackRate(rate: number): void {
    const clamped = clampPlaybackRate(rate);
    // Avoid micro-mutating playbackRate every frame (resets Chromium WSOLA buffer & causes pitch warble!)
    if (Math.abs(this.playbackRate - clamped) < 0.02) {
      return;
    }
    this.playbackRate = clamped;

    if (!this.playbackAudio) {
      return;
    }

    applyPitchPreservation(this.playbackAudio);
    if (Math.abs(this.playbackAudio.playbackRate - clamped) >= 0.02) {
      this.playbackAudio.playbackRate = clamped;
    }
  }

  public pause(): void {
    if (this.playbackAudio && !this.playbackAudio.paused) {
      this.playbackAudio.pause();
    }
  }

  public resume(): void {
    if (!this.playbackAudio) {
      return;
    }
    applyPitchPreservation(this.playbackAudio);
    this.playbackAudio.muted = this.muted;
    this.playbackAudio.playbackRate = clampPlaybackRate(this.playbackRate);
    void this.playbackAudio.play().catch(() => {});
  }

  public stop(): void {
    if (!this.playbackAudio) {
      return;
    }
    this.playbackAudio.pause();
    try {
      this.playbackAudio.currentTime = 0;
    } catch {
      // Ignore if media is not seekable yet
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.playbackAudio) {
      this.playbackAudio.muted = muted;
    }
    if (this.previewAudio) {
      this.previewAudio.muted = muted;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public async startPreview(
    songId: string,
    onEnd?: () => void,
    defaultAudioUrl?: string
  ): Promise<boolean> {
    this.stopPreview();

    if (typeof Audio === 'undefined') {
      return false;
    }

    const token = ++this.previewToken;
    const resolved = await this.resolveTrackSource(songId, defaultAudioUrl);

    if (token !== this.previewToken) {
      safeRevokeObjectUrl(resolved?.objectUrl ?? null);
      return false;
    }

    if (!resolved) {
      return false;
    }

    const audio = new Audio();
    audio.preload = 'auto';
    audio.loop = false;
    audio.muted = this.muted;
    audio.src = resolved.src;
    applyPitchPreservation(audio);
    audio.playbackRate = 1;

    this.previewAudio = audio;
    this.previewObjectUrl = resolved.objectUrl;
    this.previewSongId = songId;
    this.previewOnEnd = onEnd ?? null;

    audio.onended = () => {
      if (this.previewToken !== token) {
        return;
      }
      const cb = this.previewOnEnd;
      this.stopPreview();
      cb?.();
    };

    try {
      await audio.play();
    } catch {
      if (this.previewToken === token) {
        this.stopPreview();
      }
      return false;
    }

    if (this.previewToken !== token) {
      audio.pause();
      safeRevokeObjectUrl(resolved.objectUrl);
      return false;
    }

    if (typeof window !== 'undefined') {
      this.previewTimerId = window.setTimeout(() => {
        if (this.previewToken !== token) {
          return;
        }
        const cb = this.previewOnEnd;
        this.stopPreview();
        cb?.();
      }, PREVIEW_DURATION_MS);
    }

    return true;
  }

  public stopPreview(): void {
    this.previewToken++;

    if (this.previewTimerId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.previewTimerId);
    }
    this.previewTimerId = null;
    this.previewOnEnd = null;
    this.previewSongId = null;

    if (this.previewAudio) {
      this.previewAudio.onended = null;
      this.previewAudio.pause();
      this.previewAudio.removeAttribute('src');
      try {
        this.previewAudio.load();
      } catch {
        // Safe to ignore
      }
      this.previewAudio = null;
    }

    safeRevokeObjectUrl(this.previewObjectUrl);
    this.previewObjectUrl = null;
  }

  public isPreviewingSong(songId: string): boolean {
    return this.previewSongId === songId;
  }

  private releasePlaybackAudio(): void {
    if (this.playbackAudio) {
      this.playbackAudio.pause();
      this.playbackAudio.removeAttribute('src');
      try {
        this.playbackAudio.load();
      } catch {
        // Safe to ignore
      }
      this.playbackAudio = null;
    }
    safeRevokeObjectUrl(this.playbackObjectUrl);
    this.playbackObjectUrl = null;
    this.preparedSongId = null;
  }

  private async resolveTrackSource(
    songId: string,
    defaultAudioUrl?: string
  ): Promise<ResolvedAudioSource | null> {
    if (!this.initialized) {
      await this.init();
    }

    // 1. Check in-memory Blob or IndexedDB user-bound track (user override takes priority)
    const memBlob = this.memoryBlobs.get(songId);
    if (memBlob) {
      const objectUrl = URL.createObjectURL(memBlob);
      return { src: objectUrl, objectUrl };
    }

    const storedRecord = await loadStoredAudioRecord(songId);
    if (storedRecord) {
      this.boundTracks[songId] = {
        songId: storedRecord.songId,
        source: storedRecord.source,
        label: storedRecord.label,
        updatedAt: storedRecord.updatedAt,
      };

      if (storedRecord.source === 'file' && storedRecord.blob) {
        const objectUrl = URL.createObjectURL(storedRecord.blob);
        return { src: objectUrl, objectUrl };
      }

      if (storedRecord.source === 'url' && storedRecord.url) {
        return { src: storedRecord.url, objectUrl: null };
      }
    }

    const memUrl = this.memoryUrls.get(songId);
    if (memUrl) {
      return { src: memUrl, objectUrl: null };
    }

    // 2. Built-in project audio URL (e.g. `./audio/pure-music/1.twinkle-star.mp3`)
    if (defaultAudioUrl) {
      return { src: defaultAudioUrl, objectUrl: null };
    }

    // 3. User-supplied static recordings.
    for (const extension of ['mp3', 'wav']) {
      const staticUrl = await this.probeStaticAudio(songId, extension);
      if (staticUrl) return { src: staticUrl, objectUrl: null };
    }

    return null;
  }

  private async probeStaticAudio(songId: string, extension: string): Promise<string | null> {
    const staticUrl = `./audio/${encodeURIComponent(songId)}.${extension}`;
    const cached = this.staticProbeCache.get(songId);
    if (cached === true) {
      return staticUrl;
    }
    if (cached === false) {
      return null;
    }

    if (typeof fetch !== 'function') {
      return null;
    }

    try {
      const res = await fetch(staticUrl, { method: 'HEAD' });
      if (!res.ok) {
        this.staticProbeCache.set(songId, false);
        return null;
      }

      const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html') || contentType.includes('application/xhtml')) {
        this.staticProbeCache.set(songId, false);
        return null;
      }

      this.staticProbeCache.set(songId, true);
      this.staticTracks[songId] = {
        songId,
        source: 'static',
        label: `${songId}.${extension}`,
        updatedAt: Date.now(),
      };
      return staticUrl;
    } catch {
      return null;
    }
  }
}

export const originalAudioEngine = new OriginalAudioEngine();
