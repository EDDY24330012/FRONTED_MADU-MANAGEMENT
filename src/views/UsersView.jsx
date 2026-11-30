import { useCallback, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Filter, Plus, SlidersHorizontal } from 'lucide-react'
import ViewShell from './ViewShell.jsx'
import { ApiStatus, PageIntro, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { coincideBusqueda } from '../inventario/filtros.js'
import './UsersView.css'

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()
}

function UsersPermissionsMain({ api, onRegister, onNavigate }) {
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
  const selected = usuarios.find(({ id }) => id === selectedId) ?? visibles[0]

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

  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(visibles.length / 8))
  const currentPage = Math.min(page, pages)
  const users = visibles.slice((currentPage - 1) * 8, currentPage * 8)
  const activeUser = selected

  return (
    <>
      <PageIntro eyebrow="ADMINISTRACIÓN" title="Usuarios y permisos" description="Gestiona los perfiles, roles y accesos del equipo." actions={<button className="main-button primary" type="button" disabled={pending} onClick={onRegister}><Plus size={15} />Nuevo usuario</button>} />
      <ApiStatus result={result} />
      {message && <p className={message.error ? 'session-error' : 'save-confirmation'} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
      <div className="main-tabs" role="tablist" aria-label="Sección de administración"><button className="active" type="button" role="tab" aria-selected="true">Usuarios <span>{usuarios.length}</span></button><button type="button" role="tab" aria-selected="false" onClick={() => onNavigate('Configuración')}>Catálogos secundarios <span>Categorías</span></button></div>
      <div className="users-layout">
        <section className="main-surface user-directory"><div className="user-toolbar"><SearchField placeholder="Buscar usuario por ID o nombre" value={busqueda} onChange={(value) => { setBusqueda(value); setPage(1) }} /><select className="main-filter-button" aria-label="Filtrar por rol" value={rolId} onChange={(event) => { setRolId(event.target.value); setPage(1) }}><option value="">Todos los roles</option>{roles.map((item) => <option value={item.id} key={item.id}>{item.nombre}</option>)}</select><button className="icon-action" type="button" aria-label="Filtrar usuarios" disabled><Filter size={16} /></button></div><SectionTitle title="Equipo de trabajo" detail={`${usuarios.length} usuarios registrados`} /><div className="user-list" role="list">{users.map((user) => <button className={`user-list-item ${activeUser?.id === user.id ? 'selected' : ''}`} key={user.id} disabled={pending} onClick={() => { setSelectedId(user.id); setMessage(null) }} type="button"><span className="user-avatar">{initials(user.nombre)}</span><span className="user-list-copy"><strong>{user.nombre}</strong><small>{user.id_colaborador} · {roleNames.get(user.rol_id) ?? 'Sin rol'}</small><small>{user.correo_institucional}</small></span><span className={`user-status ${user.activo ? 'on' : 'off'}`}>{user.activo ? 'ACTIVO' : 'INACTIVO'}</span></button>)}</div><div className="main-table-footer">{users.length ? `Mostrando ${users.length} de ${visibles.length} usuarios` : 'No se encontraron usuarios.'} <span><button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} aria-label="Página anterior"><ChevronLeft size={15} /></button><b>{currentPage} / {pages}</b><button type="button" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)} aria-label="Página siguiente"><ChevronRight size={15} /></button></span></div></section>
        <section className="main-surface user-profile">
          <div className="profile-card-head">
            <div><span className="main-eyebrow">PERFIL SELECCIONADO</span><h2>{activeUser?.nombre ?? 'Selecciona un usuario'}</h2><p>{activeUser && (roleNames.get(activeUser.rol_id) ?? 'Sin rol')}</p></div>
            {activeUser && <span className="user-avatar large">{initials(activeUser.nombre)}</span>}
          </div>
          {activeUser && <form className="category-form" key={activeUser.id} onSubmit={save}>
            <fieldset disabled={pending}>
              <div className="profile-contact-block">
                <h3>Datos de contacto y sesión</h3>
                <label className="main-form-field"><span>Nombre</span><input name="nombre" defaultValue={activeUser.nombre} required maxLength={255} /></label>
                <label className="main-form-field"><span>Correo institucional</span><input name="correo_institucional" type="email" defaultValue={activeUser.correo_institucional} required maxLength={254} /></label>
                <label className="main-form-field"><span>Teléfono celular directo</span><input name="telefono" type="tel" defaultValue={activeUser.telefono} maxLength={32} /></label>
                <label className="main-form-field"><span>Cargo</span><input name="cargo" defaultValue={activeUser.cargo} required maxLength={255} /></label>
              </div>
              <div className="role-matrix-heading">
                <div><h3>Matriz de rol y permisos</h3><p>Determina qué rol tiene este perfil.</p></div>
                <button className="icon-action" type="button" aria-label="Editar matriz" disabled><SlidersHorizontal size={16} /></button>
              </div>
              <div className="role-options" role="group" aria-label="Roles">
                {roles.map((role) => (
                  <label className="role-option" key={role.id}>
                    <input type="radio" name="rol_id" value={role.id} defaultChecked={role.id === activeUser.rol_id} required />
                    <span><strong>{role.nombre}</strong></span><Check className="role-selected-icon" size={15} />
                  </label>
                ))}
              </div>
              <label><input name="activo" type="checkbox" defaultChecked={activeUser.activo} /> Cuenta activa</label>
              <div className="profile-actions">
                <button className="main-button danger-outline" type="button" disabled={!activeUser.activo} onClick={(event) => { event.currentTarget.form.elements.activo.checked = false }}>Desactivar cuenta</button>
                <button className="main-button subtle" type="button" disabled>Restablecer contraseña</button>
                <button className="main-button primary" type="submit"><Check size={15} />Guardar cambios de perfil</button>
              </div>
            </fieldset>
          </form>}
        </section>
      </div>
    </>
  )
}

export default function UsersView({ api, onRegister, ...shellProps }) {
  return <ViewShell activeItem="Usuarios y permisos" title="Usuarios y Permisos" {...shellProps}><UsersPermissionsMain api={api} onRegister={onRegister} onNavigate={shellProps.onNavigate} /></ViewShell>
}
