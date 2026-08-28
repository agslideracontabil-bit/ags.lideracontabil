import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

const baseStyle: React.CSSProperties = {
  border: '1px solid var(--lc-border)',
  borderRadius: 'var(--lc-radius-sm)',
  padding: '0.5rem 0.7rem',
  fontSize: '0.9rem',
  width: '100%',
  color: 'var(--lc-text-dark)',
  background: '#fff',
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} style={{ ...baseStyle, ...props.style }} />
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} style={{ ...baseStyle, ...props.style }} />
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} style={{ ...baseStyle, resize: 'vertical', ...props.style }} />
}

export function Label({ children }: { children: React.ReactNode }) {
  return (
    <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--lc-navy)', display: 'block', marginBottom: '0.3rem' }}>
      {children}
    </label>
  )
}
