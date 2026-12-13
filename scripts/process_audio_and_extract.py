"""
Studio Audio Pipeline v2 (High-Precision Pitch & Onset Extraction) for Genshin-Pianotiles:
1. Supports `--extract-only` to re-run DSP extraction directly on already-trimmed MP3s in
   `public/audio/pure-music/1.*.mp3 .. 18.*.mp3` (fast ~15s full run).
2. Onset-Delta Spectrum (`DeltaSpec = max(0, Spec_after - 0.85 * Spec_before)`) removes
   lingering sustain-pedal accompaniment so newly struck melody notes stand out cleanly!
3. Subharmonic-Suppressed Harmonic Summation (`sqrt(e1)` gate + octave-ghost penalty)
   eliminates false octave-down pitch errors (e.g. C#5 misread as C#4).
4. Exact Global Viterbi Dynamic Programming melody contour tracker across MIDI 55..90
   eliminates wild octave jumps and tracks the true singing soprano melody line!
5. Local adaptive RMS onset threshold preserves soft lyrical intros (fixing quiet-passage dropouts).
"""

from __future__ import annotations

import json
import math
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import stft

ROOT = Path(r"D:\from_github\genshin-pianotiles")
SRC_DIR = ROOT / "gedan"
OUT_AUDIO_DIR = ROOT / "public" / "audio" / "pure-music"
OUT_TS_PATH = ROOT / "src" / "songs" / "extractedPureMusicData.ts"

SR = 22050
NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
MAJOR_PROFILE = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MINOR_PROFILE = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
MAJOR_SCALE = {0, 2, 4, 5, 7, 9, 11}
MINOR_SCALE = {0, 2, 3, 5, 7, 8, 10, 11}

MELODY_MIN_MIDI = 60  # C4 (right-hand soprano register; prevents left-hand G3..B3 accompaniment hijack)
MELODY_MAX_MIDI = 88  # E6
MELODY_MIDIS = list(range(MELODY_MIN_MIDI, MELODY_MAX_MIDI + 1))


@dataclass(frozen=True)
class TrackSpec:
    level: int
    src_name: str
    out_slug: str
    song_id: str
    title: str
    subtitle: str
    artist: str
    tag: str
    difficulty: str
    difficulty_label: str
    theme: Tuple[str, str, str]


TRACK_SPECS: List[TrackSpec] = [
    TrackSpec(1, "小星星.mp3", "twinkle-star", "twinkle-star", "小星星", "Twinkle Twinkle Little Star", "英国民谣", "入门经典", "easy", "经典启蒙", ("#7ac2ff", "#a8b5ff", "#f39ac9")),
    TrackSpec(2, "钢琴块之歌.mp3", "piano-tiles-song", "piano-tiles-song", "钢琴块之歌", "Piano Tiles Theme", "经典主题曲", "情怀必弹", "easy", "轻快灵动", ("#68b8ff", "#93a8ff", "#ef93c8")),
    TrackSpec(3, "青石巷.mp3", "qingshixiang", "qingshixiang", "青石巷", "Bluestone Alley", "魏琮霏", "古风轻音", "easy", "温润古韵", ("#6ec4ff", "#88c8e8", "#a8e0d8")),
    TrackSpec(4, "Always With Me.mp3", "always-with-me", "always-with-me", "Always With Me", "永远同在 · 千与千寻", "木村弓", "治愈轻音", "easy", "温暖童话", ("#6cc2ff", "#a6b8ff", "#f6a9d0")),
    TrackSpec(5, "Carrying You.mp3", "carrying-you", "carrying-you", "Carrying You", "天空之城", "久石让 · Joe Hisaishi", "动漫经典", "easy", "空灵治愈", ("#66b8ff", "#8ea8ff", "#d4a6ff")),
    TrackSpec(6, "欢乐颂.mp3", "ode-to-joy", "ode-to-joy", "欢乐颂", "Ode to Joy", "Beethoven · 贝多芬", "古典名曲", "easy", "明朗欢快", ("#ffaf78", "#f6c982", "#7cd4a8")),
    TrackSpec(7, "River Flows In You.mp3", "river-flows-in-you", "river-flows-in-you", "River Flows In You", "你的心河", "Yiruma · 李闰珉", "治愈钢琴", "medium", "经典抒情", ("#5ca8ff", "#8c9eff", "#f096c8")),
    TrackSpec(8, "Kiss The Rain.mp3", "kiss-the-rain", "kiss-the-rain", "Kiss The Rain", "雨的印记", "Yiruma · 李闰珉", "治愈钢琴", "medium", "温柔雨韵", ("#64b5f6", "#7986cb", "#b39ddb")),
    TrackSpec(9, "卡农.mp3", "canon-in-d", "canon-in-d", "Canon in D", "D大调卡农", "Pachelbel · 帕赫贝尔", "古典名曲", "medium", "永恒古典", ("#6cb8ff", "#9aa8ff", "#f2a4cc")),
    TrackSpec(10, "水边的阿狄丽娜.mp3", "ballade-pour-adeline", "ballade-pour-adeline", "Ballade pour Adeline", "水边的阿狄丽娜", "Richard Clayderman · 克莱德曼", "浪漫钢琴", "medium", "清澈浪漫", ("#72c6ff", "#a6d4ff", "#f4b4d8")),
    TrackSpec(11, "致爱丽丝.mp3", "fur-elise", "fur-elise", "Für Elise", "致爱丽丝", "Beethoven · 贝多芬", "钢琴必弹", "medium", "经典灵动", ("#84a8ff", "#b8a6ff", "#f4a2c8")),
    TrackSpec(12, "Summer.mp3", "summer", "summer-hisaishi", "Summer", "菊次郎的夏天", "久石让 · Joe Hisaishi", "电影原声", "medium", "明快夏日", ("#ffaa70", "#ffd17a", "#6ed4aa")),
    TrackSpec(13, "梦中的婚礼.mp3", "mariage-damour", "mariage-damour", "Mariage d'Amour", "梦中的婚礼", "Richard Clayderman · 克莱德曼", "浪漫经典", "hard", "浪漫华丽", ("#f496c2", "#c49eff", "#84c2ff")),
    TrackSpec(14, "Flower Dance.mp3", "flower-dance", "flower-dance", "Flower Dance", "花之舞", "DJ Okawari", "唯美轻音", "hard", "流光溢彩", ("#ff9eb8", "#d4a4ff", "#88c8ff")),
    TrackSpec(15, "土耳其进行曲.mp3", "turkish-march", "turkish-march", "Turkish March", "土耳其进行曲", "Mozart · 莫扎特", "炫技经典", "hard", "终极炫技", ("#ff927a", "#f48cb8", "#a898ff")),
    TrackSpec(16, "橘色温度.mp3", "orange-temperature", "orange-temperature", "橘色温度", "Orange Temperature", "治愈纯音乐", "暖阳轻音", "medium", "温暖惬意", ("#ffad78", "#ffc98e", "#f7a4be")),
    TrackSpec(17, "风居住的街道.mp3", "street-where-wind-lives", "street-where-wind-lives", "风居住的街道", "The Street Where Wind Lives", "矶村由纪子", "治愈名曲", "medium", "悠扬诗意", ("#7cc8f8", "#a4d4d8", "#9ae0be")),
    TrackSpec(18, "Snowdreams.mp3", "snowdreams", "snowdreams", "Snowdreams", "雪之梦", "Bandari · 班得瑞", "新世纪轻音", "medium", "梦幻雪境", ("#90d0ff", "#c4d2ff", "#f6c2e0")),
]


def midi_to_name(midi: int) -> str:
    m = max(21, min(108, int(round(midi))))
    return f"{NOTE_NAMES[m % 12]}{m // 12 - 1}"


def decode_mono_pcm(path: Path, sr: int = SR) -> np.ndarray:
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-i",
        str(path),
        "-f",
        "f32le",
        "-acodec",
        "pcm_f32le",
        "-ac",
        "1",
        "-ar",
        str(sr),
        "-",
    ]
    proc = subprocess.run(cmd, capture_output=True, check=True)
    return np.frombuffer(proc.stdout, dtype=np.float32)


def detect_trim_bounds(pcm: np.ndarray, sr: int = SR) -> Tuple[float, float, float]:
    total_sec = len(pcm) / sr
    if len(pcm) < sr // 2:
        return 0.0, total_sec, total_sec

    hop = int(sr * 0.010)
    win = int(sr * 0.025)
    n_frames = max(1, (len(pcm) - win) // hop + 1)
    idx = np.arange(win)[None, :] + (np.arange(n_frames) * hop)[:, None]
    frames = pcm[idx]
    rms = np.sqrt(np.mean(frames * frames, axis=1) + 1e-12)

    peak_rms = float(np.percentile(rms, 99.2))
    start_thresh = max(peak_rms * 0.022, 0.0028)
    end_thresh = max(peak_rms * 0.015, 0.0020)

    above_start = rms > start_thresh
    start_frame = 0
    for i in range(len(above_start) - 2):
        if above_start[i] and above_start[i + 1] and above_start[i + 2]:
            start_frame = i
            break

    above_end = rms > end_thresh
    end_frame = len(rms) - 1
    for i in range(len(above_end) - 1, 1, -1):
        if above_end[i] and above_end[i - 1]:
            end_frame = i
            break

    start_sec = max(0.0, start_frame * 0.010 - 0.020)
    end_sec = min(total_sec, end_frame * 0.010 + 0.180)
    if end_sec - start_sec < 10.0:
        return 0.0, total_sec, total_sec
    return start_sec, end_sec, total_sec


def trim_audio_ffmpeg(src: Path, dst: Path, start_sec: float, end_sec: float) -> float:
    dur = max(1.0, end_sec - start_sec)
    fade_out_start = max(0.05, dur - 0.14)
    af = f"afade=t=in:st=0:d=0.012,afade=t=out:st={fade_out_start:.3f}:d=0.12"
    cmd = [
        "ffmpeg",
        "-y",
        "-v",
        "error",
        "-ss",
        f"{start_sec:.3f}",
        "-i",
        str(src),
        "-t",
        f"{dur:.3f}",
        "-af",
        af,
        "-c:a",
        "libmp3lame",
        "-b:a",
        "192k",
        "-ar",
        "44100",
        str(dst),
    ]
    subprocess.run(cmd, check=True)
    return dur


def detect_key_scale(mag: np.ndarray, freqs: np.ndarray) -> Tuple[int, bool, set]:
    mask = (freqs >= 110.0) & (freqs <= 2400.0)
    f_sel = freqs[mask]
    m_sel = mag[mask, :]
    midi_bins = np.round(69.0 + 12.0 * np.log2(f_sel / 440.0)).astype(int) % 12
    chroma = np.zeros(12, dtype=np.float64)
    for b in range(12):
        bm = midi_bins == b
        if np.any(bm):
            chroma[b] = float(np.sum(m_sel[bm, :]))
    norm = np.linalg.norm(chroma)
    if norm > 0:
        chroma /= norm

    best_score = -1e9
    best_root = 0
    best_major = True
    for root in range(12):
        maj_rot = np.roll(MAJOR_PROFILE, root)
        min_rot = np.roll(MINOR_PROFILE, root)
        s_maj = float(np.dot(chroma, maj_rot / np.linalg.norm(maj_rot)))
        s_min = float(np.dot(chroma, min_rot / np.linalg.norm(min_rot)))
        if s_maj > best_score:
            best_score, best_root, best_major = s_maj, root, True
        if s_min > best_score:
            best_score, best_root, best_major = s_min, root, False

    base_set = MAJOR_SCALE if best_major else MINOR_SCALE
    scale_pcs = {(best_root + st) % 12 for st in base_set}
    return best_root, best_major, scale_pcs


def estimate_bpm(flux: np.ndarray, hop_sec: float) -> int:
    x = flux - np.mean(flux)
    if np.std(x) < 1e-8:
        return 84
    n = len(x)
    fft_n = 1 << (2 * n - 1).bit_length()
    spec = np.fft.rfft(x, n=fft_n)
    ac = np.fft.irfft(spec * np.conj(spec), n=fft_n)[:n]

    min_lag = max(1, int(round(60.0 / (135.0 * hop_sec))))
    max_lag = min(n - 1, int(round(60.0 / (60.0 * hop_sec))))
    if max_lag <= min_lag:
        return 84

    lags = np.arange(min_lag, max_lag + 1)
    bpms = 60.0 / (lags * hop_sec)
    prior = np.exp(-0.5 * ((bpms - 86.0) / 24.0) ** 2)
    scores = ac[lags] * (0.70 + 0.30 * prior)
    best_idx = int(np.argmax(scores))
    return int(round(bpms[best_idx]))


def compute_onset_delta_spectrum(
    pcm: np.ndarray, onset_sec: float, sr: int = SR, n_fft: int = 8192
) -> Tuple[np.ndarray, np.ndarray]:
    """
    Compute BOTH full post-onset magnitude spectrum AND onset-delta spectrum:
      delta_spec = max(0, spec_after - 0.82 * spec_before)
    Subtracting pre-onset sustain removes lingering left-hand pedal chords so the
    newly struck melody note emerges crystal clear!
    """
    win_len = int(0.140 * sr)
    s0 = int((onset_sec + 0.010) * sr)
    s1 = min(len(pcm), s0 + win_len)
    if s1 - s0 < 256:
        zeros = np.zeros(n_fft // 2 + 1, dtype=np.float64)
        return zeros, zeros

    seg_after = pcm[s0:s1] * np.hanning(s1 - s0)
    spec_after = np.abs(np.fft.rfft(seg_after, n=n_fft))

    b1 = max(0, int((onset_sec - 0.008) * sr))
    b0 = max(0, b1 - int(0.085 * sr))
    if b1 - b0 >= 256:
        seg_before = pcm[b0:b1] * np.hanning(b1 - b0)
        # Scale energy to match window length ratio
        scale = float(s1 - s0) / float(b1 - b0)
        spec_before = np.abs(np.fft.rfft(seg_before, n=n_fft)) * (scale * 0.82)
        delta_spec = np.maximum(0.0, spec_after - spec_before)
    else:
        delta_spec = spec_after.copy()

    return delta_spec, spec_after


def score_pitch_candidates(
    delta_spec: np.ndarray,
    full_spec: np.ndarray,
    scale_pcs: set,
    sr: int = SR,
    n_fft: int = 8192,
) -> Tuple[np.ndarray, Optional[int], Optional[int]]:
    """
    Subharmonic-suppressed harmonic salience across MELODY_MIDIS (G3..F#6),
    plus clean bass extraction from full_spec.
    """
    def bin_peak(spec: np.ndarray, freq_hz: float) -> float:
        idx = int(round(freq_hz * n_fft / sr))
        if idx <= 1 or idx >= len(spec) - 2:
            return 0.0
        # Parabolic/local peak in ±1 bin (±2.7 Hz)
        return float(max(spec[idx - 1], spec[idx], spec[idx + 1]))

    # Blend 82% onset-delta (newly struck note) + 18% full spectrum (re-struck sustained notes)
    spec_mel = 0.82 * delta_spec + 0.18 * full_spec
    mel_scores = np.zeros(len(MELODY_MIDIS), dtype=np.float64)

    # Precompute raw e1 per MIDI across C4..E6 for accurate octave-overtone vs subharmonic discrimination
    e1_by_midi: Dict[int, float] = {}
    for m in MELODY_MIDIS:
        f0 = 440.0 * (2.0 ** ((m - 69) / 12.0))
        e1_by_midi[m] = bin_peak(spec_mel, f0)

    for idx, m in enumerate(MELODY_MIDIS):
        f0 = 440.0 * (2.0 ** ((m - 69) / 12.0))
        e1 = e1_by_midi[m]
        e2 = bin_peak(spec_mel, f0 * 2.0)
        e3 = bin_peak(spec_mel, f0 * 3.0)
        e4 = bin_peak(spec_mel, f0 * 4.0)

        if e1 <= 1e-9:
            mel_scores[idx] = 0.0
            continue

        # 1. Perceptual piano brightness tilt compensation (~f^0.58, capped at C6):
        #    Compensates for acoustic piano 1/f roll-off so soprano melodies compete fairly with mid chords.
        tilt = min(1.65, (f0 / 440.0) ** 0.58)

        # 2. Subharmonic suppression (prevents phantom octave-down ghosts where e2 >> e1):
        harm_sum = e1 * 1.0 + e2 * 0.42 + e3 * 0.18 + e4 * 0.08
        fund_ratio = e1 / (e1 + 0.28 * e2 + 1e-9)
        sub_penalty = 0.26 if e2 > e1 * 2.0 else (0.64 if e2 > e1 * 1.45 else 1.0)

        # 3. 2nd-harmonic overtone guard (prevents B5 overtone from beating a genuinely struck B4):
        #    If the pitch an octave below (m - 12) has a stronger fundamental than m, m is likely its 2nd harmonic!
        e_below = e1_by_midi.get(m - 12, 0.0)
        overtone_penalty = 0.68 if e_below > e1 * 1.15 else 1.0

        score = harm_sum * tilt * fund_ratio * sub_penalty * overtone_penalty

        # 4. Gentle soprano skyline prior (C4..C6 = MIDI 60..84; tapers above C6)
        if m <= 84:
            score *= 1.0 + 0.14 * ((m - 60) / 24.0)
        else:
            score *= 1.06 - 0.05 * (m - 84)

        # 5. Musical key prior
        if (m % 12) in scale_pcs:
            score *= 1.24
        else:
            score *= 0.78

        mel_scores[idx] = score

    # Normalize to log-likelihood-like [0..1] scale per frame for Viterbi decoding
    max_s = float(np.max(mel_scores))
    if max_s > 1e-12:
        mel_norm = mel_scores / max_s
    else:
        mel_norm = np.ones_like(mel_scores) * 0.01

    # Bass root extraction (C2..G3 = MIDI 36..55) using full_spec
    bass_scores: Dict[int, float] = {}
    for m in range(36, 56):
        f0 = 440.0 * (2.0 ** ((m - 69) / 12.0))
        e1 = bin_peak(full_spec, f0)
        e2 = bin_peak(full_spec, f0 * 2.0)
        e3 = bin_peak(full_spec, f0 * 3.0)
        sc = (e1 * 0.90 + e2 * 0.60 + e3 * 0.25) * (1.22 if (m % 12) in scale_pcs else 0.85)
        bass_scores[m] = sc

    bass_midi = max(bass_scores, key=lambda k: bass_scores[k])
    if bass_scores[bass_midi] < float(np.mean(list(bass_scores.values()))) * 1.5:
        bass_midi = None

    return mel_norm, None, bass_midi


def viterbi_decode_melody(emission_matrix: np.ndarray) -> List[int]:
    """
    Global Viterbi dynamic programming across all detected onsets:
    finds the globally optimal, smooth, octave-consistent soprano melody sequence!
    """
    n_steps, n_states = emission_matrix.shape
    if n_steps == 0:
        return []

    eps = 1e-6
    log_emit = np.log(np.maximum(emission_matrix, eps))

    # Build transition penalty matrix (n_states x n_states)
    idx = np.arange(n_states)
    dist = np.abs(idx[:, None] - idx[None, :])
    trans = np.zeros((n_states, n_states), dtype=np.float64)
    # Natural singing intervals (unison..fifth) are cheap; wide leaps & octave flips pay strong penalty
    trans[dist == 0] = -0.05
    trans[(dist >= 1) & (dist <= 4)] = 0.0
    trans[(dist >= 5) & (dist <= 7)] = -0.14
    trans[(dist >= 8) & (dist <= 11)] = -0.55
    trans[dist == 12] = -1.45  # Suppress accidental octave jumps!
    trans[dist > 12] = -1.95 - (dist[dist > 12] - 12) * 0.12

    dp = np.full((n_steps, n_states), -1e18, dtype=np.float64)
    back = np.zeros((n_steps, n_states), dtype=np.int32)

    dp[0] = log_emit[0]
    for t in range(1, n_steps):
        scores = dp[t - 1][:, None] + trans
        best_prev = np.argmax(scores, axis=0)
        dp[t] = scores[best_prev, np.arange(n_states)] + log_emit[t]
        back[t] = best_prev

    path = [0] * n_steps
    path[-1] = int(np.argmax(dp[-1]))
    for t in range(n_steps - 2, -1, -1):
        path[t] = int(back[t + 1, path[t + 1]])

    return [MELODY_MIDIS[s] for s in path]


def pick_consonant_harmony(
    melody_midi: int, mel_norm: np.ndarray, scale_pcs: set
) -> Optional[int]:
    best_hm: Optional[int] = None
    best_sc = 0.0
    for interval in (3, 4, 5, 7, 8, 9, 12):
        hm = melody_midi - interval
        if MELODY_MIN_MIDI <= hm <= MELODY_MAX_MIDI and (hm % 12) in scale_pcs:
            sc = float(mel_norm[hm - MELODY_MIN_MIDI])
            if sc > best_sc:
                best_sc = sc
                best_hm = hm
    if best_hm is not None and best_sc >= 0.28:
        return best_hm
    return None


def extract_track_chart(spec: TrackSpec, trimmed_path: Path) -> Dict:
    pcm = decode_mono_pcm(trimmed_path, SR)
    duration_sec = len(pcm) / SR

    n_fft = 2048
    hop = 256
    hop_sec = hop / SR
    freqs, times, Zxx = stft(pcm, fs=SR, window="hann", nperseg=n_fft, noverlap=n_fft - hop)
    mag = np.abs(Zxx)

    key_root, is_major, scale_pcs = detect_key_scale(mag, freqs)

    # SuperFlux onset envelope across piano melodic range (85 Hz .. 4600 Hz)
    band = (freqs >= 85.0) & (freqs <= 4600.0)
    log_mag = np.log1p(14.0 * mag[band, :])
    max_filt = maximum_filter1d(log_mag, size=3, axis=0)
    diff = np.zeros_like(log_mag)
    diff[:, 1:] = np.maximum(0.0, log_mag[:, 1:] - max_filt[:, :-1])
    flux = np.mean(diff, axis=0)

    flux_smooth = uniform_filter1d(flux, size=3)
    local_mean = uniform_filter1d(flux_smooth, size=27)
    local_sq = uniform_filter1d(flux_smooth * flux_smooth, size=27)
    local_std = np.sqrt(np.maximum(0.0, local_sq - local_mean * local_mean))

    bpm = estimate_bpm(flux_smooth, hop_sec)

    rms_env = np.sqrt(np.mean(mag[band, :] ** 2, axis=0) + 1e-12)
    rms_p95 = float(np.percentile(rms_env, 95)) + 1e-9
    local_rms_med = uniform_filter1d(rms_env, size=65)
    global_noise_floor = max(float(np.percentile(rms_env, 4)) * 1.4, rms_p95 * 0.018)

    # Natural chart beat scale: allows crisp 2.2 .. 3.4 tiles/sec without missing fast notes!
    chart_bps = round(max(2.2, min(3.4, (bpm / 60.0) * 2.0)), 3)
    min_gap_sec = max(0.24, 1.02 / chart_bps)

    # Adaptive peak picking targeting rich, responsive musical density (~2.0 .. 3.0 tiles/sec)
    # Uses LOCAL RMS floor instead of global percentile so soft lyrical intros NEVER drop out!
    best_onsets: List[int] = []
    best_dist = 1e9
    target_rate = min(2.85, max(1.85, chart_bps * 0.78))

    for delta in (0.65, 0.50, 0.38, 0.80, 0.95, 0.28):
        thresh = local_mean + delta * local_std + float(np.percentile(flux_smooth, 25)) * 0.18
        cand: List[int] = []
        last_t = -999.0
        for i in range(1, len(flux_smooth) - 1):
            t_sec = float(times[i])
            if t_sec > duration_sec - 0.30:
                break
            local_floor = max(global_noise_floor, local_rms_med[i] * 0.32)
            if (
                flux_smooth[i] >= flux_smooth[i - 1]
                and flux_smooth[i] > flux_smooth[i + 1]
                and flux_smooth[i] > thresh[i]
                and rms_env[i] > local_floor
            ):
                if t_sec - last_t >= min_gap_sec:
                    cand.append(i)
                    last_t = t_sec
        avg_rate = len(cand) / max(1.0, duration_sec)
        dist = abs(avg_rate - target_rate)
        if dist < best_dist:
            best_dist = dist
            best_onsets = cand

    if not best_onsets or times[best_onsets[0]] > 0.45:
        win_end = max(5, int(0.45 / hop_sec))
        first_idx = int(np.argmax(flux_smooth[:win_end]))
        if rms_env[first_idx] > global_noise_floor * 1.6 and (
            not best_onsets or (times[best_onsets[0]] - times[first_idx]) >= min_gap_sec
        ):
            best_onsets = [first_idx] + best_onsets

    # Stage 2: Extract onset-delta salience matrix + bass roots, then run global Viterbi decoding!
    n_onsets = len(best_onsets)
    emission_matrix = np.zeros((n_onsets, len(MELODY_MIDIS)), dtype=np.float64)
    bass_list: List[Optional[int]] = [None] * n_onsets

    for idx, frame_i in enumerate(best_onsets):
        t_sec = float(times[frame_i])
        delta_spec, full_spec = compute_onset_delta_spectrum(pcm, t_sec, SR, 8192)
        mel_norm, _, bass_midi = score_pitch_candidates(delta_spec, full_spec, scale_pcs, SR, 8192)
        emission_matrix[idx] = mel_norm
        bass_list[idx] = bass_midi

    melody_track = viterbi_decode_melody(emission_matrix)

    flux_vals = np.array([flux_smooth[i] for i in best_onsets], dtype=np.float64)
    accent_thresh = float(np.percentile(flux_vals, 89)) if len(flux_vals) > 8 else 1e9

    events = []
    prev_was_double = False

    for idx, frame_i in enumerate(best_onsets):
        t_sec = float(times[frame_i])
        next_sec = float(times[best_onsets[idx + 1]]) if idx + 1 < n_onsets else duration_sec
        gap_sec = max(min_gap_sec, next_sec - t_sec)

        beat = round(t_sec * chart_bps, 3)
        gap_beats = gap_sec * chart_bps

        mid_frame = min(len(rms_env) - 1, frame_i + max(2, int((gap_sec * 0.55) / hop_sec)))
        sustain_ratio = float(rms_env[mid_frame] / (rms_env[frame_i] + 1e-9))
        is_hold = gap_beats >= 2.0 and gap_sec >= 0.65 and sustain_ratio >= 0.25

        dur_beats = (
            round(min(3.5, max(2.0, min(gap_beats * 0.9, gap_beats - 0.1))), 2)
            if is_hold
            else 1.0
        )

        melody_midi = melody_track[idx]
        harmony_midi = pick_consonant_harmony(melody_midi, emission_matrix[idx], scale_pcs)
        bass_midi = bass_list[idx]

        vel = round(min(0.95, max(0.58, 0.60 + 0.35 * (float(rms_env[frame_i]) / rms_p95))), 2)

        is_emphasis = (
            idx > 2
            and not is_hold
            and not prev_was_double
            and float(flux_smooth[frame_i]) >= accent_thresh
            and harmony_midi is not None
            and gap_beats >= 1.15
        )
        prev_was_double = is_emphasis

        ev: Dict = {
            "beat": beat,
            "durationBeats": dur_beats,
            "melodyPitch": midi_to_name(melody_midi),
            "velocity": vel,
        }
        if is_hold:
            ev["phraseEnd"] = True
        if is_emphasis and harmony_midi is not None:
            ev["harmonyPitch"] = midi_to_name(harmony_midi)
            ev["emphasis"] = True
        if bass_midi is not None and (idx == 0 or idx % 3 == 0 or is_hold or is_emphasis):
            bass_dur = round(min(2.0, max(0.9, gap_sec * 1.3)), 2)
            ev["accompaniment"] = [
                {"pitch": midi_to_name(bass_midi), "velocity": round(vel * 0.54, 2), "duration": bass_dur}
            ]
        events.append(ev)

    preview_end = round(min(duration_sec, 16.0) * chart_bps, 2)
    key_label = f"{NOTE_NAMES[key_root]} {'Maj' if is_major else 'Min'}"
    big_jumps = sum(1 for i in range(1, len(melody_track)) if abs(melody_track[i] - melody_track[i - 1]) > 12)
    jump_pct = (big_jumps / max(1, len(melody_track) - 1)) * 100.0

    return {
        "spec": spec,
        "audioFile": f"{spec.level}.{spec.out_slug}.mp3",
        "audioUrl": f"./audio/pure-music/{spec.level}.{spec.out_slug}.mp3",
        "durationSec": round(duration_sec, 3),
        "bpm": bpm,
        "chartBeatsPerSec": chart_bps,
        "keyLabel": key_label,
        "jumpPct": jump_pct,
        "previewRange": {"startBeat": 0.0, "endBeat": preview_end},
        "events": events,
    }


def main() -> None:
    extract_only = "--extract-only" in sys.argv
    OUT_AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    results = []
    print(f"{'LV':>2} | {'File':31s} | {'Dur':>6s} | {'BPM':>3s} | {'Rate':>5s} | {'Key':>6s} | {'Tiles':>5s} | {'Holds':>5s} | {'Jump>12':>7s}")
    print("-" * 98)

    for spec in TRACK_SPECS:
        out_name = f"{spec.level}.{spec.out_slug}.mp3"
        dst_path = OUT_AUDIO_DIR / out_name

        if not extract_only or not dst_path.exists():
            src_path = SRC_DIR / spec.src_name
            if not src_path.exists():
                print(f"ERROR: Missing source file: {src_path}", file=sys.stderr)
                sys.exit(1)
            raw_pcm = decode_mono_pcm(src_path, SR)
            start_sec, end_sec, _ = detect_trim_bounds(raw_pcm, SR)
            trim_audio_ffmpeg(src_path, dst_path, start_sec, end_sec)

        data = extract_track_chart(spec, dst_path)
        evs = data["events"]
        holds = sum(1 for e in evs if e.get("phraseEnd") and e["durationBeats"] >= 1.6)
        rate = len(evs) / max(1.0, data["durationSec"])

        print(
            f"{spec.level:2d} | {out_name:31s} | {data['durationSec']:5.1f}s | {data['bpm']:3d} | "
            f"{rate:4.2f}/s | {data['keyLabel']:6s} | {len(evs):5d} | {holds:5d} | {data['jumpPct']:6.1f}%"
        )
        results.append(data)

    lines: List[str] = [
        "/* eslint-disable */",
        "// Auto-generated from real trimmed MP3 audio in public/audio/pure-music/ via scripts/process_audio_and_extract.py",
        "import type { RawMusicEvent } from '../types/game';",
        "",
        "export interface ExtractedPureMusicMeta {",
        "  levelNumber: number;",
        "  id: string;",
        "  title: string;",
        "  subtitle: string;",
        "  artist: string;",
        "  tag: string;",
        "  difficulty: 'easy' | 'medium' | 'hard';",
        "  difficultyLabel: string;",
        "  themeColors: { primary: string; secondary: string; accent: string };",
        "  audioUrl: string;",
        "  audioDurationSec: number;",
        "  bpm: number;",
        "  chartBeatsPerSec: number;",
        "  previewRange: { startBeat: number; endBeat: number };",
        "  events: RawMusicEvent[];",
        "}",
        "",
        "export const EXTRACTED_PURE_MUSIC_TRACKS: ExtractedPureMusicMeta[] = [",
    ]

    for item in results:
        sp: TrackSpec = item["spec"]
        payload = {
            "levelNumber": sp.level,
            "id": sp.song_id,
            "title": sp.title,
            "subtitle": sp.subtitle,
            "artist": sp.artist,
            "tag": sp.tag,
            "difficulty": sp.difficulty,
            "difficultyLabel": sp.difficulty_label,
            "themeColors": {
                "primary": sp.theme[0],
                "secondary": sp.theme[1],
                "accent": sp.theme[2],
            },
            "audioUrl": item["audioUrl"],
            "audioDurationSec": item["durationSec"],
            "bpm": item["bpm"],
            "chartBeatsPerSec": item["chartBeatsPerSec"],
            "previewRange": item["previewRange"],
            "events": item["events"],
        }
        lines.append("  " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ",")

    lines.append("];")
    lines.append("")
    OUT_TS_PATH.write_text("\n".join(lines), encoding="utf-8")
    print(f"\nGenerated {OUT_TS_PATH} ({OUT_TS_PATH.stat().st_size / 1024:.1f} KB) for {len(results)} tracks.")


if __name__ == "__main__":
    main()
