import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Target, BarChart3, AlertTriangle, ChevronRight } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { TestType } from '@/types/app'

interface IntroConfig {
  title: string
  minutes: string
  icon: typeof Target
  description: string
  bullets: string[]
  runPath: string
}

const CONFIG: Record<TestType, IntroConfig> = {
  'floor-finder': {
    title: 'Math Floor Finder',
    minutes: '15 minutes',
    icon: Target,
    description:
      'This adaptive diagnostic tests 10 core math skills across 6 difficulty levels. It finds the lowest skill level you need to start studying — your "floor."',
    bullets: [
      'Questions adapt based on your answers — getting harder or easier',
      '3-question blocks per skill per level',
      'Maximum 60 questions or 15 minutes',
      'No calculator allowed',
      'Results show skill levels 0–5 with your top 3 priorities',
    ],
    runPath: '/test/floor-finder/run',
  },
  afqt: {
    title: 'AFQT Estimator',
    minutes: '~30 minutes',
    icon: BarChart3,
    description:
      'This adaptive test estimates your AFQT percentile across the four AFQT subtests — Arithmetic Reasoning, Math Knowledge, Word Knowledge, and Paragraph Comprehension.',
    bullets: [
      'Two-stage adaptive testing per subtest',
      'Questions adjust to your demonstrated level',
      'Covers all four AFQT subtests',
      'No calculator allowed',
      'Results show an estimated percentile range and a study plan',
    ],
    runPath: '/test/afqt/run',
  },
}

export default function TestIntro({ testType }: { testType: TestType }) {
  const cfg = CONFIG[testType]
  const Icon = cfg.icon
  const [code, setCode] = useState('')
  const [linking, setLinking] = useState(false)
  const [linkMsg, setLinkMsg] = useState<string | null>(null)

  const linkCode = async () => {
    const value = code.trim().toUpperCase()
    if (!value) return
    setLinking(true)
    setLinkMsg(null)
    const { data, error } = await supabase.rpc('get_prospect_by_code', { p_code: value })
    const found = !error && Array.isArray(data) && data.length > 0
    if (found) {
      sessionStorage.setItem('nextstep_recruiter_code', value)
      localStorage.setItem('nextstep_tracking_code', value)
      setLinkMsg('Linked! Your results will be shared with your recruiter.')
    } else if (!error) {
      setLinkMsg('Code not found. Double-check it with your recruiter.')
    } else {
      setLinkMsg('Could not verify the code right now. Please try again.')
    }
    setLinking(false)
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 animate-fade-in">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-steel hover:text-navy mb-6">
        <ArrowLeft size={14} /> Back to Home
      </Link>

      <div className="card p-6 sm:p-8">
        <div className="flex items-center gap-4 mb-5">
          <div className="w-12 h-12 bg-gold-50 rounded-[8px] flex items-center justify-center border border-gold-200 shrink-0">
            <Icon size={20} className="text-gold-700" />
          </div>
          <div>
            <h1 className="font-heading font-bold text-2xl text-navy">{cfg.title}</h1>
            <p className="text-sm text-text-secondary">{cfg.minutes}</p>
          </div>
        </div>

        <p className="text-text-primary mb-6 leading-relaxed">{cfg.description}</p>

        <ul className="space-y-2 mb-6">
          {cfg.bullets.map((b) => (
            <li key={b} className="flex items-start gap-2 text-sm text-text-primary">
              <ChevronRight size={16} className="text-gold shrink-0 mt-0.5" />
              {b}
            </li>
          ))}
        </ul>

        <div className="flex items-start gap-2 bg-gold-50 border border-gold-200 rounded-[8px] p-4 mb-6">
          <AlertTriangle size={16} className="text-gold-700 shrink-0 mt-0.5" />
          <p className="text-xs text-text-secondary">
            This is a practice tool only. Not affiliated with the Department of Defense or the official
            ASVAB Program. Scores are estimates and may differ from official results.
          </p>
        </div>

        <div className="border-t border-steel-50 pt-6 mb-6">
          <h2 className="font-heading font-semibold text-navy text-sm mb-1">Track Your Progress</h2>
          <p className="text-xs text-text-secondary mb-3">
            A tracking code links your results to your recruiter so they can help you study and measure
            your improvement over time. Enter it below if you have one.
          </p>
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter tracking code"
              className="flex-1 border border-steel-50 rounded-[8px] px-3 py-2 text-sm focus:outline-none focus:border-steel"
            />
            <button onClick={linkCode} disabled={linking || !code.trim()} className="btn-outline btn-sm">
              {linking ? 'Linking…' : 'Link'}
            </button>
          </div>
          {linkMsg && <p className="text-xs mt-2 text-text-secondary">{linkMsg}</p>}
        </div>

        <Link to={cfg.runPath} className="btn-primary w-full justify-center">
          Begin Test <ChevronRight size={16} />
        </Link>
      </div>
    </div>
  )
}
