import { useEffect, useMemo, useState } from 'react'
import { filtrarMovimientos, filtrarProductos } from './inventario/filtros.js'
import { reportarError } from './inventario/errores.js'

function saldo(valor) {
  return Number(valor ?? 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function InventoryReports({ api, onUnauthorized }) {
  const [productos, setProductos] = useState([])
  const [movimientos, setMovimientos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [filtros, setFiltros] = useState({ busqueda: '', tipo: '', desde: '', hasta: '' })

  useEffect(() => {
    const controlador = new AbortController()
    async function cargar() {
      try {
        const [listaProductos, listaMovimientos] = await Promise.all([
          api.productos.listar(controlador.signal),
          api.movimientos.listar(controlador.signal),
        ])
        setProductos(listaProductos)
        setMovimientos(listaMovimientos)
      } catch (requestError) {
        if (requestError?.name !== 'AbortError') reportarError(requestError, onUnauthorized, setError)
      } finally {
        setCargando(false)
      }
    }

    void cargar()
    return () => controlador.abort()
  }, [api, onUnauthorized])

  const filtrados = useMemo(() => filtrarMovimientos(movimientos, filtros), [movimientos, filtros])
  const bajos = useMemo(() => filtrarProductos(productos, { soloActivos: true, stock: 'bajo' }), [productos])
  const activos = productos.filter((producto) => producto.activo)

  function cambiarFiltro(event) {
    setFiltros((actuales) => ({ ...actuales, [event.target.name]: event.target.value }))
  }

  return (
    <section className="management-page">
      <header className="management-heading">
        <div>
          <span className="management-eyebrow">CONSULTA OPERATIVA</span>
          <h1>Existencias y reportes</h1>
          <p>Alertas de stock mínimo e historial consultado desde Laravel.</p>
        </div>
      </header>

      {error && <p className="feedback-message error" role="alert">{error}</p>}

      {cargando ? <p className="empty-state" role="status">Cargando existencias e historial…</p> : (
        <>
          <div className="report-stats">
            <article className="stat-card"><span>Productos activos</span><strong>{activos.length}</strong></article>
            <article className={`stat-card${bajos.length ? ' warning' : ''}`}><span>En mínimo o bajo</span><strong>{bajos.length}</strong></article>
            <article className="stat-card"><span>Movimientos registrados</span><strong>{movimientos.length}</strong></article>
          </div>

          <section className="management-card">
            <div className="card-title-row">
              <div><h2>Alertas de stock mínimo</h2><p>Se considera alerta cuando saldo actual ≤ stock mínimo configurado.</p></div>
            </div>
            {bajos.length === 0 ? <p className="empty-state">No hay productos activos en el mínimo o por debajo de él.</p> : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead><tr><th>Producto</th><th>Categoría</th><th>Existencia</th><th>Mínimo</th></tr></thead>
                  <tbody>{bajos.map((producto) => (
                    <tr key={producto.id}>
                      <td><strong>{producto.nombre}</strong><small>{producto.coding}</small></td>
                      <td>{producto.categoria}</td>
                      <td><span className="status-pill bajo">{saldo(producto.saldo_actual)} {producto.unidad}</span></td>
                      <td>{saldo(producto.stock_min)} {producto.unidad}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>

          <section className="management-card report-history">
            <div className="card-title-row">
              <div><h2>Historial por periodo</h2><p>Filtros aplicados al historial persistido de movimientos.</p></div>
            </div>
            <div className="report-filters">
              <label className="form-field"><span>Buscar</span><input name="busqueda" onChange={cambiarFiltro} placeholder="Folio, producto, usuario…" value={filtros.busqueda} /></label>
              <label className="form-field"><span>Tipo</span><select name="tipo" onChange={cambiarFiltro} value={filtros.tipo}><option value="">Todos</option><option value="entrada">Entrada</option><option value="salida">Salida</option><option value="ajuste">Ajuste</option></select></label>
              <label className="form-field"><span>Desde</span><input name="desde" onChange={cambiarFiltro} type="date" value={filtros.desde} /></label>
              <label className="form-field"><span>Hasta</span><input name="hasta" onChange={cambiarFiltro} type="date" value={filtros.hasta} /></label>
            </div>
            {filtrados.length === 0 ? <p className="empty-state">No hay movimientos para los filtros seleccionados.</p> : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead><tr><th>Fecha</th><th>Folio</th><th>Producto</th><th>Tipo</th><th>Cantidad base</th><th>Saldo anterior</th><th>Saldo posterior</th><th>Usuario</th></tr></thead>
                  <tbody>{filtrados.map((movimiento) => (
                    <tr key={movimiento.id}>
                      <td>{movimiento.fecha}</td>
                      <td>{movimiento.folio}</td>
                      <td><strong>{movimiento.producto}</strong><small>{movimiento.referencia || movimiento.motivo || '—'}</small></td>
                      <td><span className={`status-pill ${movimiento.tipo}`}>{movimiento.tipo}</span></td>
                      <td>{saldo(movimiento.cantidad_base)}</td>
                      <td>{saldo(movimiento.saldo_anterior)}</td>
                      <td>{saldo(movimiento.saldo_posterior)}</td>
                      <td>{movimiento.usuario}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </section>
  )
}
