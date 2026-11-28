import { useState } from 'react'
import type { Comparison } from '../lib/types'
import { Rich } from '../components/ui'

export default function ComparisonView({ comparison: c }: { comparison: Comparison }) {
  const [revealed, setRevealed] = useState(1)
  const [picked, setPicked] = useState<number | null>(null)
  const max = Math.max(c.left.points.length, c.right.points.length)

  return (
    <div className="comparison-wrap">
      <div className="comparison-head">
        <div className="eyebrow">Comparateur interactif</div>
        <div className="diagram-title">{c.title}</div>
        <div className="faint small">{c.subtitle}</div>
      </div>

      <div className="comparison-cols">
        {[c.left, c.right].map((col, ci) => (
          <div className={`comparison-col ${ci === 1 ? 'alt' : ''}`} key={col.title}>
            <div className="comparison-col-title">{col.title}</div>
            <div className="stack-sm">
              {col.points.map((p, i) => (
                <div key={i} className={`comparison-point ${i < revealed ? 'shown' : ''}`}>
                  <span className="comparison-num">{i + 1}</span>
                  <span><Rich text={p} /></span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="comparison-controls">
        <button className="btn btn-sm" disabled={revealed >= max} onClick={() => setRevealed((n) => n + 1)}>
          Révéler la suite →
        </button>
        <button className="btn btn-sm btn-ghost" onClick={() => setRevealed(1)}>Recommencer</button>
        <span className="faint small">{revealed}/{max} points révélés</span>
      </div>

      {revealed >= max && (
        <div className="comparison-conclusion fade-in">
          <span className="tag">À retenir</span>
          <Rich text={c.conclusion} />
        </div>
      )}

      {revealed >= max && (
        <div className="comparison-check">
          <div className="check-q">{c.check.q}</div>
          <div className="stack-sm">
            {c.check.options.map((o, i) => {
              let cls = 'visual-opt'
              if (picked !== null) {
                if (i === c.check.answer) cls += ' correct'
                else if (i === picked) cls += ' wrong'
              }
              return (
                <button key={i} className={cls} disabled={picked !== null} onClick={() => setPicked(i)}>
                  <span className="visual-opt-letter">{String.fromCharCode(65 + i)}</span>
                  <span>{o}</span>
                </button>
              )
            })}
          </div>
          {picked !== null && (
            <div className={`visual-feedback ${picked === c.check.answer ? 'ok' : 'bad'}`}>
              <strong>{picked === c.check.answer ? 'Correct. ' : 'Pas tout à fait. '}</strong>
              {c.check.explain}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
