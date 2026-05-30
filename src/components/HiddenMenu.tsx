import { createSignal } from 'solid-js'
import { VOCAL_RANGES, formatRange, type KnownVocalRangeId, type StoredVocalRange } from '../config/vocalRanges'
import type { BalloonDifficulty } from '../visualizer/balloonGame'
import type { VisualizationMode } from '../visualizer/spectrumCanvas'

type HiddenMenuProps = {
  range: StoredVocalRange | null
  difficulty: BalloonDifficulty
  visualization: VisualizationMode
  onSelectRange: (id: KnownVocalRangeId | 'unknown') => void
  onSelectDifficulty: (difficulty: BalloonDifficulty) => void
  onSelectVisualization: (mode: VisualizationMode) => void
}

export function HiddenMenu (props: HiddenMenuProps) {
  const [open, setOpen] = createSignal(false)

  return (
    <aside class={`hidden-menu${open() ? ' open' : ''}`}>
      <button class="menu-tab" aria-expanded={open()} aria-label="Open settings menu" onClick={() => setOpen(value => !value)}><span class="clef" aria-hidden="true"><svg viewBox="0 0 32 52" width="25" height="38"><path d="M17 4 C8 11 9 25 19 30 C29 35 27 48 15 48 C4 48 4 36 15 35 C25 34 25 45 16 45 C10 45 10 39 16 39" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M17 4 C21 16 15 25 13 37 C12 43 14 48 18 50" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg></span> Menu</button>
      <div class="menu-panel">
        <label for="vocal-range-select">Vocal range</label>
        <select
          id="vocal-range-select"
          value={props.range?.id ?? 'unknown'}
          onChange={event => props.onSelectRange(event.currentTarget.value as KnownVocalRangeId | 'unknown')}
        >
          <option value="unknown">I don&apos;t know / test me</option>
          {VOCAL_RANGES.map(range => <option value={range.id}>{range.label} ({formatRange(range.lowMidi, range.highMidi)})</option>)}
        </select>
        <p>{props.range ? `${props.range.label}${props.range.lowMidi ? ` · ${formatRange(props.range.lowMidi, props.range.highMidi)}` : ''}` : 'No range saved yet.'}</p>

        <label for="visualization-select">Visualization</label>
        <select
          id="visualization-select"
          value={props.visualization}
          onChange={event => props.onSelectVisualization(event.currentTarget.value as VisualizationMode)}
        >
          <option value="pop-balloon">pop the balloon</option>
          <option value="color-peaks">color peaks</option>
        </select>

        <label for="balloon-difficulty-select">Balloon difficulty</label>
        <select
          id="balloon-difficulty-select"
          value={props.difficulty}
          onChange={event => props.onSelectDifficulty(event.currentTarget.value as BalloonDifficulty)}
        >
          <option value="easy">Easy ±20Hz</option>
          <option value="moderate">Moderate ±10Hz</option>
          <option value="hard">Hard ±1Hz</option>
        </select>
      </div>
    </aside>
  )
}
