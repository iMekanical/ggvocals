# ggVocals

Clean Solid/Vite successor for the vocal tuner. This version removes the piano keyboard and staff trainer; the canvas is only the vocal visualization.

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run check
npm run build
```

Production output is in `dist/`.

## Vocal range setup

On first load, ggVocals asks for the singer’s range and stores it in a long-lived cookie named `ggvocals_vocal_range`. If the user selects “I don’t know,” the app plays a short series of reference pitches, listens through the microphone, estimates the closest range, and saves that assessment. The hidden top-right menu includes the same range dropdown and can rerun the assessment.

## Backgrounds

Editable background includes live in:

- `src/backgrounds/pixelGridPresets.ts` — editable CodePen-inspired preset include list
- `src/components/PixelGridBackground.tsx` — Solid/TS SVG pixel-grid renderer
- `src/backgrounds/pixelGrid.css` — pixel-grid presentation/fade styling

The current background system is based on sweaver2112's CodePen "Pixel-Grid (SVG Animations)" and cycles the Ark Starmap, Rain, Rainbow Radiator, Eaters, Stained Glass, RGBY Mixer, Act 2: The Chase, Particles, Fibonacci, Orbital, and The Maze presets every 10 seconds with a 2 second fade to black.

## Deploy nginx

A ready nginx server block is in:

```text
deploy/nginx-ggvocals.zmbies.com.conf
```

Install with root privileges:

```bash
sudo cp deploy/nginx-ggvocals.zmbies.com.conf /etc/nginx/sites-available/ggvocals.zmbies.com
sudo ln -sfn /etc/nginx/sites-available/ggvocals.zmbies.com /etc/nginx/sites-enabled/ggvocals.zmbies.com
sudo nginx -t
sudo systemctl reload nginx
```
