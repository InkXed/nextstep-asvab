import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Target, BarChart3, BookOpen, LogOut } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

type Attempt = Tables<'attempts'> & {
  afqt_results?: Tables<'afqt_results'>[] | Tables<'afqt_results'> | null
  floor_finder_results?: Tables<'floor_finder_results'>[] | Tables<'floor_finder_results'> | null
}

interface Loaded {
  name: string | null
  attempts: Attempt[]
  study: Record<string, { date: string | null; score: number | null; total: number | null }>
}

function one<T>(v: T[] | T | null | undefined): T | null {
  if (!v) return null
  return Array.isArray(v) ? v[0] ?? null : v
}

export default function MyProgress() {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState<Loaded | null>(null)

  useEffect(() => {
    const saved = localStorage.getItem('nextstep_tracking_code')
    if (saved) {
      setCode(saved)
      lookup(saved)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const lookup = async (raw: string) => {
    const value = raw.trim().toUpperCase()
    if (!value) return
    setLoading(true)
    setError('')
    const { data: rows, error: lookupError } = await supabase.rpc('get_prospect_by_code', {
      p_code: value,
    })
    const prospect = Array.isArray(rows) ? rows[0] : null
    if (lookupError || !prospect) {
      setError('Code not found. Please check your tracking code and try again.')
      setLoading(false)
      return
    }
    const [{ data: attempts }, { data: progress }] = await Promise.all([
      supabase
        .from('attempts')
        .select('*, afqt_results(*), floor_finder_results(*)')
        .eq('recruiter_code', value)
        .order('created_at', { ascending: false }),
      supabase.from('study_progress').select('*').eq('tracking_code', value),
    ])
    const study: Loaded['study'] = {}
    ;(progress || []).forEach((p) => {
      study[p.module_slug] = { date: p.completed_at, score: p.quiz_score, total: p.quiz_total }
    })
    localStorage.setItem('nextstep_tracking_code', value)
    sessionStorage.setItem('nextstep_recruiter_code', value)
    setData({ name: prospect.name, attempts: (attempts as unknown as Attempt[]) || [], study })
    setLoading(false)
  }

  const signOut = () => {
    localStorage.removeItem('nextstep_tracking_code')
    sessionStorage.removeItem('nextstep_recruiter_code')
    setData(null)
    setCode('')
  }

  if (!data) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 animate-fade-in">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-steel hover:text-navy mb-8">
          <ArrowLeft size={14} /> Back to Home
        </Link>
        <div className="card p-8">
          <h1 className="font-heading font-bold text-2xl text-navy mb-2">My Progress</h1>
          <p className="text-sm text-text-secondary mb-6">
            Enter your tracking code to see your test results and study progress.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              lookup(code)
            }}
            className="flex gap-2"
          >
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter tracking code"
              className="flex-1 border border-steel-50 rounded-[8px] px-3 py-2.5 text-sm focus:outline-none focus:border-steel"
            />
            <button type="submit" disabled={loading || !code.trim()} className="btn-primary">
              {loading ? 'Loading…' : 'View'}
            </button>
          </form>
          {error && <p className="text-danger text-sm mt-3">{error}</p>}
        </div>
      </div>
    )
  }

  const studyEntries = Object.entries(data.study)

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-steel hover:text-navy">
          <ArrowLeft size={14} /> Home
        </Link>
        <button onClick={signOut} className="btn-ghost btn-sm">
          <LogOut size={14} /> Sign out
        </button>
      </div>

      <h1 className="font-heading font-bold text-2xl text-navy mb-1">
        {data.name ? `${data.name}'s Progress` : 'Your Progress'}
      </h1>
      <p className="text-sm text-text-secondary mb-6">Your test history and study activity.</p>

      <h2 className="font-heading font-semibold text-navy mb-3">Test Attempts</h2>
      {data.attempts.length === 0 ? (
        <div className="card p-6 text-center text-text-secondary text-sm mb-8">
          No completed tests yet.{' '}
          <Link to="/test/floor-finder/intro" className="text-steel font-medium hover:underline">
            Take one now →
          </Link>
        </div>
      ) : (
        <div className="space-y-3 mb-8">
          {data.attempts.map((a) => {
            const isFF = a.test_type === 'floor_finder'
            const ffr = one(a.floor_finder_results)
            const afqt = one(a.afqt_results)
            const resultsPath = isFF
              ? `/test/floor-finder/results/${a.token}`
              : `/test/afqt/results/${a.token}`
            const done = a.status === 'completed' || a.status === 'timed_out'
            return (
              <Link
                key={a.id}
                to={done ? resultsPath : '#'}
                className="card p-4 flex items-center gap-3 hover:border-steel transition-colors"
              >
                <div className="w-9 h-9 rounded-[8px] bg-gold-50 border border-gold-200 flex items-center justify-center shrink-0">
                  {isFF ? (
                    <Target size={16} className="text-gold-700" />
                  ) : (
                    <BarChart3 size={16} className="text-gold-700" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-heading font-semibold text-navy">
                    {isFF ? 'Math Floor Finder' : 'AFQT Estimator'}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {a.created_at ? new Date(a.created_at).toLocaleDateString() : ''} ·{' '}
                    {done ? 'Completed' : 'In progress'}
                  </p>
                </div>
                {afqt && (
                  <span className="text-sm font-heading font-bold text-navy">
                    {afqt.afqt_percentile_mid}th %ile
                  </span>
                )}
                {ffr && (
                  <span className="text-xs text-text-secondary">{ffr.total_questions} questions</span>
                )}
              </Link>
            )
          })}
        </div>
      )}

      <h2 className="font-heading font-semibold text-navy mb-3">Study Progress</h2>
      {studyEntries.length === 0 ? (
        <div className="card p-6 text-center text-text-secondary text-sm">
          No study modules completed yet.{' '}
          <Link to="/study" className="text-steel font-medium hover:underline">
            Browse modules →
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {studyEntries.map(([slug, p]) => (
            <Link
              key={slug}
              to={`/study/${slug}`}
              className="card p-3 flex items-center gap-3 hover:border-steel transition-colors"
            >
              <BookOpen size={16} className="text-steel shrink-0" />
              <span className="flex-1 text-sm text-navy font-heading">{slug}</span>
              {p.score != null && p.total != null && (
                <span className="text-xs text-text-secondary">
                  Quiz: {p.score}/{p.total}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
