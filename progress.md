Original prompt: ongoing ggVocals tuning changes


## 2026-05-28
- Changed training mode so every 5th assessment prompt plays a long 2s tone; normal training notes now play 1s.
- Made `playPitch` accept a duration parameter and use it for oscillator stop/release timing.
- Raised `.sponsor-badge` to `z-index: 10000` with `isolation: isolate` so the sponsored corner stays above canvas, modals, and red bar.
- Ran `npm run check`, `npm run build`, and `python3 scripts/CLIENT_REFRESH.py --set true`.

## 2026-05-28
- Added post-test assessment result panel that stays open instead of auto-closing; user can save/continue or test again.
- Added dense full-screen CSS confetti during completed assessment, layered below the modal (`confetti-field` z-index 162, `range-card` z-index 164).
- Converted sponsor badge into a clickable top-right hyperlink to https://taxhelpguy.com/ and sized it to 20vw (1/5 screen width) while keeping z-index 10000.
- Ran `npm run check`, `npm run build`, `scripts/CLIENT_REFRESH.py --set true`, and a Playwright smoke screenshot at `output/web-game/shot-0.png`.

## 2026-05-28
- Re-enabled the red vertical pitch/lightsaber line in the canvas and changed it to use the loudest microphone analyser peak (`snapshot.peaks[0]`) as the dominant vocal frequency.
- The red line no longer defaults/rests at center; it hides until a detected frequency exists, then keeps its last smoothed x-position between detections.
- Mapped dominant vocal frequency to the x-axis using the same clamped C3-C5 range as balloon target notes; lower frequencies go left, higher go right.
- Added smoothing (`smoothedDominantPitchX`) to reduce jitter and changed balloon hit detection to use the red line x-position plus the selected difficulty Hz tolerance converted to pixels.
- Moved sponsor/logo link to the bottom-right corner and increased its width to 28vw with a larger logo image.
- Ran `npm run check`, `npm run build`, `scripts/CLIENT_REFRESH.py --set true`, and a Playwright smoke screenshot (`output/web-game/shot-0.png`).

## 2026-05-28
- Fixed canvas readout to use the same loudest detected dominant vocal frequency as the red line, so Hz and closest note update together.
- Moved Hz and volume readouts to the upper-right and right-aligned them; closest note now renders right-aligned below those values.
- Lifted sponsor/logo 10vh higher from the bottom-right so it is no longer clipped by the viewport edge.
- Ran `npm run check`, `npm run build`, refresh flag, and Playwright screenshot review.

## 2026-05-28
- Lowered microphone pitch-detection volume gate from `> 6` to `> 3` in `src/audio/microphone.ts`.
- Matched the canvas dominant-frequency gate to `<= 3` in `src/visualizer/spectrumCanvas.ts` so the red line/Hz/note react at the lower threshold.
- Ran `npm run check`, `npm run build`, refresh flag, and Playwright smoke check.

## 2026-05-28
- Turned piano guide tones off by default (`pianoMuted` starts true).
- Renamed the bottom-left audio button labels to `Play Tone` when off and `Mute` when playing, with matching aria labels.
- Made range training/testing tone playback resume the AudioContext immediately before playing notes and boosted the assessment/training tone gain from 0.20 to 0.36 to help with audibility.
- Ran `npm run check`, `npm run build`, refresh flag, and Playwright screenshot review.

## 2026-05-28
- Updated intro title: ggVocals starts 10vh from top, no longer auto-exits on page load, and only collapses after Start microphone is pressed.
- Replaced old logo fade/size-to-zero behavior with a 2s scale-to-0 animation that keeps opacity at 1; title z-index rises while exiting so it can be seen over the canvas.
- Replaced volume readout with target delta Hz: shows how many Hz the detected dominant vocal frequency is away from the active balloon note. Positive delta is orange, negative is red; Hz and note remain right-aligned.
- Ran `npm run check`, `npm run build`, and refresh flag.

## 2026-05-28
- Fixed Play Tone button regression: when `pianoMuted` toggles false, App now calls `pianoGuide.setMuted(false)` before `setTarget(...)`. Previously PianoGuide's internal muted state stayed true after starting muted-by-default, so Play Tone could not start audio.
- Ran `npm run check`, `npm run build`, refresh flag, and Playwright smoke check.

## 2026-05-29
- Easy mode now disregards octave for balloon matching: detected pitch is folded to the octave nearest the active target note before mapping to the red line x-position.
- This lets any octave of the correct note line up with the balloon in easy mode while moderate/hard keep exact octave x-position behavior.
- Ran `npm run check`, `npm run build`, refresh flag, and Playwright smoke screenshot review.

## 2026-05-29
- Changed default difficulty to easy.
- Quantized the detected pitch line to musical notes instead of continuous Hz positions; in easy mode the detected pitch folds to the target octave so any octave of the correct note lands on the balloon.
- Added target octave guide bars for the active note class (e.g. A across octaves in the visible range), with small octave labels.
- Made the detected/user red bar the largest bar and added a note label plus directional arrow/check mark pointing toward the target.
- Ran `npm run check`, `npm run build`, refresh flag, and Playwright screenshot review.
