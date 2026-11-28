import { useMemo, useState } from 'react'
import { glossaryLookup, glossaryWords } from '../lib/glossary'
import { navigate } from '../lib/router'
import { Rich } from './ui'

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Texte pédagogique avec termes officiels surlignés et mini-fiche au toucher. */
export default function GlossaryText({ text }: { text: string }) {
  const [active, setActive] = useState<string | null>(null)
  const regex = useMemo(() => {
    const words = glossaryWords()
    return new RegExp(`\\b(${words.map(escape).join('|')})\\b`, 'gi')
  }, [])

  const parts = useMemo(() => String(text ?? '').split(regex).filter((p) => p !== ''), [text, regex])

  return (
    <>
      {parts.map((part, i) => {
        const entry = glossaryLookup(part)
        if (!entry) return <Rich key={i} text={part} />
        return (
          <span key={i} className="gloss-wrap">
            <button
              className={`gloss-term ${active === part.toLowerCase() ? 'active' : ''}`}
              onClick={() => setActive((v) => (v === part.toLowerCase() ? null : part.toLowerCase()))}
              title={entry.definition}
            >
              {part}
            </button>
            {active === part.toLowerCase() && (
              <span className="gloss-pop">
                <strong>{entry.term}</strong>
                <span>{entry.definition}</span>
                <button onClick={() => { navigate(`objective/${entry.objectiveId}`); setActive(null) }}>
                  Voir la notion →
                </button>
              </span>
            )}
          </span>
        )
      })}
    </>
  )
}
