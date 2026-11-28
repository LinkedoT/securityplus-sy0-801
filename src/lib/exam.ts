import { domains, objectives, quizzes } from './content'
import type { QuizQuestion } from './types'

export interface ExamQuestion extends QuizQuestion {
  objectiveId: string
  domain: number
  index: number
}

const TARGET: Record<number, number> = { 1: 14, 2: 22, 3: 17, 4: 24, 5: 13 }
export const EXAM_LENGTH = 90
export const EXAM_MINUTES = 90
export const EXAM_PASS = 750

const shuffle = <T,>(a: T[]): T[] => [...a].sort(() => Math.random() - 0.5)

export function buildExam(): ExamQuestion[] {
  const byDomain: Record<number, ExamQuestion[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] }
  for (const o of objectives) {
    if (o.status !== 'complete') continue
    const quiz = quizzes.find((q) => q.objective === o.id)
    if (!quiz) continue
    for (const q of quiz.questions) {
      byDomain[o.domain].push({ ...q, objectiveId: o.id, domain: o.domain, index: 0 })
    }
  }
  const picked: ExamQuestion[] = []
  for (const d of domains) {
    const pool = shuffle(byDomain[d.id])
    picked.push(...pool.slice(0, TARGET[d.id]))
  }
  if (picked.length < EXAM_LENGTH) {
    const rest = domains.flatMap((d) => byDomain[d.id]).filter((q) => !picked.some((p) => p.id === q.id))
    picked.push(...shuffle(rest).slice(0, EXAM_LENGTH - picked.length))
  }
  return shuffle(picked).slice(0, EXAM_LENGTH).map((q, i) => ({ ...q, index: i + 1 }))
}

export function isAnswerCorrect(q: QuizQuestion, ans: unknown): boolean {
  if (q.type === 'single') return ans === q.answer?.[0]
  if (q.type === 'multi') {
    const a = Array.isArray(ans) ? [...ans].sort((x, y) => Number(x) - Number(y)) : []
    const b = [...(q.answer ?? [])].sort((x, y) => Number(x) - Number(y))
    return a.length === b.length && a.every((v, i) => v === b[i])
  }
  if (q.type === 'match') {
    const m = (ans ?? {}) as Record<string, string>
    return (q.pairs ?? []).every((p) => m[p.left] === p.right)
  }
  return false
}

export function answerText(q: ExamQuestion): string {
  if (q.type === 'match') return (q.pairs ?? []).map((p) => `${p.left} → ${p.right}`).join(' · ')
  return (q.answer ?? []).map((i) => q.options?.[i] ?? '').filter(Boolean).join(' · ')
}
