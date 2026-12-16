import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { UserPlus, Users, CheckCircle2, BookOpen, Award, LogOut, Search, ChevronRight } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import type { Tables } from '@/types/database'

type Prospect = Tables<'prospects'> & {
  attempts?: { id: string; test_type: string; status: string | null }[]
}

const STATUSES = ['all', 'new', 'testing', 'studying', 'ready', 'enrolled']

function StatCard({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-text-secondary mb-1">
        {icon}
        <span className="text-xs font-heading">{label}</span>
      </div>
      <p className="text-2xl font-heading font-bold text-navy">{value}</p>
    </div>
  )
}

export default function RecruiterDashboard() {
  const { recruiter, signOut } = useAuthStore()
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [saving, setSaving] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = async () => {
    if (!recruiter?.id) return
    setLoading(true)
    const { data, error } = await supabase
      .from('prospects')
      .select('*, attempts(id, test_type, status)')
      .eq('recruiter_id', recruiter.id)
      .order('created_at', { ascending: false })
    setLoadError(error ? error.message : null)
    setProspects((data as unknown as Prospect[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recruiter?.id])

  const createProspect = async () => {
    setCreateError(null)
    if (!recruiter?.id) {
      setCreateError('Your recruiter profile hasn’t finished loading yet. Refresh the page and try again.')
      return
    }
    if (!newName.trim()) return
    setSaving(true)
    try {
      const { error } = await supabase
        .from('prospects')
        .insert({ recruiter_id: recruiter.id, name: newName.trim() })
        .select()
        .single()
      if (error) {
        setCreateError(error.message || 'Could not create prospect. Please try again.')
        return
      }
      setNewName('')
      setCreating(false)
      await load()
    } catch (e) {
      setCreateError((e as Error).message || 'Network error — could not reach the server. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const stats = {
    total: prospects.length,
    tested: prospects.filter((p) => p.attempts?.some((a) => a.status === 'completed')).length,
    studying: prospects.filter((p) => p.status === 'studying').length,
    ready: prospects.filter((p) => p.status === 'ready').length,
  }

  const filtered = prospects.filter((p) => {
    const q = query.toLowerCase()
    const matchQ =
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.email || '').toLowerCase().includes(q) ||
      (p.tracking_code || '').toLowerCase().includes(q)
    const matchStatus = status === 'all' || p.status === status
    return matchQ && matchStatus
  })

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-heading font-bold text-navy">Recruiter Dashboard</h1>
          <p className="text-sm text-text-secondary mt-1">Welcome back, {recruiter?.name || 'Recruiter'}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setCreateError(null); setCreating(true) }} className="btn-primary">
            <UserPlus size={16} /> New Prospect
          </button>
          <button onClick={signOut} className="btn-ghost btn-sm">
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Prospects" value={stats.total} icon={<Users size={18} />} />
        <StatCard label="Tested" value={stats.tested} icon={<CheckCircle2 size={18} />} />
        <StatCard label="Studying" value={stats.studying} icon={<BookOpen size={18} />} />
        <StatCard label="Ready" value={stats.ready} icon={<Award size={18} />} />
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search prospects…"
            className="w-full border border-steel-50 rounded-[8px] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-steel"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-steel-50 rounded-[8px] px-3 py-2.5 text-sm focus:outline-none focus:border-steel capitalize"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loadError && (
        <p className="text-danger text-sm mb-4">Couldn’t load prospects: {loadError}</p>
      )}

      {loading ? (
        <p className="text-text-secondary text-sm">Loading prospects…</p>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center text-text-secondary text-sm">
          No prospects yet. Click “New Prospect” to add one.
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => {
            const tested = p.attempts?.some((a) => a.status === 'completed')
            return (
              <Link
                key={p.id}
                to={`/recruiter/prospect/${p.id}`}
                className="card p-4 flex items-center gap-4 hover:border-steel transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-heading font-semibold text-navy">{p.name || 'Unnamed prospect'}</p>
                  <p className="text-xs text-text-secondary">
                    Code: <span className="font-mono">{p.tracking_code}</span>
                    {p.email ? ` · ${p.email}` : ''}
                  </p>
                </div>
                <span className={`badge text-[10px] capitalize ${tested ? 'bg-success-50 text-success' : 'bg-steel-50 text-steel'}`}>
                  {p.status || 'new'}
                </span>
                <ChevronRight size={16} className="text-text-secondary/40 shrink-0" />
              </Link>
            )
          })}
        </div>
      )}

      {creating && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
          onClick={() => { setCreating(false); setCreateError(null) }}
        >
          <div className="card p-6 max-w-sm w-full animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-heading font-bold text-navy text-lg mb-4">New Prospect</h3>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && newName.trim() && !saving) createProspect() }}
              placeholder="Prospect name"
              className="w-full border border-steel-50 rounded-[8px] px-3 py-2.5 text-sm focus:outline-none focus:border-steel mb-4"
              autoFocus
            />
            {createError && <p className="text-danger text-sm mb-3">{createError}</p>}
            <div className="flex gap-2">
              <button onClick={createProspect} disabled={!newName.trim() || saving} className="btn-primary flex-1 justify-center">
                {saving ? 'Creating…' : 'Create'}
              </button>
              <button onClick={() => { setCreating(false); setCreateError(null) }} className="btn-ghost">
                Cancel
              </button>
            </div>
            <p className="text-xs text-text-secondary mt-3">
              A unique tracking code is generated automatically.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
