import type { MicFrame, MicSnapshot } from '../audio/microphone'
import { midiFromFrequency, nearestMidiFromFrequency, noteName } from '../audio/notes'
import { BALLOON_DIFFICULTY_HZ, BALLOON_NOTE_MIDI, displayNoteOnly, type BalloonDifficulty, type BalloonGameTarget } from './balloonGame'

export type SpectrumState = {
  history: MicFrame[]
  snapshot: MicSnapshot | null
  target: BalloonGameTarget
  difficulty: BalloonDifficulty
  visualization: VisualizationMode
  onTargetUpdate: (target: BalloonGameTarget) => void
  onTargetPop: (target: BalloonGameTarget) => void
}

export type VisualizationMode = 'pop-balloon' | 'color-peaks'

let smoothedPitchLineX: number | null = null
let lastPitchLineAt = 0
let lastVisualization: VisualizationMode | null = null

export function drawSpectrumCanvas (canvas: HTMLCanvasElement, state: SpectrumState): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const width = canvas.width
  const height = canvas.height
  ctx.clearRect(0, 0, width, height)
  if (lastVisualization !== state.visualization) {
    spectrumDepthWaves = []
    lastSpectrumDepthAt = 0
    lastVisualization = state.visualization
  }
  drawBackdrop(ctx, width, height)
  if (state.visualization === 'color-peaks') {
    drawSpectrumDepthLines(ctx, width, height, state.snapshot)
    drawColorPeaksTargetPointer(ctx, width, height, state.target)
  } else {
    drawFrequencyBars(ctx, width, height, state.snapshot)
    drawBalloonGame(ctx, width, height, state.snapshot, state.target, state.difficulty, state.onTargetUpdate, state.onTargetPop)
  }
  drawReadout(ctx, width, height, state.snapshot, state.target)
}

function drawBackdrop (ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const gradient = ctx.createRadialGradient(width * 0.5, height * 0.45, 0, width * 0.5, height * 0.5, Math.max(width, height) * 0.72)
  gradient.addColorStop(0, 'rgba(14, 165, 233, 0.08)')
  gradient.addColorStop(0.45, 'rgba(99, 102, 241, 0.045)')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.18)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
}

function drawFrequencyBars (ctx: CanvasRenderingContext2D, width: number, height: number, snapshot: MicSnapshot | null): void {
  if (!snapshot) return
  const data = snapshot.frequencyData
  const bars = 96
  const bottom = height * 0.84
  for (let i = 0; i < bars; i++) {
    const idx = Math.floor((i / bars) ** 1.8 * (data.length * 0.28))
    const value = data[idx] / 255
    const barHeight = Math.max(8, value * height * 0.76)
    const x = (i / bars) * width
    const barWidth = width / bars * 0.9
    const hue = 185 + value * 120
    ctx.fillStyle = 'rgb(255, 255, 255)'
    ctx.fillRect(x, bottom - barHeight, barWidth, barHeight)
  }
}

function drawPitchTrace (ctx: CanvasRenderingContext2D, width: number, height: number, history: MicFrame[]): void {
  if (history.length < 2) return
  const now = performance.now()
  const windowMs = 4200
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = Math.max(7, width / 150)
  for (let i = 1; i < history.length; i++) {
    const prev = history[i - 1]
    const frame = history[i]
    if (!prev.hz || !frame.hz) continue
    const ageA = now - prev.at
    const ageB = now - frame.at
    if (ageA > windowMs || ageB > windowMs) continue
    const alpha = Math.max(0, 1 - Math.max(ageA, ageB) / windowMs)
    const x1 = width - (ageA / windowMs) * width
    const x2 = width - (ageB / windowMs) * width
    const y1 = pitchY(prev.hz, height)
    const y2 = pitchY(frame.hz, height)
    ctx.globalAlpha = alpha
    ctx.strokeStyle = 'rgb(255, 255, 255)'
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
  ctx.restore()
}

type DepthWave = {
  at: number
  points: Array<{ x: number, y: number, value: number }>
  maxValue: number
}

let spectrumDepthWaves: DepthWave[] = []
let lastSpectrumDepthAt = 0

function drawSpectrumDepthLines (ctx: CanvasRenderingContext2D, width: number, height: number, snapshot: MicSnapshot | null): void {
  if (!snapshot) return
  const now = performance.now()
  if (now - lastSpectrumDepthAt >= 125) {
    const { points, maxValue } = spectrumPoints(width, height, snapshot)
    if (points.length > 1) spectrumDepthWaves.push({ at: now, points, maxValue })
    lastSpectrumDepthAt = now
  }
  spectrumDepthWaves = spectrumDepthWaves.filter(wave => now - wave.at <= 5000)
  const vanishingPoint = { x: width * 0.72, y: height * 0.06 }
  for (const wave of spectrumDepthWaves) {
    const age = Math.max(0, Math.min(5000, now - wave.at))
    const z = age / 5000 * 3.2
    const alpha = Math.max(0, 1 - age / 5000)
    const projected = wave.points.map(point => ({ ...projectDepthPoint(point.x, point.y, z, vanishingPoint), value: point.value }))
    drawSpectrumWave(ctx, projected, Math.max(1.5, width / 420 * (1 / (1 + z))), alpha, wave.maxValue)
  }
}

function spectrumPoints (width: number, height: number, snapshot: MicSnapshot): { points: Array<{ x: number, y: number, value: number }>, maxValue: number } {
  const data = snapshot.frequencyData
  const bars = 96
  const bottom = height * 0.84
  const points: Array<{ x: number, y: number, value: number }> = []
  let maxValue = 0
  for (let i = 0; i < bars; i++) {
    const idx = Math.floor((i / bars) ** 1.8 * (data.length * 0.28))
    const value = data[idx]
    maxValue = Math.max(maxValue, value)
    const normalized = value / 255
    points.push({ x: (i / (bars - 1)) * width, y: bottom - Math.max(8, normalized * height * 0.76), value })
  }
  return { points, maxValue }
}

function drawSpectrumWave (ctx: CanvasRenderingContext2D, points: Array<{ x: number, y: number, value: number }>, lineWidth: number, alpha: number, maxValue: number): void {
  if (points.length < 2) return
  const redThreshold = maxValue * 0.9
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.lineWidth = lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.shadowBlur = Math.max(10, lineWidth * 5)
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const point = points[i]
    const isHot = maxValue > 0 && (prev.value >= redThreshold || point.value >= redThreshold)
    const hue = 195 + (i / points.length) * 125
    ctx.strokeStyle = isHot ? '#ff1744' : `hsl(${hue}, 100%, 62%)`
    ctx.shadowColor = isHot ? '#ff1744' : `hsl(${hue}, 100%, 58%)`
    ctx.beginPath()
    ctx.moveTo(prev.x, prev.y)
    ctx.lineTo(point.x, point.y)
    ctx.stroke()
  }
  ctx.restore()
}

function projectDepthPoint (x: number, y: number, z: number, vanishingPoint: { x: number, y: number }) {
  const perspective = 1 / (1 + z)
  const angleDrift = z * 18
  return {
    x: vanishingPoint.x + (x - vanishingPoint.x) * perspective + angleDrift,
    y: vanishingPoint.y + (y - vanishingPoint.y) * perspective - z * 8
  }
}

function drawColorPeaksTargetPointer (ctx: CanvasRenderingContext2D, width: number, height: number, target: BalloonGameTarget): void {
  const x = pitchXFromMidi(target.midi, width)
  const y = height * 0.16
  const label = `Target ${displayNoteOnly(target.note)}`
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `1000 ${Math.max(24, Math.min(width, height) * 0.055)}px system-ui, sans-serif`
  const textWidth = ctx.measureText(label).width
  const padX = Math.max(16, width * 0.018)
  const boxW = textWidth + padX * 2
  const boxH = Math.max(42, Math.min(width, height) * 0.082)
  const boxX = Math.max(8, Math.min(width - boxW - 8, x - boxW / 2))
  const boxY = y - boxH / 2

  ctx.shadowColor = '#f97316'
  ctx.shadowBlur = 22
  ctx.fillStyle = 'rgba(251, 146, 60, 0.24)'
  roundRect(ctx, boxX, boxY, boxW, boxH, boxH * 0.34)
  ctx.fill()
  ctx.strokeStyle = '#fb923c'
  ctx.lineWidth = Math.max(3, width / 250)
  ctx.stroke()

  ctx.shadowColor = '#ffffff'
  ctx.shadowBlur = 10
  ctx.fillStyle = '#ffffff'
  ctx.fillText(label, boxX + boxW / 2, boxY + boxH / 2)

  ctx.shadowColor = '#fb923c'
  ctx.shadowBlur = 18
  ctx.strokeStyle = '#fb923c'
  ctx.fillStyle = '#fb923c'
  ctx.lineWidth = Math.max(5, width / 180)
  ctx.beginPath()
  ctx.moveTo(x, boxY + boxH + 6)
  ctx.lineTo(x, height * 0.93)
  ctx.stroke()
  const arrowY = height * 0.93
  const arrowSize = Math.max(15, width / 36)
  ctx.beginPath()
  ctx.moveTo(x, arrowY)
  ctx.lineTo(x - arrowSize * 0.48, arrowY - arrowSize)
  ctx.lineTo(x + arrowSize * 0.48, arrowY - arrowSize)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawBalloonGame (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: MicSnapshot | null,
  target: BalloonGameTarget,
  difficulty: BalloonDifficulty,
  onTargetUpdate: (target: BalloonGameTarget) => void,
  onTargetPop: (target: BalloonGameTarget) => void
): void {
  const now = performance.now()
  const balloon = balloonMetrics(width, height, target)
  const toleranceHz = BALLOON_DIFFICULTY_HZ[difficulty]
  const dominantHz = dominantVocalFrequency(snapshot)
  const currentX = smoothedDominantPitchX(dominantHz, width, difficulty, target)
  const lineOnBalloon = currentX !== null && Math.abs(currentX - balloon.x) <= frequencyTolerancePixels(target.frequency, toleranceHz, width)
  const nextTarget = { ...target }

  if (!nextTarget.poppedAt) {
    if (lineOnBalloon) {
      nextTarget.overlapStartedAt ??= now
      if (now - nextTarget.overlapStartedAt >= 2000) {
        nextTarget.poppedAt = now
        onTargetPop(nextTarget)
      }
    } else {
      nextTarget.overlapStartedAt = null
    }
    if (nextTarget.overlapStartedAt !== target.overlapStartedAt || nextTarget.poppedAt !== target.poppedAt) onTargetUpdate(nextTarget)
  }

  drawTargetOctaveBars(ctx, width, height, target)
  drawRedPitchLine(ctx, width, height, currentX, dominantHz, target, difficulty)

  if (nextTarget.poppedAt) {
    const pop = Math.min(1, (now - nextTarget.poppedAt) / 700)
    drawBurstBalloon(ctx, balloon.x, balloon.y, balloon.scale, pop)
  } else {
    const heldMs = nextTarget.overlapStartedAt ? now - nextTarget.overlapStartedAt : 0
    drawWholeBalloon(ctx, balloon.x, balloon.y, balloon.scale, Math.sin(now / 760) * 0.035, displayNoteOnly(target.note), heldMs / 2000)
  }
}

function balloonMetrics (width: number, height: number, target: BalloonGameTarget) {
  const scale = Math.max(1.08, Math.min(width, height) / 470)
  const radius = 48 * scale
  const bob = Math.sin(performance.now() / 520 + target.id) * 7 * scale
  return {
    x: target.normalizedX * width,
    y: height * 0.38 + bob,
    scale,
    radius
  }
}

function drawTargetOctaveBars (ctx: CanvasRenderingContext2D, width: number, height: number, target: BalloonGameTarget): void {
  const targetPitchClass = ((target.midi % 12) + 12) % 12
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.font = `900 ${Math.max(14, Math.min(width, height) * 0.026)}px system-ui, sans-serif`
  for (const midi of BALLOON_NOTE_MIDI) {
    if (midi % 12 !== targetPitchClass) continue
    const x = pitchXFromMidi(midi, width)
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.78)'
    ctx.shadowColor = '#fb923c'
    ctx.shadowBlur = 18
    ctx.lineWidth = Math.max(5, width / 210)
    ctx.beginPath()
    ctx.moveTo(x, height)
    ctx.lineTo(x, 0)
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    ctx.fillText(`${displayNoteOnly(noteName(midi))}${Math.floor(midi / 12) - 1}`, x, height * 0.965)
  }
  ctx.restore()
}

function drawRedPitchLine (ctx: CanvasRenderingContext2D, width: number, height: number, x: number | null, hz: number, target: BalloonGameTarget, difficulty: BalloonDifficulty): void {
  if (x === null) return
  const lineX = x
  const detectedMidi = hz ? displayedDetectedMidi(hz, difficulty, target) : 0
  const detectedNote = detectedMidi ? displayNoteOnly(noteName(detectedMidi)) : '—'
  const arrow = hz ? targetArrow(detectedMidi, target.midi) : ''
  const glow = hz ? 24 : 10
  ctx.save()
  ctx.strokeStyle = '#ff0000'
  ctx.shadowColor = '#ff0000'
  ctx.shadowBlur = glow
  ctx.lineWidth = Math.max(16, width / 95 + 10)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(lineX, height)
  ctx.lineTo(lineX, 0)
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = Math.max(4, width / 260 + 3)
  ctx.beginPath()
  ctx.moveTo(lineX, height)
  ctx.lineTo(lineX, 0)
  ctx.stroke()
  ctx.font = `1000 ${Math.max(28, Math.min(width, height) * 0.07)}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillStyle = '#fff'
  ctx.shadowColor = '#000'
  ctx.shadowBlur = 12
  ctx.fillText(`${detectedNote} ${arrow}`, Math.max(width * 0.08, Math.min(width * 0.92, lineX)), height * 0.18)
  ctx.restore()
}


function drawWholeBalloon (ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, rotate: number, label = '', holdProgress = 0): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rotate)
  ctx.scale(scale, scale)
  const body = ctx.createRadialGradient(-16, -24, 4, 0, 0, 56)
  body.addColorStop(0, '#ff9aa0')
  body.addColorStop(0.38, '#ef4444')
  body.addColorStop(1, '#991b1b')
  ctx.fillStyle = body
  ctx.strokeStyle = 'rgb(255,255,255)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 52)
  ctx.bezierCurveTo(-48, 42, -50, -20, -18, -52)
  ctx.bezierCurveTo(12, -82, 60, -52, 54, -10)
  ctx.bezierCurveTo(50, 28, 26, 49, 4, 52)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  if (holdProgress > 0) {
    ctx.strokeStyle = '#ff0000'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(0, -10, 62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, holdProgress))
    ctx.stroke()
  }

  if (label) {
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = 'rgba(0,0,0,.75)'
    ctx.lineWidth = 6
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '900 24px system-ui, sans-serif'
    ctx.strokeText(label, 5, -6)
    ctx.fillText(label, 5, -6)
  }

  ctx.fillStyle = 'rgb(255,255,255)'
  ctx.beginPath()
  ctx.ellipse(-20, -34, 8, 18, 0.55, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#b91c1c'
  ctx.strokeStyle = '#7f1d1d'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(-6, 50)
  ctx.quadraticCurveTo(0, 62, 10, 52)
  ctx.quadraticCurveTo(2, 56, -6, 50)
  ctx.fill()
  ctx.stroke()

  ctx.strokeStyle = 'rgb(255,255,255)'
  ctx.lineWidth = 1.15
  ctx.beginPath()
  ctx.moveTo(2, 56)
  ctx.bezierCurveTo(-8, 78, 14, 84, 0, 108)
  ctx.bezierCurveTo(-12, 130, 20, 136, 5, 160)
  ctx.stroke()
  ctx.restore()
}

function drawBurstBalloon (ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, pop: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.globalAlpha = Math.max(0, 1 - pop * 0.85)
  const shards = [
    [-12, -46, -54, -62, -30, -12], [6, -38, 45, -58, 26, -8],
    [-8, 4, -58, 18, -18, 34], [14, 8, 58, 20, 22, 36],
    [0, 46, -22, 86, 20, 78], [-26, -8, -74, -22, -34, 12],
    [28, -14, 78, -20, 38, 12]
  ]
  for (const [ax, ay, bx, by, cx, cy] of shards) {
    ctx.beginPath()
    ctx.moveTo(ax * (1 + pop * 0.25), ay * (1 + pop * 0.25))
    ctx.lineTo(bx * (1 + pop * 0.55), by * (1 + pop * 0.55))
    ctx.lineTo(cx * (1 + pop * 0.4), cy * (1 + pop * 0.4))
    ctx.closePath()
    ctx.fillStyle = pop > 0.45 ? '#f87171' : '#dc2626'
    ctx.strokeStyle = 'rgb(255,255,255)'
    ctx.lineWidth = 1.5
    ctx.fill()
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgb(255,255,255)'
  ctx.lineWidth = 2
  for (let i = 0; i < 11; i++) {
    const angle = (i / 11) * Math.PI * 2
    const inner = 22 + pop * 14
    const outer = 48 + pop * 62
    ctx.beginPath()
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner)
    ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer)
    ctx.stroke()
  }
  ctx.restore()
}

function drawReadout (ctx: CanvasRenderingContext2D, width: number, height: number, snapshot: MicSnapshot | null, target: BalloonGameTarget): void {
  const hz = dominantVocalFrequency(snapshot)
  const note = hz ? noteName(nearestMidiFromFrequency(hz)) : '—'
  const deltaHz = hz ? nearestTargetDeltaHz(hz, target.frequency) : 0
  const deltaLabel = hz ? `${deltaHz >= 0 ? '+' : ''}${deltaHz.toFixed(1)} Hz` : '— Hz'
  const right = width * 0.96
  const top = height * 0.04
  ctx.save()
  ctx.textBaseline = 'top'
  ctx.textAlign = 'right'
  ctx.fillStyle = 'rgb(255,255,255)'
  ctx.font = `900 ${Math.max(22, Math.min(width, height) * 0.045)}px system-ui, sans-serif`
  ctx.fillText(`${Math.round(hz)} Hz`, right, top)
  ctx.fillStyle = deltaHz >= 0 ? '#fb923c' : '#ef4444'
  ctx.fillText(deltaLabel, right, top + Math.max(28, Math.min(width, height) * 0.055))
  ctx.fillStyle = 'rgb(255, 255, 255)'
  ctx.font = `1000 ${Math.max(46, Math.min(width, height) * 0.14)}px system-ui, sans-serif`
  ctx.fillText(note, right, top + Math.max(68, Math.min(width, height) * 0.12))
  ctx.restore()
}


function nearestTargetDeltaHz (hz: number, targetHz: number): number {
  if (!hz || !targetHz) return 0
  let bestDelta = hz - targetHz
  for (let octave = -3; octave <= 3; octave += 1) {
    const candidate = targetHz * Math.pow(2, octave)
    const delta = hz - candidate
    if (Math.abs(delta) < Math.abs(bestDelta)) bestDelta = delta
  }
  return bestDelta
}

function dominantVocalFrequency (snapshot: MicSnapshot | null): number {
  if (!snapshot || snapshot.volume <= 3) return 0
  const loudestPeak = snapshot.peaks[0]?.hz || 0
  return loudestPeak || snapshot.hz || 0
}

function smoothedDominantPitchX (hz: number, width: number, difficulty: BalloonDifficulty, target: BalloonGameTarget): number | null {
  if (!hz) return smoothedPitchLineX
  const targetX = pitchXFromMidi(displayedDetectedMidi(hz, difficulty, target), width)
  const now = performance.now()
  const elapsed = lastPitchLineAt ? Math.min(80, now - lastPitchLineAt) : 16
  lastPitchLineAt = now
  const smoothing = 1 - Math.exp(-elapsed / 95)
  smoothedPitchLineX = smoothedPitchLineX === null ? targetX : smoothedPitchLineX + (targetX - smoothedPitchLineX) * smoothing
  return smoothedPitchLineX
}

function frequencyTolerancePixels (targetHz: number, toleranceHz: number, width: number): number {
  const lowX = pitchX(Math.max(1, targetHz - toleranceHz), width)
  const highX = pitchX(targetHz + toleranceHz, width)
  return Math.max(3, Math.abs(highX - lowX) / 2)
}

function pitchX (hz: number, width: number, foldNearMidi?: number): number {
  const minMidi = BALLOON_NOTE_MIDI[0]
  const maxMidi = BALLOON_NOTE_MIDI[BALLOON_NOTE_MIDI.length - 1]
  const rawMidi = midiFromFrequency(hz)
  const midi = Math.max(minMidi, Math.min(maxMidi, Math.round(foldNearMidi === undefined ? rawMidi : foldMidiNearTarget(rawMidi, foldNearMidi))))
  return pitchXFromMidi(midi, width)
}

function displayedDetectedMidi (hz: number, difficulty: BalloonDifficulty, target: BalloonGameTarget): number {
  const minMidi = BALLOON_NOTE_MIDI[0]
  const maxMidi = BALLOON_NOTE_MIDI[BALLOON_NOTE_MIDI.length - 1]
  const rawMidi = midiFromFrequency(hz)
  const foldedMidi = difficulty === 'easy' ? foldMidiNearTarget(rawMidi, target.midi) : rawMidi
  return Math.max(minMidi, Math.min(maxMidi, Math.round(foldedMidi)))
}

function targetArrow (detectedMidi: number, targetMidi: number): string {
  const foldedTarget = foldMidiNearTarget(targetMidi, detectedMidi)
  if (detectedMidi < foldedTarget) return '→'
  if (detectedMidi > foldedTarget) return '←'
  return '✓'
}

function pitchXFromMidi (midi: number, width: number): number {
  const minMidi = BALLOON_NOTE_MIDI[0]
  const maxMidi = BALLOON_NOTE_MIDI[BALLOON_NOTE_MIDI.length - 1]
  return width * (0.12 + ((midi - minMidi) / (maxMidi - minMidi)) * 0.76)
}

function foldMidiNearTarget (midi: number, targetMidi: number): number {
  let folded = midi
  while (folded - targetMidi > 6) folded -= 12
  while (targetMidi - folded > 6) folded += 12
  return folded
}

function pitchY (hz: number, height: number): number {
  const minHz = 80
  const maxHz = 1000
  const clamped = Math.max(minHz, Math.min(maxHz, hz))
  const norm = (Math.log2(clamped) - Math.log2(minHz)) / (Math.log2(maxHz) - Math.log2(minHz))
  return height * (0.74 - norm * 0.58)
}

function line (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number): void {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

function roundRect (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + width - r, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + r)
  ctx.lineTo(x + width, y + height - r)
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  ctx.lineTo(x + r, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}
