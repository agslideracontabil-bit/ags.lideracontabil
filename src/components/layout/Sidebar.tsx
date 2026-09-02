import { NavLink } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

interface NavItem {
  to: string
  label: string
  roles?: Array<'admin_master' | 'gerencia' | 'usuario'>
}

const items: NavItem[] = [
  { to: '/', label: 'Dashboard' },
  { to: '/tasks', label: 'Tarefas' },
  { to: '/clients', label: 'Clientes' },
  { to: '/obligations', label: 'Obrigações', roles: ['gerencia', 'admin_master'] },
  { to: '/approvals', label: 'Aprovações', roles: ['gerencia', 'admin_master'] },
  { to: '/templates', label: 'Templates de Serviço', roles: ['admin_master'] },
  { to: '/users', label: 'Usuários', roles: ['admin_master'] },
]

export function Sidebar() {
  const { role } = useAuth()

  return (
    <aside
      style={{
        background: 'var(--lc-navy)',
        color: '#fff',
        width: 240,
        flexShrink: 0,
        padding: '1.5rem 1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem',
      }}
    >
      <div style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: '1.5rem', paddingLeft: '0.5rem' }}>
        Lidera Agenda
      </div>
      {items
        .filter((item) => !item.roles || (role && item.roles.includes(role)))
        .map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            style={({ isActive }) => ({
              padding: '0.6rem 0.75rem',
              borderRadius: 'var(--lc-radius-md)',
              color: '#fff',
              textDecoration: 'none',
              fontSize: '0.92rem',
              fontWeight: isActive ? 700 : 400,
              background: isActive ? 'rgba(31, 200, 219, 0.18)' : 'transparent',
              borderLeft: isActive ? '3px solid var(--lc-cyan)' : '3px solid transparent',
            })}
          >
            {item.label}
          </NavLink>
        ))}
    </aside>
  )
}
