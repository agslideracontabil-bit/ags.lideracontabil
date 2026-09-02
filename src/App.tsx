import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { CompetenceProvider } from './contexts/CompetenceContext'
import { RequireRole } from './components/RequireRole'
import { AppLayout } from './components/layout/AppLayout'
import { Login } from './routes/Login'
import { Dashboard } from './routes/Dashboard'
import { Tasks } from './routes/Tasks'
import { Clients } from './routes/Clients'
import { Templates } from './routes/Templates'
import { Users } from './routes/Users'
import { Approvals } from './routes/Approvals'
import { Obligations } from './routes/Obligations'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CompetenceProvider>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route
              path="/"
              element={
                <RequireRole>
                  <AppLayout>
                    <Dashboard />
                  </AppLayout>
                </RequireRole>
              }
            />
            <Route
              path="/tasks"
              element={
                <RequireRole>
                  <AppLayout>
                    <Tasks />
                  </AppLayout>
                </RequireRole>
              }
            />
            <Route
              path="/clients"
              element={
                <RequireRole>
                  <AppLayout>
                    <Clients />
                  </AppLayout>
                </RequireRole>
              }
            />
            <Route
              path="/approvals"
              element={
                <RequireRole roles={['gerencia', 'admin_master']}>
                  <AppLayout>
                    <Approvals />
                  </AppLayout>
                </RequireRole>
              }
            />
            <Route
              path="/obligations"
              element={
                <RequireRole roles={['gerencia', 'admin_master']}>
                  <AppLayout>
                    <Obligations />
                  </AppLayout>
                </RequireRole>
              }
            />
            <Route
              path="/templates"
              element={
                <RequireRole roles={['admin_master']}>
                  <AppLayout>
                    <Templates />
                  </AppLayout>
                </RequireRole>
              }
            />
            <Route
              path="/users"
              element={
                <RequireRole roles={['admin_master']}>
                  <AppLayout>
                    <Users />
                  </AppLayout>
                </RequireRole>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CompetenceProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
