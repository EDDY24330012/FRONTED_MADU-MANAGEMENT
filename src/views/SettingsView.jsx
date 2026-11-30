import { useCallback, useState } from 'react'
import { Boxes, Check, ChevronRight, Plus } from 'lucide-react'
import { ApiStatus, PageIntro, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { coincideBusqueda } from '../inventario/filtros.js'
import ViewShell from './ViewShell.jsx'
import './SettingsView.css'

export default function SettingsView({ api, ...shellProps }) {
  const [busqueda, setBusqueda] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [estado, setEstado] = useState('')
  const [tab, setTab] = useState('general')
  const [creating, setCreating] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState(null)
  const load = useCallback(async (signal) => {
    const [categorias, productos] = await Promise.all([api.categorias.listar(signal), api.productos.listar(signal)])
    return { categorias, productos }
  }, [api])
  const result = useApiData(load)
  const { categorias = [], productos = [] } = result.data ?? {}
  const visibles = categorias.filter((item) => (!estado || item.activo === (estado === 'activa')) && coincideBusqueda(busqueda, item.id, item.nombre))
  const selected = categorias.find(({ id }) => id === selectedId) ?? (!creating && selectedId === null ? visibles[0] : undefined)
  const totals = new Map()
  for (const item of productos) {
    totals.set(item.categoria_id, (totals.get(item.categoria_id) ?? 0) + 1)
  }

  function select(id) {
    setTab('general')
    setSelectedId(id)
    setCreating(id === null)
    setMessage(null)
  }

  async function save(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const data = {
      nombre: fields.get('nombre').trim(),
      descripcion: fields.get('descripcion').trim() || null,
      activo: fields.has('activo'),
    }

    setPending(true)
    setMessage(null)
    try {
      const item = creating ? await api.categorias.crear(data) : await api.categorias.actualizar(selected.id, data)
      setSelectedId(item.id)
      setCreating(false)
      setMessage({ text: 'Categoría guardada.' })
      result.reload()
    } catch (error) {
      setMessage({ text: error.message, error: true })
    } finally {
      setPending(false)
    }
  }

  return (
    <ViewShell {...shellProps} activeItem="Configuración" title="Configuración">
      <PageIntro eyebrow="ADMINISTRACIÓN · CATÁLOGO" title="Gestión de Categorías" description="Organiza las familias de productos del catálogo mayorista."
        actions={<button className="main-button primary" type="button" disabled={pending} onClick={() => select(null)}><Plus size={15} />Nueva categoría</button>} />
      <ApiStatus result={result} />
      {message && <p className={message.error ? 'session-error' : 'save-confirmation'} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
      <div className="categories-layout">
        {result.data && <section className="main-surface category-directory">
          <div className="category-toolbar"><SearchField placeholder="Buscar categoría por ID o nombre" value={busqueda} onChange={setBusqueda} />
            <select className="main-filter-button" aria-label="Estado de categoría" value={estado} onChange={(event) => setEstado(event.target.value)}>
              <option value="">Todas las categorías</option><option value="activa">Activas</option><option value="inactiva">Inactivas</option>
            </select>
          </div>
          <div className="directory-stat">
            <div><span>CATEGORÍAS</span><strong>{categorias.length}</strong></div>
            <div><span>ACTIVAS</span><strong>{categorias.filter(({ activo }) => activo).length}</strong></div>
          </div>
          <div className="category-list">
            {visibles.map((item) => (
              <button key={item.id} type="button" disabled={pending} className={`category-list-item ${item.id === selected?.id ? 'selected' : ''}`} onClick={() => select(item.id)}>
                <span className={`category-mark ${item.activo ? '' : 'inactive'}`}><Boxes size={17} /></span>
                <span className="category-copy"><strong>{item.nombre}</strong><small>{item.activo ? 'Activa' : 'Inactiva'} · {totals.get(item.id) ?? 0} productos</small></span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
          {!visibles.length && <p className="main-table-footer">No se encontraron categorías.</p>}
        </section>}
        {(creating || selected) && <section className="main-surface category-editor">
          {creating ? <SectionTitle title="Nueva categoría" /> : <>
            <div className="category-summary">
              <div><span className="main-eyebrow">CATEGORÍA PRIMARIA · {selected.id}</span><h2>{selected.nombre}</h2><p>{selected.descripcion}</p></div>
              <span className="category-status"><i />{selected.activo ? 'Activa' : 'Baja lógica'}</span>
            </div>
            <div className="category-stats">
              <div><span>SKUs VINCULADOS</span><strong>{totals.get(selected.id) ?? 0}</strong></div>
              <div><span>CLAVE DE CATÁLOGO</span><strong>{selected.id}</strong></div>
            </div>
            <div className="editor-tabs">
              <button className={tab === 'general' ? 'active' : ''} aria-pressed={tab === 'general'} type="button" onClick={() => setTab('general')}>Información general</button>
              <button className={tab === 'productos' ? 'active' : ''} aria-pressed={tab === 'productos'} type="button" onClick={() => setTab('productos')}>SKUs asignados ({totals.get(selected.id) ?? 0})</button>
            </div>
            {tab === 'productos' && <div className="subcategory-list">
              {productos.filter((item) => item.categoria_id === selected.id).map((item) => <div key={item.id}><span>{item.nombre}</span><small>{item.coding}</small></div>)}
              {!totals.get(selected.id) && <p>No hay SKUs asignados.</p>}
            </div>}
          </>}
          <form className="category-form" key={selected?.id ?? 'nueva'} hidden={!creating && tab !== 'general'} onSubmit={save}>
            <fieldset disabled={pending}>
              <label className="main-form-field">Nombre<input name="nombre" defaultValue={selected?.nombre} required maxLength={255} /></label>
              <label className="main-form-field">Descripción<textarea name="descripcion" rows={3} defaultValue={selected?.descripcion} /></label>
              <label><input name="activo" type="checkbox" defaultChecked={selected?.activo ?? true} /> Activa</label>
              <div className="category-form-footer"><button className="main-button primary" type="submit"><Check size={15} />Guardar cambios</button></div>
            </fieldset>
          </form>
        </section>}
      </div>
    </ViewShell>
  )
}
