-- Fix: the Floor Finder "Word Problems" skill (FF-WP, all 30 items) had corrupted
-- answer data. The prompts were correct, but the choices / correct_choice /
-- explanation on every row belonged to different questions (e.g. "8 apples, give
-- away 3" was keyed "15-7"; "24 students in groups of 6" was keyed "$83"), so every
-- Word Problems item in the Floor Finder was unanswerable.
--
-- Found during a full answer-key audit (the other 670 of 700 active questions were
-- verified correct). This migration rewrites choices + correct_choice + explanation
-- to match each (good) prompt. Content-only change; takes effect immediately because
-- questions are read from the DB at runtime (no redeploy needed).
UPDATE questions q SET
  choices = v.choices::jsonb,
  correct_choice = v.cc,
  explanation = v.expl,
  updated_at = now()
FROM (VALUES
  ('FF-WP-L1-001', '["3","5","8","11"]', 1, '8 − 3 = 5.'),
  ('FF-WP-L1-002', '["$6","$8","$10","$12"]', 1, '4 × $2 = $8.'),
  ('FF-WP-L1-003', '["3","4","6","8"]', 1, '24 ÷ 6 = 4 groups.'),
  ('FF-WP-L1-004', '["$6.00","$6.50","$7.00","$7.50"]', 1, '$10 − $3.50 = $6.50.'),
  ('FF-WP-L1-005', '["9","16","20","24"]', 2, '5 rows × 4 = 20.'),
  ('FF-WP-L1-006', '["17","60","70","80"]', 2, '10 pages × 7 days = 70.'),
  ('FF-WP-L2-001', '["$47","$53","$57","$67"]', 2, '$22 + $35 = $57.'),
  ('FF-WP-L2-002', '["$27","$33","$43","$48"]', 1, '$8 × 6 = $48; $48 − $15 = $33.'),
  ('FF-WP-L2-003', '["16 lb","18 lb","20 lb","25 lb"]', 2, '2.5 × 8 = 20 lb.'),
  ('FF-WP-L2-004', '["2","3","4","6"]', 1, '36 ÷ 12 = 3 times.'),
  ('FF-WP-L2-005', '["200 miles","210 miles","220 miles","240 miles"]', 2, '55 × 4 = 220 miles.'),
  ('FF-WP-L2-006', '["9:30 PM","9:45 PM","10:00 PM","10:15 PM"]', 1, '7:30 PM + 2 h 15 m = 9:45 PM.'),
  ('FF-WP-L3-001', '["2/5","1/2","3/5","2/3"]', 2, '3 of 5 hours = 3/5 of the room.'),
  ('FF-WP-L3-002', '["$25","$30","$36","$40"]', 1, '$360 ÷ 12 = $30.'),
  ('FF-WP-L3-003', '["3 ft","3.5 ft","3.75 ft","4 ft"]', 2, '15 ÷ 4 = 3.75 ft.'),
  ('FF-WP-L3-004', '["$56","$60","$64","$69"]', 2, '3 × $18 + 2 × $5 = $54 + $10 = $64.'),
  ('FF-WP-L3-005', '["24","28","30","32"]', 2, '240 ÷ 8 = 30 mpg.'),
  ('FF-WP-L3-006', '["$10","$11","$13","$15"]', 1, '$3 + 4 × $2 = $11.'),
  ('FF-WP-L4-001', '["$60","$70","$75","$90"]', 1, '$50 × 1.40 = $70.'),
  ('FF-WP-L4-002', '["11:00 AM","11:30 AM","12:00 PM","12:30 PM"]', 2, 'At 9:00 you are 60 mi ahead; closing at 20 mph → 60 ÷ 20 = 3 h → 12:00 PM.'),
  ('FF-WP-L4-003', '["$80","$140","$160","$200"]', 2, 'Perimeter = 2(12 + 8) = 40 ft; 40 × $4 = $160.'),
  ('FF-WP-L4-004', '["$616","$628","$644","$660"]', 2, '40 × $14 + 4 × $21 = $560 + $84 = $644.'),
  ('FF-WP-L4-005', '["50","100","150","200"]', 1, '1/3 = 50 gal → full is 150 gal; 150 − 50 = 100 gal more.'),
  ('FF-WP-L4-006', '["$28.20","$33.20","$34.60","$38.20"]', 1, '$84.60 ÷ 3 = $28.20; + $5 tip = $33.20.'),
  ('FF-WP-L5-001', '["45 ft","33.75 ft","30 ft","27 ft"]', 1, '80 × 0.75³ = 80 × 0.421875 = 33.75 ft.'),
  ('FF-WP-L5-002', '["115 miles","130 miles","230 miles","260 miles"]', 2, '(50 + 65) × 2 = 230 miles.'),
  ('FF-WP-L5-003', '["$45","$60","$75","$90"]', 1, 'Buy 2 get 1 free: 6 items → pay for 4 → 4 × $15 = $60.'),
  ('FF-WP-L5-004', '["$120","$180","$216","$240"]', 1, '$2,000 × 0.06 × 1.5 yr = $180.'),
  ('FF-WP-L5-005', '["62.8 sq ft","157 sq ft","314 sq ft","628 sq ft"]', 2, 'r = 10; area = 3.14 × 10² = 314 sq ft.'),
  ('FF-WP-L5-006', '["$14,000","$14,450","$15,300","$17,000"]', 1, '$20,000 × 0.85² = $20,000 × 0.7225 = $14,450.')
) AS v(item_code, choices, cc, expl)
WHERE q.item_code = v.item_code;
