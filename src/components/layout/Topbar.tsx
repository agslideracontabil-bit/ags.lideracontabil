import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useCompetence } from '../../contexts/CompetenceContext'
import { fetchPendingRequests } from '../../features/approvals/api'
import { IconBell, IconChevronLeft, IconChevronRight, IconLogout, IconMenu } from '../ui/Icon'

function initialsFor(fullName: string): string {
  const parts = fullName.trim().split(/\s+/)
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (first + last).toUpperCase()
}

export function Topbar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const { profile, role, signOut } = useAuth()
  const { label, goToPreviousMonth, goToNextMonth } = useCompetence()
  const navigate = useNavigate()
  const [pendingCount, setPendingCount] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const canSeeApprovals = role === 'gerencia' || role === 'admin_master'

  useEffect(() => {
    if (!canSeeApprovals) return
    let active = true
    function load() {
      fetchPendingRequests()
        .then((requests) => {
          if (active) setPendingCount(requests.length)
        })
        .catch(() => undefined)
    }
    load()
    const interval = setInterval(load, 60_000)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [canSeeApprovals])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header
      className="lc-topbar"
      style={{
        background: '#fff',
        borderBottom: '1px solid var(--lc-border)',
        padding: '0.7rem 1.5rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '0.75rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 0 }}>
        <button
          className="lc-hamburger"
          onClick={onToggleSidebar}
          aria-label="Abrir menu"
          style={{
            border: '1px solid var(--lc-border)',
            background: 'transparent',
            borderRadius: 'var(--lc-radius-sm)',
            width: 30,
            height: 30,
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--lc-navy)',
            marginRight: '0.25rem',
            flexShrink: 0,
          }}
        >
          <IconMenu />
        </button>
        <button
          onClick={goToPreviousMonth}
          aria-label="Mês anterior"
          style={{
            border: '1px solid var(--lc-border)',
            background: 'transparent',
            borderRadius: 'var(--lc-radius-sm)',
            width: 26,
            height: 26,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--lc-navy)',
          }}
        >
          <IconChevronLeft />
        </button>
        <span
          className="lc-competence-label"
          style={{ fontWeight: 600, color: 'var(--lc-navy)', fontSize: '0.92rem', minWidth: 130, textAlign: 'center' }}
        >
          {label}
        </span>
        <button
          onClick={goToNextMonth}
          aria-label="Próximo mês"
          style={{
            border: '1px solid var(--lc-border)',
            background: 'transparent',
            borderRadius: 'var(--lc-radius-sm)',
            width: 26,
            height: 26,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--lc-navy)',
          }}
        >
          <IconChevronRight />
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {canSeeApprovals && (
          <button
            onClick={() => navigate('/approvals')}
            aria-label="Aprovações pendentes"
            style={{
              position: 'relative',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: 'var(--lc-navy)',
              display: 'flex',
            }}
          >
            <IconBell />
            {pendingCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -6,
                  background: 'var(--lc-warning)',
                  color: '#fff',
                  borderRadius: 999,
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  minWidth: 15,
                  height: 15,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 3px',
                }}
              >
                {pendingCount}
              </span>
            )}
          </button>
        )}

        <div ref={menuRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            style={{
              border: 'none',
              background: 'var(--lc-blue)',
              color: '#fff',
              width: 32,
              height: 32,
              borderRadius: '50%',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {profile ? initialsFor(profile.full_name) : '—'}
          </button>

          {menuOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 8px)',
                background: '#fff',
                border: '1px solid var(--lc-border)',
                borderRadius: 'var(--lc-radius-md)',
                minWidth: 180,
                boxShadow: 'var(--lc-shadow-modal)',
                zIndex: 20,
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: '0.65rem 0.85rem', borderBottom: '1px solid var(--lc-border)' }}>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--lc-navy)' }}>{profile?.full_name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--lc-text-muted)' }}>{profile?.email}</div>
              </div>
              <button
                onClick={() => signOut()}
                style={{
                  width: '100%',
                  border: 'none',
                  background: 'transparent',
                  padding: '0.6rem 0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.85rem',
                  color: 'var(--lc-danger)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <IconLogout />
                Sair
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
