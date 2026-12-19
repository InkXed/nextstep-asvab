// Short, reusable strategy tips shown alongside a question the taker got wrong.
// Keyed by AFQT subtest (AR/MK/WK/PC) and by Floor Finder skill code (the second
// segment of an item_code, e.g. FF-NS-L1-006 -> "NS"). These are general how-to-
// approach-this-type strategies; the per-question "how to solve it" comes from the
// question's own explanation.

const AFQT_TIPS: Record<string, string> = {
  AR: "Translate the words into a math expression before you calculate: figure out what's being asked, pull out the numbers with their units, and watch for cues like 'per', 'total', 'difference', and 'how many more'.",
  MK: 'This tests formulas and rules. Recall the right formula first (area, perimeter, exponent rules, order of operations), then plug in your numbers and work the problem rather than guessing.',
  WK: "If you don't know the word, break it into roots, prefixes, and suffixes and use any sentence context. Cross out choices that are clearly opposite or unrelated, then pick the closest synonym.",
  PC: 'Find the answer in the passage, not from outside knowledge. Reread the exact sentence the question points to; for a main-idea question pick the choice the whole passage supports, not just one detail.',
}

const FF_TIPS: Record<string, string> = {
  NS: 'Line numbers up by place value (ones, tens, hundreds). For before/after or ordering questions, count carefully — picturing a number line helps.',
  AS: 'Stack the numbers by place value and work right to left, carrying or borrowing as needed. Re-add or re-subtract to check your result.',
  MU: 'Break a big product into easy parts (for example 24 × 18 = 24 × 10 + 24 × 8), or multiply column by column. Estimate first so you catch any large mistake.',
  DV: "Division asks 'how many groups fit?' Check your answer by multiplying it back by the divisor, and handle remainders or decimals carefully.",
  FR: 'Get a common denominator before adding or subtracting fractions. To compare fractions, convert them to the same denominator or to decimals, and simplify at the end.',
  DC: 'Line up the decimal points when adding or subtracting. When multiplying, count the total decimal places; when dividing, move both decimals the same number of places.',
  PC: "Percent means 'out of 100'. Convert the percent to a decimal (25% = 0.25) and multiply. For a 'what percent' question, divide the part by the whole.",
  RR: 'A unit rate is amount ÷ quantity (price per ounce, miles per hour). To compare deals, reduce each to the same unit, or set up a proportion and cross-multiply.',
  OO: 'Follow PEMDAS: Parentheses, Exponents, Multiplication and Division (left to right), then Addition and Subtraction (left to right). Do one step at a time.',
  WP: 'Read it twice — once for the story, once for the numbers. Decide which operation(s) you need, write the equation, solve step by step, then check that the answer makes sense.',
}

/** Resolve a strategy tip from an AFQT subtest or a Floor Finder item code. */
export function getTip(subtest?: string | null, itemCode?: string | null): string | null {
  const st = subtest?.toUpperCase() || ''
  if (st && AFQT_TIPS[st]) return AFQT_TIPS[st]
  const parts = (itemCode || '').toUpperCase().split('-')
  const skill = parts[0] === 'FF' && parts.length > 1 ? parts[1] : parts[0]
  if (skill && FF_TIPS[skill]) return FF_TIPS[skill]
  return null
}
