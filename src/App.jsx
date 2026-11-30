import { useMemo, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import Login from './Login.jsx'
import RegistroUsuario from './RegistroUsuario.jsx'
import { signOut } from './api/auth.js'
import { crearApiInventario } from './api/inventario.js'
import AuditView from './views/AuditView.jsx'
import CatalogView from './views/CatalogView.jsx'
import DashboardView from './views/DashboardView.jsx'
import InventoryMovements from './views/MovementsView.jsx'
import PurchaseOrdersView from './views/PurchaseOrdersView.jsx'
import SettingsView from './views/SettingsView.jsx'
import UsersView from './views/UsersView.jsx'
import { defaultPath, loginPath, registrationPath, viewPaths } from './routes.js'
import './App.css'
import './Login.css'

const initialView = 'Registro de movimientos'

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [session, setSession] = useState(null)
  const [logoutPending, setLogoutPending] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  const token = session?.token
  const api = useMemo(() => token ? crearApiInventario(token) : null, [token])

  async function handleLogout() {
    setLogoutPending(true)
    setLogoutError('')

    try {
      await signOut(session.token)
      setSession(null)
      navigate(loginPath, { replace: true })
    } catch (error) {
      setLogoutError(error.message)
    } finally {
      setLogoutPending(false)
    }
  }

  const isAdmin = session?.rol === 'administrador'
  const usersPath = viewPaths.get('Usuarios y permisos')
  const adminPaths = new Set([usersPath, registrationPath, viewPaths.get('Reportes y Auditoría')])
  const movementType = new URLSearchParams(location.search).get('tipo') === 'entrada' ? 'entrada' : 'salida'

  function openRegistration() {
    navigate(registrationPath, { state: { openedFromApp: true } })
  }

  function protect(path, element) {
    if (!session) return <Navigate to={loginPath} replace state={{ returnTo: location.pathname + location.search }} />
    return adminPaths.has(path) && !isAdmin ? <Navigate to={defaultPath} replace /> : element
  }

  const shellProps = {
    isAdmin,
    onNavigate(view, tipo = 'salida') {
      const path = viewPaths.get(view)
      if (path) navigate({ pathname: path, search: view === initialView && tipo === 'entrada' ? '?tipo=entrada' : '' })
    },
    profileName: session?.nombre,
    sessionError: logoutError,
    topbarActions: (
      <>
        {isAdmin && (
          <button className="session-logout" type="button" onClick={openRegistration}>Registrar usuario</button>
        )}
        <button className="session-logout" type="button" onClick={handleLogout} disabled={logoutPending}>
          <LogOut size={15} aria-hidden="true" />
          {logoutPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </button>
      </>
    ),
  }

  const viewProps = { ...shellProps, api }
  const views = new Map([
    ['Panel principal', <DashboardView {...viewProps} />],
    ['Catálogo de productos', <CatalogView {...viewProps} />],
    [initialView, <InventoryMovements key={movementType} {...viewProps} initialType={movementType} />],
    ['Órdenes de compra/Proveedores', <PurchaseOrdersView {...viewProps} />],
    ['Configuración', <SettingsView {...viewProps} />],
  ])

  views.set('Usuarios y permisos', <UsersView {...viewProps} onRegister={openRegistration} />)
  views.set('Reportes y Auditoría', <AuditView {...viewProps} />)

  return (
    <Routes>
      {[...views].map(([name, element]) => {
        const path = viewPaths.get(name)
        return <Route key={path} path={path} element={protect(path, element)} />
      })}
      <Route path={registrationPath} element={protect(registrationPath,
        <RegistroUsuario token={token} onClose={() => {
          if (location.state?.openedFromApp) navigate(-1)
          else navigate(usersPath, { replace: true })
        }} />,
      )} />
      <Route path={loginPath} element={session
        ? <Navigate to={location.state?.returnTo ?? defaultPath} replace />
        : <Login onLogin={setSession} />} />
      <Route path="*" element={<Navigate to={session ? defaultPath : loginPath} replace />} />
    </Routes>
  )
}

export default App
