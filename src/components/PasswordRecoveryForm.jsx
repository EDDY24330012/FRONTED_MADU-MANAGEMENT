import { useState } from 'react'
import { restablecerPassword, solicitarRecuperacion } from '../api/recuperacion.js'

export default function PasswordRecoveryForm({ onClose, onReset }) {
  const [request, setRequest] = useState(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setPending(true)
    setError('')

    try {
      if (request) {
        await restablecerPassword({ ...request, ...Object.fromEntries(fields) })
        onReset()
      } else {
        const correo = fields.get('correo')
        const metodo = fields.get('metodo')
        await solicitarRecuperacion(correo, metodo)
        setRequest({ correo, metodo })
      }
    } catch (failure) {
      setError(failure.message)
    } finally {
      setPending(false)
    }
  }

  return <>
    {request && <p role="status">Si el método está habilitado para la cuenta, recibirás un código.</p>}
    <form className="password-recovery-form" key={request ? 'confirm' : 'request'} onSubmit={submit}>
      <fieldset disabled={pending}>
        {request ? <>
          <label className="login-field">
            <span>{['sms', 'llamada'].includes(request.metodo) ? 'Código del teléfono' : 'Código de ocho dígitos'}</span>
            <input name="codigo" inputMode="numeric" autoComplete="one-time-code" pattern={['sms', 'llamada'].includes(request.metodo) ? '(?:[0-9]{6}|[0-9]{8})' : '[0-9]{8}'} maxLength={8} required />
          </label>
          {request.metodo === 'pregunta' && <label className="login-field">
            <span>¿Cuál es el nombre de un lugar que solo tú recuerdas?</span>
            <input type="password" name="respuesta" autoComplete="off" maxLength={48} required />
          </label>}
          <label className="login-field">
            <span>Nueva contraseña</span>
            <input type="password" name="password_nueva" autoComplete="new-password" minLength={8} maxLength={72} required />
          </label>
          <label className="login-field">
            <span>Confirma la nueva contraseña</span>
            <input type="password" name="password_nueva_confirmation" autoComplete="new-password" minLength={8} maxLength={72} required />
          </label>
        </> : <>
          <label className="login-field">
            <span>Correo institucional</span>
            <input name="correo" type="email" autoComplete="username" maxLength={254} required />
          </label>
          <label className="login-field">
            <span>Método de recuperación</span>
            <select name="metodo">
              <option value="correo">Correo electrónico</option>
              <option value="sms">SMS</option>
              <option value="llamada">Llamada telefónica</option>
              <option value="pregunta">Pregunta secreta y correo</option>
            </select>
          </label>
        </>}
        {error && <p className="session-error" role="alert">{error}</p>}
        <button className="login-submit" type="submit">{pending ? 'Procesando…' : request ? 'Cambiar contraseña' : 'Solicitar código'}</button>
        {request && <button className="session-logout" type="button" onClick={() => { setRequest(null); setError('') }}>Solicitar otro código</button>}
        <button className="session-logout" type="button" onClick={onClose}>Volver al acceso</button>
      </fieldset>
    </form>
  </>
}
