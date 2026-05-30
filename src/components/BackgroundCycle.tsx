import { For, createEffect, createSignal, onCleanup } from 'solid-js'
import { BACKGROUND_PRESETS } from '../backgrounds/backgrounds'
import '../backgrounds/backgrounds.css'

const DISPLAY_MS = 10000
const BLACKOUT_MS = 2000

export function BackgroundCycle () {
  const [activeIndex, setActiveIndex] = createSignal(0)
  const [blackout, setBlackout] = createSignal(false)

  createEffect(() => {
    const interval = window.setInterval(() => {
      setBlackout(true)
      window.setTimeout(() => {
        setActiveIndex(index => (index + 1) % BACKGROUND_PRESETS.length)
        setBlackout(false)
      }, BLACKOUT_MS)
    }, DISPLAY_MS + BLACKOUT_MS)
    onCleanup(() => window.clearInterval(interval))
  })

  return (
    <div class={`background-cycle${blackout() ? ' blackout' : ''}`} aria-hidden="true">
      <For each={BACKGROUND_PRESETS}>{(preset, index) => (
        <div class={`background-layer ${preset.className}${index() === activeIndex() ? ' active' : ''}`} />
      )}</For>
    </div>
  )
}
