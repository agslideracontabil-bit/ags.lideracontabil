import { useState, type ReactNode } from 'react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar open={sidebarOpen} onNavigate={() => setSidebarOpen(false)} />
      {sidebarOpen && (
        <div
          className="lc-sidebar-backdrop lc-sidebar-backdrop--open"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Topbar onToggleSidebar={() => setSidebarOpen((v) => !v)} />
        <main className="lc-main-content" style={{ padding: '1.5rem', flex: 1, minWidth: 0 }}>
          {children}
        </main>
      </div>
    </div>
  )
}
