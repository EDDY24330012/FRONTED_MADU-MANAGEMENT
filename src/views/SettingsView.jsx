import { useCallback, useState } from 'react'
import { Boxes, Check, ChevronRight, Plus } from 'lucide-react'
import ViewShell from './ViewShell.jsx'
import { ApiStatus, PageIntro, SearchField } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { coincideBusqueda } from '../inventario/filtros.js'
import './SettingsView.css'

function CategoriesMain({ api, onNavigate }) {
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

  const activeCategory = selected
  const productosAsignados = activeCategory ? productos.filter((item) => item.categoria_id === activeCategory.id) : []
  const [deactivating, setDeactivating] = useState(false)

  async function desactivar() {
    setPending(true)
    setMessage(null)
    try {
      await api.categorias.desactivar(activeCategory.id)
      setMessage({ text: 'Categoría desactivada.' })
      result.reload()
    } catch (error) {
      setMessage({ text: error.message, error: true })
    } finally {
      setPending(false)
      setDeactivating(false)
    }
  }

  return (
    <>
      <PageIntro eyebrow="ADMINISTRACIÓN · CATÁLOGO" title="Gestión de Categorías" description="Organiza las familias de productos y las reglas de manejo del catálogo mayorista." actions={<button className="main-button primary" type="button" disabled={pending} onClick={() => { select(null); setDeactivating(false) }}><Plus size={15} />Nueva categoría</button>} />
      <ApiStatus result={result} />
      {message && <p className={message.error ? 'session-error' : 'save-confirmation'} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
      <div className="categories-layout">
        <section className="main-surface category-directory"><div className="category-toolbar"><SearchField placeholder="Buscar categoría por ID o nombre" value={busqueda} onChange={setBusqueda} /><select className="main-filter-button" aria-label="Estado de categoría" value={estado} onChange={(event) => setEstado(event.target.value)}><option value="">Todas las categorías</option><option value="activa">Activas</option><option value="inactiva">Inactivas</option></select></div><div className="directory-stat"><div><span>DIRECTORIO DE CATEGORÍAS</span><strong>{categorias.length} <small>totales</small></strong></div><div><span>ACTIVAS</span><strong>{categorias.filter(({ activo }) => activo).length}</strong></div></div><div className="category-list" role="list">{visibles.map((category) => <button type="button" key={category.id} className={`category-list-item ${activeCategory?.id === category.id ? 'selected' : ''}`} disabled={pending} onClick={() => { select(category.id); setDeactivating(false) }}><span className={`category-mark ${category.activo ? '' : 'inactive'}`}><Boxes size={17} /></span><span className="category-copy"><strong>{category.nombre}</strong><small><code>{category.id}</code><span className={`state-pill ${category.activo ? 'healthy' : 'muted'}`}>{category.activo ? 'Activo' : 'Baja lógica'}</span></small><small>{totals.get(category.id) ?? 0} SKUs asociados</small></span><ChevronRight size={16} /></button>)}</div><div className="main-table-footer">{visibles.length ? `Mostrando ${visibles.length} de ${categorias.length} categorías` : 'No se encontraron categorías.'} <span>1 / 1</span></div></section>
        <section className="main-surface category-editor">
          <div className="category-summary">
            <div><span className="main-eyebrow">CATEGORÍA PRIMARIA{activeCategory && ` · ${activeCategory.id}`}</span><h2>{creating ? 'Nueva categoría' : activeCategory?.nombre ?? 'Selecciona una categoría'}</h2><p>{activeCategory?.descripcion}</p></div>
            {activeCategory && <span className="category-status"><i />{activeCategory.activo ? 'Activa' : 'Baja lógica'}</span>}
          </div>
          {activeCategory && <>
            <div className="category-stats"><div><span>SKUs VINCULADOS</span><strong>{productosAsignados.length}</strong></div><div><span>SUBCATEGORÍAS</span><strong>—</strong></div><div><span>CLAVE DE CATÁLOGO</span><strong>{activeCategory.id}</strong></div></div>
            <div className="editor-tabs" aria-label="Detalles de categoría">
              <button className={tab === 'general' ? 'active' : ''} type="button" aria-pressed={tab === 'general'} onClick={() => setTab('general')}>Información general</button>
              <button className={tab === 'subcategorias' ? 'active' : ''} type="button" aria-pressed={tab === 'subcategorias'} onClick={() => setTab('subcategorias')}>Subcategorías y familias</button>
              <button className={tab === 'productos' ? 'active' : ''} type="button" aria-pressed={tab === 'productos'} onClick={() => setTab('productos')}>SKUs asignados ({productosAsignados.length})</button>
            </div>
          </>}
          {(creating || activeCategory) && <form className="category-form" key={activeCategory?.id ?? 'nueva'} hidden={!creating && tab !== 'general'} onSubmit={save}>
            <fieldset disabled={pending}>
              <label className="main-form-field"><span>Nombre de la categoría <b>*</b><small>OBLIGATORIO</small></span><input name="nombre" defaultValue={activeCategory?.nombre} required maxLength={255} /><small>Visible en el catálogo mayorista.</small></label>
              <label className="main-form-field"><span>Descripción logística &amp; especificación de manejo</span><textarea name="descripcion" rows={3} defaultValue={activeCategory?.descripcion} /></label>
              <label><input name="activo" type="checkbox" defaultChecked={activeCategory?.activo ?? true} /> Activa</label>
              <div className="subcategory-heading"><div><strong>Subcategorías y familias vinculadas</strong><small>Datos no disponibles en la API.</small></div><button className="main-button subtle" type="button" disabled><Plus size={14} />Añadir subcategoría</button></div>
              <div className="subcategory-list"><div>Sin datos de subcategorías.</div></div>
              <div className="category-form-footer">
                <button className="main-button danger-outline" type="button" disabled={!activeCategory?.activo} onClick={() => setDeactivating(true)}>Desactivar categoría</button>
                <div><button className="main-button subtle" type="button" onClick={() => onNavigate('Catálogo de productos')}>Ver productos</button><button className="main-button primary" type="submit"><Check size={15} />Guardar cambios</button></div>
              </div>
              {deactivating && activeCategory?.activo && <div><p>¿Desactivar esta categoría?</p><button type="button" onClick={() => setDeactivating(false)}>Cancelar</button> <button type="button" onClick={desactivar}>Confirmar baja</button></div>}
            </fieldset>
          </form>}
          {activeCategory && tab === 'productos' && <div className="subcategory-list">
            {productosAsignados.map((item) => <div key={item.id}><span>{item.nombre}</span><small>{item.coding}</small></div>)}
            {!productosAsignados.length && <p>No hay SKUs asignados.</p>}
          </div>}
          {activeCategory && tab === 'subcategorias' && <div className="subcategory-list"><div>Sin datos de subcategorías.</div></div>}
        </section>
      </div>
    </>
  )
}

export default function SettingsView({ api, ...shellProps }) {
  return <ViewShell activeItem="Configuración" title="Configuración" {...shellProps}><CategoriesMain api={api} onNavigate={shellProps.onNavigate} /></ViewShell>
}
