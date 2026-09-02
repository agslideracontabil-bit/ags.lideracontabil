import type { ReactNode } from 'react'

export function Card({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 'var(--lc-radius-lg)',
        border: '1px solid var(--lc-border)',
        padding: '1.25rem',
        ...style,
      }}
    >
      {children}
    </div>
  )
}
