import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, ChevronRight, BookOpen } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

type ModuleRow = Tables<'study_modules'>
type SkillRow = Tables<'skills'>

const SUBTEST_GROUP: Record<string, string> = {
  AR: 'Arithmetic Reasoning',
  MK: 'Mathematics Knowledge',
  WK: 'Word Knowledge',
  PC: 'Paragraph Comprehension',
}

type Filter = 'all' | 'math' | 'verbal'

export default function StudyList() {
  const [modules, setModules] = useState<ModuleRow[]>([])
  const [skills, setSkills] = useState<Record<string, SkillRow>>({})
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    ;(async () => {
      const [{ data: mods }, { data: sk }] = await Promise.all([
        supabase.from('study_modules').select('*').eq('is_active', true).order('sort_order'),
        supabase.from('skills').select('*').order('sort_order'),
      ])
      setModules(mods || [])
      const map: Record<string, SkillRow> = {}
      ;(sk || []).forEach((s) => {
        map[s.id] = s
      })
      setSkills(map)
      setLoading(false)
    })()
  }, [])

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = modules.filter((m) => {
      if (q && !(`${m.title} ${m.description || ''}`.toLowerCase().includes(q))) return false
      if (filter === 'all') return true
      const isVerbal = m.subtest === 'WK' || m.subtest === 'PC'
      return filter === 'verbal' ? isVerbal : !isVerbal
    })

    // Group by skill (math levels) or by subtest (AFQT verbal/math knowledge modules).
    const byGroup: Record<string, { name: string; order: number; mods: ModuleRow[] }> = {}
    for (const m of filtered) {
      const skill = m.skill_id ? skills[m.skill_id] : undefined
      const key = skill ? skill.id : m.subtest || 'other'
      const name = skill ? skill.name : SUBTEST_GROUP[m.subtest || ''] || 'Other'
      const order = skill ? skill.sort_order : 100
      if (!byGroup[key]) byGroup[key] = { name, order, mods: [] }
      byGroup[key].mods.push(m)
    }
    return Object.values(byGroup)
      .map((g) => ({
        ...g,
        mods: g.mods.sort((a, b) => (a.level ?? a.sort_order ?? 0) - (b.level ?? b.sort_order ?? 0)),
      }))
      .sort((a, b) => a.order - b.order)
  }, [modules, skills, query, filter])

  return (
    <div className="animate-fade-in">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="font-heading font-bold text-2xl text-navy mb-1">Study Modules</h1>
        <p className="text-sm text-text-secondary mb-6">
          Targeted lessons and practice for every skill level. Start with your priorities from the Floor
          Finder.
        </p>

        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search modules..."
            className="w-full border border-steel-50 rounded-[8px] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-steel"
          />
        </div>

        <div className="flex gap-2 mb-8">
          {(['all', 'math', 'verbal'] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-sm font-heading font-medium capitalize transition-colors ${
                filter === f ? 'bg-navy text-white' : 'bg-white border border-steel-50 text-text-secondary hover:bg-muted'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-text-secondary text-sm">Loading modules…</p>
        ) : groups.length === 0 ? (
          <p className="text-text-secondary text-sm">No modules match your search.</p>
        ) : (
          <div className="space-y-8">
            {groups.map((g) => (
              <div key={g.name}>
                <h2 className="font-heading font-bold text-navy text-lg mb-3">{g.name}</h2>
                <div className="space-y-2">
                  {g.mods.map((m) => (
                    <Link
                      key={m.slug}
                      to={`/study/${m.slug}`}
                      className="card p-4 flex items-center gap-3 group hover:border-steel transition-colors"
                    >
                      <div className="w-9 h-9 rounded-[8px] bg-gold-50 border border-gold-200 flex items-center justify-center shrink-0">
                        <BookOpen size={16} className="text-gold-700" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-heading font-semibold text-navy">{m.title}</p>
                        {m.description && (
                          <p className="text-xs text-text-secondary truncate">{m.description}</p>
                        )}
                      </div>
                      <ChevronRight
                        size={16}
                        className="text-text-secondary/30 group-hover:text-text-secondary shrink-0 transition-colors"
                      />
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
