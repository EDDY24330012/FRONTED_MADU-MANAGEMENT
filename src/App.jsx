import { useMemo, useState } from 'react'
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
import './App.css'
import './Login.css'

const initialView = 'Registro de movimientos'

function App() {
  const [activeView, setActiveView] = useState(initialView)
  const [movementType, setMovementType] = useState('salida')
  const [session, setSession] = useState(null)
  const [registro, setRegistro] = useState(false)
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
      setActiveView(initialView)
      setMovementType('salida')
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

  const isAdmin = session.rol === 'administrador'
  const shellProps = {
    isAdmin,
    onNavigate(view, tipo = 'salida') {
      setMovementType(tipo)
      setActiveView(view)
    },
    profileName: session.nombre,
    sessionError: logoutError,
    topbarActions: (
      <>
        {isAdmin && (
          <button className="session-logout" type="button" onClick={() => setRegistro(true)}>Registrar usuario</button>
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
    [initialView, <InventoryMovements {...viewProps} initialType={movementType} />],
    ['Órdenes de compra/Proveedores', <PurchaseOrdersView {...viewProps} />],
    ['Configuración', <SettingsView {...viewProps} />],
  ])

  if (isAdmin) {
    views.set('Usuarios y permisos', <UsersView {...viewProps} onRegister={() => setRegistro(true)} />)
    views.set('Reportes y Auditoría', <AuditView {...viewProps} />)
  }

  return views.get(activeView) ?? views.get('Panel principal')
}

export default App
