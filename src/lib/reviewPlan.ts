import { objectives } from './content'
import { isNotionDone, notionsFor } from './notions'
import type { Progress } from './types'

export interface PlanItem {
  id: string
  kind: 'new' | 'review' | 'error'
  notionId?: string
  objectiveId: string
  title: string
  detail: string
  errorId?: string
}

export interface PlanDay {
  date: string
  items: PlanItem[]
}

const GAPS = [1, 3, 7]
const MAX_DAYS = 90

const iso = (d: Date) => d.toISOString().slice(0, 10)

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00`)
  d.setDate(d.getDate() + n)
  return iso(d)
}

function dayDiff(a: string, b: string): number {
  return Math.round((new Date(`${b}T12:00:00`).getTime() - new Date(`${a}T12:00:00`).getTime()) / 86400000)
}

export function buildReviewPlan(p: Progress): { days: PlanDay[]; examDate: string; total: number } {
  const today = iso(new Date())
  const examDate = p.settings.examDate && p.settings.examDate >= today
    ? p.settings.examDate
    : addDays(today, 30)
  const horizon = Math.min(MAX_DAYS, Math.max(7, dayDiff(today, examDate)))
  const days: PlanDay[] = Array.from({ length: horizon }, (_, i) => ({ date: addDays(today, i), items: [] }))
  const index = new Map(days.map((d) => [d.date, d]))
  const at = (date: string) => index.get(date) ?? days[0]

  const lastSeen = new Map<string, string>()
  for (const a of p.history) {
    if (!a.refId || (a.kind !== 'notion' && a.kind !== 'review')) continue
    const prev = lastSeen.get(a.refId)
    if (!prev || a.date > prev) lastSeen.set(a.refId, a.date.slice(0, 10))
  }

  const all = objectives.filter((o) => o.status === 'complete').flatMap((o) => notionsFor(o.id).map((n) => ({ n, o })))
  const done = all.filter((x) => isNotionDone(x.n.id, p))
  const todo = all.filter((x) => !isNotionDone(x.n.id, p))

  // Révisions espacées des notions terminées (J+1, J+3, J+7).
  for (const { n, o } of done) {
    const last = lastSeen.get(n.id) ?? today
    const due = GAPS.map((g) => addDays(last, g)).find((d) => d >= today)
    if (!due || dayDiff(today, due) >= horizon) continue
    at(due).items.push({
      id: `rv-${n.id}`,
      kind: 'review',
      notionId: n.id,
      objectiveId: o.id,
      title: n.title,
      detail: `Révision espacée · ${o.id}`,
    })
  }

  // Erreurs de quiz / examen : mêmes paliers, depuis la date de l'erreur.
  for (const e of p.errors) {
    const notion = done.find((x) => x.n.lessonId === e.lessonId)
    const last = notion ? (lastSeen.get(notion.n.id) ?? e.date.slice(0, 10)) : e.date.slice(0, 10)
    const due = GAPS.map((g) => addDays(last, g)).find((d) => d >= today)
    if (!due || dayDiff(today, due) >= horizon) continue
    at(due).items.push({
      id: `er-${e.id}`,
      kind: 'error',
      notionId: notion?.n.id,
      objectiveId: e.objectiveId,
      title: e.question.length > 64 ? `${e.question.slice(0, 64)}…` : e.question,
      detail: `Erreur ${e.source} · réponse attendue : ${e.answer ?? 'voir la notion'}`,
      errorId: e.id,
    })
  }

  // Nouvelles notions, réparties selon le rythme choisi à l'orientation.
  const perDay = p.settings.pace === 'intense' ? 3 : p.settings.pace === 'regular' ? 2 : 1
  for (const { n, o } of todo) {
    let placed = false
    for (let i = 0; i < horizon; i++) {
      if (days[i].items.filter((x) => x.kind === 'new').length < perDay) {
        days[i].items.push({
          id: `nw-${n.id}`,
          kind: 'new',
          notionId: n.id,
          objectiveId: o.id,
          title: n.title,
          detail: `Nouvelle notion · ${o.id}`,
        })
        placed = true
        break
      }
    }
    if (!placed) break
  }

  for (const d of days) d.items.sort((a, b) => ({ error: 0, review: 1, new: 2 }[a.kind] - { error: 0, review: 1, new: 2 }[b.kind]))
  return { days, examDate, total: days.reduce((n, d) => n + d.items.length, 0) }
}

export const PLAN_LABELS: Record<PlanItem['kind'], string> = {
  error: 'Erreur à corriger',
  review: 'À revoir',
  new: 'Nouvelle notion',
}
