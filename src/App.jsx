import { useCallback, useMemo, useState } from 'react'
import { LogOut } from 'lucide-react'
import InventoryMovements from './Movements.jsx'
import Login from './Login.jsx'
import ProductManagement from './Products.jsx'
import CatalogManagement from './Catalogs.jsx'
import UserManagement from './Users.jsx'
import InventoryReports from './Reports.jsx'
import { signOut } from './api/auth.js'
import { crearApiInventario } from './api/inventario.js'
import MainContent from './components/MainContent.jsx'
import Sidebar from './components/Sidebar.jsx'
import './App.css'
import './Login.css'
import './Management.css'

function App() {
  const [session, setSession] = useState(() => {
    const token = sessionStorage.getItem('madu_token')
    const nombre = sessionStorage.getItem('madu_nombre')
    const rol = sessionStorage.getItem('madu_rol')
    if (token && nombre && ['administrador', 'colaborador'].includes(rol)) {
      return { token, nombre, rol }
    }

    return null
  })
  const [logoutPending, setLogoutPending] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [sessionError, setSessionError] = useState('')
  const [activeView, setActiveView] = useState('movimientos')

  async function handleLogout() {
    setLogoutPending(true)
    setLogoutError('')

    try {
      await signOut(session.token)
      sessionStorage.removeItem('madu_token')
      sessionStorage.removeItem('madu_nombre')
      sessionStorage.removeItem('madu_rol')
      setSession(null)
      setActiveView('movimientos')
    } catch (error) {
      setLogoutError(error.message)
    } finally {
      setLogoutPending(false)
    }
  }

  function handleLogin(nextSession) {
    sessionStorage.setItem('madu_token', nextSession.token)
    sessionStorage.setItem('madu_nombre', nextSession.nombre)
    sessionStorage.setItem('madu_rol', nextSession.rol)
    setSession(nextSession)
    setSessionError('')
  }

  const handleUnauthorized = useCallback((error) => {
    sessionStorage.removeItem('madu_token')
    sessionStorage.removeItem('madu_nombre')
    sessionStorage.removeItem('madu_rol')
    setSessionError(error.message)
    setSession(null)
  }, [])

  const sessionToken = session?.token
  const api = useMemo(() => sessionToken ? crearApiInventario(sessionToken) : null, [sessionToken])

  if (!session) {
    return <Login initialError={sessionError} onLogin={handleLogin} />
  }

  const view = {
    movimientos: <InventoryMovements api={api} onUnauthorized={handleUnauthorized} rol={session.rol} />,
    productos: <ProductManagement api={api} onUnauthorized={handleUnauthorized} rol={session.rol} />,
    catalogos: <CatalogManagement api={api} onUnauthorized={handleUnauthorized} rol={session.rol} />,
    reportes: <InventoryReports api={api} onUnauthorized={handleUnauthorized} />,
    usuarios: <UserManagement api={api} onUnauthorized={handleUnauthorized} />,
  }[activeView]

  return (
    <main className="inventory-shell">
      <Sidebar
        activeItem={activeView}
        onNavigate={setActiveView}
        profileName={session.nombre}
        rol={session.rol}
      />
      <MainContent
        breadcrumbs={{ section: 'Inventario', page: activeView }}
        branch="MADU"
        topbarActions={
          <button className="session-logout" type="button" onClick={handleLogout} disabled={logoutPending}>
            <LogOut size={15} aria-hidden="true" />
            {logoutPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </button>
        }
        footer={<footer className="page-footer"><span>© 2026 Distribuciones MADU</span><span>Inventario · API Laravel</span></footer>}
      >
        {logoutError && <p className="session-error" role="alert">{logoutError}</p>}
        {view}
      </MainContent>
    </main>
  )
}

export default App
