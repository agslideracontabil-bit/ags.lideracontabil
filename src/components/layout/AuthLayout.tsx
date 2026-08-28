import type { ReactNode } from 'react'
import { Card } from '../ui/Card'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--lc-navy)',
      }}
    >
      <Card style={{ width: 'min(380px, 90vw)' }}>{children}</Card>
    </div>
  )
}
