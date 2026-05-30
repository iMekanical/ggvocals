import { createEffect, onCleanup } from 'solid-js'
import type { MicFrame, MicrophoneAnalyser } from '../audio/microphone'
import type { BalloonDifficulty, BalloonGameTarget } from '../visualizer/balloonGame'
import { drawSpectrumCanvas, type VisualizationMode } from '../visualizer/spectrumCanvas'

type VisualizerCanvasProps = {
  analyser: MicrophoneAnalyser | null
  active: boolean
  target: BalloonGameTarget
  difficulty: BalloonDifficulty
  visualization: VisualizationMode
  onTargetUpdate: (target: BalloonGameTarget) => void
  onTargetPop: (target: BalloonGameTarget) => void
}

export function VisualizerCanvas (props: VisualizerCanvasProps) {
  let canvas!: HTMLCanvasElement
  let animation = 0
  let history: MicFrame[] = []

  const resize = () => {
    const ratio = window.devicePixelRatio || 1
    canvas.width = Math.max(800, Math.floor(window.innerWidth * ratio))
    canvas.height = Math.max(480, Math.floor(window.innerHeight * ratio))
  }

  const tick = () => {
    const snapshot = props.analyser?.read() || null
    const now = performance.now()
    if (snapshot) {
      history.push({ at: now, volume: snapshot.volume, hz: snapshot.hz, peaks: snapshot.peaks })
      history = history.filter(frame => now - frame.at < 10000).slice(-720)
    }
    drawSpectrumCanvas(canvas, { history, snapshot, target: props.target, difficulty: props.difficulty, visualization: props.visualization, onTargetUpdate: props.onTargetUpdate, onTargetPop: props.onTargetPop })
    animation = window.requestAnimationFrame(tick)
  }

  createEffect(() => {
    window.cancelAnimationFrame(animation)
    resize()
    tick()
  })

  window.addEventListener('resize', resize, { passive: true })
  onCleanup(() => {
    window.cancelAnimationFrame(animation)
    window.removeEventListener('resize', resize)
  })

  return <canvas ref={canvas} class="visualizer-canvas" aria-label="Vocal tuning visualization" />
}
