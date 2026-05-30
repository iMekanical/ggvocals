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
    const hz = volume > 3 && peaks[0] ? peaks[0].hz : 0
    return { volume, hz, peaks, timeData: this.timeData, frequencyData: this.frequencyData }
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
