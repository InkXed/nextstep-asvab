import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import type { Json } from '@/types/database'
import { prepareQuestions, shuffle, type QuizQuestion, type PassageRow } from '@/lib/questions'
import type {
  Attempt,
  AfqtResults,
  FloorFinderResults,
  MstConfig,
  Skill,
  SkillLevel,
  SkillResult,
  StudyPlanItem,
  SubtestResult,
  TestStatus,
  TestType,
} from '@/types/app'

const FLOOR_FINDER_TIME = 900 // 15 min
const AFQT_TIME = 1800 // 30 min
const MAX_FF_QUESTIONS = 60

type RoutedDifficulty = 'easy' | 'medium' | 'hard'

/**
 * Capture the question exactly as it was rendered to the taker, so the per-question
 * review is accurate even for variant (randomized) questions and stays correct if the
 * source question is later edited or deactivated.
 */
function buildSnapshot(q: QuizQuestion): Json {
  return {
    prompt: q.prompt,
    choices: q.choices,
    correct_choice: q.correct_choice,
    explanation: q.explanation ?? '',
    item_code: q.item_code ?? null,
    subtest: q.subtest ?? null,
    skill_tag: q.skill_tag ?? null,
    difficulty: q.difficulty ?? null,
    passage: q._passage ? { content: q._passage.content, source: q._passage.source ?? null } : null,
  } as unknown as Json
}

interface FFState {
  skills: Skill[]
  currentSkillIndex: number
  blockQuestions: QuizQuestion[]
  blockCorrect: number
  blockIndex: number
  questionsAsked: number
  skillResults: Record<string, SkillResult>
}

interface AfqtState {
  subtestOrder: string[]
  currentSubtest: string | null
  subtestIndex: number
  stage: number
  stageQuestions: QuizQuestion[]
  stageCorrect: number
  questionInStage: number
  subtestResults: Record<string, SubtestResult>
  routedDifficulty: RoutedDifficulty | null
  questionsAsked: number
  config: Record<string, MstConfig>
  _stage1Correct: number
}

interface TestState {
  attempt: Attempt | null
  currentQuestion: QuizQuestion | null
  questionIndex: number
  selectedAnswer: number | null
  timeRemaining: number
  timerActive: boolean
  testType: TestType | null
  status: TestStatus
  questionStartTime: number | null
  ff: FFState
  afqt: AfqtState
  usedQuestionIds: Set<string>
  results: FloorFinderResults | AfqtResults | null
  _timerInterval: ReturnType<typeof setInterval> | null
  _timerStartedAt?: number
  _timerStartLimit?: number

  startTest: (type: TestType) => Promise<Attempt | null>
  startTimer: () => void
  initFloorFinder: () => Promise<void>
  loadFFBlock: () => Promise<void>
  submitFFAnswer: (answer: number) => Promise<void>
  advanceFFSkill: () => void
  computeFFResults: (totalTime: number) => Promise<void>
  initAfqt: () => Promise<void>
  loadAfqtStage: () => Promise<void>
  submitAfqtAnswer: (answer: number) => Promise<void>
  advanceAfqtSubtest: () => void
  computeAfqtResults: (totalTime: number) => Promise<void>
  submitAnswer: (answer: number) => Promise<void>
  completeTest: (status?: 'completed' | 'timed_out') => Promise<void>
  reset: () => void
}

const emptyFF = (): FFState => ({
  skills: [],
  currentSkillIndex: 0,
  blockQuestions: [],
  blockCorrect: 0,
  blockIndex: 0,
  questionsAsked: 0,
  skillResults: {},
})

const emptyAfqt = (): AfqtState => ({
  subtestOrder: ['AR', 'MK', 'WK', 'PC'],
  currentSubtest: null,
  subtestIndex: 0,
  stage: 1,
  stageQuestions: [],
  stageCorrect: 0,
  questionInStage: 0,
  subtestResults: {},
  routedDifficulty: null,
  questionsAsked: 0,
  config: {},
  _stage1Correct: 0,
})

export const useTestStore = create<TestState>((set, get) => ({
  attempt: null,
  currentQuestion: null,
  questionIndex: 0,
  selectedAnswer: null,
  timeRemaining: 0,
  timerActive: false,
  testType: null,
  status: 'idle',
  questionStartTime: null,
  ff: emptyFF(),
  afqt: emptyAfqt(),
  usedQuestionIds: new Set<string>(),
  results: null,
  _timerInterval: null,

  startTest: async (type) => {
    set({ status: 'loading', testType: type })
    const timeLimit = type === 'floor-finder' ? FLOOR_FINDER_TIME : AFQT_TIME
    const recruiterCode = sessionStorage.getItem('nextstep_recruiter_code') || null
    const { data: attempt, error } = await supabase
      .from('attempts')
      .insert({
        test_type: type === 'floor-finder' ? 'floor_finder' : 'afqt_estimator',
        time_limit_sec: timeLimit,
        recruiter_code: recruiterCode,
        status: 'in_progress',
      })
      .select()
      .single()

    if (error || !attempt) {
      console.error('Failed to create attempt:', error)
      set({ status: 'idle' })
      return null
    }

    if (recruiterCode) {
      await supabase.rpc('link_attempt_to_prospect', {
        p_attempt_id: attempt.id,
        p_tracking_code: recruiterCode,
      })
    }
    try {
      sessionStorage.setItem(`nextstep_attempt_${type}`, attempt.token)
    } catch {
      /* ignore */
    }

    set({
      attempt,
      timeRemaining: timeLimit,
      timerActive: true,
      questionIndex: 0,
      status: 'in_progress',
      usedQuestionIds: new Set<string>(),
      results: null,
      selectedAnswer: null,
    })
    if (type === 'floor-finder') await get().initFloorFinder()
    else await get().initAfqt()
    get().startTimer()
    return attempt
  },

  startTimer: () => {
    const existing = get()._timerInterval
    if (existing) clearInterval(existing)
    const startedAt = Date.now()
    const limit = get().timeRemaining
    set({ _timerStartedAt: startedAt, _timerStartLimit: limit })
    const interval = setInterval(() => {
      const s = get()
      if (!s.timerActive || s.status !== 'in_progress') {
        clearInterval(interval)
        return
      }
      const elapsed = Math.floor((Date.now() - (s._timerStartedAt || startedAt)) / 1000)
      const remaining = (s._timerStartLimit || limit) - elapsed
      if (remaining <= 0) {
        clearInterval(interval)
        set({ timeRemaining: 0, timerActive: false })
        get().completeTest('timed_out')
        return
      }
      set({ timeRemaining: remaining })
    }, 1000)
    set({ _timerInterval: interval })
  },

  // ---------- Floor Finder ----------

  initFloorFinder: async () => {
    const { data: skills } = await supabase
      .from('skills')
      .select('*')
      .eq('category', 'math')
      .order('sort_order')
    const skillResults: Record<string, SkillResult> = {}
    ;(skills || []).forEach((s) => {
      skillResults[s.slug] = {
        id: s.id,
        name: s.name,
        currentLevel: 2,
        floorFound: false,
        floor: null,
        levels: {},
      }
    })
    set({
      ff: {
        skills: skills || [],
        currentSkillIndex: 0,
        blockQuestions: [],
        blockCorrect: 0,
        blockIndex: 0,
        questionsAsked: 0,
        skillResults,
      },
    })
    await get().loadFFBlock()
  },

  loadFFBlock: async () => {
    const ff = get().ff
    const skill = ff.skills[ff.currentSkillIndex]
    if (!skill) {
      get().completeTest('completed')
      return
    }
    const result = ff.skillResults[skill.slug]
    const used = Array.from(get().usedQuestionIds)
    let query = supabase
      .from('questions')
      .select('*')
      .eq('type', 'diagnostic')
      .eq('skill_id', skill.id)
      .eq('difficulty', result.currentLevel)
      .eq('is_active', true)
    if (used.length > 0) query = query.not('id', 'in', `(${used.join(',')})`)
    const { data } = await query
    if (!data || data.length === 0) {
      get().advanceFFSkill()
      return
    }
    const block = prepareQuestions(shuffle([...data]).slice(0, 3))
    set({
      ff: { ...ff, blockQuestions: block, blockCorrect: 0, blockIndex: 0 },
      currentQuestion: block[0],
      selectedAnswer: null,
      questionStartTime: Date.now(),
    })
  },

  submitFFAnswer: async (answer) => {
    const state = get()
    const ff = state.ff
    const q = state.currentQuestion!
    const isCorrect = Number(answer) === Number(q.correct_choice)
    const timeSpent = Math.round((Date.now() - (state.questionStartTime || Date.now())) / 1000)

    await supabase.from('responses').insert({
      attempt_id: state.attempt!.id,
      question_id: q.id,
      chosen_answer: answer,
      is_correct: isCorrect,
      time_spent_sec: timeSpent,
      question_order: ff.questionsAsked + 1,
      block_number: Math.floor(ff.questionsAsked / 3),
      difficulty_at_presentation: q.difficulty,
      question_snapshot: buildSnapshot(q),
    })

    const used = new Set(state.usedQuestionIds)
    used.add(q.id)
    const blockCorrect = ff.blockCorrect + (isCorrect ? 1 : 0)
    const blockIndex = ff.blockIndex + 1
    const questionsAsked = ff.questionsAsked + 1

    if (questionsAsked >= MAX_FF_QUESTIONS) {
      set({ usedQuestionIds: used })
      get().completeTest('completed')
      return
    }

    if (blockIndex >= ff.blockQuestions.length) {
      // Block finished — score this level and decide next level or floor.
      const skill = ff.skills[ff.currentSkillIndex]
      const result = ff.skillResults[skill.slug]
      const passed = blockCorrect >= 2
      const level = result.currentLevel
      const levels = { ...result.levels, [level]: passed ? 'pass' : 'fail' } as Record<
        number,
        'pass' | 'fail'
      >

      let floorFound = false
      let floor: number | null = null
      let nextLevel = level
      if (passed) {
        if (levels[level + 1] === 'fail') {
          floorFound = true
          floor = level + 1
        } else if (level >= 5) {
          floorFound = true
          floor = null
        } else {
          nextLevel = level + 1
        }
      } else {
        if (level <= 1) {
          floorFound = true
          floor = level
        } else if (levels[level - 1] === 'pass') {
          floorFound = true
          floor = level
        } else {
          nextLevel = level - 1
        }
      }
      nextLevel = Math.max(1, Math.min(5, nextLevel))

      const skillResults = {
        ...ff.skillResults,
        [skill.slug]: { ...result, currentLevel: nextLevel, levels, floorFound, floor },
      }
      set({
        usedQuestionIds: used,
        ff: { ...ff, blockCorrect: 0, blockIndex: 0, questionsAsked, skillResults },
      })
      if (floorFound) {
        get().advanceFFSkill()
      } else {
        set((s) => ({
          ff: {
            ...s.ff,
            skillResults: {
              ...s.ff.skillResults,
              [skill.slug]: { ...s.ff.skillResults[skill.slug], currentLevel: nextLevel },
            },
          },
        }))
        await get().loadFFBlock()
      }
    } else {
      const next = ff.blockQuestions[blockIndex]
      set({
        usedQuestionIds: used,
        ff: { ...ff, blockCorrect, blockIndex, questionsAsked },
        currentQuestion: next,
        selectedAnswer: null,
        questionIndex: questionsAsked,
        questionStartTime: Date.now(),
      })
    }
  },

  advanceFFSkill: () => {
    const ff = get().ff
    const next = ff.currentSkillIndex + 1
    if (next >= ff.skills.length) {
      get().completeTest('completed')
      return
    }
    // If the first skill was overwhelmingly failed, start the rest lower.
    if (next === 1 && ff.skills.length > 1) {
      const first = ff.skills[0]
      const firstResult = ff.skillResults[first.slug]
      const levelsArr = Object.values(firstResult.levels)
      const failRate = levelsArr.filter((v) => v === 'fail').length / Math.max(levelsArr.length, 1)
      if (failRate > 0.6) {
        const skillResults = { ...ff.skillResults }
        for (let i = next; i < ff.skills.length; i++) {
          const s = ff.skills[i]
          skillResults[s.slug] = { ...skillResults[s.slug], currentLevel: 1 }
        }
        set({ ff: { ...ff, currentSkillIndex: next, skillResults } })
        get().loadFFBlock()
        return
      }
    }
    set({ ff: { ...ff, currentSkillIndex: next } })
    get().loadFFBlock()
  },

  computeFFResults: async (totalTime) => {
    const ff = get().ff
    const skillLevels: Record<string, SkillLevel> = {}
    const priorities: { slug: string; name: string; floor: number }[] = []
    Object.entries(ff.skillResults).forEach(([slug, r]) => {
      // Fix: an aced skill has floor===null; report its actual top level, not 0.
      const floor = r.floorFound ? r.floor ?? r.currentLevel : r.currentLevel
      skillLevels[slug] = {
        name: r.name,
        level: r.currentLevel,
        floor,
        status: r.floorFound ? 'found' : 'estimated',
      }
      if (floor !== null && floor <= 3) priorities.push({ slug, name: r.name, floor })
    })
    priorities.sort((a, b) => a.floor - b.floor)

    const results: FloorFinderResults = {
      type: 'floor_finder',
      skillLevels,
      priorities: priorities.slice(0, 3),
      totalQuestions: ff.questionsAsked,
      totalTime,
    }
    await supabase.from('floor_finder_results').insert({
      attempt_id: get().attempt!.id,
      skill_levels: skillLevels as unknown as Json,
      priority_skills: priorities.slice(0, 3).map((p) => p.slug) as unknown as Json,
      total_questions: ff.questionsAsked,
      total_time_sec: totalTime,
    })
    set({ results })
  },

  // ---------- AFQT ----------

  initAfqt: async () => {
    const { data } = await supabase.from('mst_config').select('*').eq('is_active', true)
    const config: Record<string, MstConfig> = {}
    ;(data || []).forEach((c) => {
      config[c.subtest] = c
    })
    set({
      afqt: {
        subtestOrder: ['AR', 'MK', 'WK', 'PC'],
        currentSubtest: 'AR',
        subtestIndex: 0,
        stage: 1,
        stageQuestions: [],
        stageCorrect: 0,
        questionInStage: 0,
        subtestResults: {},
        routedDifficulty: null,
        questionsAsked: 0,
        config,
        _stage1Correct: 0,
      },
    })
    await get().loadAfqtStage()
  },

  loadAfqtStage: async () => {
    const afqt = get().afqt
    const subtest = afqt.currentSubtest!
    const cfg = afqt.config[subtest] || ({ stage1_count: 8, stage2_count: 10 } as MstConfig)
    const used = Array.from(get().usedQuestionIds)

    let limit: number
    let routed: RoutedDifficulty | null
    if (afqt.stage === 1) {
      limit = cfg.stage1_count || 8
      routed = null
    } else {
      limit = cfg.stage2_count || 10
      routed = afqt.routedDifficulty
    }

    let query = supabase
      .from('questions')
      .select('*')
      .eq('type', 'afqt')
      .eq('subtest', subtest)
      .eq('is_active', true)
      .limit(limit)
    if (routed === 'easy') query = query.in('difficulty', [1, 2])
    else if (routed === 'medium') query = query.in('difficulty', [2, 3, 4])
    else if (routed === 'hard') query = query.in('difficulty', [4, 5])
    if (used.length > 0) query = query.not('id', 'in', `(${used.join(',')})`)

    const { data } = await query
    if (!data || data.length === 0) {
      get().advanceAfqtSubtest()
      return
    }

    let rows = data
    if (subtest === 'PC') {
      const passageIds = data.filter((q) => q.passage_id).map((q) => q.passage_id as string)
      if (passageIds.length > 0) {
        const { data: passages } = await supabase.from('passages').select('*').in('id', passageIds)
        const byId: Record<string, PassageRow> = {}
        ;(passages || []).forEach((p) => {
          byId[p.id] = p
        })
        rows = data.map((q) => (q.passage_id ? { ...q, _passage: byId[q.passage_id] } : { ...q }))
      }
    }

    const staged = prepareQuestions(shuffle([...rows]))
    set({
      afqt: { ...afqt, stageQuestions: staged, stageCorrect: 0, questionInStage: 0 },
      currentQuestion: staged[0],
      selectedAnswer: null,
      questionStartTime: Date.now(),
    })
  },

  submitAfqtAnswer: async (answer) => {
    const state = get()
    const afqt = state.afqt
    const q = state.currentQuestion!
    const isCorrect = Number(answer) === Number(q.correct_choice)
    const timeSpent = Math.round((Date.now() - (state.questionStartTime || Date.now())) / 1000)
    const cfg =
      afqt.config[afqt.currentSubtest!] ||
      ({ stage1_count: 8, stage2_count: 10, easy_threshold: 3, hard_threshold: 6 } as MstConfig)

    await supabase.from('responses').insert({
      attempt_id: state.attempt!.id,
      question_id: q.id,
      chosen_answer: answer,
      is_correct: isCorrect,
      time_spent_sec: timeSpent,
      question_order: afqt.questionsAsked + 1,
      stage: afqt.stage,
      difficulty_at_presentation: q.difficulty,
      question_snapshot: buildSnapshot(q),
    })

    const used = new Set(state.usedQuestionIds)
    used.add(q.id)
    const stageCorrect = afqt.stageCorrect + (isCorrect ? 1 : 0)
    const questionInStage = afqt.questionInStage + 1
    const questionsAsked = afqt.questionsAsked + 1
    const stageLimit = afqt.stage === 1 ? cfg.stage1_count || 8 : cfg.stage2_count || 10

    if (questionInStage >= afqt.stageQuestions.length || questionInStage >= stageLimit) {
      if (afqt.stage === 1) {
        // Route to stage 2 based on stage-1 performance.
        let routed: RoutedDifficulty
        if (stageCorrect <= (cfg.easy_threshold || 3)) routed = 'easy'
        else if (stageCorrect >= (cfg.hard_threshold || 6)) routed = 'hard'
        else routed = 'medium'
        set({
          usedQuestionIds: used,
          afqt: {
            ...afqt,
            stage: 2,
            routedDifficulty: routed,
            stageCorrect: 0,
            questionInStage: 0,
            questionsAsked,
            _stage1Correct: stageCorrect,
          },
        })
        await get().loadAfqtStage()
      } else {
        // Score the subtest into a 20-80 standard score.
        const stage1Correct = afqt._stage1Correct || 0
        const stage1Count = cfg.stage1_count || 8
        const stage2Count = Math.max(stageLimit, 1)
        const m = stage1Correct / stage1Count
        const g = stageCorrect / stage2Count
        const ceiling = { easy: 45, medium: 60, hard: 75 }[afqt.routedDifficulty || 'medium'] || 60
        const floorScore = { easy: 20, medium: 25, hard: 30 }[afqt.routedDifficulty || 'medium'] || 25
        const combined = m * 0.35 + g * 0.65
        const raw = Math.round(floorScore + combined * (ceiling - floorScore))
        const score = Math.max(20, Math.min(80, raw))

        const subtestResults: Record<string, SubtestResult> = {
          ...afqt.subtestResults,
          [afqt.currentSubtest!]: {
            score,
            stage1Correct,
            stage2Correct: stageCorrect,
            routedDifficulty: afqt.routedDifficulty,
            totalQuestions: questionInStage + (cfg.stage1_count || 8),
          },
        }
        set({ usedQuestionIds: used, afqt: { ...afqt, subtestResults, questionsAsked } })
        get().advanceAfqtSubtest()
      }
    } else {
      const next = afqt.stageQuestions[questionInStage]
      set({
        usedQuestionIds: used,
        afqt: {
          ...afqt,
          stageCorrect,
          questionInStage,
          questionsAsked,
          _stage1Correct: afqt.stage === 1 ? stageCorrect : afqt._stage1Correct,
        },
        currentQuestion: next,
        selectedAnswer: null,
        questionIndex: questionsAsked,
        questionStartTime: Date.now(),
      })
    }
  },

  advanceAfqtSubtest: () => {
    const afqt = get().afqt
    const next = afqt.subtestIndex + 1
    if (next >= afqt.subtestOrder.length) {
      get().completeTest('completed')
      return
    }
    set({
      afqt: {
        ...afqt,
        currentSubtest: afqt.subtestOrder[next],
        subtestIndex: next,
        stage: 1,
        routedDifficulty: null,
        stageCorrect: 0,
        questionInStage: 0,
        _stage1Correct: 0,
      },
    })
    get().loadAfqtStage()
  },

  computeAfqtResults: async (totalTime) => {
    const afqt = get().afqt
    const r = afqt.subtestResults
    const ar = r.AR?.score || 30
    const mk = r.MK?.score || 30
    const wk = r.WK?.score || 30
    const pc = r.PC?.score || 30
    const ve = Math.round((wk + pc) / 2)
    const composite = 2 * ve + ar + mk

    const { data: map } = await supabase
      .from('afqt_percentile_map')
      .select('*')
      .order('composite_min')
    const band = (map || []).find(
      (b) => composite >= b.composite_min && composite <= b.composite_max,
    )
    let low: number
    let high: number
    let mid: number
    if (band) {
      low = band.percentile_low
      high = band.percentile_high
      mid = band.percentile_mid
    } else if (map && map.length > 0) {
      const edge = composite <= map[0].composite_min ? map[0] : map[map.length - 1]
      low = edge.percentile_low
      high = edge.percentile_high
      mid = edge.percentile_mid
    } else {
      const est = Math.max(1, Math.min(99, Math.round(composite / 4)))
      low = Math.max(1, est - 5)
      high = Math.min(99, est + 5)
      mid = est
    }

    let confidence: 'low' | 'medium' | 'high' = 'medium'
    if (totalTime < 300) confidence = 'low'
    if (Object.values(r).every((x) => x.totalQuestions >= 15)) confidence = 'high'

    const studyPlan = buildStudyPlan(ar, mk, wk, pc)
    const results: AfqtResults = {
      type: 'afqt_estimator',
      subtestScores: { AR: ar, MK: mk, WK: wk, PC: pc },
      veScore: ve,
      afqtComposite: composite,
      percentile: { low, high, mid },
      confidence,
      studyPlan,
      totalQuestions: afqt.questionsAsked,
      totalTime,
    }
    await supabase.from('afqt_results').insert({
      attempt_id: get().attempt!.id,
      ar_score: ar,
      mk_score: mk,
      wk_score: wk,
      pc_score: pc,
      ve_score: ve,
      afqt_composite: composite,
      afqt_percentile_low: low,
      afqt_percentile_high: high,
      afqt_percentile_mid: mid,
      confidence,
      study_plan: studyPlan as unknown as Json,
      total_questions: afqt.questionsAsked,
      total_time_sec: totalTime,
    })
    set({ results })
  },

  submitAnswer: async (answer) => {
    set({ selectedAnswer: answer })
    if (get().testType === 'floor-finder') await get().submitFFAnswer(answer)
    else await get().submitAfqtAnswer(answer)
  },

  completeTest: async (status = 'completed') => {
    const state = get()
    if (state._timerInterval) clearInterval(state._timerInterval)
    set({ status: status === 'timed_out' ? 'timed_out' : 'completed', timerActive: false })
    const elapsed = (state.attempt?.time_limit_sec || 0) - state.timeRemaining
    await supabase
      .from('attempts')
      .update({ status, completed_at: new Date().toISOString(), total_time_sec: elapsed })
      .eq('id', state.attempt?.id as string)
    if (state.testType === 'floor-finder') await get().computeFFResults(elapsed)
    else await get().computeAfqtResults(elapsed)
  },

  reset: () => {
    const s = get()
    if (s._timerInterval) clearInterval(s._timerInterval)
    set({
      attempt: null,
      currentQuestion: null,
      questionIndex: 0,
      selectedAnswer: null,
      timeRemaining: 0,
      timerActive: false,
      testType: null,
      status: 'idle',
      results: null,
      questionStartTime: null,
      ff: emptyFF(),
      afqt: emptyAfqt(),
      usedQuestionIds: new Set<string>(),
    })
  },
}))

// ---------- Study-plan helpers (AFQT) ----------

function buildStudyPlan(
  ar: number,
  mk: number,
  wk: number,
  pc: number,
): { priorities: StudyPlanItem[] } {
  const names: Record<string, string> = {
    AR: 'Arithmetic Reasoning',
    MK: 'Mathematics Knowledge',
    WK: 'Word Knowledge',
    PC: 'Paragraph Comprehension',
  }
  const sorted = Object.entries({ AR: ar, MK: mk, WK: wk, PC: pc }).sort((a, b) => a[1] - b[1])
  const priorities: StudyPlanItem[] = []
  sorted.forEach(([subtest, score], i) => {
    if (score < 55 || i < 2) {
      const priority = score < 38 ? 'high' : score < 48 ? 'medium' : 'low'
      priorities.push({
        subtest,
        name: names[subtest],
        score,
        priority,
        recommendation: recommendation(subtest, score),
      })
    }
  })
  return { priorities }
}

function recommendation(subtest: string, score: number): string {
  if (subtest === 'AR' || subtest === 'MK') {
    if (score < 30) return 'Start with foundational math modules (Floor Finder recommended first)'
    if (score < 50) return 'Focus on intermediate math concepts and word problem practice'
    return 'Sharpen test-taking strategies and practice advanced problems'
  }
  if (subtest === 'WK') {
    if (score < 30) return 'Build core vocabulary with daily word lists and context practice'
    if (score < 50) return 'Expand vocabulary with prefix/suffix/root word study'
    return 'Practice word-in-context and synonym identification drills'
  }
  if (score < 30) return 'Practice active reading strategies and main idea identification'
  if (score < 50) return 'Work on inference and detail-finding passage practice'
  return 'Refine speed reading and complex passage analysis'
}
