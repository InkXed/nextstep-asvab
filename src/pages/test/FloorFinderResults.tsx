import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Home, Printer, Target, BarChart3, Star, Clock, BookOpen, RotateCcw, ListChecks } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import QuestionReview from '@/components/QuestionReview'
import type { SkillLevel } from '@/types/app'

const LEVEL_LABELS = ['Foundational', 'Basic', 'Developing', 'Intermediate', 'Proficient', 'Advanced']
const SKILL_PREFIX: Record<string, string> = {
  number_sense: 'ns',
  addition_subtraction: 'as',
  multiplication: 'mu',
  division: 'dv',
  fractions: 'fr',
  decimals: 'dc',
  percents: 'pct',
  ratios_rates: 'rr',
  order_of_operations: 'oo',
  word_problems: 'wp',
}
// Colors for levels below the floor (demonstrated mastery).
const PASSED_COLORS = [
  'bg-success/40',
  'bg-success/50',
  'bg-success/60',
  'bg-success/70',
  'bg-success/80',
  'bg-success',
]

function moduleSlug(skillSlug: string, floor: number): string {
  return `${SKILL_PREFIX[skillSlug] || skillSlug}-level-${floor}`
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}m ${s}s`
}

interface Results {
  skill_levels: Record<string, SkillLevel>
  priority_skills: string[]
  total_questions: number
  total_time_sec: number
}

function Step({ num, text }: { num: number; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="w-6 h-6 rounded-full bg-navy text-white text-xs font-heading font-bold flex items-center justify-center shrink-0">
        {num}
      </span>
      <p className="text-sm text-text-primary">{text}</p>
    </div>
  )
}

export default function FloorFinderResults() {
  const { token } = useParams<{ token: string }>()
  const [results, setResults] = useState<Results | null>(null)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [status, setStatus] = useState<'loading' | 'finishing' | 'ready' | 'notfound'>('loading')

  useEffect(() => {
    let cancelled = false
    const MAX_TRIES = 6
    const RETRY_MS = 1500

    const load = async (tries: number) => {
      const { data } = await supabase
        .from('attempts')
        .select('*, floor_finder_results(*)')
        .eq('token', token as string)
        .maybeSingle()
      if (cancelled) return
      if (data?.id) setAttemptId(data.id)

      const ffr = Array.isArray(data?.floor_finder_results)
        ? data?.floor_finder_results[0]
        : data?.floor_finder_results
      if (ffr) {
        setResults({
          skill_levels: ffr.skill_levels as unknown as Record<string, SkillLevel>,
          priority_skills: ffr.priority_skills as unknown as string[],
          total_questions: ffr.total_questions || 0,
          total_time_sec: ffr.total_time_sec || 0,
        })
        setStatus('ready')
        return
      }

      // The attempt exists but the result row may still be writing — the score is
      // computed and saved just after the test finishes. Briefly retry before giving up.
      if (data && tries < MAX_TRIES) {
        setStatus('finishing')
        setTimeout(() => load(tries + 1), RETRY_MS)
        return
      }
      setStatus('notfound')
    }

    load(1)
    return () => {
      cancelled = true
    }
  }, [token])

  if (status === 'loading' || status === 'finishing') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-2 text-center px-4">
        <p className="text-text-secondary text-sm">
          {status === 'finishing' ? 'Finishing up your results…' : 'Loading results…'}
        </p>
        {status === 'finishing' && (
          <p className="text-text-secondary/70 text-xs">Scoring your test — this only takes a moment.</p>
        )}
      </div>
    )
  }
  if (status === 'notfound' || !results) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="font-heading font-bold text-2xl text-navy mb-4">Results Not Found</h1>
        <p className="text-sm text-text-secondary mb-6">
          We couldn’t load these results. If you just finished the test, wait a moment and refresh.
        </p>
        <Link to="/" className="btn-primary">
          <Home size={16} /> Home
        </Link>
      </div>
    )
  }

  const skills = results.skill_levels
  const priorities = results.priority_skills
    .map((slug) => ({ slug, ...skills[slug] }))
    .filter((p) => p.name)
  const prioritySet = new Set(priorities.map((p) => p.slug))
  const ladder = Object.entries(skills).sort((a, b) => (a[1].floor ?? 0) - (b[1].floor ?? 0))

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 animate-fade-in">
      <div className="flex items-center justify-between mb-6 no-print">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-steel hover:text-navy">
          <Home size={14} /> Home
        </Link>
        <button onClick={() => window.print()} className="btn-ghost btn-sm">
          <Printer size={14} /> Print
        </button>
      </div>

      <div className="card p-6 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gold-50 rounded-[8px] flex items-center justify-center border border-gold-200 shrink-0">
            <Target size={20} className="text-gold-700" />
          </div>
          <div>
            <h1 className="font-heading font-bold text-xl text-navy">Math Floor Finder Results</h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary mt-1">
              <span className="flex items-center gap-1">
                <Clock size={12} /> {formatTime(results.total_time_sec)}
              </span>
              <span>{results.total_questions} questions answered</span>
            </div>
          </div>
        </div>
      </div>

      {priorities.length > 0 && (
        <div className="card p-6 mb-6 border-l-4 border-l-gold">
          <h2 className="text-lg font-heading font-bold text-navy mb-4 flex items-center gap-2">
            <Star size={18} className="text-gold" /> Your Top Priorities
          </h2>
          <p className="text-sm text-text-secondary mb-4">
            These are the skills with the lowest floors — start your study plan here for maximum impact.
          </p>
          <div className="space-y-3">
            {priorities.map((p, i) => (
              <div
                key={p.slug}
                className="flex items-center gap-3 p-3 rounded-[8px] bg-gold-50/50 border border-gold-200"
              >
                <div className="w-7 h-7 bg-gold rounded-[6px] flex items-center justify-center text-navy font-heading font-bold text-xs shrink-0">
                  {i + 1}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-heading font-semibold text-navy">{p.name}</p>
                  <p className="text-xs text-text-secondary">
                    Start at Level {p.floor} — {LEVEL_LABELS[p.floor] || 'Foundational'}
                  </p>
                </div>
                <Link
                  to={`/study/${moduleSlug(p.slug, p.floor)}`}
                  className="btn-primary btn-sm bg-gold text-navy hover:bg-gold-700 hover:text-white text-xs whitespace-nowrap"
                >
                  Start Studying
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card p-6 mb-6">
        <h2 className="text-lg font-heading font-bold text-navy mb-6 flex items-center gap-2">
          <BarChart3 size={18} className="text-steel" /> Skill Ladder
        </h2>
        <div className="space-y-4">
          {ladder.map(([slug, s]) => {
            const floor = s.floor ?? s.level
            const isPriority = prioritySet.has(slug)
            return (
              <div
                key={slug}
                className={`p-4 rounded-[8px] border ${isPriority ? 'border-gold-200 bg-gold-50/30' : 'border-steel-50'}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-heading font-semibold text-navy">{s.name}</span>
                    {isPriority && <Star size={12} className="text-gold" />}
                  </div>
                  <span className="text-xs text-text-secondary font-heading">
                    {s.status === 'found' ? `Floor: Level ${floor}` : `Estimated: Level ${floor}`}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  {[0, 1, 2, 3, 4, 5].map((lvl) => (
                    <div key={lvl} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className={`w-full h-3 rounded-[3px] ${
                          lvl < floor
                            ? PASSED_COLORS[lvl]
                            : lvl === floor
                              ? 'bg-gold ring-2 ring-gold-200'
                              : 'bg-muted'
                        }`}
                      />
                      <span className="text-[9px] text-text-secondary">{lvl}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[9px] text-text-secondary">Foundational</span>
                  <span className="text-[9px] text-text-secondary">Advanced</span>
                </div>
                {floor != null && floor <= 4 && (
                  <Link
                    to={`/study/${moduleSlug(slug, floor)}`}
                    className="inline-flex items-center gap-1 text-[10px] font-heading font-semibold text-steel hover:text-navy transition-colors mt-2"
                  >
                    <BookOpen size={10} /> Study Level {floor}: {LEVEL_LABELS[floor]} →
                  </Link>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="card p-6 mb-6">
        <h2 className="text-lg font-heading font-bold text-navy mb-4 flex items-center gap-2">
          <ListChecks size={18} className="text-steel" /> Recommended Next Steps
        </h2>
        <div className="space-y-3">
          {priorities.length > 0 ? (
            <>
              <Step num={1} text={`Work through ${priorities[0].name} modules starting at Level ${priorities[0].floor}`} />
              {priorities[1] && (
                <Step num={2} text={`Then move to ${priorities[1].name} starting at Level ${priorities[1].floor}`} />
              )}
              <Step
                num={priorities.length > 1 ? 3 : 2}
                text="After completing priority modules, retake the Floor Finder to measure progress"
              />
              <Step
                num={priorities.length > 1 ? 4 : 3}
                text="When all skills are at Level 3+, take the AFQT Estimator for a percentile estimate"
              />
            </>
          ) : (
            <>
              <Step num={1} text="Your math foundations look solid — consider taking the AFQT Estimator" />
              <Step num={2} text="Focus study time on your lowest-level skills for maximum AFQT improvement" />
            </>
          )}
        </div>
      </div>

      {attemptId && <QuestionReview attemptId={attemptId} />}

      <div className="flex flex-col sm:flex-row gap-3 no-print">
        <Link to="/test/afqt/intro" className="btn-primary flex-1 justify-center">
          <BarChart3 size={16} /> Take AFQT Estimator
        </Link>
        <Link to="/test/floor-finder/intro" className="btn-outline flex-1 justify-center">
          <RotateCcw size={16} /> Retake Floor Finder
        </Link>
      </div>
    </div>
  )
}
