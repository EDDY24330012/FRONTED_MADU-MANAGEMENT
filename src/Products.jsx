import { useEffect, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { mensajeCampo, reportarError } from './inventario/errores.js'

const formularioVacio = {
  nombre: '',
  coding: '',
  descripcion: '',
  categoria: '',
  unidad: '',
  stock_min: '0',
}

function saldo(valor) {
  return Number(valor ?? 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function ProductManagement({ api, onUnauthorized, rol }) {
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [unidades, setUnidades] = useState([])
  const [presentaciones, setPresentaciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [errorApi, setErrorApi] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtroStock, setFiltroStock] = useState('todos')
  const [productoEditando, setProductoEditando] = useState(null)
  const [editorVisible, setEditorVisible] = useState(false)
  const [formulario, setFormulario] = useState(formularioVacio)
  const [presentacionId, setPresentacionId] = useState('')
  const [factor, setFactor] = useState('1')
  const esAdmin = rol === 'administrador'

  async function cargar(signal) {
    try {
      const [listaProductos, listaCategorias, listaUnidades, listaPresentaciones] = await Promise.all([
        api.productos.listar(signal),
        api.categorias.listar(signal),
        api.unidades.listar(signal),
        api.presentaciones.listar(signal),
      ])
      setProductos(listaProductos)
      setCategorias(listaCategorias.filter((item) => item.activo))
      setUnidades(listaUnidades.filter((item) => item.activo))
      setPresentaciones(listaPresentaciones.filter((item) => item.activo))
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
        const [listaProductos, listaCategorias, listaUnidades, listaPresentaciones] = await Promise.all([
          api.productos.listar(controlador.signal),
          api.categorias.listar(controlador.signal),
          api.unidades.listar(controlador.signal),
          api.presentaciones.listar(controlador.signal),
        ])
        if (!activo) return
        setProductos(listaProductos)
        setCategorias(listaCategorias.filter((item) => item.activo))
        setUnidades(listaUnidades.filter((item) => item.activo))
        setPresentaciones(listaPresentaciones.filter((item) => item.activo))
      } catch (requestError) {
        if (activo && requestError?.name !== 'AbortError') reportarError(requestError, onUnauthorized, setError)
      } finally {
        if (activo) setCargando(false)
      }
    }

    void cargarInicial()
    return () => controlador.abort()
  }, [api, onUnauthorized])

  function iniciarAlta() {
    setProductoEditando(null)
    setEditorVisible(true)
    setFormulario({
      ...formularioVacio,
      categoria: String(categorias[0]?.id ?? ''),
      unidad: String(unidades[0]?.id ?? ''),
    })
    setErrorApi(null)
    setError('')
  }

  function iniciarEdicion(producto) {
    setProductoEditando(producto)
    setEditorVisible(true)
    setFormulario({
      nombre: producto.nombre,
      coding: producto.coding,
      descripcion: producto.descripcion ?? '',
      categoria: String(producto.categoria_id),
      unidad: String(producto.unidad_id),
      stock_min: String(producto.stock_min ?? 0),
    })
    setPresentacionId('')
    setFactor('1')
    setErrorApi(null)
    setError('')
  }

  function cambiarCampo(event) {
    setFormulario((actual) => ({ ...actual, [event.target.name]: event.target.value }))
  }

  async function guardar(event) {
    event.preventDefault()
    setError('')
    setErrorApi(null)
    setGuardando(true)
    const datos = {
      nombre: formulario.nombre.trim(),
      coding: formulario.coding.trim(),
      descripcion: formulario.descripcion.trim() || null,
      categoria: Number(formulario.categoria),
      unidad: Number(formulario.unidad),
      stock_min: Number(formulario.stock_min),
      activo: productoEditando?.activo ?? true,
    }

    try {
      if (productoEditando) {
        await api.productos.actualizar(productoEditando.id, datos)
      } else {
        await api.productos.crear(datos)
      }
      setProductoEditando(null)
      setEditorVisible(false)
      await cargar()
    } catch (requestError) {
      setErrorApi(requestError)
      reportarError(requestError, onUnauthorized, setError)
    } finally {
      setGuardando(false)
    }
  }

  async function desactivar(producto) {
    if (!window.confirm(`¿Desactivar ${producto.nombre}? Se conserva su historial de movimientos.`)) return

    setError('')
    try {
      await api.productos.desactivar(producto.id)
      await cargar()
    } catch (requestError) {
      reportarError(requestError, onUnauthorized, setError)
    }
  }

  async function guardarPresentacion(event) {
    event.preventDefault()
    if (!productoEditando || !presentacionId) return

    setError('')
    try {
      await api.productos.guardarPresentacion(productoEditando.id, presentacionId, factor)
      const detalle = await api.productos.obtener(productoEditando.id)
      setProductoEditando(detalle)
      await cargar()
    } catch (requestError) {
      reportarError(requestError, onUnauthorized, setError)
    }
  }

  const productosFiltrados = productos.filter((producto) => {
    const coincide = `${producto.nombre} ${producto.coding}`.toLocaleLowerCase().includes(busqueda.toLocaleLowerCase())
    const bajoMinimo = producto.activo && Number(producto.saldo_actual) <= Number(producto.stock_min ?? 0)
    const coincideStock = filtroStock === 'todos'
      || (producto.activo && (filtroStock === 'bajo' ? bajoMinimo : !bajoMinimo))
    return coincide && coincideStock
  })

  return (
    <section className="management-page">
      <header className="management-heading">
        <div>
          <span className="management-eyebrow">CATÁLOGO</span>
          <h1>Productos</h1>
          <p>Existencias actuales y mínimos configurados desde la API.</p>
        </div>
        {esAdmin && <button className="primary-button compact" onClick={iniciarAlta} type="button"><Plus size={16} />Nuevo producto</button>}
      </header>

      {error && <p className="feedback-message error" role="alert">{error}</p>}

      {editorVisible && (
        <section className="management-card product-editor">
          <div className="card-title-row">
            <div><h2>{productoEditando ? `Editar ${productoEditando.nombre}` : 'Nuevo producto'}</h2><p>Los cambios se guardan en Laravel.</p></div>
            <button aria-label="Cerrar formulario" className="icon-action" onClick={() => { setEditorVisible(false); setProductoEditando(null); setFormulario(formularioVacio) }} type="button"><X size={17} /></button>
          </div>
          <form onSubmit={guardar}>
            <div className="form-grid">
              <label className="form-field"><span>Nombre</span><input maxLength={255} name="nombre" onChange={cambiarCampo} required value={formulario.nombre} />{mensajeCampo(errorApi, 'nombre') && <small className="field-error">{mensajeCampo(errorApi, 'nombre')}</small>}</label>
              <label className="form-field"><span>Código / SKU</span><input maxLength={255} name="coding" onChange={cambiarCampo} required value={formulario.coding} />{mensajeCampo(errorApi, 'coding') && <small className="field-error">{mensajeCampo(errorApi, 'coding')}</small>}</label>
              <label className="form-field"><span>Categoría</span><select name="categoria" onChange={cambiarCampo} required value={formulario.categoria}><option value="">Selecciona…</option>{categorias.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select>{mensajeCampo(errorApi, 'categoria') && <small className="field-error">{mensajeCampo(errorApi, 'categoria')}</small>}</label>
              <label className="form-field"><span>Unidad base</span><select name="unidad" onChange={cambiarCampo} required value={formulario.unidad}><option value="">Selecciona…</option>{unidades.map((item) => <option key={item.id} value={item.id}>{item.nombre} ({item.abreviatura})</option>)}</select>{mensajeCampo(errorApi, 'unidad') && <small className="field-error">{mensajeCampo(errorApi, 'unidad')}</small>}</label>
              <label className="form-field"><span>Stock mínimo</span><input min="0" name="stock_min" onChange={cambiarCampo} required step="1" type="number" value={formulario.stock_min} />{mensajeCampo(errorApi, 'stock_min') && <small className="field-error">{mensajeCampo(errorApi, 'stock_min')}</small>}</label>
              <label className="form-field"><span>Descripción</span><input name="descripcion" onChange={cambiarCampo} value={formulario.descripcion} /></label>
            </div>
            {categorias.length === 0 || unidades.length === 0 ? <p className="feedback-message error">Crea al menos una categoría y una unidad activa antes de registrar productos.</p> : null}
            <div className="form-actions">
              <button className="secondary-button" onClick={() => { setEditorVisible(false); setProductoEditando(null); setFormulario(formularioVacio) }} type="button">Cancelar</button>
              <button className="primary-button" disabled={guardando || categorias.length === 0 || unidades.length === 0} type="submit">{guardando ? 'Guardando…' : 'Guardar producto'}</button>
            </div>
          </form>
          {productoEditando && (
            <div className="association-section">
              <h3>Presentaciones y factores</h3>
              {productoEditando.presentaciones?.length > 0 && (
                <ul className="association-list">
                  {productoEditando.presentaciones.map((item) => <li key={item.id}><span>{item.nombre}{item.activo ? '' : ' (inactiva)'}</span><strong>1 = {item.factor_conversion} {productoEditando.unidad}</strong></li>)}
                </ul>
              )}
              {presentaciones.length > 0 ? (
                <form className="association-form" onSubmit={guardarPresentacion}>
                  <label className="form-field"><span>Presentación</span><select onChange={(event) => setPresentacionId(event.target.value)} required value={presentacionId}><option value="">Selecciona…</option>{presentaciones.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select></label>
                  <label className="form-field"><span>Factor de conversión</span><input min="0.0001" max="9999.9999" onChange={(event) => setFactor(event.target.value)} required step="0.0001" type="number" value={factor} /></label>
                  <button className="secondary-button" type="submit">Guardar presentación</button>
                </form>
              ) : <p className="empty-state">No hay presentaciones activas en el catálogo.</p>}
            </div>
          )}
        </section>
      )}

      <section className="management-card">
        <div className="table-toolbar">
          <label className="search-control"><Search size={16} /><input aria-label="Buscar producto" onChange={(event) => setBusqueda(event.target.value)} placeholder="Buscar por nombre o código" value={busqueda} /></label>
          <label className="filter-control"><span>Existencia</span><select onChange={(event) => setFiltroStock(event.target.value)} value={filtroStock}><option value="todos">Todas</option><option value="bajo">En mínimo o bajo</option><option value="normal">Sobre mínimo</option></select></label>
          <span className="result-count">{productosFiltrados.length} productos</span>
        </div>
        {cargando ? <p className="empty-state" role="status">Cargando productos…</p> : productos.length === 0 ? (
          <p className="empty-state">No hay productos registrados.</p>
        ) : productosFiltrados.length === 0 ? (
          <p className="empty-state">No hay productos que coincidan con la búsqueda y el filtro.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Producto</th><th>Categoría</th><th>Existencia</th><th>Mínimo</th><th>Estado</th>{esAdmin && <th>Acciones</th>}</tr></thead>
              <tbody>
                {productosFiltrados.map((producto) => {
                  const bajoMinimo = producto.activo && Number(producto.saldo_actual) <= Number(producto.stock_min ?? 0)
                  return (
                    <tr key={producto.id}>
                      <td><strong>{producto.nombre}</strong><small>{producto.coding}</small></td>
                      <td>{producto.categoria}</td>
                      <td>{saldo(producto.saldo_actual)} {producto.unidad}</td>
                      <td>{saldo(producto.stock_min)} {producto.unidad}</td>
                      <td><span className={`status-pill ${!producto.activo ? 'inactivo' : bajoMinimo ? 'bajo' : 'activo'}`}>{!producto.activo ? 'Inactivo' : bajoMinimo ? 'Bajo mínimo' : 'Normal'}</span></td>
                      {esAdmin && <td className="row-actions"><button className="text-button" onClick={() => iniciarEdicion(producto)} type="button">Editar</button><button className="text-button danger" onClick={() => desactivar(producto)} type="button">Desactivar</button></td>}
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
