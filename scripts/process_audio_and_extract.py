"""Build polyphonic scores from the shipped MP3 recordings with --extract-only.
Without this flag, trim the source recordings in gedan/ and export MP3 first.
"""
from __future__ import annotations

import json
import hashlib
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import List, Tuple

import numpy as np
from transcription import SR, FRAME_SEC, acoustic_features, decode_notes, group_notes, predict

ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = ROOT / "gedan"
OUT_AUDIO_DIR = ROOT / "public" / "audio" / "pure-music"
OUT_TS_PATH = ROOT / "src" / "songs" / "extractedPureMusicData.ts"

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
        "-ac",
        "2",
        "-ar",
        "44100",
        str(dst),
    ]
    subprocess.run(cmd, check=True)
    return dur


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


def extract_track_chart(spec: TrackSpec, trimmed_path: Path) -> dict:
    pcm = decode_mono_pcm(trimmed_path)
    duration_sec = len(pcm) / SR
    flux, rms = acoustic_features(pcm)
    frames, onsets = predict(pcm)
    events = group_notes(decode_notes(frames, onsets, flux, rms), rms, pcm)
    if not events:
        raise ValueError(f"No pitched attacks found in {trimmed_path}")

    bpm = estimate_bpm(flux, FRAME_SEC)
    # Leave timing headroom for slightly early eighth notes. This scale
    # controls minimum tile spacing only, never the performance tempo.
    limit = {"easy": 2.9, "medium": 3.5, "hard": 3.95}[spec.difficulty]
    chart_bps = round(min(limit, max(2.5, bpm / 30 * 1.12)), 3)
    return {
        "audioUrl": f"./audio/pure-music/{trimmed_path.name}",
        "durationSec": round(duration_sec, 3),
        "bpm": bpm,
        "chartBeatsPerSec": chart_bps,
        "previewRange": {"startBeat": 0, "endBeat": round(min(duration_sec, 14) * chart_bps, 3)},
        "events": events,
    }


def main() -> None:
    extract_only = "--extract-only" in sys.argv
    OUT_AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    results = []
    seen = {}
    for spec in TRACK_SPECS:
        dst_path = OUT_AUDIO_DIR / f"{spec.level}.{spec.out_slug}.mp3"
        if not extract_only:
            src_path = SRC_DIR / spec.src_name
            if src_path.with_suffix(".wav").is_file():
                src_path = src_path.with_suffix(".wav")
            raw_pcm = decode_mono_pcm(src_path)
            start_sec, end_sec, _ = detect_trim_bounds(raw_pcm)
            trim_audio_ffmpeg(src_path, dst_path, start_sec, end_sec)

        digest = hashlib.sha256(dst_path.read_bytes()).digest()
        if digest in seen:
            print(f"Warning: {dst_path.name} is identical to {seen[digest]}", file=sys.stderr)
        seen[digest] = dst_path.name
        data = extract_track_chart(spec, dst_path)
        events = data["events"]
        note_count = sum(len(e) - 1 for e in events)
        print(f"{dst_path.name}: {data['bpm']} BPM, {len(events)} attacks, {note_count} notes", flush=True)
        results.append((spec, data))

    lines: List[str] = [
        "/* eslint-disable */",
        "// Auto-generated from recordings in public/audio/pure-music/ via scripts/process_audio_and_extract.py",
        "import type { RecordedAttack } from '../algorithms/recordingSegmenter';",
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
        "  events: RecordedAttack[];",
        "}",
        "",
        "export const EXTRACTED_PURE_MUSIC_TRACKS: ExtractedPureMusicMeta[] = [",
    ]

    for sp, item in results:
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
