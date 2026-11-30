import { useState } from 'react'
import { LogOut } from 'lucide-react'
import InventoryMovements from './Movements.jsx'
import Login from './Login.jsx'
import RegistroUsuario from './RegistroUsuario.jsx'
import { signOut } from './api/auth.js'
import './App.css'
import './Login.css'

function App() {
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

  return (
    <InventoryMovements
      profileName={session.nombre}
      token={session.token}
      sessionError={logoutError}
      topbarActions={
        <>
          {session.rol === 'administrador' && (
            <button className="session-logout" type="button" onClick={() => setRegistro(true)}>Registrar usuario</button>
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
