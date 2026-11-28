export const FONT_SCALES = [0.9, 1, 1.15, 1.3] as const
export const FONT_LABELS = ['Compact', 'Confort', 'Large', 'Très large'] as const

const KEY = 'sp801-font'

export function readFontIndex(): number {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === null) return 1
    const n = Number(raw)
    return Number.isInteger(n) && n >= 0 && n < FONT_SCALES.length ? n : 1
  } catch {
    return 1
  }
}

export function writeFontIndex(index: number): void {
  const safe = Math.max(0, Math.min(FONT_SCALES.length - 1, index))
  try { localStorage.setItem(KEY, String(safe)) } catch { /* stockage indisponible */ }
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--font-scale', String(FONT_SCALES[safe]))
  }
}

export function fontLabel(index: number): string {
  return FONT_LABELS[Math.max(0, Math.min(FONT_LABELS.length - 1, index))]
}
