-- Regenerate corrupted Floor Finder Order-of-Operations (OO) and Number Sense (NS)
-- explanations. Answer keys verified correct; only explanation text was mismatched.
-- Also fixes FF-NS-L5-006, which had two valid answers (8 and 12 are both a
-- multiple of 4 and a factor of 48): the distractor 8 is replaced with 20 so the
-- keyed answer 12 is uniquely correct.
UPDATE questions
SET choices = '["20","12","18","32"]'::jsonb, updated_at = now()
WHERE item_code = 'FF-NS-L5-006';

UPDATE questions AS q SET explanation = v.expl, updated_at = now()
FROM (VALUES
  ('FF-NS-L1-001','54 is the largest of 45, 54, 35, and 53.'),
  ('FF-NS-L1-002','Smallest to largest: 1, 3, 6, 8.'),
  ('FF-NS-L1-003','In 27, the digit 2 is in the tens place.'),
  ('FF-NS-L1-004','12 is less than 21, so 12 < 21.'),
  ('FF-NS-L1-005','35 + 10 = 45.'),
  ('FF-NS-L1-006','The number right after 99 is 100.'),
  ('FF-NS-L2-001','The 5 is in the hundreds place, so its value is 500.'),
  ('FF-NS-L2-002','The tens digit is 4 (less than 5), so 347 rounds down to 300.'),
  ('FF-NS-L2-003','2,750 falls between 2,500 and 3,000.'),
  ('FF-NS-L2-004','6 thousands, 0 hundreds, 4 tens, 3 ones = 6,043.'),
  ('FF-NS-L2-005','The ones digit is 5, so 865 rounds up to 870.'),
  ('FF-NS-L2-006','Greatest to least: 654, 546, 465, 456.'),
  ('FF-NS-L3-001','3 is the only positive number, so it is the greatest.'),
  ('FF-NS-L3-002','Round to 500 × 20 = 10,000.'),
  ('FF-NS-L3-003','Absolute value is distance from zero, so |−8| = 8.'),
  ('FF-NS-L3-004','Distance from zero: 7 is the largest, so −7 is farthest from zero.'),
  ('FF-NS-L3-005','Round to about 5,000 + 3,000 = 8,000.'),
  ('FF-NS-L3-006','Least to greatest: −9, −4, 0, 3, 7.'),
  ('FF-NS-L4-001','1,000,000 has 6 zeros.'),
  ('FF-NS-L4-002','The ten-thousands digit is 4 (less than 5), so it rounds to 2,800,000.'),
  ('FF-NS-L4-003','Halfway = (−3 + 5) ÷ 2 = 2 ÷ 2 = 1.'),
  ('FF-NS-L4-004','29 has no factors other than 1 and itself, so it is prime.'),
  ('FF-NS-L4-005','3,200,000 is larger than 2,950,000.'),
  ('FF-NS-L4-006','The largest number that divides both 12 and 18 is 6.'),
  ('FF-NS-L5-001','25 = 5 × 5, so it is a perfect square.'),
  ('FF-NS-L5-002','The smallest number both 6 and 8 divide into is 24.'),
  ('FF-NS-L5-003','Add the exponents: 3² × 3³ = 3⁵ = 243.'),
  ('FF-NS-L5-004','12 × 12 = 144, so √144 = 12.'),
  ('FF-NS-L5-005','2 × 2 × 2 × 2 × 2 = 32.'),
  ('FF-NS-L5-006','12 is a multiple of 4 (4 × 3) and divides 48 evenly (48 ÷ 12 = 4).'),
  ('FF-OO-L1-001','Multiply first: 4 × 2 = 8, then 3 + 8 = 11.'),
  ('FF-OO-L1-002','Left to right: 10 − 3 = 7, then 7 + 5 = 12.'),
  ('FF-OO-L1-003','Multiply first: 6 × 2 = 12, then + 1 = 13.'),
  ('FF-OO-L1-004','Divide first: 20 ÷ 4 = 5, then − 2 = 3.'),
  ('FF-OO-L1-005','Multiply first: 5 × 5 = 25, then 5 + 25 = 30.'),
  ('FF-OO-L1-006','Divide first: 12 ÷ 3 = 4, then + 4 = 8.'),
  ('FF-OO-L2-001','Parentheses first: 3 + 4 = 7, then 7 × 2 = 14.'),
  ('FF-OO-L2-002','Parentheses first: 10 − 3 = 7, then 2 × 7 = 14.'),
  ('FF-OO-L2-003','Parentheses first: 3 + 4 = 7, then 15 − 7 = 8.'),
  ('FF-OO-L2-004','Parentheses first: 8 + 4 = 12, then 12 ÷ 3 = 4.'),
  ('FF-OO-L2-005','Parentheses first: 6 − 2 = 4, then 5 × 4 = 20.'),
  ('FF-OO-L2-006','Parentheses first: 20 − 8 = 12, then 12 ÷ 4 = 3.'),
  ('FF-OO-L3-001','Multiply first: 3 × 4 = 12, then 2 + 12 − 1 = 13.'),
  ('FF-OO-L3-002','Do each parenthesis: 5 + 3 = 8 and 10 − 6 = 4, then 8 × 4 = 32.'),
  ('FF-OO-L3-003','Parentheses: 8 − 2 = 6, then 24 ÷ 6 = 4, then + 5 = 9.'),
  ('FF-OO-L3-004','Multiply first: 3 × 4 = 12 and 2 × 5 = 10, then 12 + 10 = 22.'),
  ('FF-OO-L3-005','Left to right: 18 ÷ 3 = 6, then 6 × 2 = 12.'),
  ('FF-OO-L3-006','Parentheses: 4 + 6 = 10, then 3 × 10 = 30, then 50 − 30 = 20.'),
  ('FF-OO-L4-001','Exponent first: 4² = 16, then 3 × 2 = 6, then 16 + 6 = 22.'),
  ('FF-OO-L4-002','Parentheses then exponent: 5² = 25, then 25 − 10 = 15.'),
  ('FF-OO-L4-003','Exponent first: 3² = 9, then 2 × 9 = 18, then + 4 = 22.'),
  ('FF-OO-L4-004','√16 = 4 and 3² = 9, then 4 + 9 = 13.'),
  ('FF-OO-L4-005','Parentheses: 10 − 4 = 6, then 6² = 36, then 36 ÷ 9 = 4.'),
  ('FF-OO-L4-006','Inside parentheses: 3² − 1 = 8, then 2 × 8 = 16, then 5 + 16 = 21.'),
  ('FF-OO-L5-001','Inside out: 4 − 1 = 3, then 2 × 3 = 6, then 3 + 6 = 9, then 9² = 81.'),
  ('FF-OO-L5-002','(−2)³ = −8 and 3² = 9, then −8 + 9 = 1.'),
  ('FF-OO-L5-003','√49 = 7 and 2³ − 5 = 3, then 7 × 3 = 21.'),
  ('FF-OO-L5-004','|−5| = 5, so 5 × 2 = 10, plus 3² = 9, total 19.'),
  ('FF-OO-L5-005','4! = 24 and 3! = 6, so 24 ÷ 6 = 4, plus 2² = 4, total 8.'),
  ('FF-OO-L5-006','2⁴ = 16, √64 = 8, (−3)² = 9, then 16 − 8 + 9 = 17.')
) AS v(item_code, expl)
WHERE q.item_code = v.item_code;
