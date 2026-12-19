-- Regenerate corrupted Floor Finder Multiplication (MU) explanations.
-- Answer keys were verified correct; only the explanation text was mismatched.
UPDATE questions AS q SET explanation = v.expl, updated_at = now()
FROM (VALUES
  ('FF-MU-L1-001','3 × 4 = 12.'),
  ('FF-MU-L1-002','5 × 7 = 35.'),
  ('FF-MU-L1-003','6 × 6 = 36.'),
  ('FF-MU-L1-004','8 × 3 = 24.'),
  ('FF-MU-L1-005','9 × 5 = 45.'),
  ('FF-MU-L1-006','7 × 8 = 56.'),
  ('FF-MU-L2-001','12 × 5 = 60.'),
  ('FF-MU-L2-002','15 × 4 = 60.'),
  ('FF-MU-L2-003','20 × 13 = 260 (20 × 10 + 20 × 3 = 200 + 60).'),
  ('FF-MU-L2-004','25 × 8 = 200.'),
  ('FF-MU-L2-005','11 × 11 = 121.'),
  ('FF-MU-L2-006','14 × 6 = 84 (10 × 6 + 4 × 6 = 60 + 24).'),
  ('FF-MU-L3-001','45 × 12 = 540 (45 × 10 + 45 × 2 = 450 + 90).'),
  ('FF-MU-L3-002','125 × 8 = 1,000.'),
  ('FF-MU-L3-003','36 × 25 = 900 (36 × 100 ÷ 4).'),
  ('FF-MU-L3-004','50 × 48 = 2,400 (48 × 100 ÷ 2).'),
  ('FF-MU-L3-005','75 × 16 = 1,200 (75 × 4 × 4).'),
  ('FF-MU-L3-006','99 × 11 = 1,089 (100 × 11 − 11 = 1,100 − 11).'),
  ('FF-MU-L4-001','3.5 × 4 = 14.'),
  ('FF-MU-L4-002','2.5 × 2.5 = 6.25.'),
  ('FF-MU-L4-003','1.2 × 0.5 = 0.6 (half of 1.2).'),
  ('FF-MU-L4-004','15 × 1.5 = 22.5 (15 + half of 15 = 15 + 7.5).'),
  ('FF-MU-L4-005','0.25 × 80 = 20 (one quarter of 80).'),
  ('FF-MU-L4-006','A negative times a positive is negative: 4 × 7 = 28, so (−4) × 7 = −28.'),
  ('FF-MU-L5-001','A negative times a negative is positive: 3 × 8 = 24.'),
  ('FF-MU-L5-002','4.25 × 3.2 = 13.6.'),
  ('FF-MU-L5-003','2/3 × 9 = 18/3 = 6.'),
  ('FF-MU-L5-004','Multiply across: (3 × 2)/(4 × 5) = 6/20 = 3/10.'),
  ('FF-MU-L5-005','1.05 × 200 = 210.'),
  ('FF-MU-L5-006','A negative times a negative is positive: 2.5 × 4 = 10.')
) AS v(item_code, expl)
WHERE q.item_code = v.item_code;
