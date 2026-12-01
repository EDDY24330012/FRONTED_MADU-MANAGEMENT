import { useEffect, useState } from 'react'
import { Activity, AlertTriangle, ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Package } from 'lucide-react'
import { reportarError } from '../inventario/errores.js'
import ViewShell from './ViewShell.jsx'
import { Metric, PageIntro, SectionTitle } from '../components/MainViewComponents.jsx'
import './DashboardView.css'

function saldo(valor) {
  return Number(valor ?? 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function nombreTipo(tipo) {
  return { entrada: 'Entrada', salida: 'Salida', ajuste: 'Ajuste' }[tipo] ?? tipo
}

function InventoryDashboardMain({ api, onUnauthorized, onNavigate, profileName }) {
  const [productos, setProductos] = useState([])
  const [movimientos, setMovimientos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controlador = new AbortController()
    let activo = true

    async function cargar() {
      try {
        const [listaProductos, listaMovimientos] = await Promise.all([
          api.productos.listar(controlador.signal),
          api.movimientos.listar(controlador.signal),
        ])
        if (!activo) return
        setProductos(listaProductos)
        setMovimientos(listaMovimientos)
      } catch (requestError) {
        if (activo && requestError?.name !== 'AbortError') {
          reportarError(requestError, onUnauthorized, setError)
        }
      } finally {
        if (activo) setCargando(false)
      }
    }

    void cargar()
    return () => {
      activo = false
      controlador.abort()
    }
  }, [api, onUnauthorized])

  const activos = productos.filter((producto) => producto.activo)
  const bajoMinimo = activos.filter((producto) => Number(producto.saldo_actual) <= Number(producto.stock_min ?? 0))

  return (
    <>
      <PageIntro
        eyebrow="RESUMEN DE INVENTARIO"
        title={`Bienvenido${profileName ? `, ${profileName}` : ''}`}
        description="Indicadores y actividad consultados desde Laravel."
        actions={(
          <>
            <button className="main-button subtle" onClick={() => onNavigate('Productos')} type="button">
              <Package size={15} />Ver productos
            </button>
            <button className="main-button primary" onClick={() => onNavigate('Registro de movimientos')} type="button">
              <ArrowLeftRight size={15} />Registrar movimiento
            </button>
          </>
        )}
      />

      {error ? (
        <p className="feedback-message error" role="alert">{error}</p>
      ) : cargando ? (
        <p className="empty-state" role="status">Cargando resumen del inventario…</p>
      ) : (
        <>
          <section className="main-metrics-grid" aria-label="Indicadores del inventario">
            <Metric icon={Package} label="PRODUCTOS ACTIVOS" value={activos.length} detail="Datos de Laravel" />
            <Metric icon={AlertTriangle} label="EN MÍNIMO O BAJO" value={bajoMinimo.length} detail="Saldo actual ≤ stock mínimo" tone="danger" />
            <Metric icon={ArrowDownToLine} label="ENTRADAS REGISTRADAS" value={movimientos.filter((item) => item.tipo === 'entrada').length} detail="Historial de movimientos" tone="green" />
            <Metric icon={ArrowUpFromLine} label="SALIDAS REGISTRADAS" value={movimientos.filter((item) => item.tipo === 'salida').length} detail="Historial de movimientos" tone="blue" />
          </section>

          <section className="dashboard-lower-grid">
            <article className="main-surface dashboard-alerts">
              <SectionTitle title="Alertas de stock mínimo" detail="Existencias calculadas con el saldo y mínimo del API." />
              {bajoMinimo.length === 0 ? (
                <p className="empty-state">No hay productos activos en el mínimo o por debajo de él.</p>
              ) : (
                <div className="main-table-wrap">
                  <table className="main-table">
                    <thead><tr><th>Código</th><th>Producto / categoría</th><th>Saldo actual</th><th>Mínimo</th></tr></thead>
                    <tbody>
                      {bajoMinimo.slice(0, 5).map((producto) => (
                        <tr key={producto.id}>
                          <td><code>{producto.coding}</code></td>
                          <td><strong>{producto.nombre}</strong><small>{producto.categoria}</small></td>
                          <td>{saldo(producto.saldo_actual)} {producto.unidad}</td>
                          <td>{saldo(producto.stock_min)} {producto.unidad}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {bajoMinimo.length > 5 && (
                <div className="main-table-footer">Mostrando 5 de {bajoMinimo.length} productos.</div>
              )}
            </article>

            <article className="main-surface movement-panel">
              <SectionTitle title="Últimos movimientos" detail="Historial persistido en Laravel." />
              {movimientos.length === 0 ? (
                <p className="empty-state">Todavía no hay movimientos registrados.</p>
              ) : (
                <div className="movement-list">
                  {movimientos.slice(0, 5).map((movimiento) => (
                    <article className="movement-item" key={movimiento.id}>
                      <span className={`movement-symbol ${movimiento.tipo === 'entrada' ? 'incoming' : movimiento.tipo === 'salida' ? 'outgoing' : 'adjustment'}`}>
                        {movimiento.tipo === 'entrada' ? <ArrowDownToLine size={16} /> : movimiento.tipo === 'salida' ? <ArrowUpFromLine size={16} /> : <Activity size={16} />}
                      </span>
                      <div className="movement-info">
                        <div className="movement-meta">
                          <span>{nombreTipo(movimiento.tipo)}</span>
                          <code>{movimiento.folio}</code>
                          <time>{movimiento.fecha}</time>
                        </div>
                        <strong>{movimiento.producto}</strong>
                        <small>Usuario: {movimiento.usuario || '—'}</small>
                      </div>
                      <b className={movimiento.tipo === 'entrada' ? 'positive' : 'negative'}>
                        {saldo(movimiento.saldo_posterior)}
                      </b>
                    </article>
                  ))}
                </div>
              )}
            </article>
          </section>
        </>
      )}
    </>
  )
}

export default function DashboardView({ api, onUnauthorized, ...shellProps }) {
  return (
    <ViewShell activeItem="Panel principal" title="Panel principal" {...shellProps}>
      <InventoryDashboardMain
        api={api}
        onUnauthorized={onUnauthorized}
        onNavigate={shellProps.onNavigate}
        profileName={shellProps.profileName}
      />
    </ViewShell>
  )
}
