import { useState } from 'react'
import { Check, X, ArrowRight, RotateCcw, Award, BookOpen } from 'lucide-react'

export interface StudyQuizItem {
  prompt: string
  choices: string[]
  correct: number
  explanation?: string
}

interface Props {
  items: StudyQuizItem[]
  label: string
  isQuiz?: boolean
  onFinish?: () => void
}

export default function QuizRunner({ items, label, isQuiz = false, onFinish }: Props) {
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [score, setScore] = useState(0)
  const [total, setTotal] = useState(0)

  if (items.length === 0) {
    return (
      <div className="card p-6 text-center">
        <p className="text-text-secondary text-sm">No {label.toLowerCase()} items yet.</p>
      </div>
    )
  }

  // Results screen
  if (index >= items.length) {
    const pct = total > 0 ? Math.round((score / total) * 100) : 0
    const mastered = pct >= 70
    const reset = () => {
      setIndex(0)
      setSelected(null)
      setSubmitted(false)
      setScore(0)
      setTotal(0)
    }
    return (
      <div className="card p-8 text-center">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
            mastered ? 'bg-success-50' : 'bg-gold-50'
          }`}
        >
          {mastered ? (
            <Check size={28} className="text-success" />
          ) : (
            <RotateCcw size={28} className="text-gold-700" />
          )}
        </div>
        <h2 className="text-xl font-heading font-bold text-navy mb-2">
          {isQuiz ? (mastered ? 'Mastery Achieved!' : 'Keep Practicing') : `${label} Complete`}
        </h2>
        <p className="text-3xl font-heading font-bold text-navy mb-1">
          {score}/{total}
        </p>
        <p className="text-sm text-text-secondary mb-6">{pct}% correct</p>
        <div className="flex gap-3 justify-center">
          <button onClick={reset} className="btn-outline">
            <RotateCcw size={14} /> Try Again
          </button>
          {!isQuiz && onFinish && (
            <button onClick={onFinish} className="btn-primary group">
              Continue <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
          )}
        </div>
      </div>
    )
  }

  const q = items[index]
  const choices = q.choices || []
  const isCorrect = selected !== null && Number(selected) === Number(q.correct)

  const check = () => {
    if (selected === null) return
    setSubmitted(true)
    setScore((s) => s + (Number(selected) === Number(q.correct) ? 1 : 0))
    setTotal((t) => t + 1)
  }
  const next = () => {
    setIndex((i) => i + 1)
    setSelected(null)
    setSubmitted(false)
  }

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-heading text-text-secondary">
          {label} {index + 1} of {items.length}
        </span>
        <span className="text-xs font-heading text-text-secondary">{score} correct so far</span>
      </div>

      <div className="progress-bar mb-6">
        <div className="progress-bar-fill bg-gold" style={{ width: `${(index / items.length) * 100}%` }} />
      </div>

      <h3 className="text-base font-heading font-semibold text-navy mb-6 leading-relaxed">{q.prompt}</h3>

      <div className="space-y-2 mb-6">
        {choices.map((choice, i) => {
          const letter = String.fromCharCode(65 + i)
          let cls = 'option-card'
          if (submitted) {
            if (i === q.correct) cls += ' option-card-correct'
            else if (i === selected && !isCorrect) cls += ' option-card-incorrect'
          } else if (i === selected) {
            cls += ' option-card-selected'
          }
          const iconBg =
            submitted && i === q.correct
              ? 'bg-success text-white'
              : submitted && i === selected && !isCorrect
                ? 'bg-warning text-white'
                : i === selected
                  ? 'bg-steel text-white'
                  : 'bg-muted text-text-secondary'
          return (
            <button
              key={i}
              onClick={() => !submitted && setSelected(i)}
              className={`${cls} w-full text-left`}
              disabled={submitted}
            >
              <div
                className={`w-7 h-7 rounded-[6px] flex items-center justify-center shrink-0 font-heading font-semibold text-xs transition-colors ${iconBg}`}
              >
                {submitted && i === q.correct ? (
                  <Check size={12} />
                ) : submitted && i === selected && !isCorrect ? (
                  <X size={12} />
                ) : (
                  letter
                )}
              </div>
              <span className="text-sm">{choice}</span>
            </button>
          )
        })}
      </div>

      {submitted && q.explanation && (
        <div
          className={`p-4 rounded-[8px] mb-6 ${
            isCorrect ? 'bg-success-50 border border-success-200' : 'bg-gold-50 border border-gold-200'
          }`}
        >
          <p className="text-sm text-text-primary">
            <strong>{isCorrect ? 'Correct!' : 'Not quite.'}</strong> {q.explanation}
          </p>
        </div>
      )}

      <div className="flex justify-end">
        {submitted ? (
          <button onClick={next} className="btn-primary group">
            {index < items.length - 1 ? 'Next' : 'See Results'}
            <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </button>
        ) : (
          <button onClick={check} disabled={selected === null} className="btn-primary">
            {isQuiz ? (
              <>
                <Award size={14} /> Check Answer
              </>
            ) : (
              <>
                <BookOpen size={14} /> Check Answer
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
}
