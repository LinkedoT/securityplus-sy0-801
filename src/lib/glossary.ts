import { terms } from './content'

export interface GlossaryEntry {
  term: string
  definition: string
  objectiveId: string
  lessonId: string
  lessonTitle: string
}

const map = new Map<string, GlossaryEntry>()

for (const t of terms) {
  const definition = (t.field ?? '').trim() || t.lessonTitle
  const keys: string[] = [t.en, t.fr]
  for (const source of [t.en, t.fr]) {
    const acronyms = String(source ?? '').match(/\(([^)]{2,18})\)/g) ?? []
    for (const a of acronyms) {
      const token = a.slice(1, -1).trim()
      if (/^[A-Za-z][A-Za-z0-9\-]{1,9}$/.test(token)) keys.push(token)
    }
  }
  for (const key of keys) {
    const k = String(key ?? '').trim().toLowerCase()
    if (k.length < 3 || map.has(k)) continue
    map.set(k, { term: String(key).trim(), definition, objectiveId: t.objective, lessonId: t.lessonId, lessonTitle: t.lessonTitle })
  }
}

export function glossaryLookup(word: string): GlossaryEntry | undefined {
  return map.get(word.toLowerCase())
}

export function allGlossary(): GlossaryEntry[] {
  return [...map.values()].sort((a, b) => a.term.localeCompare(b.term))
}

export const glossarySize = map.size

export function glossaryWords(): string[] {
  return [...map.keys()].filter((k) => k.length >= 3).sort((a, b) => b.length - a.length)
}
