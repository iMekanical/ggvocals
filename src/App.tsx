import { Show, createEffect, createSignal, onCleanup, onMount } from 'solid-js'
import { MicrophoneAnalyser } from './audio/microphone'
import { PianoGuide } from './audio/pianoGuide'
import { PixelGridBackground } from './components/PixelGridBackground'
import { BottomConnector } from './components/BottomConnector'
import { HiddenMenu } from './components/HiddenMenu'
import { RangeOnboarding } from './components/RangeOnboarding'
import { MutePianoButton } from './components/MutePianoButton'
import { ScoreDisplay } from './components/ScoreDisplay'
import { SkipBalloonButton } from './components/SkipBalloonButton'
import { SponsorBadge } from './components/SponsorBadge'
import { StartOverlay } from './components/StartOverlay'
import { TitleOverlay } from './components/TitleOverlay'
import { VisualizerCanvas } from './components/VisualizerCanvas'
import { createBalloonTarget, scoreForDifficulty, type BalloonDifficulty, type BalloonGameTarget } from './visualizer/balloonGame'
import type { VisualizationMode } from './visualizer/spectrumCanvas'
import { VOCAL_RANGE_COOKIE, parseVocalRange, serializeVocalRange, storedForKnownRange, type KnownVocalRangeId, type StoredVocalRange } from './config/vocalRanges'
import { getCookie, setPermanentCookie } from './storage/cookies'
import './styles/app.css'

export default function App () {
  const [analyser, setAnalyser] = createSignal<MicrophoneAnalyser | null>(null)
  const [active, setActive] = createSignal(false)
  const [introExiting, setIntroExiting] = createSignal(false)
  const [error, setError] = createSignal('')
  const [vocalRange, setVocalRange] = createSignal<StoredVocalRange | null>(null)
  const [rangePromptOpen, setRangePromptOpen] = createSignal(false)
  const [balloonTarget, setBalloonTarget] = createSignal<BalloonGameTarget>(createBalloonTarget())
  const [balloonDifficulty, setBalloonDifficulty] = createSignal<BalloonDifficulty>('easy')
  const [visualizationMode, setVisualizationMode] = createSignal<VisualizationMode>('pop-balloon')
  const [pianoMuted, setPianoMuted] = createSignal(true)
  const [score, setScore] = createSignal(0)
  const pianoGuide = new PianoGuide()

  onMount(() => {
    const stored = parseVocalRange(getCookie(VOCAL_RANGE_COOKIE))
    if (stored) setVocalRange(stored)
  })

  const saveVocalRange = (range: StoredVocalRange) => {
    setVocalRange(range)
    setPermanentCookie(VOCAL_RANGE_COOKIE, serializeVocalRange(range))
    setRangePromptOpen(false)
  }

  const start = async (): Promise<MicrophoneAnalyser | null> => {
    setError('')
    setIntroExiting(true)
    const mic = new MicrophoneAnalyser()
    try {
      await mic.start()
      setAnalyser(mic)
      setActive(true)
      if (!vocalRange()) setRangePromptOpen(true)
      return mic
    } catch (err) {
      mic.stop()
      setError(err instanceof Error ? err.message : 'Microphone unavailable')
      setActive(false)
      setIntroExiting(false)
      return null
    }
  }

  const ensureMic = async (): Promise<MicrophoneAnalyser | null> => analyser() ?? await start()


  createEffect(() => {
    if (pianoMuted()) {
      pianoGuide.setMuted(true)
    } else {
      pianoGuide.setMuted(false)
      void pianoGuide.setTarget(balloonTarget())
    }
  })


  const handleTargetPop = (target: BalloonGameTarget) => {
    setScore(value => value + scoreForDifficulty(balloonDifficulty()))
    window.setTimeout(() => {
      setBalloonTarget(current => current.id === target.id ? createBalloonTarget(current.id) : current)
    }, 900)
  }

  const selectRangeFromMenu = (id: KnownVocalRangeId | 'unknown') => {
    if (id === 'unknown') {
      setRangePromptOpen(true)
      return
    }
    saveVocalRange(storedForKnownRange(id))
  }

  onCleanup(() => {
    analyser()?.stop()
    pianoGuide.stop()
  })

  return (
    <main class={`app-shell${rangePromptOpen() ? ' range-open' : ''}`}>
      <PixelGridBackground disabled={visualizationMode() === 'color-peaks'} />
      <Show when={active()}>
        <BottomConnector />
        <ScoreDisplay score={score()} />
        <VisualizerCanvas analyser={analyser()} active={active()} target={balloonTarget()} difficulty={balloonDifficulty()} visualization={visualizationMode()} onTargetUpdate={setBalloonTarget} onTargetPop={handleTargetPop} />
        <SkipBalloonButton onSkip={() => setBalloonTarget(current => createBalloonTarget(current.id))} />
        <MutePianoButton muted={pianoMuted()} onToggle={() => setPianoMuted(value => !value)} />
      </Show>
      <TitleOverlay exiting={introExiting()} />
      <SponsorBadge />
      <HiddenMenu range={vocalRange()} difficulty={balloonDifficulty()} visualization={visualizationMode()} onSelectRange={selectRangeFromMenu} onSelectDifficulty={setBalloonDifficulty} onSelectVisualization={setVisualizationMode} />
      <Show when={active()}>
        <RangeOnboarding open={rangePromptOpen()} ensureMic={ensureMic} onSave={saveVocalRange} />
      </Show>
      <StartOverlay active={active()} error={error()} onStart={start} />
    </main>
  )
}
