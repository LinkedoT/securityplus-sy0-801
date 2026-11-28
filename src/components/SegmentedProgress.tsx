import { objectiveById } from '../lib/content'
import { useProgress } from '../lib/progress'

export default function SegmentedProgress({ objectiveId, color }: { objectiveId: string; color?: string }) {
  const { progress } = useProgress()
  const o = objectiveById.get(objectiveId)
  if (!o) return null
  const op = progress.objectives[objectiveId]
  const parts = [
    { label: 'Leçons', value: (op?.lessonsDone ?? []).filter((id) => o.lessonIds?.includes(id)).length / Math.max(1, o.lessonIds?.length ?? 1) },
    { label: 'Quiz', value: (op?.quizBest ?? 0) / 100 },
    { label: 'Exercices', value: (op?.pbqDone ?? []).filter((id) => o.pbqIds?.includes(id)).length / Math.max(1, o.pbqIds?.length ?? 1) },
    { label: 'Scénarios', value: (op?.scenariosDone ?? []).filter((id) => o.scenarioIds?.includes(id)).length / Math.max(1, o.scenarioIds?.length ?? 1) },
  ]
  return (
    <div className="segmented-progress">
      {parts.map((p) => {
        const pct = Math.round(Math.min(1, Math.max(0, p.value)) * 100)
        return (
          <div className="seg-item" key={p.label} title={`${p.label} : ${pct}%`}>
            <div className="seg-track"><span style={{ width: `${pct}%`, background: color }} /></div>
            <small>{p.label}</small>
          </div>
        )
      })}
    </div>
  )
}
