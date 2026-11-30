import { useState } from 'react'
import { Plus, Users } from 'lucide-react'
import { ApiStatus, Metric, PageIntro, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { coincideBusqueda } from '../inventario/filtros.js'
import ViewShell from './ViewShell.jsx'
import './PurchaseOrdersView.css'

export default function PurchaseOrdersView({ api, ...shellProps }) {
  const result = useApiData(api.proveedores.listar)
  const [busqueda, setBusqueda] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [editing, setEditing] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState(null)
  const proveedores = result.data ?? []
  const visibles = proveedores.filter((item) => coincideBusqueda(busqueda, item.nombre, item.rfc, item.mail, item.telefono))
  const selected = proveedores.find(({ id }) => id === selectedId)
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
      <PageIntro eyebrow="ABASTECIMIENTO" title="Directorio de proveedores"
        actions={<button className="main-button primary" type="button" disabled={pending} onClick={() => select(null, true)}><Plus size={15} />Agregar proveedor</button>} />
      <ApiStatus result={result} />
      {message && <p className={message.error ? 'session-error' : 'save-confirmation'} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
      {result.data && <>
        <section className="main-metrics-grid provider-metrics">
          <Metric icon={Users} label="PROVEEDORES ACTIVOS" value={proveedores.filter(({ activo }) => activo).length} detail={`${proveedores.length} registrados`} tone="green" />
        </section>
        <section className="main-surface provider-directory">
          <div className="provider-toolbar"><SearchField placeholder="Buscar por nombre, RFC, correo o teléfono" value={busqueda} onChange={setBusqueda} /></div>
          <SectionTitle title="Proveedores" detail={`${visibles.length} resultados`} />
          <div className="main-table-wrap">
            <table className="main-table provider-table">
              <thead><tr><th>Proveedor</th><th>RFC</th><th>Contacto</th><th>Estado</th></tr></thead>
              <tbody>{visibles.map((item) => (
                <tr key={item.id} className={item.id === selectedId ? 'selected-row' : ''}>
                  <td><button className="main-link-button" type="button" disabled={pending} onClick={() => select(item.id)}>{item.nombre}</button></td>
                  <td><code>{item.rfc}</code></td><td>{item.mail || '—'}<small>{item.telefono}</small></td><td>{item.activo ? 'Activo' : 'Inactivo'}</td>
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
        <article className="provider-detail-card supplier-feature">
          <SectionTitle title={selected.nombre} detail={selected.rfc}
            action={<button className="main-button subtle" type="button" onClick={() => select(selected.id, true)}>Editar proveedor</button>} />
          <p>{selected.direccion || 'Sin dirección registrada.'}</p>
          <p>{[selected.telefono, selected.mail].filter(Boolean).join(' · ') || 'Sin datos de contacto.'}</p>
        </article>
      )}
    </ViewShell>
  )
}
