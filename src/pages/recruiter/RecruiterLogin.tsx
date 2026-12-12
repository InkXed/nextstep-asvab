import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'

export default function RecruiterLogin() {
  const navigate = useNavigate()
  const { signIn, error } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const ok = await signIn(email, password)
    setBusy(false)
    if (ok) navigate('/recruiter/dashboard')
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16 animate-fade-in">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-steel hover:text-navy mb-8">
        <ArrowLeft size={14} /> Back to Home
      </Link>
      <div className="card p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-navy rounded-[8px] flex items-center justify-center">
            <ShieldCheck size={20} className="text-gold" />
          </div>
          <div>
            <h1 className="font-heading font-bold text-xl text-navy">Recruiter Login</h1>
            <p className="text-xs text-text-secondary">Access your prospect dashboard</p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="text-xs font-heading font-medium text-text-secondary">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-steel-50 rounded-[8px] px-3 py-2.5 text-sm focus:outline-none focus:border-steel mt-1"
              required
            />
          </div>
          <div>
            <label className="text-xs font-heading font-medium text-text-secondary">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-steel-50 rounded-[8px] px-3 py-2.5 text-sm focus:outline-none focus:border-steel mt-1"
              required
            />
          </div>
          {error && <p className="text-danger text-sm">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full justify-center">
            {busy ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}
