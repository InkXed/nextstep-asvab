import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Save, Printer, BarChart3, Clock, Target, Award, BookOpen, CheckCircle2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import QuestionReview from '@/components/QuestionReview'
import type { AfqtResults as AfqtResultsType, StudyPlanItem } from '@/types/app'

const SUBTEST_FULL: Record<string, string> = {
  AR: 'Arithmetic Reasoning',
  MK: 'Mathematics Knowledge',
  WK: 'Word Knowledge',
  PC: 'Paragraph Comprehension',
}

const BRANCHES = [
  { label: 'Army', min: 31 },
  { label: 'Navy', min: 35 },
  { label: 'Air Force', min: 36 },
  { label: 'Marines', min: 32 },
  { label: 'Coast Guard', min: 36 },
]

function formatTime(seconds: number | null): string {
  if (!seconds) return '—'
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}m ${s}s`
}

function SubtestCard({ subtest, score }: { subtest: string; score: number }) {
  const width = Math.min(Math.max(score, 0), 100)
  const color = score >= 60 ? 'bg-success' : score >= 40 ? 'bg-gold' : 'bg-warning'
  return (
    <div className="p-4 rounded-[8px] border border-steel-50">
      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="text-sm font-heading font-semibold text-navy">{subtest}</p>
          <p className="text-[10px] text-text-secondary">{SUBTEST_FULL[subtest]}</p>
        </div>
        <span className="text-lg font-heading font-bold text-navy">{score}</span>
      </div>
      <div className="progress-bar">
        <div className={`progress-bar-fill ${color}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  )
}

export default function AfqtResults() {
  const { token } = useParams<{ token: string }>()
  const [results, setResults] = useState<AfqtResultsType | null>(null)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [status, setStatus] = useState<'loading' | 'finishing' | 'ready' | 'notfound'>('loading')
  const [showSave, setShowSave] = useState(false)
  const [info, setInfo] = useState({ name: '', email: '', phone: '' })

  useEffect(() => {
    let cancelled = false
    const MAX_TRIES = 6
    const RETRY_MS = 1500

    const load = async (tries: number) => {
      const { data } = await supabase
        .from('attempts')
        .select('*, afqt_results(*)')
        .eq('token', token as string)
        .maybeSingle()
      if (cancelled) return

      const r = Array.isArray(data?.afqt_results) ? data?.afqt_results[0] : data?.afqt_results
      if (data) setAttemptId(data.id)
      if (r) {
        const composite = Number(r.afqt_composite) || 0
        const estMid = Math.max(1, Math.min(99, Math.round(composite / 4)))
        setResults({
          type: 'afqt_estimator',
          subtestScores: {
            AR: Number(r.ar_score),
            MK: Number(r.mk_score),
            WK: Number(r.wk_score),
            PC: Number(r.pc_score),
          },
          veScore: Number(r.ve_score),
          afqtComposite: composite,
          percentile: {
            low: Number(r.afqt_percentile_low) || Math.max(1, estMid - 5),
            high: Number(r.afqt_percentile_high) || Math.min(99, estMid + 5),
            mid: Number(r.afqt_percentile_mid) || estMid,
          },
          confidence: (r.confidence as 'low' | 'medium' | 'high') || 'medium',
          studyPlan: (r.study_plan as unknown as { priorities: StudyPlanItem[] }) || { priorities: [] },
          totalQuestions: r.total_questions || 0,
          totalTime: r.total_time_sec || 0,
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

  const saveInfo = async () => {
    if (!attemptId) return
    await supabase
      .from('attempts')
      .update({
        applicant_name: info.name || null,
        applicant_email: info.email || null,
        applicant_phone: info.phone || null,
      })
      .eq('id', attemptId)
    setShowSave(false)
  }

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
          Back to Home
        </Link>
      </div>
    )
  }

  const { percentile, confidence, subtestScores, studyPlan } = results
  const mid = Number(percentile.mid) || Math.max(1, Math.round(results.afqtComposite / 4))
  const low = Number(percentile.low) || Math.max(1, mid - 5)
  const high = Number(percentile.high) || Math.min(99, mid + 5)
  const confLabel = { low: 'Low', medium: 'Medium', high: 'High' }[confidence]
  const confClass = {
    low: 'bg-warning/10 text-warning',
    medium: 'bg-steel-50 text-steel',
    high: 'bg-success-50 text-success',
  }[confidence]

  return (
    <div className="animate-fade-in max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-8 no-print">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-steel hover:text-navy">
          <ArrowLeft size={14} /> Home
        </Link>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowSave(true)} className="btn-ghost btn-sm">
            <Save size={14} /> Save Info
          </button>
          <button onClick={() => window.print()} className="btn-outline btn-sm">
            <Printer size={14} /> Print
          </button>
        </div>
      </div>

      {/* Percentile hero */}
      <div
        className="card p-8 mb-6 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(to bottom right, #0B2E4A, #1F4E79)' }}
      >
        <div className="absolute top-0 right-0 w-48 h-48 bg-gold/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={20} className="text-gold" />
            <span className="text-sm font-heading font-medium text-gold">Estimated AFQT Percentile</span>
          </div>
          <div className="flex items-end gap-3 mb-3">
            <span className="text-5xl md:text-6xl font-heading font-bold text-white">
              {low}–{high}
            </span>
            <span className="text-lg text-white/60 mb-2 font-heading">percentile</span>
          </div>
          <div className="flex items-center gap-3">
            <span className={`badge text-[10px] ${confClass}`}>Confidence: {confLabel}</span>
            <span className="text-xs text-white/50 flex items-center gap-1">
              <Clock size={12} /> {formatTime(results.totalTime)}
            </span>
            <span className="text-xs text-white/50">{results.totalQuestions} questions</span>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2.5 bg-gold-50/50 border border-gold-200 rounded-[8px] p-3 mb-6">
        <Target size={14} className="text-gold-700 mt-0.5 shrink-0" />
        <p className="text-[11px] text-text-secondary">
          This is an estimate based on adaptive testing. Your actual ASVAB score may differ. This tool
          is not affiliated with the DoD.
        </p>
      </div>

      {/* Qualifying snapshot */}
      <div className="card p-6 mb-6">
        <h2 className="text-lg font-heading font-bold text-navy mb-4 flex items-center gap-2">
          <Award size={18} className="text-steel" /> Qualifying Snapshot
        </h2>
        <p className="text-xs text-text-secondary mb-4">
          Based on your estimated mid-range ({mid}th percentile). Actual requirements vary by MOS/rating.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {BRANCHES.map((b) => {
            const ok = mid >= b.min
            return (
              <div
                key={b.label}
                className={`p-3 rounded-[8px] text-center border ${
                  ok ? 'border-success-200 bg-success-50' : 'border-steel-50 bg-muted'
                }`}
              >
                <p className="text-xs font-heading font-semibold text-navy">{b.label}</p>
                <p className="text-[10px] text-text-secondary">Min: {b.min}</p>
                <div className="mt-1">
                  {ok ? (
                    <span className="text-success text-xs font-heading font-semibold flex items-center justify-center gap-0.5">
                      <CheckCircle2 size={12} /> On Track
                    </span>
                  ) : (
                    <span className="text-text-secondary text-xs font-heading">Below Min</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Subtest breakdown */}
      <div className="card p-6 mb-6">
        <h2 className="text-lg font-heading font-bold text-navy mb-4">Subtest Breakdown</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Object.entries(subtestScores).map(([subtest, score]) => (
            <SubtestCard key={subtest} subtest={subtest} score={score} />
          ))}
        </div>
        <div className="mt-4 pt-4 border-t border-steel-50 flex items-center justify-between">
          <span className="text-sm font-heading text-text-secondary">
            Verbal Expression (VE = WK + PC avg)
          </span>
          <span className="text-sm font-heading font-bold text-navy">{results.veScore}</span>
        </div>
      </div>

      {/* Study plan */}
      {studyPlan?.priorities?.length > 0 && (
        <div className="card p-6 mb-6 border-l-4 border-l-gold">
          <h2 className="text-lg font-heading font-bold text-navy mb-4 flex items-center gap-2">
            <BookOpen size={18} className="text-gold" /> Your Study Plan
          </h2>
          <p className="text-sm text-text-secondary mb-4">
            Prioritized by impact — focus on the top items first.
          </p>
          <div className="space-y-4">
            {studyPlan.priorities.map((item, i) => {
              const level = item.score < 35 ? 'foundational' : item.score < 50 ? 'intermediate' : 'advanced'
              const slug = `${item.subtest.toLowerCase()}-${level}`
              const badgeClass =
                item.priority === 'high'
                  ? 'bg-warning/10 text-warning'
                  : item.priority === 'medium'
                    ? 'bg-steel-50 text-steel'
                    : 'bg-success-50 text-success'
              const numClass =
                item.priority === 'high' ? 'bg-gold' : item.priority === 'medium' ? 'bg-steel' : 'bg-text-secondary'
              return (
                <div key={item.subtest} className="p-4 rounded-[8px] border border-steel-50 bg-muted/30">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-7 h-7 rounded-[6px] flex items-center justify-center shrink-0 font-heading font-bold text-xs text-white ${numClass}`}
                    >
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-heading font-semibold text-navy">{item.name}</span>
                        <span className={`badge text-[10px] ${badgeClass}`}>{item.priority} priority</span>
                      </div>
                      <p className="text-sm text-text-secondary mb-2">Score: {item.score}/100</p>
                      <p className="text-xs text-text-secondary leading-relaxed mb-3">{item.recommendation}</p>
                      <Link
                        to={`/study/${slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-heading font-semibold text-steel hover:text-navy transition-colors"
                      >
                        <BookOpen size={12} /> Start Studying {item.name} →
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          {studyPlan.priorities.some((p) => (p.subtest === 'AR' || p.subtest === 'MK') && p.score < 40) && (
            <div className="mt-4 p-3 rounded-[8px] bg-gold-50 border border-gold-200 flex items-start gap-2">
              <Target size={14} className="text-gold-700 mt-0.5 shrink-0" />
              <p className="text-xs text-text-secondary">
                <strong className="text-navy">Recommendation:</strong> Your math scores suggest
                foundational gaps. Take the{' '}
                <Link to="/test/floor-finder/intro" className="text-steel hover:underline font-medium">
                  Math Floor Finder
                </Link>{' '}
                to pinpoint exactly where to start.
              </p>
            </div>
          )}
        </div>
      )}

      {attemptId && <QuestionReview attemptId={attemptId} />}

      <div className="flex flex-col sm:flex-row gap-3 no-print">
        <Link to="/test/floor-finder/intro" className="btn-primary bg-gold text-navy hover:bg-gold-700 hover:text-white flex-1 justify-center">
          <Target size={16} /> Take Math Floor Finder
        </Link>
        <Link to="/test/afqt/intro" className="btn-outline flex-1 justify-center">
          <BarChart3 size={16} /> Retake AFQT Estimator
        </Link>
      </div>

      {showSave && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 no-print"
          onClick={() => setShowSave(false)}
        >
          <div className="card p-6 max-w-md w-full animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-heading font-bold text-navy mb-4">
              Save Your Information (Optional)
            </h3>
            <p className="text-sm text-text-secondary mb-4">
              Add contact info so your recruiter can follow up.
            </p>
            <div className="space-y-3 mb-6">
              {(['name', 'email', 'phone'] as const).map((field) => (
                <div key={field}>
                  <label className="text-xs font-heading font-medium text-text-secondary capitalize">
                    {field}
                  </label>
                  <input
                    className="w-full border border-steel-50 rounded-[8px] px-3 py-2 text-sm focus:outline-none focus:border-steel mt-1"
                    value={info[field]}
                    onChange={(e) => setInfo((s) => ({ ...s, [field]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={saveInfo} className="btn-primary flex-1 justify-center">
                Save
              </button>
              <button onClick={() => setShowSave(false)} className="btn-ghost">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
