export type BackgroundPreset = {
  id: string
  label: string
  className: string
}

// Editable background include list. Add/remove CSS classes in `backgrounds.css`,
// then add matching entries here. The app cycles every 10s with a 2s blackout fade.
export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  { id: 'aurora', label: 'Aurora mesh', className: 'bg-aurora' },
  { id: 'neon-grid', label: 'Neon grid', className: 'bg-neon-grid' },
  { id: 'radial-pulse', label: 'Radial pulse', className: 'bg-radial-pulse' },
  { id: 'vocal-waves', label: 'Vocal waves', className: 'bg-vocal-waves' },
  { id: 'starfield', label: 'Starfield', className: 'bg-starfield' }
]
