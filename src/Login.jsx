import { useState } from 'react'
import { Building2, Eye, EyeOff, LockKeyhole, LogIn } from 'lucide-react'
import { cambiarPasswordTemporal, signIn } from './api/auth.js'

export default function Login({ onLogin, initialError = '' }) {
  const [error, setError] = useState(initialError)
  const [temporal, setTemporal] = useState(null)
  const [aviso, setAviso] = useState('')
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    setAviso('')

    try {
      if (temporal) {
        await cambiarPasswordTemporal(
          temporal.identificador, fields.get('password'), fields.get('nueva'), fields.get('confirmacion'),
        )
        setTemporal(null)
        setAviso('Contraseña actualizada. Inicia sesión con tu nueva contraseña.')
        return
      }
      const session = await signIn(fields.get('identificador'), fields.get('password'))
      onLogin(session)
    } catch (error) {
      if (!temporal && error.status === 403 && error.data?.requiere_cambio_password === true) {
        setTemporal({ identificador: fields.get('identificador').trim() })
      } else {
        setError(error.message)
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <header className="login-heading">
          <h1 id="login-title">{temporal ? 'Cambia tu contraseña temporal' : 'Acceso a Administración MADU'}</h1>
          <p>{temporal ? 'Confirma la contraseña temporal y elige una nueva.' : 'Ingresa tus credenciales para administrar el inventario.'}</p>
        </header>
        {aviso && <p role="status">{aviso}</p>}
        <form key={temporal ? 'temporal' : 'login'} onSubmit={handleSubmit}>
          <fieldset disabled={pending}>
            {!temporal && <div className="login-field">
              <label htmlFor="login-name">Correo institucional o número de usuario</label>
              <div className="login-control">
                <Building2 size={19} aria-hidden="true" />
                <input id="login-name" name="identificador" autoComplete="username" maxLength={255} required />
              </div>
            </div>}
            <div className="login-field">
              <label htmlFor="login-password">{temporal ? 'Contraseña temporal' : 'Contraseña de cuenta'}</label>
              <div className="login-control">
                <LockKeyhole size={19} aria-hidden="true" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                />
                <button
                  className="login-visibility"
                  type="button"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-controls="login-password"
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                </button>
              </div>
            </div>
            {temporal && (
              <>
                <div className="login-field">
                  <label htmlFor="login-new">Nueva contraseña</label>
                  <div className="login-control">
                    <input id="login-new" name="nueva" type="password" autoComplete="new-password" minLength={8} required />
                  </div>
                </div>
                <div className="login-field">
                  <label htmlFor="login-confirm">Confirma la nueva contraseña</label>
                  <div className="login-control">
                    <input id="login-confirm" name="confirmacion" type="password" autoComplete="new-password" minLength={8} required />
                  </div>
                </div>
                <button type="button" className="session-logout" onClick={() => { setTemporal(null); setError('') }}>Volver al acceso</button>
              </>
            )}
            {error && <p className="session-error" role="alert">{error}</p>}
            <button className="login-submit" type="submit">
              <LogIn size={19} aria-hidden="true" />
              {pending ? 'Procesando…' : temporal ? 'Cambiar contraseña' : 'Iniciar sesión'}
            </button>
          </fieldset>
        </form>
        <footer className="login-network">Red logística MADU</footer>
      </section>
    </main>
  )
}
