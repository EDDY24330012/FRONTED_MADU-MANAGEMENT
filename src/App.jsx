import { useEffect, useState } from 'react'
import { LogOut } from 'lucide-react'
import InventoryMovements from './Movements.jsx'
import Login from './Login.jsx'
import RegistroUsuario from './RegistroUsuario.jsx'
import { signOut } from './api/auth.js'
import { irA, rutas, useRuta } from './rutas.js'
import './App.css'
import './Login.css'

function App() {
  const [session, setSession] = useState(null)
  const ruta = useRuta()
  const destino = Object.values(rutas).includes(ruta) && ruta !== rutas.acceso ? ruta : rutas.panel

  useEffect(() => {
    if (!session && ruta === '/') irA(rutas.acceso, true)
  }, [ruta, session])
  const [logoutPending, setLogoutPending] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  async function handleLogout() {
    setLogoutPending(true)
    setLogoutError('')

    try {
      await signOut(session.token)
      setSession(null)
      irA(rutas.acceso, true)
    } catch (error) {
      setLogoutError(error.message)
    } finally {
      setLogoutPending(false)
    }
  }

  if (!session) {
    return <Login onLogin={(sesion) => { setSession(sesion); irA(destino, true) }} />
  }

  if (ruta === rutas.registro && session.rol === 'administrador') {
    return <RegistroUsuario token={session.token} onClose={() => irA(rutas.panel)} />
  }

  return (
    <InventoryMovements
      ruta={ruta}
      profileName={session.nombre}
      token={session.token}
      sessionError={logoutError}
      topbarActions={
        <>
          {session.rol === 'administrador' && (
            <button className="session-logout" type="button" onClick={() => irA(rutas.registro)}>Registrar usuario</button>
          )}
          <button className="session-logout" type="button" onClick={handleLogout} disabled={logoutPending}>
            <LogOut size={15} aria-hidden="true" />
            {logoutPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </button>
        </>
      }
    />
  )
}

export default App
