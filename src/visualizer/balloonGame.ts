import { noteFrequency, noteName } from '../audio/notes'

export type BalloonDifficulty = 'easy' | 'moderate' | 'hard'

export const BALLOON_DIFFICULTY_HZ: Record<BalloonDifficulty, number> = {
  easy: 20,
  moderate: 10,
  hard: 1
}

export type BalloonGameTarget = {
  id: number
  midi: number
  note: string
  frequency: number
  normalizedX: number
  spawnedAt: number
  poppedAt: number | null
  overlapStartedAt: number | null
}

export const BALLOON_NOTE_MIDI = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72] as const

export function createBalloonTarget (previousId = 0): BalloonGameTarget {
  const midi = BALLOON_NOTE_MIDI[Math.floor(Math.random() * BALLOON_NOTE_MIDI.length)]
  const min = BALLOON_NOTE_MIDI[0]
  const max = BALLOON_NOTE_MIDI[BALLOON_NOTE_MIDI.length - 1]
  return {
    id: previousId + 1,
    midi,
    note: noteName(midi),
    frequency: noteFrequency(midi),
    normalizedX: 0.12 + ((midi - min) / (max - min)) * 0.76,
    spawnedAt: performance.now(),
    poppedAt: null,
    overlapStartedAt: null
  }
}

export function displayNoteOnly (note: string): string {
  return note.replace(/[♯#♭b]/g, '').replace(/-?\d+$/, '')
}

export function scoreForDifficulty (difficulty: BalloonDifficulty): number {
  return difficulty === 'hard' ? 3 : difficulty === 'moderate' ? 2 : 1
}
