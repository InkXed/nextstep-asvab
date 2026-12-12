-- Hardening the item_stats view so question-calibration suggestions are trustworthy.
--
-- Problem: the view counted every response (including 0–1s "click-through" answers
-- from development/testing) and suggested a difficulty change with as few as 10
-- responses. On tiny, noisy samples this produced false "mis-leveled" flags
-- (e.g. "How many degrees are in a right angle?" flagged from 12 fast responses).
--
-- Changes:
--   (1) Count only GENUINE responses — exclude unanswered responses and ultra-fast
--       click-throughs (answered in under 2 seconds). NULL times are kept.
--   (2) Require >= 30 genuine responses before suggesting a change (was 10).
--
-- Columns, names, order and types are unchanged (safe CREATE OR REPLACE VIEW).
-- Applied to project gcbmlcashpwfwxadvljh on 2026-12-12.

CREATE OR REPLACE VIEW public.item_stats AS
SELECT
  q.id AS question_id,
  q.item_code,
  q.type,
  q.subtest,
  q.difficulty AS assigned_difficulty,
  q.prompt,
  count(r.id) AS total_responses,
  count(CASE WHEN r.is_correct THEN 1 ELSE NULL::integer END) AS correct_count,
  round(count(CASE WHEN r.is_correct THEN 1 ELSE NULL::integer END)::numeric
        / NULLIF(count(r.id), 0)::numeric * 100::numeric, 1) AS pct_correct,
  round(avg(r.time_spent_sec), 1) AS avg_time_sec,
  CASE
    WHEN count(r.id) < 30 THEN NULL::integer
    WHEN (count(CASE WHEN r.is_correct THEN 1 ELSE NULL::integer END)::numeric
          / NULLIF(count(r.id), 0)::numeric) > 0.80 THEN GREATEST(1, q.difficulty - 1)
    WHEN (count(CASE WHEN r.is_correct THEN 1 ELSE NULL::integer END)::numeric
          / NULLIF(count(r.id), 0)::numeric) < 0.40 THEN LEAST(5, q.difficulty + 1)
    ELSE q.difficulty
  END AS suggested_difficulty,
  CASE
    WHEN count(r.id) < 30 THEN 'insufficient_data'::text
    WHEN (count(CASE WHEN r.is_correct THEN 1 ELSE NULL::integer END)::numeric
          / NULLIF(count(r.id), 0)::numeric) > 0.80 THEN 'too_easy'::text
    WHEN (count(CASE WHEN r.is_correct THEN 1 ELSE NULL::integer END)::numeric
          / NULLIF(count(r.id), 0)::numeric) < 0.40 THEN 'too_hard'::text
    ELSE 'appropriate'::text
  END AS calibration_status
FROM questions q
LEFT JOIN responses r
  ON r.question_id = q.id
  AND r.chosen_answer IS NOT NULL
  AND (r.time_spent_sec IS NULL OR r.time_spent_sec >= 2)
WHERE q.is_active = true
GROUP BY q.id, q.item_code, q.type, q.subtest, q.difficulty, q.prompt;
