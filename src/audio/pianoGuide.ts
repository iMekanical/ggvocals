import { noteFrequency } from './notes'
import type { BalloonGameTarget } from '../visualizer/balloonGame'

type WebAudioWindow = Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext }

export class PianoGuide {
  private context?: AudioContext
  private gain?: GainNode
  private timer?: number
  private activeTargetId = 0
  private target?: BalloonGameTarget
  private muted = false
  private unlocked = false

  constructor () {
    const unlock = () => {
      this.unlocked = true
      if (this.target && !this.muted) void this.setTarget(this.target)
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
  }

  setMuted (muted: boolean): void {
    this.muted = muted
    if (muted) {
      this.stopTimer()
      return
    }
    // Unmute button is a user gesture, so it is safe to unlock audio here.
    this.unlocked = true
    if (this.target) void this.setTarget(this.target)
  }

  async setTarget (target: BalloonGameTarget): Promise<void> {
    this.target = target
    this.activeTargetId = target.id
    if (this.muted || !this.unlocked) return
    await this.ensureContext()
    this.stopTimer()
    const play = () => {
      if (!this.muted) this.playPianoNote(target)
    }
    play()
    this.timer = window.setInterval(play, 1500)
  }

  stop (): void {
    this.stopTimer()
    void this.context?.close()
    this.context = undefined
    this.gain = undefined
  }

  private stopTimer (): void {
    if (this.timer) window.clearInterval(this.timer)
    this.timer = undefined
  }

  private async ensureContext (): Promise<void> {
    const AudioContextCtor = window.AudioContext || (window as WebAudioWindow).webkitAudioContext
    if (!AudioContextCtor) return
    this.context ??= new AudioContextCtor()
    if (this.context.state === 'suspended') await this.context.resume()
    if (!this.gain) {
      this.gain = this.context.createGain()
      this.gain.gain.value = 0.72
      this.gain.connect(this.context.destination)
    }
  }

  private playPianoNote (target: BalloonGameTarget): void {
    if (!this.context || !this.gain) return
    const now = this.context.currentTime
    const output = this.context.createGain()
    output.gain.setValueAtTime(0.0001, now)
    output.gain.exponentialRampToValueAtTime(0.95, now + 0.012)
    output.gain.exponentialRampToValueAtTime(0.42, now + 0.12)
    output.gain.exponentialRampToValueAtTime(0.0001, now + 1.0)
    output.connect(this.gain)

    // Five-octave piano stack. The randomly selected balloon note is dominant;
    // surrounding octaves are quieter reinforcement/harmonics.
    const octaveOffsets = [-24, -12, 0, 12, 24]
    const octaveGains = [0.16, 0.28, 1.0, 0.34, 0.18]
    const partials = [1, 2, 3, 4.01]
    const partialGains = [1, 0.32, 0.13, 0.06]

    octaveOffsets.forEach((offset, octaveIndex) => {
      const root = noteFrequency(target.midi + offset)
      partials.forEach((partial, index) => {
        const osc = this.context!.createOscillator()
        const partialGain = this.context!.createGain()
        osc.type = index === 0 ? 'triangle' : 'sine'
        osc.frequency.setValueAtTime(root * partial, now)
        osc.frequency.exponentialRampToValueAtTime(root * partial * 0.997, now + 1.0)
        partialGain.gain.value = octaveGains[octaveIndex] * partialGains[index]
        osc.connect(partialGain).connect(output)
        osc.start(now)
        osc.stop(now + 1.05)
      })
    })
  }
}
