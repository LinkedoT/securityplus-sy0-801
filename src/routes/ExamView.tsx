import { useEffect, useMemo, useState } from 'react'
import { buildExam, EXAM_LENGTH, EXAM_MINUTES, EXAM_PASS, isAnswerCorrect, answerText, type ExamQuestion } from '../lib/exam'
import { notionsFor } from '../lib/notions'
import { objectiveById, domainById } from '../lib/content'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import { ProgressBar } from '../components/ui'

type Phase = 'intro' | 'running' | 'result'

export default function ExamView() {
  const { recordExam, addError } = useProgress()
  const [phase, setPhase] = useState<Phase>('intro')
  const [questions, setQuestions] = useState<ExamQuestion[]>([])
  const [answers, setAnswers] = useState<Record<number, unknown>>({})
  const [current, setCurrent] = useState(0)
  const [seconds, setSeconds] = useState(EXAM_MINUTES * 60)
  const [flagged, setFlagged] = useState<number[]>([])
  const [result, setResult] = useState<{ score: number; correct: number; total: number; perDomain: Record<number, { correct: number; total: number }> } | null>(null)

  const start = () => {
    setQuestions(buildExam())
    setAnswers({})
    setCurrent(0)
    setSeconds(EXAM_MINUTES * 60)
    setFlagged([])
    setResult(null)
    setPhase('running')
  }

  const finish = () => {
    const perDomain: Record<number, { correct: number; total: number }> = {}
    let correct = 0
    for (const q of questions) {
      const d = q.domain
      perDomain[d] ??= { correct: 0, total: 0 }
      perDomain[d].total += 1
      const ok = isAnswerCorrect(q, answers[q.index])
      if (ok) { correct += 1; perDomain[d].correct += 1 }
      else {
        addError({
          id: `exam-${q.index}-${q.id}`,
          objectiveId: q.objectiveId,
          lessonId: typeof q.ref === 'string' ? q.ref : undefined,
          question: q.q,
          answer: answerText(q),
          source: 'exam',
        })
      }
    }
    const score = Math.round((correct / Math.max(1, questions.length)) * 900)
    recordExam({ date: new Date().toISOString(), score, correct, total: questions.length, perDomain })
    setResult({ score, correct, total: questions.length, perDomain })
    setPhase('result')
  }

  useEffect(() => {
    if (phase !== 'running') return
    const t = window.setInterval(() => setSeconds((s) => {
      if (s <= 1) { window.clearInterval(t); finish(); return 0 }
      return s - 1
    }), 1000)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, questions])

  const q = questions[current]
  const answered = Object.keys(answers).length
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  const wrongQuestions = useMemo(() => questions.filter((x) => !isAnswerCorrect(x, answers[x.index])), [questions, answers])

  if (phase === 'intro') {
    return (
      <div className="content-inner exam-screen">
        <div className="eyebrow">COMPTIA SECURITY+ · SY0-801 V8 · EXAMEN BLANC</div>
        <h1 className="page-title" style={{ marginTop: 8 }}>Simulateur d'examen</h1>
        <p className="page-sub">Les conditions réelles : {EXAM_LENGTH} questions, {EXAM_MINUTES} minutes, score sur 900, seuil de réussite 750.</p>
        <div className="exam-intro-grid">
          <div className="card"><span className="stat-label">Questions</span><strong>{EXAM_LENGTH}</strong><small>QCM et mise en correspondance</small></div>
          <div className="card"><span className="stat-label">Durée</span><strong>{EXAM_MINUTES} min</strong><small>Compte à rebours automatique</small></div>
          <div className="card"><span className="stat-label">Réussite</span><strong>750 / 900</strong><small>Rapport par domaine à la fin</small></div>
        </div>
        <div className="callout tip">
          <div className="callout-title">Méthode</div>
          Répondez à chaque question, marquez celles à revoir, puis terminez l'examen. Chaque erreur alimente automatiquement votre liste de notions à revoir.
        </div>
        <button className="btn btn-primary" onClick={start}>Commencer l'examen →</button>
      </div>
    )
  }

  if (phase === 'result' && result) {
    const passed = result.score >= EXAM_PASS
    return (
      <div className="content-inner exam-screen">
        <div className="eyebrow">RÉSULTAT · EXAMEN BLANC SY0-801</div>
        <h1 className="page-title" style={{ marginTop: 8 }}>{passed ? 'Examen réussi' : 'Encore un effort'}</h1>
        <div className={`exam-score ${passed ? 'pass' : 'fail'}`}>
          <strong>{result.score}</strong><span>/ 900</span>
          <small>{result.correct} bonnes réponses sur {result.total} · seuil 750</small>
        </div>
        <div className="section-title" style={{ marginTop: 24, marginBottom: 10 }}>Résultats par domaine</div>
        <div className="stack-sm">
          {[1, 2, 3, 4, 5].map((id) => {
            const d = domainById.get(id)!
            const p = result.perDomain[id] ?? { correct: 0, total: 0 }
            const pct = p.total ? Math.round((p.correct / p.total) * 100) : 0
            return (
              <div className="card" key={id}>
                <div className="spread small"><span style={{ color: d.color }}>Domaine {id} · {d.name}</span><span>{p.correct}/{p.total} · {pct}%</span></div>
                <ProgressBar value={pct} color={d.color} />
              </div>
            )
          })}
        </div>
        <div className="section-title" style={{ marginTop: 24, marginBottom: 10 }}>Questions à revoir ({wrongQuestions.length})</div>
        <div className="stack-sm">
          {wrongQuestions.slice(0, 20).map((x) => {
            const notion = notionsFor(x.objectiveId).find((n) => typeof x.ref === 'string' && n.lessonId === x.ref)
            return (
              <div className="card exam-wrong" key={x.id}>
                <span className="mono-sm">{x.objectiveId}</span>
                <div><strong>{x.q}</strong><small>Réponse attendue : {answerText(x)}</small></div>
                <button className="btn btn-sm" onClick={() => navigate(notion ? `objective/${x.objectiveId}/notion/${notion.id}` : `objective/${x.objectiveId}`)}>Revoir →</button>
              </div>
            )
          })}
        </div>
        <div className="row" style={{ marginTop: 20 }}>
          <button className="btn btn-primary" onClick={start}>Refaire un examen</button>
          <button className="btn" onClick={() => navigate('errors')}>Voir toutes mes erreurs</button>
          <button className="btn btn-ghost" onClick={() => navigate('')}>Retour au tableau de bord</button>
        </div>
      </div>
    )
  }

  if (!q) return null

  const setAnswer = (v: unknown) => setAnswers((a) => ({ ...a, [q.index]: v }))
  const ans = answers[q.index]
  const opts = q.options ?? []
  const pairs = q.pairs ?? []
  const rightOptions = [...new Set(pairs.map((p) => p.right))]
  const currentAns = (ans ?? {}) as Record<string, string>

  return (
    <div className="content-inner exam-screen">
      <div className="exam-bar">
        <div><span className="eyebrow">EXAMEN BLANC · SY0-801</span><strong>Question {current + 1}/{questions.length}</strong></div>
        <div className={`exam-clock ${seconds < 300 ? 'low' : ''}`}>⏱ {clock}</div>
        <div className="exam-bar-actions">
          <button className="help-link" onClick={() => window.dispatchEvent(new Event('sp801:search'))}>🔍 Chercher une info</button>
          <span className="faint small">{answered}/{questions.length} répondues</span>
          <button className="btn btn-sm" onClick={finish}>Terminer l'examen</button>
        </div>
      </div>

      <div className="exam-layout">
        <div className="card exam-question">
          <div className="spread small faint"><span>{objectiveById.get(q.objectiveId)?.titleFr}</span><span>{q.type === 'match' ? 'Associer' : q.type === 'multi' ? 'Plusieurs réponses' : 'Une réponse'}</span></div>
          <h2 style={{ fontSize: 17, margin: '12px 0 16px' }}>{q.q}</h2>
          {q.type === 'match' ? (
            <div className="stack-sm">
              {pairs.map((p) => (
                <div className="exam-match-row" key={p.left}>
                  <span>{p.left}</span>
                  <select value={currentAns[p.left] ?? ''} onChange={(e) => setAnswer({ ...currentAns, [p.left]: e.target.value })}>
                    <option value="">— choisir —</option>
                    {rightOptions.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              ))}
            </div>
          ) : (
            <div className="stack-sm">
              {opts.map((o, i) => {
                const selected = q.type === 'multi' ? Array.isArray(ans) && (ans as number[]).includes(i) : ans === i
                return (
                  <button key={i} className={`exam-opt ${selected ? 'selected' : ''}`} onClick={() => {
                    if (q.type === 'multi') {
                      const a = Array.isArray(ans) ? (ans as number[]) : []
                      setAnswer(a.includes(i) ? a.filter((x) => x !== i) : [...a, i])
                    } else setAnswer(i)
                  }}>
                    <span>{String.fromCharCode(65 + i)}</span>{o}
                  </button>
                )
              })}
            </div>
          )}
          <div className="exam-nav">
            <button className="btn" disabled={current === 0} onClick={() => setCurrent((c) => c - 1)}>← Précédente</button>
            <button className={`btn ${flagged.includes(q.index) ? 'btn-danger' : ''}`} onClick={() => setFlagged((f) => f.includes(q.index) ? f.filter((x) => x !== q.index) : [...f, q.index])}>
              {flagged.includes(q.index) ? '★ Marquée' : '☆ Marquer'}
            </button>
            <button className="btn btn-primary" disabled={current === questions.length - 1} onClick={() => setCurrent((c) => c + 1)}>Suivante →</button>
          </div>
        </div>
        <aside className="card exam-grid-card">
          <div className="section-title" style={{ marginBottom: 8 }}>Questions</div>
          <div className="exam-grid">
            {questions.map((x, i) => (
              <button
                key={x.index}
                className={`exam-grid-btn ${answers[x.index] !== undefined ? 'answered' : ''} ${i === current ? 'current' : ''} ${flagged.includes(x.index) ? 'flagged' : ''}`}
                onClick={() => setCurrent(i)}
                title={`Question ${i + 1}`}
              >{i + 1}</button>
            ))}
          </div>
          <div className="faint small" style={{ marginTop: 10 }}>Vert = répondue · Étoile = à revoir</div>
        </aside>
      </div>
    </div>
  )
}
