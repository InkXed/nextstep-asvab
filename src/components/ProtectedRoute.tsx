import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuthStore } from '@/store/authStore'

/**
 * Gate a route behind recruiter (and optionally admin) auth. While the auth
 * store is still resolving the session, render nothing to avoid a flash.
 */
export function ProtectedRoute({
  children,
  requireAdmin = false,
}: {
  children: ReactNode
  requireAdmin?: boolean
}) {
  const { recruiter, admin, loading } = useAuthStore()

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-text-secondary text-sm">Loading…</p>
      </div>
    )
  }

  if (requireAdmin) {
    if (!admin) return <Navigate to="/recruiter/login" replace />
  } else if (!recruiter && !admin) {
    return <Navigate to="/recruiter/login" replace />
  }

  return <>{children}</>
}
