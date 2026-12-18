"""Run with python -m unittest discover -s scripts. No model download required."""

import unittest
from unittest.mock import patch

import numpy as np

from transcription import FRAME_SEC, HOP, SR, Note, decode_notes, group_notes, predict


class TranscriptionTests(unittest.TestCase):
    def test_window_centers_stay_on_sample_clock(self):
        class Model:
            def get_inputs(self):
                return [type("Input", (), {"name": "pcm"})]

            def run(self, _, inputs):
                # Echo each analysis frame's first sample as its score.
                scores = np.repeat(inputs["pcm"][:, ::HOP], 88, axis=2)
                return scores, scores

        pcm = np.arange(1100 * HOP + 7, dtype=np.float32)
        with patch("transcription._session", return_value=Model()):
            frames, onsets = predict(pcm)
        np.testing.assert_array_equal(frames[:, 0], pcm[::HOP])
        np.testing.assert_array_equal(onsets[:, 0], pcm[::HOP])

    def test_sustain_is_not_a_new_strike_but_an_articulated_repeat_is(self):
        frames = np.zeros((72, 88))
        frames[3:60, 48] = 0.82
        onsets = np.zeros_like(frames)
        onsets[[4, 20, 36], 48] = [0.92, 0.65, 0.93]
        flux = np.zeros(len(frames))
        flux[[3, 19, 35]] = 1
        rms = np.ones(len(frames))
        notes = decode_notes(frames, onsets, flux, rms)
        self.assertEqual([(n.frame, n.midi) for n in notes], [(3, 69), (35, 69)])
        self.assertEqual(decode_notes(frames, onsets, flux, rms * 0), [])

    def test_chord_keeps_bass_and_caps_gate_at_repeated_pitch(self):
        t = np.arange(SR) / SR
        pcm = np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 110 * t)
        notes = [Note(0, 69, 0.9, 50), Note(1, 45, 0.94, 50), Note(22, 69, 0.9, 60)]
        attacks = group_notes(notes, np.ones(87), pcm)
        self.assertEqual(len(attacks), 2)
        self.assertEqual([n[0] for n in attacks[0][1:]], [69, 45])
        self.assertEqual(attacks[1][0], round(22 * FRAME_SEC * 1000))
        self.assertEqual(attacks[0][1][2], attacks[1][0] - attacks[0][0])
