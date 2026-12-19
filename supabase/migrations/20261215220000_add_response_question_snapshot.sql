-- Store a snapshot of the question exactly as the taker saw it (prompt, choices,
-- correct index, explanation, optional passage). Needed so the per-question review
-- is accurate for variant questions, where the rendered instance differs from the
-- stored template, and robust against later edits/deactivation of a question.
ALTER TABLE public.responses ADD COLUMN IF NOT EXISTS question_snapshot jsonb;
COMMENT ON COLUMN public.responses.question_snapshot IS
  'Snapshot of the rendered question at answer time: {prompt, choices, correct_choice, explanation, passage?}. Null for responses recorded before this feature.';
