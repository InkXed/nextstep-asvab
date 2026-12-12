import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, ArrowRight, AlertTriangle } from 'lucide-react'
import { useTestStore } from '@/store/testStore'
import type { TestType } from '@/types/app'

const SUBTEST_NAMES: Record<string, string> = {
  AR: 'Arithmetic Reasoning',
  MK: 'Math Knowledge',
  WK: 'Word Knowledge',
  PC: 'Paragraph Comprehension',
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function TestRunner({ testType }: { testType: TestType }) {
  const navigate = useNavigate()
  const {
    status,
    currentQuestion,
    selectedAnswer,
    timeRemaining,
    testType: activeType,
    attempt,
    ff,
    afqt,
    startTest,
    submitAnswer,
  } = useTestStore()

  const [selected, setSelected] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Start the test on first mount.
  useEffect(() => {
    if (status === 'idle') startTest(testType)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Resync the timer when the tab regains focus.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && status === 'in_progress') {
        const s = useTestStore.getState()
        if (s._timerStartedAt && s._timerStartLimit) {
          const elapsed = Math.floor((Date.now() - s._timerStartedAt) / 1000)
          const remaining = s._timerStartLimit - elapsed
          if (remaining <= 0) {
            useTestStore.setState({ timeRemaining: 0, timerActive: false })
            s.completeTest('timed_out')
          } else {
            useTestStore.setState({ timeRemaining: remaining })
          }
        }
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [status])

  // Navigate to results when finished.
  useEffect(() => {
    if ((status === 'completed' || status === 'timed_out') && attempt?.token) {
      const base = testType === 'floor-finder' ? '/test/floor-finder/results/' : '/test/afqt/results/'
      navigate(base + attempt.token)
    }
  }, [status, attempt?.token, testType, navigate])

  // Reset local selection when the question changes.
  useEffect(() => {
    setSelected(null)
    setSubmitting(false)
  }, [currentQuestion?.id])

  const submit = useCallback(async () => {
    if (selected === null || submitting) return
    setSubmitting(true)
    await submitAnswer(selected)
  }, [selected, submitting, submitAnswer])

  const onKey = useCallback(
    (e: KeyboardEvent) => {
      if (submitting) return
      if (['1', '2', '3', '4'].includes(e.key)) setSelected(parseInt(e.key) - 1)
      if ((e.key === 'Enter' || e.key === ' ') && selected !== null) {
        e.preventDefault()
        submit()
      }
    },
    [selected, submitting, submit],
  )
  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onKey])

  if (status === 'loading' || !currentQuestion || activeType !== testType) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 size={32} className="text-steel animate-spin mx-auto mb-4" />
          <p className="text-text-secondary font-heading text-sm">Loading questions...</p>
        </div>
      </div>
    )
  }

  const isFF = testType === 'floor-finder'
  const asked = isFF ? ff.questionsAsked : afqt.questionsAsked
  const totalApprox = isFF ? 60 : 72
  const pct = Math.min((asked / totalApprox) * 100, 100)
  const subtestLabel = !isFF && afqt.currentSubtest ? SUBTEST_NAMES[afqt.currentSubtest] : null
  const stageLabel = isFF ? null : `Stage ${afqt.stage} of 2`
  const skillLabel =
    isFF && ff.skills[ff.currentSkillIndex] ? ff.skills[ff.currentSkillIndex].name : null
  const choices = currentQuestion.choices || []

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top bar */}
      <div className="bg-navy text-white px-4 py-3 no-print">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xs font-heading font-medium text-white/60 uppercase tracking-wider">
              {isFF ? 'Floor Finder' : 'AFQT Estimator'}
            </span>
            {subtestLabel && (
              <span className="badge text-[10px] bg-white/10 text-white/80 border border-white/10">
                {subtestLabel}
              </span>
            )}
            {stageLabel && <span className="text-[10px] text-white/40 font-heading">{stageLabel}</span>}
          </div>
          <span className="font-heading font-semibold tabular-nums">{formatTime(timeRemaining)}</span>
        </div>
      </div>

      {/* Progress */}
      <div className="bg-navy-800">
        <div className="max-w-3xl mx-auto px-4">
          <div className="progress-bar h-1 bg-white/10 rounded-none">
            <div className="progress-bar-fill bg-gold rounded-none" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-8">
        {skillLabel && (
          <div className="mb-4">
            <span className="badge-steel text-xs">{skillLabel}</span>
          </div>
        )}
        <div className="text-xs text-text-secondary font-heading mb-3">
          Question {asked + 1} of ~{totalApprox}
        </div>

        {currentQuestion._passage && (
          <div className="card p-5 mb-6 bg-muted/50 border-l-4 border-l-steel">
            <p className="text-xs text-text-secondary font-heading mb-2 uppercase tracking-wider">
              Read the passage below:
            </p>
            <p className="text-sm text-text-primary leading-relaxed whitespace-pre-line">
              {currentQuestion._passage.content}
            </p>
            {currentQuestion._passage.source && (
              <p className="text-[10px] text-text-secondary mt-2 italic">
                — {currentQuestion._passage.source}
              </p>
            )}
          </div>
        )}

        <div className="mb-8">
          <h2 className="text-lg md:text-xl font-heading font-semibold text-navy leading-relaxed select-none">
            {currentQuestion.prompt}
          </h2>
        </div>

        <div className="space-y-3 mb-8">
          {choices.map((choice, i) => {
            const letter = String.fromCharCode(65 + i)
            const isSel = selected === i
            return (
              <button
                key={i}
                onClick={() => !submitting && setSelected(i)}
                className={`option-card w-full text-left select-none ${isSel ? 'option-card-selected' : ''}`}
                disabled={submitting}
                aria-label={`Option ${letter}`}
              >
                <div
                  className={`w-8 h-8 rounded-[6px] flex items-center justify-center shrink-0 font-heading font-semibold text-sm transition-colors ${
                    isSel ? 'bg-steel text-white' : 'bg-muted text-text-secondary'
                  }`}
                >
                  {letter}
                </div>
                <span
                  className={`text-sm leading-relaxed select-none ${
                    isSel ? 'text-navy font-medium' : 'text-text-primary'
                  }`}
                >
                  {choice}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center justify-between">
          <p className="text-[10px] text-text-secondary/50 font-heading">
            Press 1–4 to select, Enter to submit
          </p>
          <button onClick={submit} disabled={selected === null || submitting} className="btn-primary group">
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Submitting...
              </>
            ) : (
              <>
                Next
                <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </button>
        </div>
      </div>

      {timeRemaining <= 120 && timeRemaining > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-warning text-white px-4 py-2 rounded-[8px] shadow-lg flex items-center gap-2 animate-fade-in z-50 no-print">
          <AlertTriangle size={16} />
          <span className="text-sm font-heading font-medium">
            {timeRemaining <= 60 ? 'Less than 1 minute remaining!' : 'Less than 2 minutes remaining!'}
          </span>
        </div>
      )}
    </div>
  )
}
