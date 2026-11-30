import { useCallback, useState } from 'react'
import { Plus } from 'lucide-react'
import { ApiStatus, PageIntro, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { coincideBusqueda } from '../inventario/filtros.js'
import ViewShell from './ViewShell.jsx'
import './UsersView.css'

export default function UsersView({ api, onRegister, ...shellProps }) {
  const [busqueda, setBusqueda] = useState('')
  const [rolId, setRolId] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState(null)
  const load = useCallback(async (signal) => {
    const [usuarios, roles] = await Promise.all([api.usuarios.listar(signal), api.roles(signal)])
    return { usuarios, roles }
  }, [api])
  const result = useApiData(load)
  const { usuarios = [], roles = [] } = result.data ?? {}
  const roleNames = new Map(roles.map(({ id, nombre }) => [id, nombre]))
  const visibles = usuarios.filter((item) => (!rolId || String(item.rol_id) === rolId)
    && coincideBusqueda(busqueda, item.nombre, item.id_colaborador, item.correo_institucional))
  const selected = usuarios.find(({ id }) => id === selectedId)

  async function save(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setPending(true)
    setMessage(null)
    try {
      await api.usuarios.actualizar(selected.id, {
        nombre: fields.get('nombre').trim(),
        correo_institucional: fields.get('correo_institucional').trim(),
        cargo: fields.get('cargo').trim(),
        telefono: fields.get('telefono').trim() || null,
        rol_id: Number(fields.get('rol_id')),
        activo: fields.has('activo'),
      })
      setMessage({ text: 'Perfil actualizado.' })
      result.reload()
    } catch (error) {
      setMessage({ text: error.message, error: true })
    } finally {
      setPending(false)
    }
  }

  return (
    <ViewShell {...shellProps} activeItem="Usuarios y permisos" title="Usuarios y permisos">
      <PageIntro eyebrow="ADMINISTRACIÓN" title="Usuarios y permisos"
        actions={<button className="main-button primary" type="button" disabled={pending} onClick={onRegister}><Plus size={15} />Nuevo usuario</button>} />
      <ApiStatus result={result} />
      {message && <p className={message.error ? 'session-error' : 'save-confirmation'} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
      {result.data && <div className="users-layout">
        <section className="main-surface user-directory">
          <div className="user-toolbar">
            <SearchField placeholder="Buscar por nombre, ID o correo" value={busqueda} onChange={setBusqueda} />
            <select className="main-filter-button" aria-label="Filtrar por rol" value={rolId} onChange={(event) => setRolId(event.target.value)}>
              <option value="">Todos los roles</option>
              {roles.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
            </select>
          </div>
          <SectionTitle title="Equipo de trabajo" detail={`${visibles.length} de ${usuarios.length} usuarios`} />
          <div className="user-list">
            {visibles.map((item) => (
              <button key={item.id} type="button" disabled={pending} className={`user-list-item ${item.id === selectedId ? 'selected' : ''}`}
                onClick={() => { setSelectedId(item.id); setMessage(null) }}>
                <span className="user-list-copy"><strong>{item.nombre}</strong><small>{item.id_colaborador} · {roleNames.get(item.rol_id) ?? 'Sin rol'}</small><small>{item.correo_institucional}</small></span>
                <span className={`user-status ${item.activo ? 'on' : 'off'}`}>{item.activo ? 'Activo' : 'Inactivo'}</span>
              </button>
            ))}
          </div>
          {!visibles.length && <p className="main-table-footer">No se encontraron usuarios.</p>}
        </section>
        {selected && <section className="main-surface user-profile">
          <SectionTitle title={selected.nombre} detail={selected.id_colaborador} />
          <form className="category-form" key={selected.id} onSubmit={save}>
            <fieldset disabled={pending}>
              <label className="main-form-field">Nombre<input name="nombre" defaultValue={selected.nombre} required maxLength={255} /></label>
              <label className="main-form-field">Correo institucional<input name="correo_institucional" type="email" defaultValue={selected.correo_institucional} required maxLength={254} /></label>
              <label className="main-form-field">Cargo<input name="cargo" defaultValue={selected.cargo} required maxLength={255} /></label>
              <label className="main-form-field">Teléfono<input name="telefono" type="tel" defaultValue={selected.telefono ?? ''} maxLength={32} /></label>
              <label className="main-form-field">Rol<select name="rol_id" defaultValue={selected.rol_id ?? ''} required>
                <option value="" disabled>Seleccionar rol</option>
                {roles.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
              </select></label>
              <label><input name="activo" type="checkbox" defaultChecked={selected.activo} /> Cuenta activa</label>
              <div className="profile-actions"><button className="main-button primary" type="submit">Guardar perfil</button></div>
            </fieldset>
          </form>
        </section>}
      </div>}
    </ViewShell>
  )
}
