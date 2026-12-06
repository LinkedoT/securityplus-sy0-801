import { useEffect, useRef, useState } from 'react'
import type { MicroExercise } from '../lib/micro'
import { Rich } from './ui'

export default function MicroExerciseView({ exercise, onDone, guided = false, onResult }: {
  exercise: MicroExercise
  onDone: () => void
  guided?: boolean
  onResult?: (ok: boolean) => void
}) {
  const [single, setSingle] = useState<number | null>(null)
  const [multi, setMulti] = useState<number[]>([])
  const [map, setMap] = useState<Record<string, string>>({})
  const [tap, setTap] = useState<string | null>(null)
  const [order, setOrder] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const dragFrom = useRef<number | null>(null)

  const reset = () => { setSingle(null); setMulti([]); setMap({}); setTap(null); setOrder([]); setChecked(false) }

  let ok = false
  let explain = ''
  let label = 'Exercice'

  if (exercise.kind === 'quiz') {
    const q = exercise.question
    label = q.type === 'match' ? 'Associer' : q.type === 'multi' ? 'Plusieurs réponses' : 'Une réponse'
    explain = q.explain
    if (checked) {
      if (q.type === 'match') ok = (q.pairs ?? []).every((p) => map[p.left] === p.right)
      else if (q.type === 'multi') {
        const a = [...multi].sort((x, y) => x - y)
        const b = [...(q.answer ?? [])].sort((x, y) => x - y)
        ok = a.length === b.length && a.every((v, i) => v === b[i])
      } else ok = single !== null && (q.answer ?? []).includes(single)
    }
  } else if (exercise.kind === 'tap') {
    label = 'Toucher la bonne zone'
    explain = exercise.explain
    if (checked) ok = tap === exercise.answerId
  } else if (exercise.kind === 'order') {
    label = 'Remettre en ordre'
    explain = exercise.explain
    if (checked) ok = order.length === exercise.answer.length && order.every((v, i) => v === exercise.answer[i])
  } else {
    label = 'Associer'
    explain = exercise.explain
    if (checked) ok = exercise.pairs.every((p) => map[p.left] === p.right)
  }

  useEffect(() => {
    if (checked) onResult?.(ok)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked])

  const feedback = checked ? (
    <div className={`visual-feedback ${ok ? 'ok' : 'bad'}`}>
      <strong>{ok ? 'Correct. ' : 'Pas tout à fait. '}</strong>
      <Rich text={explain} />
    </div>
  ) : null

  const continueBtn = checked && (
    <div className="micro-actions">
      {!ok && !guided && <button className="btn btn-sm" onClick={reset}>↺ Réessayer</button>}
      <button className="btn btn-primary" onClick={onDone}>Continuer →</button>
    </div>
  )

  const reorder = (from: number, to: number) => {
    if (from === to || from < 0) return
    setOrder((v) => {
      const next = [...v]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      return next
    })
  }

  if (exercise.kind === 'tap') {
    return (
      <div className="micro-exercise">
        <div className="micro-ex-kind">{label}</div>
        <h3 className="micro-q">{exercise.question}</h3>
        <div className="tap-grid">
          {exercise.options.map((o) => {
            let cls = 'tap-option'
            if (checked) {
              if (o.id === exercise.answerId) cls += ' correct'
              else if (o.id === tap) cls += ' wrong'
            }
            return <button key={o.id} className={cls} disabled={checked} onClick={() => setTap(o.id)}>{o.label}</button>
          })}
        </div>
        {feedback}
        {!checked && <div className="micro-actions"><button className="btn btn-primary" disabled={tap === null} onClick={() => setChecked(true)}>Vérifier →</button></div>}
        {continueBtn}
      </div>
    )
  }

  if (exercise.kind === 'order') {
    const remaining = exercise.items.filter((x) => !order.includes(x))
    return (
      <div className="micro-exercise">
        <div className="micro-ex-kind">{label}</div>
        <h3 className="micro-q">{exercise.question}</h3>
        <div className="order-zone">
          {order.length ? order.map((x, i) => (
            <button
              key={x}
              className={`order-chip placed ${checked ? (x === exercise.answer[i] ? 'correct' : 'wrong') : ''}`}
              disabled={checked}
              title="Glisser pour réordonner · toucher pour retirer"
              onPointerDown={() => { dragFrom.current = i }}
              onPointerUp={() => { if (dragFrom.current !== null && dragFrom.current !== i) reorder(dragFrom.current, i); dragFrom.current = null }}
              onClick={() => setOrder((v) => v.filter((y) => y !== x))}
            >
              <span>{i + 1}</span>{x}
            </button>
          )) : <span className="faint small">Touchez les étapes dans l'ordre, puis glissez-les pour corriger.</span>}
        </div>
        <div className="order-bank">
          {remaining.map((x) => <button key={x} className="order-chip" disabled={checked} onClick={() => setOrder((v) => [...v, x])}>{x}</button>)}
        </div>
        {feedback}
        {!checked && <div className="micro-actions"><button className="btn btn-primary" disabled={order.length !== exercise.items.length} onClick={() => setChecked(true)}>Vérifier →</button></div>}
        {continueBtn}
      </div>
    )
  }

  if (exercise.kind === 'vocab') {
    const rights = [...new Set(exercise.pairs.map((p) => p.right))].sort(() => Math.random() - 0.5)
    return (
      <div className="micro-exercise">
        <div className="micro-ex-kind">{label}</div>
        <h3 className="micro-q">{exercise.question}</h3>
        <div className="stack-sm">
          {exercise.pairs.map((p) => (
            <div className={`micro-match ${checked ? (map[p.left] === p.right ? 'correct' : 'wrong') : ''}`} key={p.left}>
              <span>{p.left}</span>
              <select value={map[p.left] ?? ''} disabled={checked} onChange={(e) => setMap((v) => ({ ...v, [p.left]: e.target.value }))}>
                <option value="">— traduction —</option>
                {rights.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          ))}
        </div>
        {feedback}
        {!checked && <div className="micro-actions"><button className="btn btn-primary" disabled={exercise.pairs.some((p) => !map[p.left])} onClick={() => setChecked(true)}>Vérifier →</button></div>}
        {continueBtn}
      </div>
    )
  }

  const q = exercise.question
  if (q.type === 'match') {
    const rights = [...new Set((q.pairs ?? []).map((p) => p.right))].sort(() => Math.random() - 0.5)
    return (
      <div className="micro-exercise">
        <div className="micro-ex-kind">{label}</div>
        <h3 className="micro-q">{q.q}</h3>
        <div className="stack-sm">
          {(q.pairs ?? []).map((p) => (
            <div className={`micro-match ${checked ? (map[p.left] === p.right ? 'correct' : 'wrong') : ''}`} key={p.left}>
              <span>{p.left}</span>
              <select value={map[p.left] ?? ''} disabled={checked} onChange={(e) => setMap((v) => ({ ...v, [p.left]: e.target.value }))}>
                <option value="">— choisir —</option>
                {rights.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          ))}
        </div>
        {feedback}
        {!checked && <div className="micro-actions"><button className="btn btn-primary" disabled={(q.pairs ?? []).some((p) => !map[p.left])} onClick={() => setChecked(true)}>Vérifier →</button></div>}
        {continueBtn}
      </div>
    )
  }

  const opts = q.options ?? []
  return (
    <div className="micro-exercise">
      <div className="micro-ex-kind">{label}</div>
      <h3 className="micro-q">{q.q}</h3>
      <div className="stack-sm">
        {opts.map((o, i) => {
          let cls = 'visual-opt'
          if (checked) {
            const isAnswer = (q.answer ?? []).includes(i)
            const isPicked = q.type === 'multi' ? multi.includes(i) : single === i
            if (isAnswer) cls += ' correct'
            else if (isPicked) cls += ' wrong'
          } else if (q.type === 'multi' ? multi.includes(i) : single === i) cls += ' selected'
          return (
            <button key={i} className={cls} disabled={checked} onClick={() => {
              if (q.type === 'multi') setMulti((v) => v.includes(i) ? v.filter((x) => x !== i) : [...v, i])
              else setSingle(i)
            }}>
              <span className="visual-opt-letter">{q.type === 'multi' ? (multi.includes(i) ? '✓' : '□') : String.fromCharCode(65 + i)}</span>
              <span>{o}</span>
            </button>
          )
        })}
      </div>
      {feedback}
      {!checked && <div className="micro-actions"><button className="btn btn-primary" disabled={q.type === 'multi' ? multi.length === 0 : single === null} onClick={() => setChecked(true)}>Vérifier →</button></div>}
      {continueBtn}
    </div>
  )
}
