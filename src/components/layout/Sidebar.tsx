import { NavLink } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  IconApprovals,
  IconClients,
  IconDashboard,
  IconObligations,
  IconTasks,
  IconTemplates,
  IconUsers,
} from '../ui/Icon'
import type { ComponentType, SVGProps } from 'react'

interface NavItem {
  to: string
  label: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
  roles?: Array<'admin_master' | 'gerencia' | 'usuario'>
}

const items: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: IconDashboard },
  { to: '/tasks', label: 'Tarefas', icon: IconTasks },
  { to: '/clients', label: 'Clientes', icon: IconClients },
  { to: '/obligations', label: 'Obrigações', icon: IconObligations, roles: ['gerencia', 'admin_master'] },
  { to: '/approvals', label: 'Aprovações', icon: IconApprovals, roles: ['gerencia', 'admin_master'] },
  { to: '/templates', label: 'Templates de Serviço', icon: IconTemplates, roles: ['admin_master'] },
  { to: '/users', label: 'Usuários', icon: IconUsers, roles: ['admin_master'] },
]

export function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const { role } = useAuth()

  return (
    <aside
      className={`lc-sidebar${open ? ' lc-sidebar--open' : ''}`}
      style={{
        background: 'var(--lc-navy)',
        color: '#fff',
        width: 208,
        flexShrink: 0,
        padding: '1.25rem 0.75rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.15rem',
      }}
    >
      <div
        style={{
          fontWeight: 700,
          fontSize: '1.05rem',
          letterSpacing: '0.01em',
          marginBottom: '1.75rem',
          paddingLeft: '0.5rem',
        }}
      >
        Lidera Contábil
      </div>
      {items
        .filter((item) => !item.roles || (role && item.roles.includes(role)))
        .map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onNavigate}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                padding: '0.55rem 0.65rem',
                borderRadius: 'var(--lc-radius-sm)',
                color: '#fff',
                textDecoration: 'none',
                fontSize: '0.88rem',
                fontWeight: isActive ? 600 : 400,
                background: isActive ? 'var(--lc-sidebar-active)' : 'transparent',
              })}
            >
              <Icon style={{ flexShrink: 0, opacity: 0.9 }} />
              {item.label}
            </NavLink>
          )
        })}
    </aside>
  )
}
