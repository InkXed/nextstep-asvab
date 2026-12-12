import type { Tables } from '@/types/database'

export type QuestionRow = Tables<'questions'>
export type PassageRow = Tables<'passages'>

/**
 * A question prepared for display: choices normalized to a string[], correct_choice
 * normalized to a numeric index, with optional attached passage and variant flag.
 */
export interface QuizQuestion extends Omit<QuestionRow, 'choices'> {
  choices: string[]
  correct_choice: number
  _passage?: PassageRow
  _isVariant?: boolean
}

type NumberFormat = 'money' | 'decimal1' | string

/** Random value in [min, max] on the given step (inclusive). */
function randStep(min: number, max: number, step = 1): number {
  const n = Math.floor((max - min) / step)
  return min + Math.floor(Math.random() * (n + 1)) * step
}

/** Format a numeric answer per the variant's format. */
function formatNumber(value: number, format: NumberFormat): string {
  if (format === 'money') return value.toFixed(2)
  if (format === 'decimal1') return value.toFixed(1)
  if (Number.isInteger(value)) return value.toString()
  return parseFloat(value.toFixed(2)).toString()
}

/** Decorate a formatted value with its unit. */
function formatWithUnit(value: string | number, unit: string): string {
  switch (unit) {
    case 'money':
      return `$${parseFloat(String(value)).toFixed(2)}`
    case 'percent':
      return `${value}%`
    case 'sqft':
      return `${value} sq ft`
    case 'feet':
      return `${value} ft`
    case 'miles':
      return `${value} mi`
    case 'hours':
      return `${value} hrs`
    case 'gallons':
      return `${value} gallons`
    default:
      return String(value)
  }
}

/**
 * Build a set of answer choices around the correct numeric answer, returning the
 * shuffled choices and the index of the correct one.
 */
function generateChoices(
  answer: number,
  format: NumberFormat,
  count = 4,
): { choices: string[]; correctIndex: number } {
  const n = parseFloat(String(answer))
  const spread = Math.max(1, Math.abs(n) * 0.15)
  const seen: string[] = []
  const nums: number[] = []
  let iter = 0

  const round = (u: number): number => {
    if (format === 'money') return Math.round(u * 100) / 100
    if (format === 'decimal1') return Math.round(u * 10) / 10
    return Math.round(u)
  }

  while (nums.length < count - 1 && iter < 200) {
    iter++
    const r = Math.random()
    let u: number
    if (r < 0.3) u = n + randStep(1, Math.ceil(spread * 2), 1)
    else if (r < 0.6) u = n - randStep(1, Math.ceil(spread * 2), 1)
    else if (r < 0.8) u = n * (1 + (Math.random() * 0.3 - 0.15))
    else u = n + (Math.random() > 0.5 ? 1 : -1) * randStep(Math.ceil(spread * 0.5), Math.ceil(spread * 3), 1)
    u = round(u)
    const label = formatWithUnit(formatNumber(u, format), format)
    const correctLabel = formatWithUnit(formatNumber(n, format), format)
    if (u !== n && label !== correctLabel && !seen.includes(label)) {
      seen.push(label)
      nums.push(u)
    }
  }

  const correctLabel = formatWithUnit(formatNumber(n, format), format)
  for (let k = 1; nums.length < count - 1; k++) {
    let u = round(n + k * (spread > 1 ? spread : 1))
    let label = formatWithUnit(formatNumber(u, format), format)
    if (label !== correctLabel && !seen.includes(label)) {
      seen.push(label)
      nums.push(u)
    }
    u = round(n - k * (spread > 1 ? spread : 1))
    label = formatWithUnit(formatNumber(u, format), format)
    if (label !== correctLabel && !seen.includes(label)) {
      seen.push(label)
      nums.push(u)
    }
  }

  seen.push(correctLabel)
  const shuffled = seen.sort(() => Math.random() - 0.5)
  return { choices: shuffled, correctIndex: shuffled.indexOf(correctLabel) }
}

/** Evaluate a variant answer expression with the chosen variable values. */
function evalAnswer(expr: string, vars: Record<string, number>): number {
  let s = expr
  for (const [key, value] of Object.entries(vars)) {
    s = s.replace(new RegExp(`\\{${key}\\}`, 'g'), String(value))
  }
  try {
    // eslint-disable-next-line no-new-func
    return new Function('return ' + s)()
  } catch {
    return 0
  }
}

/** Interpolate ${var} placeholders into a template string. */
function fillTemplate(template: string, vars: Record<string, number | string>): string {
  let s = template
  for (const [key, value] of Object.entries(vars)) {
    const formatted =
      typeof value === 'number'
        ? Number.isInteger(value)
          ? value.toLocaleString()
          : value.toFixed(2)
        : value
    s = s.replace(new RegExp(`\\$\\{${key}\\}`, 'g'), String(formatted))
  }
  return s
}

interface VariantSpec {
  template: string
  answer: string
  vars: Record<string, { min: number; max: number; step?: number }>
  format?: NumberFormat
  explanation?: string
}

/** If a question defines variants, generate a concrete randomized instance. */
function applyVariant(q: QuestionRow): QuestionRow | QuizQuestion {
  if (!q.variants) return q
  let spec: VariantSpec
  try {
    spec = (typeof q.variants === 'string' ? JSON.parse(q.variants) : q.variants) as VariantSpec
  } catch {
    return q
  }
  if (!spec.template || !spec.vars || !spec.answer) return q

  const vars: Record<string, number> = {}
  for (const [key, def] of Object.entries(spec.vars)) {
    vars[key] = randStep(def.min, def.max, def.step || 1)
  }

  const prompt = fillTemplate(spec.template, vars)
  const answer = evalAnswer(spec.answer, vars)
  const format = spec.format || ''
  const { choices, correctIndex } = generateChoices(answer, format)
  let explanation = spec.explanation || ''
  explanation = fillTemplate(explanation, { ...vars, answer: formatNumber(answer, format) })

  return {
    ...q,
    prompt,
    choices,
    correct_choice: correctIndex,
    explanation,
    _isVariant: true,
  } as QuizQuestion
}

/**
 * Normalize a question for grading: parse choices to an array and coerce
 * correct_choice to a valid numeric index. Letter answers ("A".."D") and string
 * numbers are mapped to indices. This is the fix for the historical grading bug.
 */
function normalizeQuestion(q: QuestionRow | QuizQuestion): QuizQuestion {
  const out = { ...q } as QuizQuestion

  let choices: unknown = (q as QuizQuestion).choices ?? (q as QuestionRow).choices
  if (typeof choices === 'string') {
    try {
      choices = JSON.parse(choices)
    } catch {
      choices = []
    }
  }
  out.choices = Array.isArray(choices) ? (choices as string[]) : []

  let cc: unknown = q.correct_choice
  if (typeof cc === 'string') {
    const letterMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3, a: 0, b: 1, c: 2, d: 3 }
    cc = cc in letterMap ? letterMap[cc] : parseInt(cc, 10)
  }
  if (typeof cc !== 'number' || Number.isNaN(cc)) cc = 0
  if ((cc as number) < 0 || (cc as number) >= out.choices.length) cc = 0
  out.correct_choice = cc as number

  return out
}

/** Prepare a batch of raw questions for display: apply variants, then normalize. */
export function prepareQuestions(rows: (QuestionRow | QuizQuestion)[] | null | undefined): QuizQuestion[] {
  if (!rows) return []
  return rows.map((row) => normalizeQuestion(applyVariant(row as QuestionRow)))
}

/** Fisher-Yates shuffle (in place), returning the array for convenience. */
export function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
