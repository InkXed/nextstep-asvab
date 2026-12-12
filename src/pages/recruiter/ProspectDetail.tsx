import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Target, BarChart3, TrendingUp, Copy, Check } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

type AfqtResult = Tables<'afqt_results'>
type Attempt = Tables<'attempts'> & {
  afqt_results?: AfqtResult[] | AfqtResult | null
  floor_finder_results?: Tables<'floor_finder_results'>[] | Tables<'floor_finder_results'> | null
}
type Prospect = Tables<'prospects'>

const STATUSES = ['new', 'testing', 'studying', 'ready', 'enrolled']

function one<T>(v: T[] | T | null | undefined): T | null {
  if (!v) return null
  return Array.isArray(v) ? v[0] ?? null : v
}

/** Estimated-vs-actual AFQT comparison and score capture (the feedback loop). */
function ActualAfqt({
  prospect,
  setProspect,
  latestAfqt,
}: {
  prospect: Prospect
  setProspect: (p: Prospect) => void
  latestAfqt: AfqtResult | null
}) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(prospect.actual_afqt_score?.toString() || '')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    const score = parseInt(value)
    if (!score || score < 1 || score > 99) return
    setSaving(true)
    await supabase
      .from('prospects')
      .update({ actual_afqt_score: score, actual_afqt_date: new Date().toISOString().slice(0, 10) })
      .eq('id', prospect.id)
    setProspect({ ...prospect, actual_afqt_score: score })
    setSaving(false)
    setEditing(false)
  }
  const remove = async () => {
    await supabase.from('prospects').update({ actual_afqt_score: null }).eq('id', prospect.id)
    setProspect({ ...prospect, actual_afqt_score: null })
    setValue('')
  }

  if (prospect.actual_afqt_score && latestAfqt) {
    const estimate =
      Number(latestAfqt.afqt_percentile_mid) || Math.round((latestAfqt.afqt_composite || 0) / 4)
    const actual = prospect.actual_afqt_score
    const diff = actual - estimate
    const abs = Math.abs(diff)
    const label = abs <= 5 ? 'Excellent' : abs <= 10 ? 'Good' : abs <= 15 ? 'Fair' : 'Off'
    const color = abs <= 5 ? 'text-success' : abs <= 10 ? 'text-steel' : abs <= 15 ? 'text-gold-700' : 'text-danger'
    return (
      <div className="card p-5 mb-6 border-l-4 border-l-steel">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-heading font-semibold text-navy flex items-center gap-2">
            <TrendingUp size={14} className="text-success" /> Estimated vs Actual AFQT
          </h3>
          <button onClick={remove} className="btn-ghost btn-sm text-xs text-text-secondary">
            Remove
          </button>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-heading font-bold text-steel">{estimate}</p>
            <p className="text-[10px] text-text-secondary">Our Estimate</p>
          </div>
          <div>
            <p className="text-2xl font-heading font-bold text-navy">{actual}</p>
            <p className="text-[10px] text-text-secondary">Actual AFQT</p>
          </div>
          <div>
            <p className={`text-2xl font-heading font-bold ${color}`}>
              {diff > 0 ? '+' : ''}
              {diff}
            </p>
            <p className="text-[10px] text-text-secondary">Difference ({label})</p>
          </div>
        </div>
      </div>
    )
  }

  return editing ? (
    <div className="card p-5 mb-6">
      <h3 className="text-sm font-heading font-semibold text-navy mb-3">Add Actual AFQT Score</h3>
      <p className="text-xs text-text-secondary mb-3">
        After this prospect takes the real ASVAB, enter their official AFQT percentile here. This is how
        we measure and improve the estimator's accuracy.
      </p>
      <div className="flex gap-2">
        <input
          type="number"
          min={1}
          max={99}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="1–99"
          className="w-28 border border-steel-50 rounded-[8px] px-3 py-2 text-sm focus:outline-none focus:border-steel"
        />
        <button onClick={save} disabled={saving} className="btn-primary btn-sm">
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button onClick={() => setEditing(false)} className="btn-ghost btn-sm">
          Cancel
        </button>
      </div>
    </div>
  ) : (
    <div className="card p-5 mb-6 flex items-center justify-between">
      <div>
        <h3 className="text-sm font-heading font-semibold text-navy">Actual AFQT Score</h3>
        <p className="text-xs text-text-secondary">
          Record the official score once taken to track estimator accuracy.
        </p>
      </div>
      <button onClick={() => setEditing(true)} className="btn-outline btn-sm">
        Add Score
      </button>
    </div>
  )
}

export default function ProspectDetail() {
  const { id } = useParams<{ id: string }>()
  const [prospect, setProspect] = useState<Prospect | null>(null)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    ;(async () => {
      setLoading(true)
      const { data: p } = await supabase.from('prospects').select('*').eq('id', id as string).single()
      setProspect(p)
      if (p) {
        const { data: a } = await supabase
          .from('attempts')
          .select('*, afqt_results(*), floor_finder_results(*)')
          .eq('recruiter_code', p.tracking_code)
          .order('created_at', { ascending: false })
        setAttempts((a as unknown as Attempt[]) || [])
      }
      setLoading(false)
    })()
  }, [id])

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-text-secondary text-sm">Loading…</p>
      </div>
    )
  }
  if (!prospect) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-navy mb-4">Prospect Not Found</h1>
        <Link to="/recruiter/dashboard" className="btn-primary">
          Back to Dashboard
        </Link>
      </div>
    )
  }

  const latestAfqt = one(
    attempts.find((a) => a.test_type === 'afqt_estimator' && one(a.afqt_results))?.afqt_results,
  )
  const copyInstructions = () => {
    const text = `Take your free ASVAB practice test at nextstepasvab.com — enter tracking code ${prospect.tracking_code} on the test intro screen so I can see your results and help you prepare.`
    navigator.clipboard?.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  const setStatus = async (status: string) => {
    await supabase.from('prospects').update({ status }).eq('id', prospect.id)
    setProspect({ ...prospect, status })
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <Link
        to="/recruiter/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-steel hover:text-navy mb-6"
      >
        <ArrowLeft size={14} /> Dashboard
      </Link>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-heading font-bold text-2xl text-navy">{prospect.name || 'Unnamed prospect'}</h1>
          <p className="text-sm text-text-secondary">
            Tracking code: <span className="font-mono font-semibold text-navy">{prospect.tracking_code}</span>
          </p>
        </div>
        <select
          value={prospect.status || 'new'}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-steel-50 rounded-[8px] px-3 py-2 text-sm capitalize focus:outline-none focus:border-steel"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="card p-4 mb-6 flex items-center justify-between bg-muted/40">
        <p className="text-xs text-text-secondary">
          Share the tracking code with this prospect so their practice results link here.
        </p>
        <button onClick={copyInstructions} className="btn-outline btn-sm whitespace-nowrap">
          {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied!' : 'Copy Instructions'}
        </button>
      </div>

      <ActualAfqt prospect={prospect} setProspect={setProspect} latestAfqt={latestAfqt} />

      <h2 className="font-heading font-semibold text-navy mb-3">Test Attempts</h2>
      {attempts.length === 0 ? (
        <div className="card p-6 text-center text-text-secondary text-sm">No tests taken yet.</div>
      ) : (
        <div className="space-y-2">
          {attempts.map((a) => {
            const isFF = a.test_type === 'floor_finder'
            const afqt = one(a.afqt_results)
            const done = a.status === 'completed' || a.status === 'timed_out'
            const path = isFF
              ? `/test/floor-finder/results/${a.token}`
              : `/test/afqt/results/${a.token}`
            return (
              <Link
                key={a.id}
                to={done ? path : '#'}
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
                    <span className="capitalize">{a.status}</span>
                  </p>
                </div>
                {afqt && (
                  <span className="text-sm font-heading font-bold text-navy">
                    {afqt.afqt_percentile_mid}th %ile
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
