import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Views } from '@/types/database'

type ItemStat = Views<'item_stats'>

export default function Calibration() {
  const [rows, setRows] = useState<ItemStat[]>([])
  const [loading, setLoading] = useState(true)
  const [minResponses, setMinResponses] = useState(30)
  const [applied, setApplied] = useState<Set<string>>(new Set())

  const load = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('item_stats')
      .select('*')
      .gte('total_responses', minResponses)
      .order('total_responses', { ascending: false })
    // Surface only questions whose real difficulty disagrees with the assigned one.
    const misfit = (data || []).filter(
      (r) =>
        r.suggested_difficulty != null &&
        r.assigned_difficulty != null &&
        r.suggested_difficulty !== r.assigned_difficulty,
    )
    setRows(misfit)
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minResponses])

  const applySuggested = async (row: ItemStat) => {
    if (!row.question_id || row.suggested_difficulty == null) return
    await supabase.from('questions').update({ difficulty: row.suggested_difficulty }).eq('id', row.question_id)
    setApplied((s) => new Set(s).add(row.question_id as string))
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <Link to="/admin/dashboard" className="inline-flex items-center gap-1.5 text-sm text-steel hover:text-navy mb-6">
        <ArrowLeft size={14} /> Admin
      </Link>
      <div className="flex items-center justify-between mb-2">
        <h1 className="font-heading font-bold text-2xl text-navy">Calibration Review</h1>
        <label className="text-xs text-text-secondary flex items-center gap-2">
          Min responses
          <select
            value={minResponses}
            onChange={(e) => setMinResponses(Number(e.target.value))}
            className="border border-steel-50 rounded-[6px] px-2 py-1 text-sm"
          >
            {[30, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-sm text-text-secondary mb-6">
        Questions whose real pass-rate suggests a different difficulty than the one assigned. Applying
        the suggestion improves adaptive routing and AFQT accuracy. Stats count genuine responses only
        (ultra-fast click-throughs are excluded), and a question needs at least 30 of them before a
        suggestion appears — so early, low-volume noise can&rsquo;t trigger a false change.
      </p>

      {loading ? (
        <p className="text-text-secondary text-sm">Loading…</p>
      ) : rows.length === 0 ? (
        <div className="card p-10 text-center text-text-secondary text-sm">
          No mis-leveled questions at this response threshold. Good calibration!
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((r) => {
            const done = applied.has(r.question_id || '')
            return (
              <div key={r.question_id} className="card p-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-navy font-heading truncate">{r.prompt}</p>
                  <p className="text-xs text-text-secondary">
                    {r.subtest} · {r.pct_correct}% correct · {r.total_responses} responses
                    {r.avg_time_sec != null ? ` · avg ${r.avg_time_sec}s` : ''}
                  </p>
                </div>
                <div className="text-center shrink-0">
                  <p className="text-xs text-text-secondary">Assigned</p>
                  <p className="text-lg font-heading font-bold text-navy">{r.assigned_difficulty}</p>
                </div>
                <div className="text-center shrink-0">
                  <p className="text-xs text-text-secondary">Suggested</p>
                  <p className="text-lg font-heading font-bold text-gold-700">{r.suggested_difficulty}</p>
                </div>
                <button
                  onClick={() => applySuggested(r)}
                  disabled={done}
                  className="btn-outline btn-sm whitespace-nowrap"
                >
                  {done ? (
                    <>
                      <Check size={14} /> Applied
                    </>
                  ) : (
                    'Apply'
                  )}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
