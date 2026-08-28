import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import type { UserRole } from '../types/db'

interface RequireRoleProps {
  roles?: UserRole[]
  children: ReactNode
}

export function RequireRole({ roles, children }: RequireRoleProps) {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return <div className="lc-page-loading">Carregando...</div>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (roles && (!profile || !roles.includes(profile.role))) {
    return (
      <div className="lc-page-loading">
        Você não tem permissão para acessar esta página.
      </div>
    )
  }

  return <>{children}</>
}
