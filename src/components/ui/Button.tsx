import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

const variantStyle: Record<Variant, React.CSSProperties> = {
  primary: { background: 'var(--lc-cyan)', color: 'var(--lc-navy)' },
  secondary: { background: 'var(--lc-navy)', color: '#fff' },
  danger: { background: 'var(--lc-danger)', color: '#fff' },
  ghost: { background: 'transparent', color: 'var(--lc-navy)', border: '1px solid var(--lc-border)' },
}

export function Button({ variant = 'primary', style, disabled, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled}
      style={{
        border: 'none',
        borderRadius: 'var(--lc-radius-md)',
        padding: '0.55rem 1.1rem',
        fontWeight: 600,
        fontSize: '0.9rem',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        transition: 'filter 0.15s ease',
        ...variantStyle[variant],
        ...style,
      }}
    />
  )
}
