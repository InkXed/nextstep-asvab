-- Nit fix: MK-E21 "Simplify the fraction: 18/24" listed "6/8" as a distractor,
-- which equals the keyed answer 3/4 in value (just not fully simplified), so there
-- were technically two correct options. Swap "6/8" for "5/6" (a distinct value) so
-- only 3/4 is correct. Content-only change; effective immediately (no redeploy).
UPDATE questions
SET choices = '["2/3","3/4","4/6","5/6"]'::jsonb,
    correct_choice = 1,
    explanation = '18 ÷ 6 = 3 and 24 ÷ 6 = 4, so 18/24 simplifies to 3/4.',
    updated_at = now()
WHERE item_code = 'MK-E21';
