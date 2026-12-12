import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Target, Gauge, ListChecks, LogOut, AlertTriangle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'

interface AccuracyRow {
  estimate: number
  actual: number
}

export default function AdminDashboard() {
  const { admin, signOut } = useAuthStore()
  const [accuracy, setAccuracy] = useState<AccuracyRow[] | null>(null)
  const [calib, setCalib] = useState<Record<string, number> | null>(null)

  useEffect(() => {
    ;(async () => {
      // Estimator accuracy: prospects with a real AFQT score + their latest estimate.
      const { data: prospects } = await supabase
        .from('prospects')
        .select('actual_afqt_score, tracking_code')
        .not('actual_afqt_score', 'is', null)
      const rows: AccuracyRow[] = []
      for (const p of prospects || []) {
        const { data: attempts } = await supabase
          .from('attempts')
          .select('afqt_results(afqt_percentile_mid, afqt_composite, created_at)')
          .eq('recruiter_code', p.tracking_code)
          .eq('test_type', 'afqt_estimator')
          .order('created_at', { ascending: false })
          .limit(1)
        const res = attempts?.[0]?.afqt_results
        const r = Array.isArray(res) ? res[0] : res
        if (r && p.actual_afqt_score) {
          const estimate = Number(r.afqt_percentile_mid) || Math.round((r.afqt_composite || 0) / 4)
          rows.push({ estimate, actual: p.actual_afqt_score })
        }
      }
      setAccuracy(rows)

      // Calibration summary from the item_stats view.
      const { data: stats } = await supabase.from('item_stats').select('calibration_status')
      const counts: Record<string, number> = {}
      ;(stats || []).forEach((s) => {
        const key = s.calibration_status || 'unknown'
        counts[key] = (counts[key] || 0) + 1
      })
      setCalib(counts)
    })()
  }, [])

  const mae =
    accuracy && accuracy.length > 0
      ? (accuracy.reduce((sum, r) => sum + Math.abs(r.actual - r.estimate), 0) / accuracy.length).toFixed(1)
      : null
  const bias =
    accuracy && accuracy.length > 0
      ? (accuracy.reduce((sum, r) => sum + (r.estimate - r.actual), 0) / accuracy.length).toFixed(1)
      : null

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-heading font-bold text-navy">Admin Dashboard</h1>
          <p className="text-sm text-text-secondary mt-1">{admin?.name || 'Administrator'}</p>
        </div>
        <button onClick={signOut} className="btn-ghost btn-sm">
          <LogOut size={14} /> Sign out
        </button>
      </div>

      {/* Estimator accuracy */}
      <div className="card p-6 mb-6">
        <h2 className="text-lg font-heading font-bold text-navy mb-4 flex items-center gap-2">
          <Target size={18} className="text-steel" /> AFQT Estimator Accuracy
        </h2>
        {accuracy === null ? (
          <p className="text-text-secondary text-sm">Loading…</p>
        ) : accuracy.length === 0 ? (
          <div className="flex items-start gap-2 bg-gold-50 border border-gold-200 rounded-[8px] p-4">
            <AlertTriangle size={16} className="text-gold-700 shrink-0 mt-0.5" />
            <p className="text-sm text-text-secondary">
              No real AFQT scores recorded yet. To measure and improve accuracy, have recruiters enter
              each prospect's official AFQT score (on the prospect page) after they take the real ASVAB.
              Once a few are in, this will show how close the estimates are.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-3xl font-heading font-bold text-navy">{accuracy.length}</p>
              <p className="text-xs text-text-secondary">Scores compared</p>
            </div>
            <div>
              <p className="text-3xl font-heading font-bold text-navy">±{mae}</p>
              <p className="text-xs text-text-secondary">Avg. error (percentile pts)</p>
            </div>
            <div>
              <p className={`text-3xl font-heading font-bold ${Number(bias) > 3 ? 'text-warning' : Number(bias) < -3 ? 'text-warning' : 'text-success'}`}>
                {Number(bias) > 0 ? '+' : ''}
                {bias}
              </p>
              <p className="text-xs text-text-secondary">Bias (est − actual)</p>
            </div>
          </div>
        )}
      </div>

      {/* Calibration summary */}
      <div className="card p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-heading font-bold text-navy flex items-center gap-2">
            <Gauge size={18} className="text-steel" /> Question Calibration
          </h2>
          <Link to="/admin/calibration" className="btn-outline btn-sm">
            View details
          </Link>
        </div>
        {calib === null ? (
          <p className="text-text-secondary text-sm">Loading…</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {Object.entries(calib).map(([status, n]) => (
              <div key={status} className="px-4 py-2 rounded-[8px] bg-muted border border-steel-50">
                <span className="text-lg font-heading font-bold text-navy">{n}</span>{' '}
                <span className="text-xs text-text-secondary capitalize">{status.replace(/_/g, ' ')}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link to="/admin/calibration" className="card p-5 flex items-center gap-3 hover:border-steel transition-colors">
          <Gauge size={20} className="text-gold-700" />
          <div>
            <p className="font-heading font-semibold text-navy text-sm">Calibration Review</p>
            <p className="text-xs text-text-secondary">Find & fix mis-leveled questions</p>
          </div>
        </Link>
        <Link to="/admin/questions" className="card p-5 flex items-center gap-3 hover:border-steel transition-colors">
          <ListChecks size={20} className="text-gold-700" />
          <div>
            <p className="font-heading font-semibold text-navy text-sm">Question Bank</p>
            <p className="text-xs text-text-secondary">Browse & edit questions</p>
          </div>
        </Link>
      </div>
    </div>
  )
}
