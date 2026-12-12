import type { Tables } from './database'

export type TestType = 'floor-finder' | 'afqt'
export type TestStatus = 'idle' | 'loading' | 'in_progress' | 'completed' | 'timed_out'

export type Attempt = Tables<'attempts'>
export type Skill = Tables<'skills'>
export type MstConfig = Tables<'mst_config'>

/** Per-skill running state during a Floor Finder run. */
export interface SkillResult {
  id: string
  name: string
  currentLevel: number
  floorFound: boolean
  floor: number | null
  levels: Record<number, 'pass' | 'fail'>
}

/** Per-skill result as stored/displayed after a Floor Finder run. */
export interface SkillLevel {
  name: string
  level: number
  floor: number
  status: 'found' | 'estimated'
}

export interface PrioritySkill {
  slug: string
  name: string
  floor: number
}

export interface FloorFinderResults {
  type: 'floor_finder'
  skillLevels: Record<string, SkillLevel>
  priorities: PrioritySkill[]
  totalQuestions: number
  totalTime: number
}

export interface SubtestResult {
  score: number
  stage1Correct: number
  stage2Correct: number
  routedDifficulty: 'easy' | 'medium' | 'hard' | null
  totalQuestions: number
}

export interface StudyPlanItem {
  subtest: string
  name: string
  score: number
  priority: 'high' | 'medium' | 'low'
  recommendation: string
}

export interface AfqtResults {
  type: 'afqt_estimator'
  subtestScores: { AR: number; MK: number; WK: number; PC: number }
  veScore: number
  afqtComposite: number
  percentile: { low: number; high: number; mid: number }
  confidence: 'low' | 'medium' | 'high'
  studyPlan: { priorities: StudyPlanItem[] }
  totalQuestions: number
  totalTime: number
}
