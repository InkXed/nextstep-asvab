-- Nit fix: MK-E21 "Simplify the fraction: 18/24" (correct answer 3/4) had two weak
-- distractors: "6/8" equals 3/4 (a second correct answer) and "4/6" equals "2/3"
-- (duplicate value with another option). Replaced both so all four options are
-- distinct values and only 3/4 is correct: 2/3, 3/4, 5/8, 5/6. Content-only change;
-- effective immediately (no redeploy).
UPDATE questions
SET choices = '["2/3","3/4","5/8","5/6"]'::jsonb,
    correct_choice = 1,
    explanation = '18 ÷ 6 = 3 and 24 ÷ 6 = 4, so 18/24 simplifies to 3/4.',
    updated_at = now()
WHERE item_code = 'MK-E21';
