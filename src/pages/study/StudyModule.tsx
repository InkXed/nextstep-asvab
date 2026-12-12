import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, Lightbulb, PencilRuler, GraduationCap } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Markdown } from '@/lib/markdown'
import QuizRunner, { type StudyQuizItem } from './QuizRunner'

interface WorkedExample {
  problem: string
  steps: string[]
  answer: string
}

interface ModuleContent {
  lesson?: string
  examples?: WorkedExample[]
  practice?: StudyQuizItem[]
  quiz?: StudyQuizItem[]
}

interface Module {
  slug: string
  title: string
  description: string | null
  level: number | null
  content: ModuleContent
}

type Tab = 'lesson' | 'examples' | 'practice' | 'quiz'

export default function StudyModule() {
  const { slug } = useParams<{ slug: string }>()
  const [module, setModule] = useState<Module | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('lesson')

  useEffect(() => {
    ;(async () => {
      setLoading(true)
      const { data } = await supabase
        .from('study_modules')
        .select('*')
        .eq('slug', slug as string)
        .eq('is_active', true)
        .single()
      if (data) setModule(data as unknown as Module)
      setLoading(false)
      setTab('lesson')
    })()
  }, [slug])

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-text-secondary text-sm">Loading module…</p>
      </div>
    )
  }
  if (!module) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-navy mb-4">Module Not Found</h1>
        <Link to="/study" className="btn-primary">
          Browse Modules
        </Link>
      </div>
    )
  }

  const content = module.content || {}
  const examples = content.examples || []
  const practice = content.practice || []
  const quiz = content.quiz || []

  const tabs: { key: Tab; label: string; icon: typeof BookOpen; count?: number }[] = [
    { key: 'lesson', label: 'Lesson', icon: BookOpen },
    { key: 'examples', label: 'Examples', icon: Lightbulb, count: examples.length },
    { key: 'practice', label: 'Practice', icon: PencilRuler, count: practice.length },
    { key: 'quiz', label: 'Mastery Quiz', icon: GraduationCap, count: quiz.length },
  ]

  return (
    <div className="animate-fade-in">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <Link to="/study" className="inline-flex items-center gap-1.5 text-sm text-steel hover:text-navy mb-6">
          <ArrowLeft size={14} /> All Modules
        </Link>

        <div className="card p-6 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-gold-50 rounded-[8px] flex items-center justify-center border border-gold-200 shrink-0">
              <BookOpen size={20} className="text-gold-700" />
            </div>
            <div>
              <h1 className="font-heading font-bold text-xl text-navy">{module.title}</h1>
              {module.description && (
                <p className="text-sm text-text-secondary mt-1">{module.description}</p>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {tabs.map((t) => {
            const Icon = t.icon
            const active = tab === t.key
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] text-sm font-heading font-medium transition-colors ${
                  active ? 'bg-navy text-white' : 'bg-white border border-steel-50 text-text-secondary hover:bg-muted'
                }`}
              >
                <Icon size={14} />
                {t.label}
                {t.count !== undefined && ` (${t.count})`}
              </button>
            )
          })}
        </div>

        {/* Content */}
        {tab === 'lesson' && (
          <div className="card p-6">
            {content.lesson ? (
              <Markdown content={content.lesson} />
            ) : (
              <p className="text-text-secondary text-sm">No lesson content yet.</p>
            )}
          </div>
        )}

        {tab === 'examples' && (
          <div className="space-y-4">
            {examples.length === 0 && (
              <div className="card p-6 text-center text-text-secondary text-sm">No examples yet.</div>
            )}
            {examples.map((ex, i) => (
              <div key={i} className="card p-6">
                <p className="text-sm font-heading font-semibold text-navy mb-3">
                  Example {i + 1}: {ex.problem}
                </p>
                <ol className="space-y-1.5 mb-3">
                  {ex.steps.map((step, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm text-text-primary">
                      <span className="w-5 h-5 rounded-full bg-steel-50 text-steel text-[10px] font-heading font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {j + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
                <div className="bg-success-50 border border-success-200 rounded-[8px] p-3 text-sm">
                  <strong className="text-navy">Answer:</strong> {ex.answer}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'practice' && (
          <QuizRunner items={practice} label="Practice" onFinish={() => setTab('quiz')} />
        )}

        {tab === 'quiz' && <QuizRunner items={quiz} label="Mastery Quiz" isQuiz />}
      </div>
    </div>
  )
}
