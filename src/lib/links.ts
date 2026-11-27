import { objectives } from './content'
import { notionsFor, type Notion } from './notions'

export interface Related {
  notion: Notion
  objectiveId: string
  shared: string
}

const STOP = new Set([
  'les','des','une','dans','pour','avec','sur','est','sont','et','ou','un','de','du','le','la',
  'aux','par','du','ce','cet','cette','que','qui','comment','pourquoi','quand','what','why','how',
  'the','and','for','with','from','this','that','are','notion','objectif','concepts','security',
])

const tokens = (s: string) => (s.toLowerCase().match(/[a-zàâçéèêëîïôûùüÿñæœ]{4,}/g) ?? []).filter((w) => !STOP.has(w))

let cache: { notion: Notion; words: Set<string>; title: string }[] | null = null

function all() {
  if (cache) return cache
  cache = []
  for (const o of objectives) {
    const ot = objectiveByIdTitle(o.id)
    for (const n of notionsFor(o.id)) {
      cache.push({ notion: n, words: new Set(tokens(`${n.title} ${ot}`)), title: n.title })
    }
  }
  return cache
}

function objectiveByIdTitle(id: string): string {
  return objectives.find((o) => o.id === id)?.titleFr ?? ''
}

/** Notions liées par recouvrement de mots-clés — links transversaux « Voir aussi ». */
export function relatedNotions(notion: Notion, limit = 3): Related[] {
  const source = all().find((x) => x.notion.id === notion.id)
  if (!source) return []
  const scored: Related[] = []
  for (const item of all()) {
    if (item.notion.id === notion.id || item.notion.lessonId === notion.lessonId) continue
    let best = ''
    let count = 0
    for (const w of source.words) {
      if (item.words.has(w)) { count += 1; if (!best) best = w }
    }
    if (count > 0) scored.push({ notion: item.notion, objectiveId: item.notion.objectiveId, shared: best })
  }
  return scored.sort((a, b) => b.shared.length - a.shared.length).slice(0, limit)
}
