# ggVocals code inventory

## Purpose

`ggvocals.zmbies.com` is a clean successor to the vocals trainer. It intentionally starts with a small Vite + Solid + TypeScript codebase and does not copy the legacy keyboard/staff trainer.

## Runtime modules

- `src/App.tsx` — app composition and microphone start state.
- `src/audio/microphone.ts` — WebAudio microphone capture, FFT data, volume, peak detection.
- `src/audio/notes.ts` — copied/refactored note math helpers from vocals.
- `src/visualizer/spectrumCanvas.ts` — full-screen canvas rendering. No keyboard or staff is drawn.
- `src/components/VisualizerCanvas.tsx` — animation loop and canvas sizing.
- `src/components/TitleOverlay.tsx` — 3D `ggVocals` / `vocal tuning` overlay.
- `src/components/StartOverlay.tsx` — microphone permission/start overlay. No collecting/filter notification.
- `src/components/RangeOnboarding.tsx` — first-load vocal-range picker and guided pitch assessment for users who select “I don’t know.”
- `src/components/HiddenMenu.tsx` — hidden settings drawer with vocal-range dropdown, including “I don’t know / test me.”
- `src/components/PixelGridBackground.tsx` — Solid/TS SVG pixel-grid renderer with 10s preset cycle and 2s fade-to-black.
- `src/backgrounds/pixelGridPresets.ts` — editable include list for CodePen-inspired pixel-grid presets.
- `src/backgrounds/pixelGrid.css` — pixel-grid presentation, backdrop, and fade styling.
- `src/components/BackgroundCycle.tsx`, `src/backgrounds/backgrounds.ts`, `src/backgrounds/backgrounds.css` — superseded first-pass local background placeholders, retained for reference only.
- `src/styles/app.css` — app shell, canvas, overlay, 3D title, range modal, and hidden menu styles.
- `src/config/vocalRanges.ts` — vocal range definitions, assessment pitch list, classification, and cookie serialization helpers.
- `src/storage/cookies.ts` — permanent cookie get/set helpers.

## Removed from new app

- Piano keyboard.
- Octave controls.
- Staff/clef controls.
- MIDI upload/training prompts.
- Noise collection/filter notification.
- Legacy Pianolizer/WASM runtime.

## CodePen note

The intended reference is sweaver2112's CodePen "Pixel-Grid (SVG Animations)" at `https://codepen.io/sweaver2112/pen/pMPEVN`. The Solid/TS implementation is an original renderer inspired by that pen's SVG grid + preset catalog, with the presets kept as editable includes in `src/backgrounds/pixelGridPresets.ts`.

## Platform scaffolds

- `capacitor.config.ts` plus `native/ios` and `native/android` notes for mobile.
- `src-tauri/tauri.conf.json` plus `native/macos` and `native/windows` notes for desktop.
