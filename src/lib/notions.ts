import { lessonsFor, quizzes } from './content'
import type { Block, Progress, QuizQuestion } from './types'

export interface Notion {
  id: string
  objectiveId: string
  lessonId: string
  index: number
  title: string
  visual: Block
  explanation: Block[]
  checks: Block[]
  quizQuestion?: QuizQuestion
}

const VISUAL = new Set(['diagram', 'simulation'])

function titleOf(blocks: Block[], fallback: string): string {
  const head = blocks.find((b) => b.type === 'h')
  return head ? String(head.text).slice(0, 70) : fallback
}

function quizForLesson(objectiveId: string, lessonId: string, used: Set<string>): QuizQuestion | undefined {
  const quiz = quizzes.find((q) => q.objective === objectiveId)
  if (!quiz) return undefined
  const linked = quiz.questions.find((q) => q.ref === lessonId && !used.has(q.id))
  if (linked) { used.add(linked.id); return linked }
  const first = quiz.questions.find((q) => q.type === 'single' && !used.has(q.id))
  if (first) { used.add(first.id); return first }
  return undefined
}

/** Découpe chaque leçon en notions autonomes, ancrées sur un schéma ou une simulation. */
export function notionsFor(objectiveId: string): Notion[] {
  const used = new Set<string>()
  const out: Notion[] = []
  for (const lesson of lessonsFor(objectiveId)) {
    const segments: { visual: Block; explanation: Block[]; checks: Block[] }[] = []
    let current: { visual: Block; explanation: Block[]; checks: Block[] } | null = null
    for (const block of lesson.blocks) {
      if (VISUAL.has(block.type)) {
        if (current) segments.push(current)
        current = { visual: block, explanation: [], checks: [] }
      } else if (current) {
        if (block.type === 'check') current.checks.push(block)
        else current.explanation.push(block)
      }
    }
    if (current) segments.push(current)
    segments.forEach((seg, index) => {
      out.push({
        id: `${lesson.id}-n${index + 1}`,
        objectiveId,
        lessonId: lesson.id,
        index: index + 1,
        title: titleOf(seg.explanation, seg.visual.type === 'simulation' ? 'Simulation' : 'Schéma interactif'),
        visual: seg.visual,
        explanation: seg.explanation,
        checks: seg.checks,
        quizQuestion: seg.checks.length ? undefined : quizForLesson(objectiveId, lesson.id, used),
      })
    })
  }
  return out
}

export function notionById(id: string): Notion | undefined {
  const lessonId = id.replace(/-n\d+$/, '')
  const objectiveId = lessonId.split('-')[0]
  return notionsFor(objectiveId).find((n) => n.id === id)
}

export function isNotionDone(id: string, p: Progress): boolean {
  const lessonId = id.replace(/-n\d+$/, '')
  const objectiveId = lessonId.split('-')[0]
  return (p.objectives[objectiveId]?.notionsDone ?? []).includes(id)
}

export function nextNotion(objectiveId: string, p: Progress): Notion | undefined {
  const all = notionsFor(objectiveId)
  return all.find((n) => !isNotionDone(n.id, p)) ?? all[0]
}

export function notionCounts(objectiveId: string, p: Progress): { done: number; total: number } {
  const all = notionsFor(objectiveId)
  return { done: all.filter((n) => isNotionDone(n.id, p)).length, total: all.length }
}
