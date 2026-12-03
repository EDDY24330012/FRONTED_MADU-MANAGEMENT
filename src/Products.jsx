import { useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import RegistroModal from './components/RegistroModal.jsx'
import { reportarError } from './inventario/errores.js'

function saldo(valor) {
  return Number(valor ?? 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function ProductManagement({ api, onUnauthorized, rol }) {
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [unidades, setUnidades] = useState([])
  const [presentaciones, setPresentaciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [filtroStock, setFiltroStock] = useState('todos')
  const [productoEditando, setProductoEditando] = useState(null)
  const [modalVisible, setModalVisible] = useState(false)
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
    return () => {
      activo = false
      controlador.abort()
    }
  }, [api, onUnauthorized])

  function iniciarAlta() {
    setProductoEditando(null)
    setModalVisible(true)
    setError('')
  }

  function iniciarEdicion(producto) {
    setProductoEditando(producto)
    setModalVisible(true)
    setError('')
  }

  function cerrarModal() {
    setModalVisible(false)
    setProductoEditando(null)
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

  async function activar(producto) {
    if (!window.confirm(`¿Activar ${producto.nombre}?`)) return

    setError('')
    try {
      await api.productos.actualizar(producto.id, {
        nombre: producto.nombre,
        coding: producto.coding,
        descripcion: producto.descripcion ?? null,
        categoria: Number(producto.categoria_id),
        unidad: Number(producto.unidad_id),
        stock_min: Number(producto.stock_min ?? 0),
        activo: true,
      })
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

      <RegistroModal
        abierto={modalVisible}
        api={api}
        categoriasIniciales={categorias}
        onClose={cerrarModal}
        onGuardado={() => cargar()}
        onUnauthorized={onUnauthorized}
        presentacionesIniciales={presentaciones}
        registro={productoEditando}
        tipo="productos"
        unidadesIniciales={unidades}
      />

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
                  const estaActivo = producto.activo === true || producto.activo === 1 || producto.activo === '1' || producto.activo === 'true'
                  const bajoMinimo = estaActivo && Number(producto.saldo_actual) <= Number(producto.stock_min ?? 0)
                  return (
                    <tr key={producto.id}>
                      <td><strong>{producto.nombre}</strong><small>{producto.coding}</small></td>
                      <td>{producto.categoria}</td>
                      <td>{saldo(producto.saldo_actual)} {producto.unidad}</td>
                      <td>{saldo(producto.stock_min)} {producto.unidad}</td>
                      <td><span className={`status-pill ${!estaActivo ? 'inactivo' : bajoMinimo ? 'bajo' : 'activo'}`}>{!estaActivo ? 'Inactivo' : bajoMinimo ? 'Bajo mínimo' : 'Normal'}</span></td>
                      {esAdmin && (
                        <td className="row-actions">
                          <button className="text-button" onClick={() => iniciarEdicion(producto)} type="button">Editar</button>
                          <button className="text-button" disabled={estaActivo} onClick={() => activar(producto)} type="button">Activar</button>
                          <button className="text-button danger" disabled={!estaActivo} onClick={() => desactivar(producto)} type="button">Desactivar</button>
                        </td>
                      )}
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
