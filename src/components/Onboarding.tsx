import { useState } from 'react'
import { weekPlan } from '../lib/learning'
import { useProgress } from '../lib/progress'

const STEPS = [
  { icon: '◇', title: 'Observer', text: 'Un schéma interactif pour voir le concept.' },
  { icon: '✎', title: 'Comprendre', text: 'Une explication courte, avec les mots-clés.' },
  { icon: '✓', title: 'Vérifier', text: 'Un quiz corrigé, rejouable autant de fois que nécessaire.' },
]

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const { progress, setOnboarded } = useProgress()
  const [step, setStep] = useState(0)
  const defaultDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  const [examDate, setExamDate] = useState(progress.settings.examDate ?? defaultDate)
  const [pace, setPace] = useState<'gentle' | 'regular' | 'intense'>(progress.settings.pace ?? 'regular')

  const finish = () => {
    setOnboarded({ examDate, pace })
    onDone()
  }

  return (
    <div className="onboarding">
      <div className="onboarding-card">
        <div className="eyebrow">BIENVENUE · SECURITY+ SY0-801</div>
        {step === 0 && (
          <>
            <h1>Apprendre par étapes, vraiment.</h1>
            <p className="page-sub">Chaque notion suit toujours le même rythme simple.</p>
            <div className="onboarding-steps">
              {STEPS.map((s, i) => (
                <div className="onboarding-step" key={s.title}>
                  <span className="onboarding-icon">{s.icon}</span>
                  <strong>{i + 1}. {s.title}</strong>
                  <small>{s.text}</small>
                </div>
              ))}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h1>Votre objectif</h1>
            <p className="page-sub">Quand passez-vous l'examen et à quel rythme souhaitez-vous progresser ?</p>
            <label className="onboarding-label">Date de l'examen
              <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
            </label>
            <div className="onboarding-paces">
              {([['gentle', 'Douce', '1 notion / jour'], ['regular', 'Régulière', '2 notions / jour'], ['intense', 'Intensive', '3 notions / jour']] as const).map(([key, label, sub]) => (
                <button key={key} className={`onboarding-pace ${pace === key ? 'active' : ''}`} onClick={() => setPace(key)}>
                  <strong>{label}</strong><small>{sub}</small>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1>Votre semaine</h1>
            <p className="page-sub">Cinq notions planifiées, à votre rythme. Vous pourrez toujours changer de rythme.</p>
            <div className="onboarding-plan">
              {weekPlan(progress).map((w) => (
                <div key={w.notionId} className="onboarding-plan-row">
                  <span className="mono-sm">{new Date(w.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                  <span>{w.title}</span>
                  <small>{w.objectiveId}</small>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="onboarding-actions">
          {step > 0 && <button className="btn" onClick={() => setStep((s) => s - 1)}>← Retour</button>}
          {step < 2
            ? <button className="btn btn-primary" onClick={() => setStep((s) => s + 1)}>Continuer →</button>
            : <button className="btn btn-primary" onClick={finish}>Commencer mon parcours →</button>}
        </div>
        <div className="onboarding-dots">
          {[0, 1, 2].map((i) => <span key={i} className={i === step ? 'active' : ''} />)}
        </div>
      </div>
    </div>
  )
}
