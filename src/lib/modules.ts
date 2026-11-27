import { lessonsFor, objectiveById } from './content'
import { notionsFor, type Notion } from './notions'

export interface Module {
  id: string
  objectiveId: string
  lessonId: string
  title: string
  goal: string
  minutes: number
  index: number
  notions: Notion[]
}

const strip = (s: string) => s.replace(/\*\*/g, '').replace(/`/g, '').trim()

/** Un module = une leçon pédagogique, regroupant ses notions autour d'un objectif d'apprentissage. */
export function modulesFor(objectiveId: string): Module[] {
  const lessons = lessonsFor(objectiveId)
  const notions = notionsFor(objectiveId)
  return lessons.map((lesson, index) => {
    const lead = lesson.blocks.find((b) => b.type === 'lead')
    const heading = lesson.blocks.find((b) => b.type === 'h')
    return {
      id: lesson.id,
      objectiveId,
      lessonId: lesson.id,
      title: strip(String(heading?.text ?? lesson.title)).slice(0, 48),
      goal: strip(String(lead?.text ?? lesson.title)).slice(0, 150),
      minutes: lesson.minutes,
      index: index + 1,
      notions: notions.filter((n) => n.lessonId === lesson.id),
    }
  })
}

export function moduleOf(notion: Notion): Module | undefined {
  return modulesFor(notion.objectiveId).find((m) => m.lessonId === notion.lessonId)
}

export function moduleTitle(objectiveId: string, moduleId: string): string {
  return modulesFor(objectiveId).find((m) => m.id === moduleId)?.title ?? objectiveById.get(objectiveId)?.titleFr ?? moduleId
}
