import { noteName } from '../audio/notes'

export type KnownVocalRangeId = 'bass' | 'baritone' | 'tenor' | 'contralto' | 'alto' | 'mezzo-soprano' | 'soprano'
export type VocalRangeId = KnownVocalRangeId | 'unknown'

export type VocalRangeDefinition = {
  id: KnownVocalRangeId
  label: string
  lowMidi: number
  highMidi: number
}

export type StoredVocalRange = {
  id: VocalRangeId
  label: string
  source: 'user' | 'assessment' | 'unknown'
  lowMidi?: number
  highMidi?: number
  assessedAt?: string
}

export const VOCAL_RANGE_COOKIE = 'ggvocals_vocal_range'

export const VOCAL_RANGES: readonly VocalRangeDefinition[] = [
  { id: 'bass', label: 'Bass', lowMidi: 40, highMidi: 64 },
  { id: 'baritone', label: 'Baritone', lowMidi: 43, highMidi: 67 },
  { id: 'tenor', label: 'Tenor', lowMidi: 48, highMidi: 72 },
  { id: 'contralto', label: 'Contralto', lowMidi: 50, highMidi: 74 },
  { id: 'alto', label: 'Alto', lowMidi: 53, highMidi: 77 },
  { id: 'mezzo-soprano', label: 'Mezzo-soprano', lowMidi: 57, highMidi: 81 },
  { id: 'soprano', label: 'Soprano', lowMidi: 60, highMidi: 84 }
]

export type AssessmentPrompt = {
  voice: 'Bass' | 'Tenor' | 'Alto' | 'Soprano'
  midi: number
}

export const ASSESSMENT_PROMPTS: readonly AssessmentPrompt[] = [
  { voice: 'Bass', midi: 40 },
  { voice: 'Bass', midi: 42 },
  { voice: 'Bass', midi: 44 },
  { voice: 'Tenor', midi: 48 },
  { voice: 'Tenor', midi: 50 },
  { voice: 'Tenor', midi: 52 },
  { voice: 'Alto', midi: 56 },
  { voice: 'Alto', midi: 58 },
  { voice: 'Alto', midi: 60 },
  { voice: 'Soprano', midi: 64 },
  { voice: 'Soprano', midi: 66 },
  { voice: 'Soprano', midi: 68 },
  { voice: 'Soprano', midi: 70 },
  { voice: 'Soprano', midi: 72 }
] as const

export function formatRange (lowMidi?: number, highMidi?: number): string {
  if (!lowMidi || !highMidi) return ''
  return `${noteName(lowMidi)}–${noteName(highMidi)}`
}

export function rangeById (id: VocalRangeId): VocalRangeDefinition | null {
  return VOCAL_RANGES.find(range => range.id === id) ?? null
}

export function storedForKnownRange (id: KnownVocalRangeId): StoredVocalRange {
  const range = rangeById(id)
  if (!range) throw new Error(`Unknown range ${id}`)
  return { id, label: range.label, source: 'user', lowMidi: range.lowMidi, highMidi: range.highMidi }
}

export function classifyVocalRange (lowMidi: number, highMidi: number): StoredVocalRange {
  let best = VOCAL_RANGES[0]
  let bestScore = Number.POSITIVE_INFINITY
  for (const candidate of VOCAL_RANGES) {
    const centerScore = Math.abs((lowMidi + highMidi) / 2 - (candidate.lowMidi + candidate.highMidi) / 2)
    const edgeScore = Math.abs(lowMidi - candidate.lowMidi) * 0.65 + Math.abs(highMidi - candidate.highMidi) * 0.65
    const score = centerScore + edgeScore
    if (score < bestScore) {
      best = candidate
      bestScore = score
    }
  }
  return {
    id: best.id,
    label: best.label,
    source: 'assessment',
    lowMidi,
    highMidi,
    assessedAt: new Date().toISOString()
  }
}

export function serializeVocalRange (range: StoredVocalRange): string {
  return JSON.stringify(range)
}

export function parseVocalRange (value: string | null): StoredVocalRange | null {
  if (!value) return null
  try {
    const parsed = JSON.parse(value) as Partial<StoredVocalRange>
    if (!parsed.id || !parsed.label || !parsed.source) return null
    return parsed as StoredVocalRange
  } catch {
    return null
  }
}
