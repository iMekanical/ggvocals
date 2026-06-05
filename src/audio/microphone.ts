type WebAudioWindow = Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext }

export type FrequencyPeak = {
  hz: number
  value: number
}

export type MicFrame = {
  at: number
  volume: number
  hz: number
  peaks: FrequencyPeak[]
}

export type MicSnapshot = {
  volume: number
  hz: number
  pitchMethod: 'mpm' | 'fft' | 'none'
  pitchClarity: number
  peaks: FrequencyPeak[]
  timeData: Float32Array<ArrayBuffer>
  frequencyData: Uint8Array<ArrayBuffer>
}

export class MicrophoneAnalyser {
  private context?: AudioContext
  private stream?: MediaStream
  private source?: MediaStreamAudioSourceNode
  private analyser?: AnalyserNode
  private timeData?: Float32Array<ArrayBuffer>
  private frequencyData?: Uint8Array<ArrayBuffer>

  async start (): Promise<void> {
    if (this.analyser) return
    const AudioContextCtor = window.AudioContext || (window as WebAudioWindow).webkitAudioContext
    if (!AudioContextCtor) throw new Error('WebAudio is unavailable in this browser')
    this.context = new AudioContextCtor()
    if (this.context.state === 'suspended') await this.context.resume()
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    })
    this.source = this.context.createMediaStreamSource(this.stream)
    this.analyser = this.context.createAnalyser()
    this.analyser.fftSize = 4096
    this.analyser.smoothingTimeConstant = 0.12
    this.timeData = new Float32Array(this.analyser.fftSize) as Float32Array<ArrayBuffer>
    this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount) as Uint8Array<ArrayBuffer>
    this.source.connect(this.analyser)
  }

  stop (): void {
    this.stream?.getTracks().forEach(track => track.stop())
    this.source?.disconnect()
    void this.context?.close()
    this.context = undefined
    this.stream = undefined
    this.source = undefined
    this.analyser = undefined
    this.timeData = undefined
    this.frequencyData = undefined
  }

  read (): MicSnapshot | null {
    if (!this.context || !this.analyser || !this.timeData || !this.frequencyData) return null
    this.analyser.getFloatTimeDomainData(this.timeData)
    this.analyser.getByteFrequencyData(this.frequencyData)
    const volume = calculateVolume(this.timeData)
    const peaks = detectFftPeaks(this.frequencyData, this.context.sampleRate, this.analyser.fftSize)
    const mpm = volume > 3 ? detectMpmPitch(this.timeData, this.context.sampleRate) : { hz: 0, clarity: 0 }
    const useMpm = mpm.hz > 0 && mpm.clarity >= 0.72
    const hz = useMpm ? mpm.hz : volume > 3 && peaks[0] ? peaks[0].hz : 0
    const pitchMethod = useMpm ? 'mpm' : hz ? 'fft' : 'none'
    return { volume, hz, pitchMethod, pitchClarity: useMpm ? mpm.clarity : 0, peaks, timeData: this.timeData, frequencyData: this.frequencyData }
  }
}

function calculateVolume (timeData: Float32Array): number {
  let sumSquares = 0
  for (let i = 0; i < timeData.length; i++) sumSquares += timeData[i] * timeData[i]
  return Math.round(Math.sqrt(sumSquares / timeData.length) * 1000)
}

function detectFftPeaks (frequencyData: Uint8Array, sampleRate: number, fftSize: number): FrequencyPeak[] {
  const peaks: FrequencyPeak[] = []
  const minHz = 55
  const maxHz = 1400
  const minBin = Math.max(1, Math.floor(minHz * fftSize / sampleRate))
  const maxBin = Math.min(frequencyData.length - 2, Math.ceil(maxHz * fftSize / sampleRate))
  for (let bin = minBin; bin <= maxBin; bin++) {
    const value = frequencyData[bin]
    if (value < 18) continue
    if (value >= frequencyData[bin - 1] && value >= frequencyData[bin + 1]) {
      const hz = bin * sampleRate / fftSize
      peaks.push({ hz, value })
    }
  }
  return peaks.sort((a, b) => b.value - a.value).slice(0, 8)
}

function detectMpmPitch (timeData: Float32Array, sampleRate: number): { hz: number, clarity: number } {
  const minHz = 55
  const maxHz = 1400
  const clarityCutoff = 0.72
  const sampleCount = Math.min(2048, timeData.length)
  const offset = timeData.length - sampleCount
  const minTau = Math.max(2, Math.floor(sampleRate / maxHz))
  const maxTau = Math.min(sampleCount - 2, Math.ceil(sampleRate / minHz))
  const nsdf = new Float32Array(maxTau + 1)

  for (let tau = 0; tau <= maxTau; tau++) {
    let acf = 0
    let divisor = 0
    const limit = sampleCount - tau
    for (let i = 0; i < limit; i++) {
      const a = timeData[offset + i]
      const b = timeData[offset + i + tau]
      acf += a * b
      divisor += a * a + b * b
    }
    nsdf[tau] = divisor > 0 ? (2 * acf) / divisor : 0
  }

  const peaks: Array<{ tau: number, value: number }> = []
  let tau = minTau
  while (tau <= maxTau) {
    while (tau <= maxTau && nsdf[tau] <= 0) tau++
    if (tau > maxTau) break
    let maxValue = -Infinity
    let maxPosition = tau
    while (tau <= maxTau && nsdf[tau] > 0) {
      if (nsdf[tau] > maxValue) {
        maxValue = nsdf[tau]
        maxPosition = tau
      }
      tau++
    }
    if (maxValue > clarityCutoff) peaks.push({ tau: maxPosition, value: maxValue })
  }

  if (!peaks.length) return { hz: 0, clarity: 0 }
  const best = peaks.reduce((winner, peak) => peak.value > winner.value ? peak : winner, peaks[0])
  const refinedTau = parabolicTau(nsdf, best.tau)
  const hz = refinedTau > 0 ? sampleRate / refinedTau : 0
  if (hz < minHz || hz > maxHz) return { hz: 0, clarity: 0 }
  return { hz, clarity: best.value }
}

function parabolicTau (values: Float32Array, tau: number): number {
  if (tau <= 0 || tau >= values.length - 1) return tau
  const left = values[tau - 1]
  const center = values[tau]
  const right = values[tau + 1]
  const divisor = left - 2 * center + right
  if (Math.abs(divisor) < 1e-12) return tau
  return tau + 0.5 * (left - right) / divisor
}
