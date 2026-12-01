import { useState } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import Login from './Login.jsx'
import RegistroUsuario from './RegistroUsuario.jsx'
import { signOut } from './api/auth.js'
import CatalogView from './views/CatalogView.jsx'
import DashboardView from './views/DashboardView.jsx'
import InventoryMovements from './views/MovementsView.jsx'
import PurchaseOrdersView from './views/PurchaseOrdersView.jsx'
import SettingsView from './views/SettingsView.jsx'
import UsersView from './views/UsersView.jsx'
import './App.css'
import './Login.css'

const initialView = 'Registro de movimientos'

const viewPaths = {
  'Panel principal': '/panel',
  'Catálogo de productos': '/catalogo',
  [initialView]: '/movimientos',
  'Órdenes de compra/Proveedores': '/proveedores',
  'Usuarios y permisos': '/usuarios',
  'Reportes y Auditoría': '/panel',
  Configuración: '/configuracion',
}

function RequireSession({ session }) {
  const location = useLocation()

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

function App() {
  const [session, setSession] = useState(null)
  const [logoutPending, setLogoutPending] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const location = useLocation()
  const navigate = useNavigate()

  function clearSession() {
    setSession(null)
    navigate('/login', { replace: true })
  }

  async function handleLogout() {
    setLogoutPending(true)
    setLogoutError('')

    try {
      await signOut(session.token)
      clearSession()
    } catch (error) {
      setLogoutError(error.message)
    } finally {
      setLogoutPending(false)
    }
  }

  function handleLogin(newSession) {
    setSession(newSession)
    const destination = location.state?.from
    navigate(destination
      ? `${destination.pathname}${destination.search}${destination.hash}`
      : '/movimientos',
    { replace: true })
  }

  const viewProps = {
    onNavigate: (label) => navigate(viewPaths[label] ?? '/panel'),
    profileName: session?.nombre ?? '',
    sessionError: logoutError,
    topbarActions: (
      <>
        {session?.rol === 'administrador' && (
          <button className="session-logout" type="button" onClick={() => navigate('/usuarios/nuevo')}>Registrar usuario</button>
        )}
        <button className="session-logout" type="button" onClick={handleLogout} disabled={logoutPending}>
          <LogOut size={15} aria-hidden="true" />
          {logoutPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </button>
      </>
    ),
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={session
          ? <Navigate to="/movimientos" replace />
          : <Login onLogin={handleLogin} />}
      />
      <Route element={<RequireSession session={session} />}>
        <Route path="/" element={<Navigate to="/movimientos" replace />} />
        <Route path="/panel" element={<DashboardView {...viewProps} />} />
        <Route path="/catalogo" element={<CatalogView {...viewProps} />} />
        <Route path="/movimientos" element={<InventoryMovements {...viewProps} />} />
        <Route path="/proveedores" element={<PurchaseOrdersView {...viewProps} />} />
        <Route path="/usuarios" element={<UsersView {...viewProps} />} />
        <Route
          path="/usuarios/nuevo"
          element={session?.rol === 'administrador'
            ? <RegistroUsuario token={session.token} onClose={() => navigate('/usuarios')} />
            : <Navigate to="/usuarios" replace />}
        />
        <Route path="/configuracion" element={<SettingsView {...viewProps} token={session?.token} onMfaEnabled={clearSession} />} />
        <Route path="*" element={<Navigate to="/movimientos" replace />} />
      </Route>
    </Routes>
  )
}

export default App
