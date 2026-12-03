import { Fragment, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import RegistroModal from './components/RegistroModal.jsx'
import { reportarError } from './inventario/errores.js'

const catalogos = {
  categorias: { titulo: 'Categorías' },
  unidades: { titulo: 'Unidades' },
  proveedores: { titulo: 'Proveedores' },
  presentaciones: { titulo: 'Presentaciones' },
}

export default function CatalogManagement({ api, onUnauthorized, rol, tipoInicial = 'categorias' }) {
  const [tipo, setTipo] = useState(tipoInicial)
  const [registros, setRegistros] = useState([])
  const [cargando, setCargando] = useState(true)
  const [modalVisible, setModalVisible] = useState(false)
  const [editando, setEditando] = useState(null)
  const [error, setError] = useState('')
  const [proveedorAbierto, setProveedorAbierto] = useState(null)
  const [productosProveedor, setProductosProveedor] = useState([])
  const [cargandoProductosProveedor, setCargandoProductosProveedor] = useState(false)
  const esAdmin = rol === 'administrador'

  async function cargar(signal) {
    setCargando(true)
    try {
      setRegistros(await api[tipo].listar(signal))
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
        setRegistros(await api[tipo].listar(controlador.signal))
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
  }, [api, onUnauthorized, tipo])

  function nuevoRegistro() {
    setEditando(null)
    setError('')
    setModalVisible(true)
  }

  function editarRegistro(registro) {
    setEditando(registro)
    setError('')
    setModalVisible(true)
  }

  function cerrarModal() {
    setModalVisible(false)
    setEditando(null)
  }

  async function verProductos(registro) {
    if (String(proveedorAbierto) === String(registro.id)) {
      setProveedorAbierto(null)
      setProductosProveedor([])
      return
    }

    setProveedorAbierto(registro.id)
    setProductosProveedor([])
    setError('')
    setCargandoProductosProveedor(true)
    try {
      setProductosProveedor(await api.proveedores.productos(registro.id))
    } catch (requestError) {
      reportarError(requestError, onUnauthorized, setError)
    } finally {
      setCargandoProductosProveedor(false)
    }
  }

  async function desactivar(registro) {
    if (!window.confirm(`¿Desactivar ${registro.nombre}?`)) return

    setError('')
    try {
      await api[tipo].desactivar(registro.id)
      await cargar()
    } catch (requestError) {
      reportarError(requestError, onUnauthorized, setError)
    }
  }

  const descripcionRegistro = (registro) => {
    if (tipo === 'unidades') return registro.abreviatura
    if (tipo === 'proveedores') return [registro.rfc, registro.mail, registro.telefono].filter(Boolean).join(' · ')
    return registro.descripcion || '—'
  }

  return (
    <section className="management-page">
      <header className="management-heading">
        <div>
          <span className="management-eyebrow">DATOS MAESTROS</span>
          <h1>{catalogos[tipo].titulo}</h1>
          <p>Consulta y administra los valores usados por productos y movimientos.</p>
        </div>
        {esAdmin && <button className="primary-button compact" onClick={nuevoRegistro} type="button"><Plus size={16} />Nuevo registro</button>}
      </header>

      {error && <p className="feedback-message error" role="alert">{error}</p>}

      <RegistroModal
        abierto={modalVisible}
        api={api}
        onClose={cerrarModal}
        onGuardado={() => cargar()}
        onUnauthorized={onUnauthorized}
        registro={editando}
        tipo={tipo}
      />

      <section className="management-card">
        <div className="catalog-tabs" role="tablist" aria-label="Tipo de catálogo">
          {Object.entries(catalogos).map(([id, definition]) => (
            <button
              aria-selected={tipo === id}
              className={`catalog-tab${tipo === id ? ' selected' : ''}`}
              key={id}
              onClick={() => { setCargando(true); setTipo(id); cerrarModal(); setError('') }}
              role="tab"
              type="button"
            >
              {definition.titulo}
            </button>
          ))}
        </div>

        {cargando ? <p className="empty-state" role="status">Cargando {catalogos[tipo].titulo.toLocaleLowerCase()}…</p> : error ? null : registros.length === 0 ? (
          <p className="empty-state">No hay registros en este catálogo.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Nombre</th><th>Información</th><th>Estado</th><th>Acciones</th></tr></thead>
              <tbody>
                {registros.map((registro) => (
                  <Fragment key={registro.id}>
                    <tr>
                      <td><strong>{registro.nombre}</strong></td>
                      <td>{descripcionRegistro(registro)}</td>
                      <td><span className={`status-pill ${registro.activo ? 'activo' : 'inactivo'}`}>{registro.activo ? 'Activo' : 'Inactivo'}</span></td>
                      <td className="row-actions">
                        {tipo === 'proveedores' && <button className="text-button" onClick={() => verProductos(registro)} type="button">{String(proveedorAbierto) === String(registro.id) ? 'Ocultar productos' : 'Ver productos'}</button>}
                        {esAdmin && <><button className="text-button" onClick={() => editarRegistro(registro)} type="button">Editar</button>{registro.activo && <button className="text-button danger" onClick={() => desactivar(registro)} type="button">Desactivar</button>}</>}
                      </td>
                    </tr>
                    {tipo === 'proveedores' && String(proveedorAbierto) === String(registro.id) && (
                      <tr className="supplier-products-row">
                        <td colSpan={4}>
                          <strong>Productos asociados a {registro.nombre}</strong>
                          {cargandoProductosProveedor ? <p className="empty-state" role="status">Cargando productos…</p> : productosProveedor.length === 0 ? (
                            <p className="empty-state">Este proveedor no tiene productos asociados.</p>
                          ) : (
                            <ul className="supplier-products-list">
                              {productosProveedor.map((producto) => (
                                <li key={producto.id}>
                                  <span>{producto.nombre} <small>{producto.coding}</small></span>
                                  <span className={`status-pill ${producto.activo ? 'activo' : 'inactivo'}`}>{producto.activo ? 'Activo' : 'Inactivo'}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  )
}
