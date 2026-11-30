import { useState } from 'react'
import { Activity, Boxes, Mail, Plus, Truck, Users } from 'lucide-react'
import { ApiStatus, Metric, PageIntro, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { coincideBusqueda } from '../inventario/filtros.js'
import ViewShell from './ViewShell.jsx'
import './PurchaseOrdersView.css'

export default function PurchaseOrdersView({ api, ...shellProps }) {
  const result = useApiData(api.proveedores.listar)
  const [busqueda, setBusqueda] = useState('')
  const [estado, setEstado] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [editing, setEditing] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState(null)
  const proveedores = result.data ?? []
  const visibles = proveedores.filter((item) => (!estado || item.activo === (estado === 'activo')) && coincideBusqueda(busqueda, item.nombre, item.rfc, item.mail, item.telefono))
  const selected = proveedores.find(({ id }) => id === selectedId) ?? (!editing && selectedId === null ? visibles[0] : undefined)
  const editorVisible = editing && (selectedId === null || selected)

  function select(id, edit = false) {
    setSelectedId(id)
    setEditing(edit)
    setMessage(null)
  }

  async function change(action, success, after) {
    setPending(true)
    setMessage(null)
    try {
      const response = await action()
      after(response)
      setMessage({ text: success })
      result.reload()
    } catch (error) {
      setMessage({ text: error.message, error: true })
    } finally {
      setPending(false)
    }
  }

  function save(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    const data = {
      nombre: fields.nombre.trim(),
      rfc: fields.rfc.trim().toUpperCase(),
      telefono: fields.telefono.trim() || null,
      mail: fields.mail.trim() || null,
      direccion: fields.direccion.trim() || null,
      activo: fields.activo === 'on',
    }
    return change(
      () => selected ? api.proveedores.actualizar(selected.id, data) : api.proveedores.crear(data),
      'Proveedor guardado.',
      (item) => select(item.id),
    )
  }

  return (
    <ViewShell {...shellProps} activeItem="Órdenes de compra/Proveedores" title="Proveedores">
      <PageIntro eyebrow="ABASTECIMIENTO" title="Directorio Maestro de Proveedores" description="Consulta el estado y los datos de contacto de tus proveedores."
        actions={<button className="main-button primary" type="button" disabled={pending} onClick={() => select(null, true)}><Plus size={15} />Agregar proveedor</button>} />
      <ApiStatus result={result} />
      {message && <p className={message.error ? 'session-error' : 'save-confirmation'} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
      {result.data && <>
        <section className="main-metrics-grid provider-metrics">
          <Metric icon={Users} label="PROVEEDORES ACTIVOS" value={proveedores.filter(({ activo }) => activo).length} detail="Disponibles para abastecimiento" tone="green" />
          <Metric icon={Boxes} label="PROVEEDORES REGISTRADOS" value={proveedores.length} detail="Directorio completo" />
          <Metric icon={Activity} label="PROVEEDORES INACTIVOS" value={proveedores.filter(({ activo }) => !activo).length} detail="Baja lógica" tone="blue" />
        </section>
        <section className="main-surface provider-directory">
          <div className="provider-toolbar"><SearchField placeholder="Buscar por nombre, RFC, correo o teléfono" value={busqueda} onChange={setBusqueda} />
            <select className="main-filter-button" aria-label="Estatus" value={estado} onChange={(event) => setEstado(event.target.value)}>
              <option value="">Todos los estatus</option><option value="activo">Activos</option><option value="inactivo">Inactivos</option>
            </select>
          </div>
          <SectionTitle title="Proveedores" detail={`${visibles.length} resultados`} />
          <div className="main-table-wrap">
            <table className="main-table provider-table">
              <thead><tr><th>Proveedor</th><th>RFC</th><th>Contacto</th><th>Estado</th></tr></thead>
              <tbody>{visibles.map((item) => (
                <tr key={item.id} className={item.id === selected?.id ? 'selected-row' : ''}>
                  <td><button className="main-link-button" type="button" disabled={pending} onClick={() => select(item.id)}>{item.nombre}</button><small>{item.direccion}</small></td>
                  <td><code>{item.rfc}</code></td><td>{item.mail || '—'}<small>{item.telefono}</small></td><td><span className={`state-pill ${item.activo ? 'healthy' : 'muted'}`}>{item.activo ? 'Activo' : 'Inactivo'}</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          {!visibles.length && <p className="main-table-footer">No se encontraron proveedores.</p>}
        </section>
      </>}
      {editorVisible ? (
        <section className="main-surface category-editor">
          <SectionTitle title={selected ? 'Editar proveedor' : 'Nuevo proveedor'} />
          <form className="category-form" key={selectedId ?? 'nuevo'} onSubmit={save}>
            <fieldset disabled={pending}>
              <label className="main-form-field">Nombre<input name="nombre" defaultValue={selected?.nombre} required maxLength={255} /></label>
              <label className="main-form-field">RFC<input name="rfc" defaultValue={selected?.rfc} required minLength={12} maxLength={13} /></label>
              <label className="main-form-field">Teléfono<input name="telefono" type="tel" defaultValue={selected?.telefono} maxLength={255} /></label>
              <label className="main-form-field">Correo<input name="mail" type="email" defaultValue={selected?.mail} maxLength={255} /></label>
              <label className="main-form-field">Dirección<input name="direccion" defaultValue={selected?.direccion} maxLength={255} /></label>
              <label><input name="activo" type="checkbox" defaultChecked={selected?.activo ?? true} /> Activo</label>
              <div className="category-form-footer">
                <button className="main-button subtle" type="button" onClick={() => select(selectedId)}>Cancelar</button>
                <button className="main-button primary" type="submit">Guardar proveedor</button>
              </div>
            </fieldset>
          </form>
        </section>
      ) : selected && (
        <section className="provider-details-grid">
          <article className="provider-detail-card supplier-feature">
            <div className="supplier-feature-top">
              <div><span className="main-eyebrow">FICHA TÉCNICA DE PROVEEDURÍA</span><h2>{selected.nombre}</h2><p>RFC: {selected.rfc}</p></div>
              <button className="main-button subtle" type="button" onClick={() => select(selected.id, true)}>Editar proveedor</button>
            </div>
            <div className="supplier-contact">
              <span className="supplier-monogram">{selected.nombre.slice(0, 2).toUpperCase()}</span>
              <div><strong>{selected.telefono || 'Sin teléfono registrado'}</strong><small>{selected.mail}</small></div>
              {selected.mail && <a className="icon-action" href={`mailto:${selected.mail}`} aria-label="Enviar correo"><Mail size={16} /></a>}
            </div>
            <SectionTitle title="Matriz de SKUs vinculados" detail="Datos de vinculación no disponibles en la API." />
          </article>
          <aside className="provider-side-stack">
            <article className="provider-detail-card performance-card"><span className="main-eyebrow">DESEMPEÑO</span><h3>Eficiencia de embarques</h3><p>Indicador aún no disponible.</p></article>
            <article className="provider-detail-card supply-route-card"><span className="main-eyebrow">SUMINISTRO</span><h3><Truck size={17} />Dirección del proveedor</h3><strong>{selected.direccion || 'Sin dirección registrada.'}</strong></article>
          </aside>
        </section>
      )}
    </ViewShell>
  )
}
