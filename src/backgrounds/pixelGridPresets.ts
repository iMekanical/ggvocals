export type PixelGridMode =
  | 'ark-starmap'
  | 'raindrops'
  | 'eaters'
  | 'glass'
  | 'radiator'
  | 'rgby'
  | 'chasers'
  | 'particles'
  | 'fibonacci'
  | 'orbital'
  | 'maze'

export type PixelGridPreset = {
  id: string
  label: string
  mode: PixelGridMode
  base: string
  accents: readonly string[]
  cellGap?: number
  background?: string
}

// Editable include list for the SVG pixel-grid animation presets.
// Reference/inspiration: sweaver2112's CodePen "Pixel-Grid (SVG Animations)".
// We keep this as native Solid/TS data so themes can be edited without touching
// the renderer. The app shows each preset for 10s, then fades to black for 2s.
export const PIXEL_GRID_PRESETS: readonly PixelGridPreset[] = [
  {
    id: 'glass',
    label: 'Stained Glass',
    mode: 'glass',
    base: 'rgba(10, 0, 0, 0.06)',
    accents: ['#ef4444', '#f59e0b', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899'],
    cellGap: 4,
    background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,.12), transparent 45%), #030006'
  },
  {
    id: 'ark-starmap',
    label: 'Ark Starmap',
    mode: 'ark-starmap',
    base: 'rgba(48, 69, 95, 0.45)',
    accents: ['rgba(48,69,95,.55)', 'rgba(48,69,95,.68)', 'rgba(48,69,95,.82)', '#dbeafe'],
    background: 'radial-gradient(circle at 30% 25%, rgba(125, 211, 252, .18), transparent 28%), radial-gradient(circle at 70% 70%, rgba(129, 140, 248, .16), transparent 34%), #020617'
  },
  {
    id: 'raindrops',
    label: 'Rain',
    mode: 'raindrops',
    base: 'rgba(26, 45, 67, 0.50)',
    accents: ['rgba(147,197,253,.88)', 'rgba(59,130,246,.65)', 'rgba(14,165,233,.5)'],
    background: 'linear-gradient(180deg, #020617, #0f172a 55%, #111827)'
  },
  {
    id: 'radiator',
    label: 'Rainbow Radiator',
    mode: 'radiator',
    base: 'rgba(0, 0, 0, 0.92)',
    accents: ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#8b5cf6', '#f472b6']
  },
  {
    id: 'eaters',
    label: 'Eaters',
    mode: 'eaters',
    base: 'rgba(48, 69, 95, 0.60)',
    accents: ['rgba(52, 70, 99, .95)', '#000', '#111827', '#38bdf8']
  },
  {
    id: 'rgby',
    label: 'RGBY Mixer',
    mode: 'rgby',
    base: 'rgba(0, 0, 0, 0.94)',
    accents: ['rgba(255,0,0,.82)', 'rgba(0,0,255,.82)', 'rgba(243,239,25,.82)', 'rgba(82,197,16,.82)']
  },
  {
    id: 'chasers',
    label: 'Act 2: The Chase',
    mode: 'chasers',
    base: 'rgba(0, 0, 0, 0.92)',
    accents: ['#f43f5e', '#22d3ee', '#a78bfa', '#facc15', '#34d399']
  },
  {
    id: 'particles',
    label: 'Particles',
    mode: 'particles',
    base: 'rgba(10, 10, 24, .36)',
    accents: ['rgba(86,86,149,.42)', 'rgba(129,140,248,.55)', 'rgba(255,255,255,.45)'],
    background: 'radial-gradient(circle at 20% 30%, rgba(255,255,255,.18) 0 1px, transparent 1.5px) 0 0 / 90px 90px, radial-gradient(circle at 80% 70%, rgba(125,211,252,.22), transparent 34%), #050510'
  },
  {
    id: 'fibonacci',
    label: 'Fibonacci',
    mode: 'fibonacci',
    base: 'rgba(0, 0, 0, .94)',
    accents: ['#f8fafc', '#fde68a', '#fca5a5', '#93c5fd', '#c4b5fd']
  },
  {
    id: 'orbital',
    label: 'Orbital',
    mode: 'orbital',
    base: 'rgba(10, 0, 0, .08)',
    accents: ['#2563eb', '#06b6d4', '#a78bfa', '#f472b6'],
    background: 'radial-gradient(circle at 50% 50%, rgba(37,99,235,.2), transparent 28%), radial-gradient(circle at 45% 55%, rgba(168,85,247,.16), transparent 42%), #01030a'
  },
  {
    id: 'maze',
    label: 'The Maze',
    mode: 'maze',
    base: '#000',
    accents: ['#eeba11', '#22d3ee', '#f8abb8', '#ec0606', '#ffffff']
  }
]
