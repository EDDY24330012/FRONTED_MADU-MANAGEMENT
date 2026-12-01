import { useEffect, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { mensajeCampo, reportarError } from './inventario/errores.js'

export default function UserManagement({ api, onUnauthorized, onNavigate }) {
  const [usuarios, setUsuarios] = useState([])
  const [roles, setRoles] = useState([])
  const [cargando, setCargando] = useState(true)
  const [editando, setEditando] = useState(null)
  const [rolId, setRolId] = useState('')
  const [error, setError] = useState('')
  const [errorApi, setErrorApi] = useState(null)
  const [guardando, setGuardando] = useState(false)

  async function cargar(signal) {
    try {
      const [listaUsuarios, listaRoles] = await Promise.all([
        api.usuarios.listar(signal),
        api.roles.listar(signal),
      ])
      setUsuarios(listaUsuarios)
      setRoles(listaRoles)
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
        const [listaUsuarios, listaRoles] = await Promise.all([
          api.usuarios.listar(controlador.signal),
          api.roles.listar(controlador.signal),
        ])
        if (!activo) return
        setUsuarios(listaUsuarios)
        setRoles(listaRoles)
      } catch (requestError) {
        if (activo && requestError?.name !== 'AbortError') reportarError(requestError, onUnauthorized, setError)
      } finally {
        if (activo) setCargando(false)
      }
    }

    void cargarInicial()
    return () => {
      activo = false
      controlador.abort()
    }
  }, [api, onUnauthorized])

  function editarUsuario(usuario) {
    setEditando(usuario)
    setRolId(String(usuario.rol_id))
    setError('')
    setErrorApi(null)
  }

  async function guardar(event) {
    event.preventDefault()
    if (!editando) return

    setError('')
    setErrorApi(null)
    setGuardando(true)
    try {
      await api.usuarios.actualizar(editando.id, {
        nombre: editando.nombre,
        rol_id: Number(rolId),
      })
      setEditando(null)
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
          <p>Consulta perfiles persistidos y administra accesos desde Laravel.</p>
        </div>
        <button className="primary-button compact" onClick={() => onNavigate('Nuevo usuario')} type="button">
          <Plus size={16} />Alta de usuario
        </button>
      </header>

      {error && <p className="feedback-message error" role="alert">{error}</p>}

      <section className="management-card">
        {editando && (
          <form className="catalog-editor" onSubmit={guardar}>
            <div className="card-title-row">
              <div><h2>Editar rol · {editando.nombre}</h2><p>El cambio de rol se valida y persiste en Laravel.</p></div>
              <button aria-label="Cerrar formulario" className="icon-action" onClick={() => setEditando(null)} type="button">
                <X size={17} />
              </button>
            </div>
            <label className="form-field">
              <span>Rol</span>
              <select onChange={(event) => setRolId(event.target.value)} required value={rolId}>
                {roles.map((rol) => <option key={rol.id} value={rol.id}>{rol.nombre}</option>)}
              </select>
              {mensajeCampo(errorApi, 'rol_id') && <small className="field-error">{mensajeCampo(errorApi, 'rol_id')}</small>}
            </label>
            <div className="form-actions">
              <button className="secondary-button" onClick={() => setEditando(null)} type="button">Cancelar</button>
              <button className="primary-button" disabled={guardando} type="submit">{guardando ? 'Guardando…' : 'Guardar rol'}</button>
            </div>
          </form>
        )}

        {cargando ? <p className="empty-state" role="status">Cargando usuarios…</p> : usuarios.length === 0 ? (
          <p className="empty-state">No hay usuarios registrados.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Usuario</th><th>Número</th><th>Correo institucional</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead>
              <tbody>
                {usuarios.map((usuario) => {
                  const rol = roles.find((item) => Number(item.id) === Number(usuario.rol_id))
                  return (
                    <tr key={usuario.id}>
                      <td><strong>{usuario.nombre}</strong><small>{usuario.cargo || '—'}</small></td>
                      <td>{usuario.id_colaborador || '—'}</td>
                      <td>{usuario.correo_institucional || '—'}</td>
                      <td><span className={`status-pill ${rol?.nombre || ''}`}>{rol?.nombre || `Rol ${usuario.rol_id}`}</span></td>
                      <td><span className={`status-pill ${usuario.activo ? 'activo' : 'inactivo'}`}>{usuario.activo ? 'Activo' : 'Inactivo'}</span></td>
                      <td className="row-actions">
                        <button className="text-button" onClick={() => editarUsuario(usuario)} type="button">Editar rol</button>
                        {usuario.activo && <button className="text-button danger" onClick={() => desactivar(usuario)} type="button">Desactivar</button>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  )
}
