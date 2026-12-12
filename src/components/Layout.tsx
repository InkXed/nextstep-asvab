import { Link, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'

const NAV = [
  { to: '/test/floor-finder/intro', label: 'Math Floor Finder' },
  { to: '/test/afqt/intro', label: 'AFQT Estimator' },
  { to: '/study', label: 'Study' },
  { to: '/my-progress', label: 'My Progress' },
]

export function Header() {
  const { pathname } = useLocation()
  // Hide the global header during an active test run for a focused experience.
  if (pathname.endsWith('/run')) return null

  return (
    <header className="bg-navy text-white no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-[6px] bg-gold flex items-center justify-center font-heading font-bold text-navy text-sm">
            NS
          </span>
          <span className="leading-tight">
            <span className="block font-heading font-bold text-sm">NextStep</span>
            <span className="block text-[10px] tracking-wider text-white/60 uppercase">
              ASVAB Prep
            </span>
          </span>
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-sm font-heading">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="text-white/80 hover:text-white transition-colors">
              {n.label}
            </Link>
          ))}
          <Link to="/recruiter/login" className="btn-primary btn-sm bg-white/10 hover:bg-white/20">
            Recruiter Login
          </Link>
        </nav>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="bg-navy-900 text-white/70 no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-xs space-y-3">
        <p className="flex items-center gap-2">
          <span>⚠</span>
          Not affiliated with the Department of Defense or the official ASVAB Program.{' '}
          <Link to="/disclaimer" className="underline hover:text-white">
            Read full disclaimer
          </Link>
        </p>
        <div className="flex items-center gap-4">
          <span className="font-heading font-semibold text-white">NextStep ASVAB</span>
          <Link to="/privacy" className="hover:text-white">
            Privacy
          </Link>
          <Link to="/terms" className="hover:text-white">
            Terms
          </Link>
          <Link to="/disclaimer" className="hover:text-white">
            Disclaimer
          </Link>
        </div>
        <p className="text-white/40">© {new Date().getFullYear()} NextStep ASVAB</p>
      </div>
    </footer>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
