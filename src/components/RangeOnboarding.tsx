import { Show, createMemo, createSignal } from 'solid-js'
import type { MicrophoneAnalyser } from '../audio/microphone'
import { midiFromFrequency, nearestMidiFromFrequency, noteFrequency, noteName } from '../audio/notes'
import {
  ASSESSMENT_PROMPTS,
  VOCAL_RANGES,
  classifyVocalRange,
  formatRange,
  storedForKnownRange,
  type KnownVocalRangeId,
  type StoredVocalRange
} from '../config/vocalRanges'

type RangeOnboardingProps = {
  open: boolean
  ensureMic: () => Promise<MicrophoneAnalyser | null>
  onSave: (range: StoredVocalRange) => void
}

type SessionMode = 'idle' | 'training' | 'testing' | 'complete'

type PitchAssessment = {
  midi: number
  heardMidi: number
  averageDeltaHz: number
  averageDeltaCents: number
}

type AssessmentResult = {
  range: StoredVocalRange
  rangeText: string
  averageDelta: number
  matchedNotes: number
}

const wait = (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms))
const CONFETTI_PIECES = Array.from({ length: 420 }, (_, index) => ({
  index,
  left: `${(index * 37) % 101}%`,
  delay: `${((index * 53) % 120) / 100}s`,
  duration: `${2.7 + ((index * 19) % 120) / 100}s`,
  drift: `${((index * 29) % 241) - 120}px`,
  spin: `${360 + ((index * 43) % 720)}deg`,
  hue: `${(index * 47) % 360}`,
  size: `${6 + ((index * 17) % 11)}px`
}))

export function RangeOnboarding (props: RangeOnboardingProps) {
  const [sessionMode, setSessionMode] = createSignal<SessionMode>('idle')
  const [sessionToken, setSessionToken] = createSignal(0)
  const [currentPitch, setCurrentPitch] = createSignal<number | null>(null)
  const [accepted, setAccepted] = createSignal<number[]>([])
  const [message, setMessage] = createSignal('')
  const [countdownValue, setCountdownValue] = createSignal('')
  const [countdownSubhead, setCountdownSubhead] = createSignal('')
  const [countdownFlip, setCountdownFlip] = createSignal(false)
  const [assessmentResult, setAssessmentResult] = createSignal<AssessmentResult | null>(null)

  const acceptedRange = createMemo(() => {
    const notes = accepted()
    if (!notes.length) return ''
    return formatRange(Math.min(...notes), Math.max(...notes))
  })

  const countdownActive = createMemo(() => Boolean(countdownValue()))

  const saveKnown = (id: KnownVocalRangeId) => props.onSave(storedForKnownRange(id))

  const stopSession = () => {
    setSessionToken(value => value + 1)
    setSessionMode('idle')
    setAssessmentResult(null)
    clearCountdown()
    setCurrentPitch(null)
  }

  const runTraining = async () => {
    const token = sessionToken() + 1
    setSessionToken(token)
    setSessionMode('training')
    setAssessmentResult(null)
    setAccepted([])
    setMessage('Training mode: listen and gently match each whole-step note.')
    const audio = await makeAudioContext()
    if (!audio) {
      setMessage('Tone playback is not available in this browser.')
      setSessionMode('idle')
      return
    }
    for (const [index, prompt] of ASSESSMENT_PROMPTS.entries()) {
      if (sessionToken() !== token) break
      const isLongTone = (index + 1) % 5 === 0
      setCurrentPitch(prompt.midi)
      setMessage(`Training ${prompt.voice}: listen to ${noteName(prompt.midi)}${isLongTone ? ' — long 2 second tone' : ''}.`)
      await runCountdown(prompt.voice)
      if (sessionToken() !== token) break
      if (audio.state === 'suspended') await audio.resume()
      playPitch(audio, prompt.midi, isLongTone ? 2 : 1)
      await wait(isLongTone ? 2400 : 1400)
    }
    await audio.close()
    if (sessionToken() === token) {
      clearCountdown()
      setCurrentPitch(null)
      setMessage('Training complete. Start testing when ready.')
      setSessionMode('idle')
    }
  }

  const runAssessment = async () => {
    const token = sessionToken() + 1
    setSessionToken(token)
    setSessionMode('testing')
    setAccepted([])
    setAssessmentResult(null)
    setMessage('Starting microphone…')
    const mic = await props.ensureMic()
    if (!mic) {
      setMessage('Microphone is needed to assess range. You can still pick a range manually.')
      setSessionMode('idle')
      return
    }

    const AudioContextCtor = window.AudioContext || (window as Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextCtor) {
      setMessage('Tone playback is not available in this browser.')
      setSessionMode('idle')
      return
    }

    const audio = new AudioContextCtor()
    if (audio.state === 'suspended') await audio.resume()
    const found: number[] = []
    const assessments: PitchAssessment[] = []

    for (const prompt of ASSESSMENT_PROMPTS) {
      if (sessionToken() !== token) break
      setCurrentPitch(prompt.midi)
      setMessage(`${prompt.voice}: match ${noteName(prompt.midi)} for 2 seconds.`)
      await runCountdown(prompt.voice)
      if (sessionToken() !== token) break
      if (audio.state === 'suspended') await audio.resume()
      playPitch(audio, prompt.midi)
      const heard = await listenForPitchDelta(mic, prompt.midi, 2000, () => sessionToken() !== token)
      if (heard) {
        assessments.push(heard)
        found.push(heard.heardMidi)
        setAccepted([...found])
        setMessage(`${prompt.voice}: ${noteName(prompt.midi)} delta ${heard.averageDeltaHz.toFixed(1)}Hz / ${Math.round(heard.averageDeltaCents)}¢.`)
      } else {
        setMessage(`${prompt.voice}: I could not detect a stable match for ${noteName(prompt.midi)}.`)
      }
      await wait(350)
    }

    await audio.close()
    if (sessionToken() !== token) return
    setCurrentPitch(null)
    clearCountdown()

    if (found.length < 2) {
      setMessage('I could not hear enough matched notes. Try again closer to the mic, or choose manually.')
      setSessionMode('idle')
      return
    }

    const low = Math.min(...found)
    const high = Math.max(...found)
    const assessed = classifyVocalRange(low, high)
    const averageDelta = assessments.reduce((sum, item) => sum + item.averageDeltaHz, 0) / assessments.length
    const rangeText = formatRange(low, high)
    setAssessmentResult({ range: assessed, rangeText, averageDelta, matchedNotes: found.length })
    setMessage(`Assessment complete: ${assessed.label} (${rangeText}).`)
    setSessionMode('complete')
  }

  return (
    <Show when={props.open}>
      <section class={`range-modal${countdownActive() ? ' countdown-active' : ''}`} role="dialog" aria-modal="true" aria-labelledby="range-title">
        <Show when={sessionMode() === 'complete'}>
          <div class="confetti-field" aria-hidden="true">
            {CONFETTI_PIECES.map(piece => (
              <i
                class="confetti-piece"
                style={{
                  '--confetti-left': piece.left,
                  '--confetti-delay': piece.delay,
                  '--confetti-duration': piece.duration,
                  '--confetti-drift': piece.drift,
                  '--confetti-spin': piece.spin,
                  '--confetti-hue': piece.hue,
                  '--confetti-size': piece.size
                }}
              />
            ))}
          </div>
        </Show>
        <Show when={countdownActive()}>
          <div class="assessment-countdown" aria-live="assertive">
            <div class="countdown-ready">Ready?</div>
            <div class="countdown-subhead">{countdownSubhead()}</div>
            <div class={`countdown-number ${countdownFlip() ? 'tick-a' : 'tick-b'}`}>{countdownValue()}</div>
          </div>
        </Show>
        <div class="range-card">
          <p class="eyebrow">first run setup</p>
          <h2 id="range-title">What is your vocal range?</h2>
          <p class="range-copy">This helps ggVocals tune the visualization to your voice. You can change it later in the hidden menu.</p>
          <Show
            when={assessmentResult()}
            fallback={
              <>
                <div class="range-grid">
                  {VOCAL_RANGES.map(range => (
                    <button class="range-choice" onClick={() => saveKnown(range.id)}>
                      <strong>{range.label}</strong>
                      <span>{formatRange(range.lowMidi, range.highMidi)}</span>
                    </button>
                  ))}
                </div>
                <div class="assessment-actions">
                  <button class="unknown-choice" disabled={sessionMode() === 'training'} onClick={runTraining}>
                    {sessionMode() === 'training' ? 'Training…' : 'Train first'}
                  </button>
                  <button class="unknown-choice" disabled={sessionMode() === 'testing'} onClick={runAssessment}>
                    {sessionMode() === 'testing' ? 'Testing…' : "Test my range"}
                  </button>
                  <Show when={sessionMode() === 'training' || sessionMode() === 'testing'}>
                    <button class="stop-assessment" onClick={stopSession}>Stop</button>
                  </Show>
                </div>
              </>
            }
          >
            {result => (
              <div class="assessment-result">
                <p class="result-kicker">assessment complete</p>
                <h3>{result().range.label}</h3>
                <div class="result-range">{result().rangeText}</div>
                <p>
                  Matched {result().matchedNotes} notes with an average delta of {result().averageDelta.toFixed(1)}Hz.
                  This has been tuned for your vocal visualization.
                </p>
                <div class="assessment-actions result-actions">
                  <button class="unknown-choice" onClick={() => props.onSave(result().range)}>Save and continue</button>
                  <button class="unknown-choice" onClick={runAssessment}>Test again</button>
                </div>
              </div>
            )}
          </Show>
          <Show when={!assessmentResult() && message()}>
            <p class="range-status">
              <Show when={currentPitch()}>{pitch => <span class="pitch-pill">{noteName(pitch())}</span>}</Show>
              {message()}
              <Show when={acceptedRange()}>{range => <span class="detected-range"> heard {range()}</span>}</Show>
            </p>
          </Show>
          <Show when={assessmentResult()}>
            <p class="range-status result-status">
              {message()}
            </p>
          </Show>
        </div>
      </section>
    </Show>
  )

  async function runCountdown (voice: string): Promise<void> {
    setCountdownSubhead(`${voice} note`)
    for (const value of ['3', '2', '1']) {
      setCountdownValue(value)
      setCountdownFlip(flag => !flag)
      await wait(1000)
    }
    clearCountdown()
  }

  function clearCountdown (): void {
    setCountdownValue('')
    setCountdownSubhead('')
  }
}

async function makeAudioContext (): Promise<AudioContext | null> {
  const AudioContextCtor = window.AudioContext || (window as Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextCtor) return null
  const audio = new AudioContextCtor()
  if (audio.state === 'suspended') await audio.resume()
  return audio
}

function playPitch (audio: AudioContext, midi: number, durationSeconds = 1.85): void {
  const root = noteFrequency(midi)
  const output = audio.createGain()
  const now = audio.currentTime
  const releaseAt = now + durationSeconds
  output.gain.setValueAtTime(0.0001, now)
  output.gain.exponentialRampToValueAtTime(0.36, now + 0.03)
  output.gain.exponentialRampToValueAtTime(0.0001, releaseAt)
  output.connect(audio.destination)

  for (const [partial, level] of [[1, 1], [2, 0.28], [3, 0.1]] as const) {
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    oscillator.type = partial === 1 ? 'triangle' : 'sine'
    oscillator.frequency.value = root * partial
    gain.gain.value = level
    oscillator.connect(gain).connect(output)
    oscillator.start(now)
    oscillator.stop(releaseAt + 0.05)
  }
}

async function listenForPitchDelta (mic: MicrophoneAnalyser, targetMidi: number, durationMs: number, cancelled: () => boolean): Promise<PitchAssessment | null> {
  const targetHz = noteFrequency(targetMidi)
  const samples: Array<{ hz: number, deltaHz: number, deltaCents: number, midi: number }> = []
  const start = performance.now()
  while (performance.now() - start < durationMs) {
    if (cancelled()) return null
    const snapshot = mic.read()
    if (snapshot?.hz) {
      const deltaHz = snapshot.hz - targetHz
      const deltaCents = 1200 * Math.log2(snapshot.hz / targetHz)
      if (Math.abs(deltaCents) <= 250) {
        samples.push({ hz: snapshot.hz, deltaHz, deltaCents, midi: nearestMidiFromFrequency(snapshot.hz) })
      }
    }
    await wait(70)
  }
  if (samples.length < 4) return null
  const averageHz = samples.reduce((sum, sample) => sum + sample.hz, 0) / samples.length
  return {
    midi: targetMidi,
    heardMidi: Math.round(midiFromFrequency(averageHz)),
    averageDeltaHz: samples.reduce((sum, sample) => sum + Math.abs(sample.deltaHz), 0) / samples.length,
    averageDeltaCents: samples.reduce((sum, sample) => sum + Math.abs(sample.deltaCents), 0) / samples.length
  }
}
