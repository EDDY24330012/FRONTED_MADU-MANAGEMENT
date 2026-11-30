import { useState } from 'react'
import { Activity, Boxes, ChevronDown, ChevronLeft, ChevronRight, Download, Filter, Mail, MoreHorizontal, Plus, SlidersHorizontal, Truck, Users } from 'lucide-react'
import ViewShell from './ViewShell.jsx'
import { ApiStatus, Metric, PageIntro, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { coincideBusqueda } from '../inventario/filtros.js'
import './PurchaseOrdersView.css'

function ProvidersMain({ api }) {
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

  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(visibles.length / 5))
  const currentPage = Math.min(page, pages)
  const suppliers = visibles.slice((currentPage - 1) * 5, currentPage * 5)

  return (
    <>
      <PageIntro eyebrow="ABASTECIMIENTO" title="Directorio Maestro de Proveedores" description="Relación comercial, condiciones de suministro y desempeño de entrega." actions={<button className="main-button primary" type="button" disabled={pending} onClick={() => select(null, true)}><Plus size={15} />Agregar proveedor</button>} />
      <ApiStatus result={result} />
      {message && <p className={message.error ? 'session-error' : 'save-confirmation'} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
      <section className="main-metrics-grid provider-metrics" aria-label="Resumen de proveedores">
        <Metric icon={Users} label="PROVEEDORES ACTIVOS" value={result.data ? proveedores.filter(({ activo }) => activo).length : '—'} detail={`${proveedores.length} registrados`} tone="green" />
        <Metric icon={Boxes} label="SKUS SUMINISTRADOS" value="—" detail="Vinculación no disponible" />
        <Metric icon={Activity} label="CUMPLIMIENTO ON-TIME" value="—" detail="Indicador no disponible" tone="blue" />
      </section>
      <section className="main-surface provider-directory">
        <div className="provider-toolbar"><SearchField placeholder="Buscar por nombre, razón social, RFC o contacto..." value={busqueda} onChange={(value) => { setBusqueda(value); setPage(1) }} /><button className="main-filter-button" type="button" disabled><Filter size={15} />Categoría <ChevronDown size={14} /></button><select className="main-filter-button" aria-label="Estatus" value={estado} onChange={(event) => { setEstado(event.target.value); setPage(1) }}><option value="">Todos los estatus</option><option value="activo">Activos</option><option value="inactivo">Inactivos</option></select><button className="main-filter-button" type="button" disabled>Lead time <ChevronDown size={14} /></button><button className="icon-action" type="button" aria-label="Más filtros" disabled><SlidersHorizontal size={17} /></button></div>
        <div className="main-section-title directory-title"><div><h2>Proveedores</h2><p>{suppliers.length} proveedores mostrados · selecciona una fila para ver su ficha</p></div><button className="main-button subtle" type="button" disabled><Download size={15} />Exportar</button></div>
        <div className="main-table-wrap"><table className="main-table provider-table"><thead><tr><th>Proveedor / razón social</th><th>Marcas &amp; categoría</th><th>Condición &amp; lead time</th><th>SKUs</th><th>Estatus</th><th><span className="sr-only">Acciones</span></th></tr></thead><tbody>{suppliers.map((supplier) => <tr key={supplier.id} className={selected?.id === supplier.id ? 'selected-row' : ''} aria-selected={selected?.id === supplier.id} onClick={() => { if (!pending) select(supplier.id) }} onKeyDown={(event) => { if (!pending && event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); select(supplier.id) } }} tabIndex={0}><td><strong>{supplier.nombre}</strong><small>{supplier.rfc} · {supplier.mail || '—'} · {supplier.telefono || '—'}</small></td><td>—</td><td>—</td><td>—</td><td><span className={`state-pill ${supplier.activo ? 'healthy' : 'muted'}`}>{supplier.activo ? 'Activo' : 'Inactivo'}</span></td><td><button type="button" className="icon-action row-action" disabled={pending} aria-label={`Abrir ${supplier.nombre}`}><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table></div>
        <div className="main-table-footer">
          {result.data && !visibles.length ? 'No se encontraron proveedores.' : `Mostrando ${suppliers.length} de ${visibles.length} proveedores`}
          <span><button type="button" aria-label="Página anterior" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={15} /></button>
          <b>{currentPage} / {pages}</b>
          <button type="button" aria-label="Página siguiente" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}><ChevronRight size={15} /></button></span>
        </div>
      </section>
      <section className="provider-details-grid">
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
        ) : selected ? (
        <article className="provider-detail-card supplier-feature">
          <div className="supplier-feature-top"><div><span className="main-eyebrow">FICHA TÉCNICA DE PROVEEDURÍA</span><h2>{selected.nombre}</h2><p>RFC: {selected.rfc}</p></div><button className="icon-action" type="button" aria-label="Editar proveedor" onClick={() => select(selected.id, true)}><MoreHorizontal size={18} /></button></div>
          <div className="supplier-contact"><span className="supplier-monogram">{selected.nombre.slice(0, 2).toUpperCase()}</span><div><strong>{selected.telefono || 'Sin teléfono registrado'}</strong><small>{selected.mail}</small></div>{selected.mail && <a className="icon-action" href={`mailto:${selected.mail}`} aria-label="Enviar correo"><Mail size={16} /></a>}</div>
          <SectionTitle title="Matriz de SKUs vinculados" detail="Vinculación no disponible en la API." />
          <div className="main-table-wrap"><table className="main-table compact-table"><thead><tr><th>SKU / producto</th><th>Empaque</th><th>Costo</th><th>Venta may.</th><th>Stock</th></tr></thead><tbody><tr><td colSpan={5}>Sin datos de vinculación.</td></tr></tbody></table></div>
        </article>
        ) : <article className="provider-detail-card supplier-feature"><SectionTitle title="Ficha técnica de proveeduría" detail="Selecciona un proveedor." /></article>}
        <aside className="provider-side-stack"><article className="provider-detail-card performance-card"><span className="main-eyebrow">DESEMPEÑO · ÚLTIMOS 90 DÍAS</span><h3>Eficiencia de embarques</h3><p>Indicador no disponible.</p><div className="performance-score"><strong>—</strong><span><i style={{ width: 0 }} /></span></div></article><article className="provider-detail-card supply-route-card"><span className="main-eyebrow">RUTA DE SUMINISTRO DIRECTA</span><h3><Truck size={17} />Dirección del proveedor</h3><strong>{selected?.direccion || 'Sin dirección registrada.'}</strong></article></aside>
      </section>
    </>
  )
}

export default function PurchaseOrdersView({ api, ...shellProps }) {
  return <ViewShell activeItem="Órdenes de compra/Proveedores" title="Órdenes de Compra" {...shellProps}><ProvidersMain api={api} /></ViewShell>
}
