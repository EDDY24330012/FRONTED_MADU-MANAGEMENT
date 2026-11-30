import { useState } from 'react'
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

function App() {
  const [activeView, setActiveView] = useState(initialView)
  const [session, setSession] = useState(null)
  const [registro, setRegistro] = useState(false)
  const [logoutPending, setLogoutPending] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  async function handleLogout() {
    setLogoutPending(true)
    setLogoutError('')

    try {
      await signOut(session.token)
      setSession(null)
      setActiveView(initialView)
    } catch (error) {
      setLogoutError(error.message)
    } finally {
      setLogoutPending(false)
    }
  }

  if (!session) {
    return <Login onLogin={setSession} />
  }

  if (registro) {
    return <RegistroUsuario token={session.token} onClose={() => setRegistro(false)} />
  }

  const viewProps = {
    onNavigate: setActiveView,
    profileName: session.nombre,
    sessionError: logoutError,
    topbarActions: (
      <>
        {session.rol === 'administrador' && (
          <button className="session-logout" type="button" onClick={() => setRegistro(true)}>Registrar usuario</button>
        )}
        <button className="session-logout" type="button" onClick={handleLogout} disabled={logoutPending}>
          <LogOut size={15} aria-hidden="true" />
          {logoutPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </button>
      </>
    ),
  }

  const views = new Map([
    ['Panel principal', <DashboardView {...viewProps} />],
    ['Catálogo de productos', <CatalogView {...viewProps} />],
    [initialView, <InventoryMovements {...viewProps} />],
    ['Órdenes de compra/Proveedores', <PurchaseOrdersView {...viewProps} />],
    ['Usuarios y permisos', <UsersView {...viewProps} />],
    ['Configuración', <SettingsView {...viewProps} />],
  ])

  return views.get(activeView) ?? views.get('Panel principal')
}

export default App
