"""Offline polyphonic transcription for the trimmed recordings."""

from __future__ import annotations

import hashlib
import zipfile
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d

SR = 22050
HOP = 256
FRAME_SEC = HOP / SR
MODEL_PATH = "basic_pitch/saved_models/icassp_2022/nmp.onnx"
MODEL_SHA256 = "2c3c1d144bfa61ad236e92e169c13535c880469a12a047d4e73451f2c059a0ec"


@lru_cache(maxsize=1)
def _session():
    import onnxruntime as ort

    # Use only the ONNX weights from Spotify Basic Pitch. No TensorFlow or
    # audio toolkit is needed, and the browser never loads a model.
    directory = Path(__file__).resolve().parents[1] / ".audio-tools"
    wheel = next(directory.glob("basic_pitch-0.4.0-*.whl"), None)
    if wheel is None:
        raise FileNotFoundError(
            "Run from the project root: python -m pip download --no-deps "
            "--only-binary=:all: basic-pitch==0.4.0 -d .audio-tools"
        )
    with zipfile.ZipFile(wheel) as archive:
        weights = archive.read(MODEL_PATH)
    if hashlib.sha256(weights).hexdigest() != MODEL_SHA256:
        raise ValueError("Unexpected Basic Pitch ONNX model checksum")
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    return ort.InferenceSession(weights, options, providers=["CPUExecutionProvider"])


def predict(pcm: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Return frame and onset confidences on the original sample clock."""
    session = _session()
    window = 43844
    margin = 22
    # Each window returns 172 frames. Moving by an integer number of FFT
    # hops avoids accumulating the partial frame at the end of every window.
    stride = (172 - 2 * margin) * HOP
    padded = np.pad(pcm, (margin * HOP, window))
    inputs = np.lib.stride_tricks.sliding_window_view(padded, window)[0:len(pcm):stride]
    frames, onsets = [], []
    for start in range(0, len(inputs), 8):
        batch = np.ascontiguousarray(inputs[start:start + 8, :, None], dtype=np.float32)
        notes, attacks = session.run(
            ["StatefulPartitionedCall:1", "StatefulPartitionedCall:2"],
            {session.get_inputs()[0].name: batch},
        )
        frames.append(notes[:, margin:-margin].reshape(-1, 88))
        onsets.append(attacks[:, margin:-margin].reshape(-1, 88))
    count = (len(pcm) + HOP - 1) // HOP
    return np.concatenate(frames)[:count], np.concatenate(onsets)[:count]


def acoustic_features(pcm: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Local attack and loudness evidence independent of the note model."""
    win = 1024
    padded = np.pad(pcm, win // 2)
    slices = np.lib.stride_tricks.sliding_window_view(padded, win)[::HOP]
    rms = np.empty(len(slices))
    flux = np.zeros(len(slices))
    taper = np.hanning(win).astype(np.float32)
    # Bound memory for long tracks. Retain the previous spectrum across batches.
    previous = None
    for offset in range(0, len(slices), 1024):
        block = slices[offset:offset + 1024]
        mag = np.abs(np.fft.rfft(block * taper, axis=1)[:, 3:225])
        log_mag = np.log1p(2 * mag)
        before = np.vstack((previous if previous is not None else np.zeros_like(log_mag[0]), log_mag[:-1]))
        flux[offset:offset + len(block)] = np.maximum(log_mag - before, 0).mean(axis=1)
        rms[offset:offset + len(block)] = np.sqrt(np.mean(block ** 2, axis=1))
        previous = log_mag[-1]
    return flux, rms


@dataclass
class Note:
    frame: int
    midi: int
    confidence: float
    end: int
    support: float = 0


def decode_notes(
    frames: np.ndarray, onsets: np.ndarray, flux: np.ndarray, rms: np.ndarray
) -> list[Note]:
    """Require both a strike and a sustained pitch. Reject pedal echoes."""
    smooth = uniform_filter1d(frames, size=5, axis=0)
    peaks = (onsets >= 0.55) & (onsets == maximum_filter1d(onsets, size=9, axis=0))
    floor = max(1e-5, np.percentile(rms, 95) * 0.007)
    last: dict[int, int] = {}
    accepted = []
    for i, key in zip(*np.nonzero(peaks)):
        i, key = int(i), int(key)
        midi = key + 21
        hit = float(onsets[i, key])
        after = smooth[i:i + 9, key]
        level = float(after.max())
        if level < 0.36 or np.count_nonzero(after >= 0.30) < 4:
            continue
        before = float(smooth[max(0, i - 7):i - 2, key].min()) if i > 2 else 0
        rise = level - before
        if hit < 0.80 and rise < 0.14:
            continue
        if hit < 0.69 and (level < 0.50 or rise < 0.24):
            continue
        if midi < 33 and hit < 0.75:
            continue
        if rms[i:i + 8].max() < floor:
            continue

        # Pull the estimate onto the nearest sharp attack, including the
        # first few samples of a trimmed recording. Do not quantize to BPM.
        lo = max(0, i - 4)
        local = flux[lo:i + 3]
        frame = lo + int(np.argmax(local))
        if flux[frame] < 1.35 * np.mean(flux[max(0, i - 12):i + 12]):
            if hit < 0.72 and rise < 0.35:
                continue
            frame = i

        confidence = 0.57 * hit + 0.43 * level
        end = i + 4
        while end < min(len(frames), i + 240) and smooth[end, key] >= 0.28:
            end += 1
        note = Note(frame, midi, confidence, end)
        prev = last.get(midi)
        if prev is not None and frame - accepted[prev].frame < 7:
            if accepted[prev].confidence < confidence:
                accepted[prev] = note
            continue
        last[midi] = len(accepted)
        accepted.append(note)
    return sorted(accepted, key=lambda n: n.frame)


def confirm_pitches(pcm: np.ndarray, group: list[Note], window: np.ndarray) -> list[Note]:
    """Use new fundamental energy to distinguish re-strikes from ringing strings."""
    frame = max(group, key=lambda n: n.confidence).frame
    center = frame * HOP
    size = len(window)
    block = pcm[center:center + 2 * size].reshape(2, size)
    before, after = np.abs(np.fft.rfft(block * window, n=4096))
    delta = np.maximum(after - 0.90 * before, 0)
    peak = max(float(delta.max()), 1e-8)
    result = []
    for note in group:
        hz = 440 * 2 ** ((note.midi - 69) / 12)
        index = round(hz * 4096 / SR)
        radius = max(1, round(index * 0.018))
        band = slice(index - radius, index + radius + 1)
        note.support = float(delta[band].max()) / peak
        if note.support < 0.075 and note.confidence < 0.78:
            continue
        if note.support < 0.16 and note.confidence < 0.62:
            continue
        result.append(note)
    return result


def group_notes(notes: list[Note], rms: np.ndarray, pcm: np.ndarray) -> list[list]:
    """Pack each attack as [milliseconds, [MIDI, velocity %, length ms], ...]."""
    groups: list[list[Note]] = []
    for note in notes:
        if not groups or note.frame - groups[-1][0].frame > 4:
            groups.append([])
        groups[-1].append(note)

    reference = max(1e-6, np.percentile(rms, 95))
    window = np.hanning(round(0.12 * SR)).astype(np.float32)
    padded = np.pad(pcm, len(window))
    result = []
    for group in groups:
        group = confirm_pitches(padded, group, window)
        if not group:
            continue
        voices: list[Note] = []
        for note in sorted(group, key=lambda n: -n.confidence):
            # Reject weaker neighbours and likely octave copies, while
            # retaining clearly articulated octaves and chromatic runs.
            if any(abs(note.midi - v.midi) <= 1 or
                   (abs(note.midi - v.midi) in (12, 24) and note.confidence < v.confidence * 0.83)
                   for v in voices):
                continue
            if voices and note.confidence < voices[0].confidence * 0.65:
                continue
            voices.append(note)
            if len(voices) == 4:
                break
        frame = voices[0].frame
        # Favour the upper part when it has comparable acoustic support.
        lead = max(voices, key=lambda n: n.confidence + 0.011 * min(84, n.midi) + 0.16 * n.support)
        voices.remove(lead)
        voices.insert(0, lead)
        loudness = min(1.0, float(rms[frame:frame + 10].max() / reference))
        chord = [round(frame * FRAME_SEC * 1000)]
        for note in voices:
            velocity = 0.23 + 0.36 * loudness ** 0.6 + 0.25 * note.confidence + 0.16 * note.support ** 0.5
            if note is not lead:
                velocity *= 0.70 if note.midi >= 53 else 0.60
            elif note.midi < 57:
                velocity *= 0.77
            duration = max(100, round((note.end - frame) * FRAME_SEC * 1000))
            chord.append([note.midi, round(velocity * 100), duration])
        result.append(chord)
    # A repeated pitch ends the previous gate even under a sustained pedal.
    next_hit = {}
    for time_ms, *voices in reversed(result):
        for note in voices:
            if note[0] in next_hit:
                note[2] = min(note[2], next_hit[note[0]] - time_ms)
            next_hit[note[0]] = time_ms
    return result
