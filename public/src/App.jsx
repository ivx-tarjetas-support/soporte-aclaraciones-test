import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AppProvider, useApp } from './context/AppContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import SessionView from './pages/SessionView'
import Clientes from './pages/Clientes'
import Enlaces from './pages/Enlaces'
import QR from './pages/QR'
import Historial from './pages/Historial'
import Reportes from './pages/Reportes'
import Configuracion from './pages/Configuracion'

function PrivateRoute() {
  const { isAuthenticated, ready } = useApp()

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-saas-dark">
        <Loader2 className="h-7 w-7 animate-spin text-saas-accent" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

function AdminRoute() {
  const { can } = useApp()
  if (!can('manage_config')) {
    return <Navigate to="/dashboard" replace />
  }
  return <Outlet />
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/session/:id" element={<SessionView />} />

          <Route element={<PrivateRoute />}>
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/clientes" element={<Clientes />} />
              <Route path="/enlaces" element={<Enlaces />} />
              <Route path="/qr" element={<QR />} />
              <Route path="/historial" element={<Historial />} />
              <Route path="/reportes" element={<Reportes />} />
              <Route element={<AdminRoute />}>
                <Route path="/configuracion" element={<Configuracion />} />
              </Route>
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}
