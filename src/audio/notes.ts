export type StaffClef = 'treble' | 'bass'
export type ClefMode = StaffClef | 'grand'

export const MIN_MIDI = 21
export const MAX_MIDI = 108
export const A4_MIDI = 69
export const A4_FREQUENCY = 440
export const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const

export const FIRST_MEASURE: Record<StaffClef, number[]> = {
  treble: [60, 62, 64, 65, 67, 69, 71, 72],
  bass: [36, 38, 40, 41, 43, 45, 47, 48]
}

export const STAFF_CORE: Record<StaffClef, number[]> = {
  treble: range(60, 81),
  bass: range(36, 60)
}

export function range (from: number, to: number): number[] {
  const out: number[] = []
  for (let i = from; i <= to; i++) out.push(i)
  return out
}

export function noteName (midi: number): string {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`
}

export function noteFrequency (midi: number): number {
  return A4_FREQUENCY * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function midiFromFrequency (hz: number): number {
  return A4_MIDI + 12 * Math.log2(hz / A4_FREQUENCY)
}

export function nearestMidiFromFrequency (hz: number): number {
  return Math.round(midiFromFrequency(hz))
}

export function fixedDisplayDigits (value: number, digits = 5): string {
  const clean = String(Math.max(0, Math.round(Number(value) || 0)))
  return clean.length >= digits ? clean.slice(0, digits) : clean.padEnd(digits, '0')
}

export function hzDigits (midi: number): string {
  return noteFrequency(midi).toFixed(2)
}

export function cleanPianoNotes (notes: number[]): number[] {
  return [...new Set(notes.filter(n => n >= MIN_MIDI && n <= MAX_MIDI))].sort((a, b) => a - b)
}

export function keyboardOctaveStart (octave: number): number {
  return 12 * (octave + 1)
}

export function keyboardOctaveEnd (octave: number): number {
  return keyboardOctaveStart(octave) + 11
}

export function keyboardOctavePool (octave: number): number[] {
  return range(keyboardOctaveStart(octave), keyboardOctaveEnd(octave))
}
