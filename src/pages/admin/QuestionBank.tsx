import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Search, Check } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

type Question = Tables<'questions'>

interface EditState {
  prompt: string
  choices: string[]
  correct_choice: number
  difficulty: number
  explanation: string
  is_active: boolean
}

export default function QuestionBank() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'diagnostic' | 'afqt'>('all')
  const [editing, setEditing] = useState<Question | null>(null)
  const [form, setForm] = useState<EditState | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    let q = supabase.from('questions').select('*').order('created_at', { ascending: false }).limit(200)
    if (typeFilter !== 'all') q = q.eq('type', typeFilter)
    const { data } = await q
    setQuestions(data || [])
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeFilter])

  const openEdit = (question: Question) => {
    setEditing(question)
    const choices = Array.isArray(question.choices) ? (question.choices as string[]) : ['', '', '', '']
    setForm({
      prompt: question.prompt,
      choices: [0, 1, 2, 3].map((i) => choices[i] ?? ''),
      correct_choice: question.correct_choice,
      difficulty: question.difficulty,
      explanation: question.explanation || '',
      is_active: question.is_active ?? true,
    })
    setError('')
  }

  const save = async () => {
    if (!editing || !form) return
    if (form.choices.some((c) => !c.trim())) return setError('All four answer choices are required.')
    if (!form.prompt.trim()) return setError('Question prompt is required.')
    if (form.correct_choice < 0 || form.correct_choice > 3) return setError('Correct choice must be A–D.')
    setSaving(true)
    await supabase
      .from('questions')
      .update({
        prompt: form.prompt,
        choices: form.choices,
        correct_choice: form.correct_choice,
        difficulty: form.difficulty,
        explanation: form.explanation || null,
        is_active: form.is_active,
      })
      .eq('id', editing.id)
    setSaving(false)
    setEditing(null)
    setForm(null)
    load()
  }

  const filtered = questions.filter(
    (q) => !query || q.prompt.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <Link to="/admin/dashboard" className="inline-flex items-center gap-1.5 text-sm text-steel hover:text-navy mb-6">
        <ArrowLeft size={14} /> Admin
      </Link>
      <h1 className="font-heading font-bold text-2xl text-navy mb-4">Question Bank</h1>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search prompts…"
            className="w-full border border-steel-50 rounded-[8px] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-steel"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
          className="border border-steel-50 rounded-[8px] px-3 py-2.5 text-sm"
        >
          <option value="all">All types</option>
          <option value="diagnostic">Floor Finder</option>
          <option value="afqt">AFQT</option>
        </select>
      </div>

      {loading ? (
        <p className="text-text-secondary text-sm">Loading…</p>
      ) : (
        <div className="space-y-2">
          {filtered.map((q) => {
            const choices = Array.isArray(q.choices) ? (q.choices as string[]) : []
            return (
              <button
                key={q.id}
                onClick={() => openEdit(q)}
                className="card p-4 w-full text-left flex items-center gap-3 hover:border-steel transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-navy font-heading truncate">{q.prompt}</p>
                  <p className="text-xs text-text-secondary">
                    {q.type} · {q.subtest || q.skill_tag || '—'} · difficulty {q.difficulty} · answer{' '}
                    {String.fromCharCode(65 + q.correct_choice)} ({choices[q.correct_choice]})
                  </p>
                </div>
                {!q.is_active && <span className="badge bg-muted text-text-secondary text-[10px]">inactive</span>}
              </button>
            )
          })}
        </div>
      )}

      {editing && form && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="card p-6 max-w-lg w-full my-8">
            <h3 className="font-heading font-bold text-navy text-lg mb-4">Edit Question</h3>
            <label className="text-xs font-heading text-text-secondary">Prompt</label>
            <textarea
              value={form.prompt}
              onChange={(e) => setForm({ ...form, prompt: e.target.value })}
              className="w-full border border-steel-50 rounded-[8px] px-3 py-2 text-sm mt-1 mb-3"
              rows={2}
            />
            <label className="text-xs font-heading text-text-secondary">Choices (select correct answer)</label>
            <div className="space-y-2 mt-1 mb-3">
              {form.choices.map((choice, i) => (
                <div key={i} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, correct_choice: i })}
                    className={`w-8 h-8 rounded-[6px] flex items-center justify-center shrink-0 font-heading font-semibold text-sm ${
                      form.correct_choice === i ? 'bg-success text-white' : 'bg-muted text-text-secondary'
                    }`}
                  >
                    {form.correct_choice === i ? <Check size={14} /> : String.fromCharCode(65 + i)}
                  </button>
                  <input
                    value={choice}
                    onChange={(e) => {
                      const choices = [...form.choices]
                      choices[i] = e.target.value
                      setForm({ ...form, choices })
                    }}
                    className="flex-1 border border-steel-50 rounded-[8px] px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-3 mb-3">
              <div className="flex-1">
                <label className="text-xs font-heading text-text-secondary">Difficulty (1–5)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={form.difficulty}
                  onChange={(e) => setForm({ ...form, difficulty: Number(e.target.value) })}
                  className="w-full border border-steel-50 rounded-[8px] px-3 py-2 text-sm mt-1"
                />
              </div>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
                Active
              </label>
            </div>
            <label className="text-xs font-heading text-text-secondary">Explanation</label>
            <textarea
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              className="w-full border border-steel-50 rounded-[8px] px-3 py-2 text-sm mt-1 mb-3"
              rows={2}
            />
            {error && <p className="text-danger text-sm mb-3">{error}</p>}
            <div className="flex gap-2">
              <button onClick={save} disabled={saving} className="btn-primary flex-1 justify-center">
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button
                onClick={() => {
                  setEditing(null)
                  setForm(null)
                }}
                className="btn-ghost"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
