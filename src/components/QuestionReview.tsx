import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, XCircle, Lightbulb, GraduationCap, ListChecks } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { getTip } from '@/lib/tips'

const SUBTEST_LABELS: Record<string, string> = {
  AR: 'Arithmetic Reasoning',
  MK: 'Math Knowledge',
  WK: 'Word Knowledge',
  PC: 'Paragraph Comprehension',
}
const FF_SKILL_LABELS: Record<string, string> = {
  NS: 'Number Sense',
  AS: 'Addition & Subtraction',
  MU: 'Multiplication',
  DV: 'Division',
  FR: 'Fractions',
  DC: 'Decimals',
  PC: 'Percents',
  RR: 'Ratios & Rates',
  OO: 'Order of Operations',
  WP: 'Word Problems',
}

interface ReviewItem {
  order: number
  prompt: string
  choices: string[]
  correctIndex: number
  chosenIndex: number
  isCorrect: boolean
  explanation: string
  tip: string | null
  label: string | null
  passage: { content: string; source: string | null } | null
}

interface Snapshot {
  prompt?: string
  choices?: string[]
  correct_choice?: number
  explanation?: string
  item_code?: string | null
  subtest?: string | null
  passage?: { content: string; source: string | null } | null
}

function toChoices(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((c) => String(c))
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed.map((c) => String(c)) : []
    } catch {
      return []
    }
  }
  return []
}

function labelFor(subtest?: string | null, itemCode?: string | null): string | null {
  const st = subtest?.toUpperCase()
  if (st && SUBTEST_LABELS[st]) return SUBTEST_LABELS[st]
  const parts = (itemCode || '').toUpperCase().split('-')
  const skill = parts[0] === 'FF' && parts.length > 1 ? parts[1] : parts[0]
  return (skill && FF_SKILL_LABELS[skill]) || null
}

export default function QuestionReview({ attemptId }: { attemptId: string }) {
  const [items, setItems] = useState<ReviewItem[] | null>(null)
  const [incorrectOnly, setIncorrectOnly] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const { data } = await supabase
        .from('responses')
        .select(
          '*, questions(prompt, choices, correct_choice, explanation, item_code, subtest, passage_id)',
        )
        .eq('attempt_id', attemptId)
        .order('question_order', { ascending: true })
      if (cancelled) return
      const rows = data || []

      // For fallback (responses with no snapshot) fetch any passages we need.
      const passageIds = Array.from(
        new Set(
          rows
            .filter((r) => !r.question_snapshot && r.questions && (r.questions as any).passage_id)
            .map((r) => (r.questions as any).passage_id as string),
        ),
      )
      const passageById: Record<string, { content: string; source: string | null }> = {}
      if (passageIds.length > 0) {
        const { data: passages } = await supabase
          .from('passages')
          .select('id, content, source')
          .in('id', passageIds)
        ;(passages || []).forEach((p) => {
          passageById[p.id] = { content: p.content, source: p.source }
        })
      }

      const built: ReviewItem[] = rows.map((r, i) => {
        const snap = (r.question_snapshot as Snapshot | null) || null
        const q = (r.questions as any) || null
        const prompt = snap?.prompt ?? q?.prompt ?? 'Question unavailable'
        const choices = snap?.choices ? snap.choices.map((c) => String(c)) : toChoices(q?.choices)
        const correctIndex =
          typeof snap?.correct_choice === 'number' ? snap.correct_choice : Number(q?.correct_choice ?? -1)
        const explanation = snap?.explanation ?? q?.explanation ?? ''
        const subtest = snap?.subtest ?? q?.subtest ?? null
        const itemCode = snap?.item_code ?? q?.item_code ?? null
        const passage =
          snap?.passage ?? (q?.passage_id ? passageById[q.passage_id] ?? null : null)
        return {
          order: r.question_order ?? i + 1,
          prompt,
          choices,
          correctIndex,
          chosenIndex: r.chosen_answer,
          isCorrect: r.is_correct,
          explanation,
          tip: getTip(subtest, itemCode),
          label: labelFor(subtest, itemCode),
          passage,
        }
      })
      setItems(built)
    }
    load()
    return () => {
      cancelled = true
    }
  }, [attemptId])

  const correctCount = useMemo(
    () => (items ? items.filter((it) => it.isCorrect).length : 0),
    [items],
  )

  if (!items) {
    return (
      <div className="card p-6 mb-6">
        <p className="text-sm text-text-secondary">Loading your question review…</p>
      </div>
    )
  }
  if (items.length === 0) return null

  const incorrectCount = items.length - correctCount
  const shown = incorrectOnly ? items.filter((it) => !it.isCorrect) : items

  return (
    <div className="card p-6 mb-6">
      <div className="flex items-start justify-between gap-3 mb-2">
        <h2 className="text-lg font-heading font-bold text-navy flex items-center gap-2">
          <ListChecks size={18} className="text-steel" /> Review Every Question
        </h2>
        {incorrectCount > 0 && (
          <button
            onClick={() => setIncorrectOnly((v) => !v)}
            className="btn-ghost btn-sm text-xs no-print shrink-0"
          >
            {incorrectOnly ? 'Show all' : `Show only missed (${incorrectCount})`}
          </button>
        )}
      </div>
      <p className="text-sm text-text-secondary mb-5">
        You answered <strong className="text-navy">{correctCount}</strong> of{' '}
        <strong className="text-navy">{items.length}</strong> correctly. Missed questions include how
        to solve them and a tip.
      </p>

      <div className="space-y-4">
        {shown.map((it) => (
          <div
            key={it.order}
            className={`rounded-[8px] border p-4 ${
              it.isCorrect ? 'border-steel-50' : 'border-warning/30 bg-warning/[0.03]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-heading font-semibold text-text-secondary">
                  Question {it.order}
                </span>
                {it.label && <span className="badge-steel text-[10px]">{it.label}</span>}
              </div>
              {it.isCorrect ? (
                <span className="inline-flex items-center gap-1 text-xs font-heading font-semibold text-success">
                  <CheckCircle2 size={14} /> Correct
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-heading font-semibold text-warning">
                  <XCircle size={14} /> Incorrect
                </span>
              )}
            </div>

            {it.passage && (
              <div className="mb-3 p-3 rounded-[6px] bg-muted/50 border-l-2 border-l-steel">
                <p className="text-xs text-text-primary leading-relaxed whitespace-pre-line">
                  {it.passage.content}
                </p>
                {it.passage.source && (
                  <p className="text-[10px] text-text-secondary mt-1 italic">— {it.passage.source}</p>
                )}
              </div>
            )}

            <p className="text-sm font-heading font-medium text-navy leading-relaxed mb-3">
              {it.prompt}
            </p>

            <div className="space-y-1.5">
              {it.choices.map((choice, idx) => {
                const isCorrect = idx === it.correctIndex
                const isChosen = idx === it.chosenIndex
                const wrongChoice = isChosen && !it.isCorrect
                const letter = String.fromCharCode(65 + idx)
                return (
                  <div
                    key={idx}
                    className={`flex items-start gap-2 rounded-[6px] px-3 py-2 text-sm border ${
                      isCorrect
                        ? 'bg-success-50 border-success-200'
                        : wrongChoice
                          ? 'bg-warning/10 border-warning/40'
                          : 'bg-muted/30 border-transparent'
                    }`}
                  >
                    <span
                      className={`font-heading font-semibold ${
                        isCorrect ? 'text-success' : wrongChoice ? 'text-warning' : 'text-text-secondary'
                      }`}
                    >
                      {letter}.
                    </span>
                    <span
                      className={`flex-1 ${isCorrect ? 'text-navy font-medium' : 'text-text-primary'}`}
                    >
                      {choice}
                    </span>
                    {isCorrect && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-heading font-semibold text-success whitespace-nowrap">
                        <CheckCircle2 size={12} /> Correct answer
                      </span>
                    )}
                    {wrongChoice && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-heading font-semibold text-warning whitespace-nowrap">
                        <XCircle size={12} /> Your answer
                      </span>
                    )}
                  </div>
                )
              })}
            </div>

            {!it.isCorrect && (
              <div className="mt-3 space-y-2">
                {it.explanation && (
                  <div className="flex items-start gap-2 p-3 rounded-[6px] bg-steel-50/50 border border-steel-50">
                    <GraduationCap size={14} className="text-steel mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[11px] font-heading font-semibold text-navy uppercase tracking-wider mb-0.5">
                        How to solve it
                      </p>
                      <p className="text-sm text-text-primary leading-relaxed">{it.explanation}</p>
                    </div>
                  </div>
                )}
                {it.tip && (
                  <div className="flex items-start gap-2 p-3 rounded-[6px] bg-gold-50/60 border border-gold-200">
                    <Lightbulb size={14} className="text-gold-700 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[11px] font-heading font-semibold text-navy uppercase tracking-wider mb-0.5">
                        Tip
                      </p>
                      <p className="text-sm text-text-primary leading-relaxed">{it.tip}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
