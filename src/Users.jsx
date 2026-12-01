import { useEffect, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { mensajeCampo, reportarError } from './inventario/errores.js'

const formularioVacio = { nombre: '', password: '', rol: 'colaborador' }

export default function UserManagement({ api, onUnauthorized }) {
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [editorVisible, setEditorVisible] = useState(false)
  const [editando, setEditando] = useState(null)
  const [formulario, setFormulario] = useState(formularioVacio)
  const [error, setError] = useState('')
  const [errorApi, setErrorApi] = useState(null)
  const [guardando, setGuardando] = useState(false)

  async function cargar(signal) {
    try {
      setUsuarios(await api.usuarios.listar(signal))
    } catch (requestError) {
      if (requestError?.name !== 'AbortError') reportarError(requestError, onUnauthorized, setError)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    const controlador = new AbortController()
    let activo = true
    async function cargarInicial() {
      try {
        setUsuarios(await api.usuarios.listar(controlador.signal))
      } catch (requestError) {
        if (activo && requestError?.name !== 'AbortError') reportarError(requestError, onUnauthorized, setError)
      } finally {
        if (activo) setCargando(false)
      }
    }

    void cargarInicial()
    return () => controlador.abort()
  }, [api, onUnauthorized])

  function nuevoUsuario() {
    setEditando(null)
    setFormulario(formularioVacio)
    setError('')
    setErrorApi(null)
    setEditorVisible(true)
  }

  function editarUsuario(usuario) {
    setEditando(usuario)
    setFormulario({ nombre: usuario.nombre, password: '', rol: usuario.rol })
    setError('')
    setErrorApi(null)
    setEditorVisible(true)
  }

  async function guardar(event) {
    event.preventDefault()
    setError('')
    setErrorApi(null)
    setGuardando(true)
    const datos = {
      nombre: formulario.nombre.trim(),
      rol: formulario.rol,
    }
    if (formulario.password) datos.password = formulario.password

    try {
      if (editando) {
        await api.usuarios.actualizar(editando.id, datos)
      } else {
        await api.usuarios.crear(datos)
      }
      setEditorVisible(false)
      await cargar()
    } catch (requestError) {
      setErrorApi(requestError)
      reportarError(requestError, onUnauthorized, setError)
    } finally {
      setGuardando(false)
    }
  }

  async function desactivar(usuario) {
    if (!window.confirm(`¿Desactivar el acceso de ${usuario.nombre}?`)) return

    setError('')
    try {
      await api.usuarios.desactivar(usuario.id)
      await cargar()
    } catch (requestError) {
      setErrorApi(requestError)
      reportarError(requestError, onUnauthorized, setError)
    }
  }

  return (
    <section className="management-page">
      <header className="management-heading">
        <div>
          <span className="management-eyebrow">ADMINISTRACIÓN</span>
          <h1>Usuarios y roles</h1>
          <p>Da de alta colaboradores y revoca accesos sin borrar el historial.</p>
        </div>
        <button className="primary-button compact" onClick={nuevoUsuario} type="button"><Plus size={16} />Alta de colaborador</button>
      </header>

      {error && <p className="feedback-message error" role="alert">{error}</p>}

      <section className="management-card">
        {editorVisible && (
          <form className="catalog-editor" onSubmit={guardar}>
            <div className="card-title-row">
              <div><h2>{editando ? `Editar ${editando.nombre}` : 'Crear usuario'}</h2><p>La contraseña se almacena con hash en Laravel.</p></div>
              <button aria-label="Cerrar formulario" className="icon-action" onClick={() => setEditorVisible(false)} type="button"><X size={17} /></button>
            </div>
            <div className="form-grid">
              <label className="form-field">
                <span>Nombre de usuario</span>
                <input autoComplete="off" maxLength={255} onChange={(event) => setFormulario((actual) => ({ ...actual, nombre: event.target.value }))} required value={formulario.nombre} />
                {mensajeCampo(errorApi, 'nombre') && <small className="field-error">{mensajeCampo(errorApi, 'nombre')}</small>}
              </label>
              <label className="form-field">
                <span>{editando ? 'Nueva contraseña (opcional)' : 'Contraseña temporal'}</span>
                <input autoComplete="new-password" minLength={8} onChange={(event) => setFormulario((actual) => ({ ...actual, password: event.target.value }))} required={!editando} type="password" value={formulario.password} />
                {mensajeCampo(errorApi, 'password') && <small className="field-error">{mensajeCampo(errorApi, 'password')}</small>}
              </label>
              <label className="form-field">
                <span>Rol</span>
                <select onChange={(event) => setFormulario((actual) => ({ ...actual, rol: event.target.value }))} value={formulario.rol}>
                  <option value="colaborador">Colaborador</option>
                  <option value="administrador">Administrador</option>
                </select>
                {mensajeCampo(errorApi, 'rol') && <small className="field-error">{mensajeCampo(errorApi, 'rol')}</small>}
              </label>
            </div>
            <div className="form-actions">
              <button className="secondary-button" onClick={() => setEditorVisible(false)} type="button">Cancelar</button>
              <button className="primary-button" disabled={guardando} type="submit">{guardando ? 'Guardando…' : 'Guardar usuario'}</button>
            </div>
          </form>
        )}

        {cargando ? <p className="empty-state" role="status">Cargando usuarios…</p> : usuarios.length === 0 ? (
          <p className="empty-state">No hay usuarios registrados.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead>
              <tbody>
                {usuarios.map((usuario) => (
                  <tr key={usuario.id}>
                    <td><strong>{usuario.nombre}</strong></td>
                    <td><span className={`status-pill ${usuario.rol}`}>{usuario.rol === 'administrador' ? 'Administrador' : 'Colaborador'}</span></td>
                    <td><span className={`status-pill ${usuario.activo ? 'activo' : 'inactivo'}`}>{usuario.activo ? 'Activo' : 'Inactivo'}</span></td>
                    <td className="row-actions">
                      <button className="text-button" onClick={() => editarUsuario(usuario)} type="button">Editar rol</button>
                      {usuario.activo && <button className="text-button danger" onClick={() => desactivar(usuario)} type="button">Desactivar</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  )
}
