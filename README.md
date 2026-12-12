# NextStep ASVAB

Free, adaptive ASVAB prep web app. Helps students find their exact math skill
level, estimate their AFQT score, and study the right material next — no account
required for the practice tests.

Live site: https://nextstepasvab.com

## Stack

- **React 18** + **TypeScript** + **Vite 5**
- **Tailwind CSS 3** for styling
- **Supabase** (Postgres + Auth) for questions, results, recruiter/admin data
- **react-router-dom 6** for routing, **zustand 4** for state
- **lucide-react** for icons

## Getting started

```bash
npm install
npm run dev      # local dev server (Vite)
npm run build    # type-check + production build to dist/
npm run preview  # serve the production build locally
```

## Environment

Create a `.env` from the template and fill in the Supabase values:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL (public) |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable/anon key (public; RLS-protected) |

Both are **public** client values compiled into the browser bundle. Row Level
Security protects the data server-side. `.env` itself is gitignored.

## Features

- **Math Floor Finder** — adaptive diagnostic that finds the lowest skill level
  a student hasn't mastered, then recommends where to start studying.
- **AFQT Estimator** — multi-stage adaptive test that estimates an AFQT
  percentile from AR, MK, WK, and PC performance.
- **Study** — leveled math modules with lessons, worked examples, and graded
  practice + mastery quizzes.
- **My Progress** — resume and review results via a tracking code (no login).
- **Recruiter** — dashboard of prospects, with an AFQT feedback loop (enter a
  student's real AFQT to compare against the estimate).
- **Admin** — estimator-accuracy metrics, question calibration from real
  response data, and a question-bank editor.

## Deployment

Hosted on Netlify. Build config lives in [`netlify.toml`](./netlify.toml):
build command `npm run build`, publish directory `dist`, SPA redirect fallback,
and Node 22. Pushes to `main` deploy automatically; pull requests get preview
deploys.
