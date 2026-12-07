import { diagramById, quizzes, objectives } from './content'
import { notionsFor, notionById, type Notion } from './notions'
import type { Block, Progress, QuizQuestion } from './types'

export type MicroExercise =
  | { kind: 'quiz'; question: QuizQuestion }
  | { kind: 'tap'; question: string; options: { id: string; label: string }[]; answerId: string; explain: string }
  | { kind: 'order'; question: string; items: string[]; answer: string[]; explain: string }
  | { kind: 'vocab'; question: string; pairs: { left: string; right: string }[]; explain: string }

export type MicroStep =
  | { kind: 'visual'; id: string; label: string; block: Block }
  | { kind: 'explain'; id: string; label: string; blocks: Block[] }
  | { kind: 'interact'; id: string; label: string; exercise: MicroExercise }

const MAX_CHARS = 320

function splitText(text: string, max = 260): string[] {
  const clean = String(text ?? '')
  if (clean.length <= max) return [clean]
  const parts = clean.split(/(?<=[.!?;])\s+/)
  const out: string[] = []
  let buf = ''
  for (const part of parts) {
    if (buf && buf.length + part.length > max) { out.push(buf); buf = '' }
    if (part.length > max) {
      const pieces = part.split(/,\s+/)
      for (const piece of pieces) {
        if (buf && buf.length + piece.length > max) { out.push(buf); buf = '' }
        buf += (buf ? ', ' : '') + piece
      }
    } else buf += (buf ? ' ' : '') + part
  }
  if (buf) out.push(buf)
  return out
}

function checkToQuestion(block: Block, notion: Notion, i: number): QuizQuestion {
  return {
    id: `chk-${notion.id}-${i}`,
    type: 'single',
    q: String(block.q),
    options: block.options ?? [],
    answer: [Number(block.answer)],
    explain: String(block.explain ?? ''),
    ref: notion.lessonId,
  }
}

function exercisePool(notion: Notion): MicroExercise[] {
  const pool: MicroExercise[] = []
  const seen = new Set<string>()

  notion.checks.forEach((b, i) => {
    if (b.type !== 'check') return
    const q = checkToQuestion(b, notion, i)
    if (!seen.has(q.id)) { seen.add(q.id); pool.push({ kind: 'quiz', question: q }) }
  })
  if (notion.quizQuestion && !seen.has(notion.quizQuestion.id)) {
    seen.add(notion.quizQuestion.id)
    pool.push({ kind: 'quiz', question: notion.quizQuestion })
  }

  const bank = quizzes.find((q) => q.objective === notion.objectiveId)
  if (bank) {
    const linked = bank.questions.filter((q) => q.ref === notion.lessonId && !seen.has(q.id))
    const start = (Math.max(1, notion.index) - 1) * 2
    for (const q of linked.slice(start, start + 2)) {
      seen.add(q.id)
      pool.push({ kind: 'quiz', question: q })
    }
  }

  const visual = notion.visual
  if (visual.type === 'diagram') {
    const d = diagramById.get(String(visual.diagramId))
    const quiz = d?.quiz
    if (d && quiz?.answer && d.nodes?.length) {
      const node = d.nodes.find((n) => n.id === quiz.answer)
      pool.push({
        kind: 'tap',
        question: quiz.question,
        options: d.nodes.map((n) => ({ id: n.id, label: n.label })),
        answerId: quiz.answer,
        explain: node?.detail ? String(node.detail).replace(/\*\*/g, '') : '',
      })
    }
  }

  const stepsBlock = notion.explanation.find((b) => b.type === 'steps' && b.items?.length > 2)
  if (stepsBlock) {
    const items: string[] = stepsBlock.items.map((x: any) => String(x.title ?? x.text ?? ''))
    const shuffled = [...items].sort(() => Math.random() - 0.5)
    pool.push({
      kind: 'order',
      question: 'Remettez les étapes dans le bon ordre.',
      items: shuffled,
      answer: items,
      explain: stepsBlock.items.map((x: any) => String(x.title ?? '')).join(' → '),
    })
  }

  const terms = notion.explanation.filter((b) => b.type === 'term' && b.en && b.fr)
  if (terms.length >= 2) {
    const pairs = terms.map((t) => ({ left: String(t.en), right: String(t.fr) }))
    pool.push({
      kind: 'vocab',
      question: 'Associez chaque terme officiel à sa traduction.',
      pairs,
      explain: pairs.map((p) => `${p.left} = ${p.right}`).join(' · '),
    })
  }

  // Complément uniquement si la notion n'offre pas assez d'interactions :
  // on évite de rejouer toutes les questions de l'objectif dans chaque notion.
  if (bank && pool.length < 2) {
    for (const q of bank.questions) {
      if (pool.length >= 3) break
      if (seen.has(q.id)) continue
      seen.add(q.id)
      pool.push({ kind: 'quiz', question: q })
    }
  }

  return pool
}

function explanationChunks(notion: Notion): Block[][] {
  const chunks: Block[][] = []
  let current: Block[] = []
  let chars = 0
  const flush = () => { if (current.length) { chunks.push(current); current = []; chars = 0 } }

  for (const block of notion.explanation) {
    if (block.type === 'source' || block.type === 'summary') continue
    if (block.type === 'h') { flush(); current = [block]; chars = String(block.text ?? '').length; continue }
    if (block.type === 'p' || block.type === 'callout') {
      for (const part of splitText(String(block.text ?? ''))) {
        if (chars + part.length > MAX_CHARS && current.length) flush()
        current.push({ ...block, text: part })
        chars += part.length
      }
      continue
    }
    if (block.type === 'term' || block.type === 'compare' || block.type === 'table' || block.type === 'steps' || block.type === 'comparison') {
      if (block.type === 'term' && chars + 90 > MAX_CHARS && current.length) flush()
      if (block.type !== 'term') { flush(); current = [block]; chars = 500; flush() }
      else { current.push(block); chars += 90 }
      continue
    }
    if (chars + 160 > MAX_CHARS && current.length) flush()
    current.push(block)
    chars += 160
  }
  flush()
  return chunks
}

export function buildMicroSteps(notion: Notion): MicroStep[] {
  const steps: MicroStep[] = [{ kind: 'visual', id: `${notion.id}-visual`, label: 'Observer', block: notion.visual }]
  const pool = exercisePool(notion)
  let pi = 0
  const nextExercise = (): MicroExercise | undefined => pool[pi++]

  explanationChunks(notion).forEach((blocks, i) => {
    steps.push({ kind: 'explain', id: `${notion.id}-ex-${i}`, label: `Comprendre ${i + 1}`, blocks })
    const ex = nextExercise()
    if (ex) steps.push({ kind: 'interact', id: `${notion.id}-it-${i}`, label: 'Vérifier', exercise: ex })
  })
  const rest = nextExercise()
  if (rest) steps.push({ kind: 'interact', id: `${notion.id}-it-last`, label: 'Vérifier', exercise: rest })
  return steps
}

/** Découpe une notion en sessions de 4 micro-écrans (2 explications + 2 exercices). */
export function sessionsFor(notion: Notion, size = 4): MicroStep[][] {
  const steps = buildMicroSteps(notion)
  const explain = steps.filter((s) => s.kind === 'explain')
  const interact = steps.filter((s) => s.kind === 'interact')
  const flat: MicroStep[] = []
  for (let i = 0; i < Math.max(explain.length, interact.length); i++) {
    if (explain[i]) flat.push(explain[i])
    if (interact[i]) flat.push(interact[i])
  }
  const out: MicroStep[][] = []
  for (let i = 0; i < flat.length; i += size) out.push(flat.slice(i, i + size))
  return out.length ? out : [flat]
}

export interface CourseSession {
  objectiveId: string
  notionId: string
  title: string
  cards: MicroStep[]
  type: 'course' | 'review'
  errorId?: string
}

export function sessionLength(p?: Progress): number {
  return p?.settings.sessionLength ?? 10
}

function cardsFor(notion: Notion, minutes: number): MicroStep[] {
  const count = minutes === 5 ? 2 : minutes === 15 ? 6 : 4
  const flat = sessionsFor(notion).flat()
  // Alterne les formats d'exercices pour éviter deux fois le même de suite.
  const slots = flat.map((s, i) => (s.kind === 'interact' ? i : -1)).filter((i) => i >= 0)
  const exercises = slots.map((i) => (flat[i] as Extract<MicroStep, { kind: 'interact' }>).exercise)
  const remaining = [...exercises]
  const ordered: typeof exercises = []
  let previous = ''
  for (const _ of exercises) {
    let idx = remaining.findIndex((x) => x.kind !== previous)
    if (idx < 0) idx = 0
    const [picked] = remaining.splice(idx, 1)
    ordered.push(picked)
    previous = picked.kind
  }
  ordered.forEach((ex, k) => { if (slots[k] !== undefined) flat[slots[k]] = { ...flat[slots[k]], exercise: ex } as MicroStep })
  return flat.slice(0, count)
}

/** Sessions de cours, dans l'ordre officiel des objectifs. */
export function courseSessions(minutes = 10): CourseSession[] {
  const out: CourseSession[] = []
  for (const o of objectives) {
    if (o.status !== 'complete') continue
    for (const n of notionsFor(o.id)) {
      out.push({ objectiveId: o.id, notionId: n.id, title: n.title, cards: cardsFor(n, minutes), type: 'course' })
    }
  }
  return out
}

/** Sessions de révision générées depuis les erreurs enregistrées. */
export function reviewSessions(p: Progress): CourseSession[] {
  return p.errors.slice(0, 30).map((e, i) => {
    const notion = notionById(e.lessonId ? `${e.lessonId}-n1` : '') ?? notionsFor(e.objectiveId)[0]
    const bankQuestion = quizzes.find((q) => q.objective === e.objectiveId)?.questions.find((q) => q.q === e.question)
    const interact: MicroStep = bankQuestion
      ? { kind: 'interact', id: `rv-it-${e.id}`, label: 'Vérifier', exercise: { kind: 'quiz', question: bankQuestion } }
      : { kind: 'interact', id: `rv-it-${e.id}`, label: 'Vérifier', exercise: { kind: 'vocab', question: 'Quelle était la réponse attendue ?', pairs: [{ left: e.question, right: e.answer ?? 'Voir la notion' }], explain: e.answer ?? '' } }
    return {
      objectiveId: e.objectiveId,
      notionId: notion?.id ?? '',
      title: `Réviser : ${e.question.length > 52 ? `${e.question.slice(0, 52)}…` : e.question}`,
      type: 'review',
      errorId: e.id,
      cards: [
        { kind: 'explain', id: `rv-ex-${e.id}`, label: 'Révision', blocks: [
          { type: 'p', text: `Question à revoir : ${e.question}` },
          { type: 'p', text: `Réponse attendue : ${e.answer ?? 'Ouvrez la notion concernée.'}` },
          { type: 'p', text: notion ? `Notion liée : ${notion.title}.` : `Objectif ${e.objectiveId}.` },
        ] },
        interact,
      ],
    }
  })
}

/** File unique : cours puis révisions, indexée par sessionCursor. */
export function buildSessionQueue(p: Progress): CourseSession[] {
  return [...courseSessions(sessionLength(p)), ...reviewSessions(p)]
}

export function allSessions(): CourseSession[] { return courseSessions() }

export const MICRO_LABELS = {
  visual: 'Observer le schéma',
  explain: 'Comprendre',
  interact: 'Exercice interactif',
} as const
