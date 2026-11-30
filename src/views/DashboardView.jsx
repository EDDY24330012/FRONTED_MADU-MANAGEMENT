import { useCallback } from 'react'
import { Activity, AlertTriangle, ArrowDownToLine, ArrowUpFromLine, ArrowUpRight, ChevronRight, Package, Truck } from 'lucide-react'
import { ApiStatus, Metric, PageIntro, SectionTitle } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { filtrarProductos } from '../inventario/filtros.js'
import ViewShell from './ViewShell.jsx'
import './DashboardView.css'

export default function DashboardView({ api, ...shellProps }) {
  const load = useCallback(async (signal) => {
    const [productos, movimientos] = await Promise.all([api.productos.listar(signal), api.movimientos.listar(signal)])
    return { productos, movimientos }
  }, [api])
  const result = useApiData(load)
  const { productos = [], movimientos = [] } = result.data ?? {}
  const activos = filtrarProductos(productos, { soloActivos: true })
  const alertas = filtrarProductos(activos, { stock: 'bajo' })
  const fechaLocal = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Mexico_City' })
  const hoy = fechaLocal.format(new Date())
  const movimientosHoy = movimientos.filter(({ fecha }) => {
    if (!fecha) return false
    const instante = new Date(`${fecha.replace(' ', 'T')}Z`)
    return Number.isFinite(instante.getTime()) && fechaLocal.format(instante) === hoy
  })

  return (
    <ViewShell {...shellProps} activeItem="Panel principal" title="Panel Principal">
      <PageIntro
        eyebrow={new Intl.DateTimeFormat('es-MX', { dateStyle: 'full', timeZone: 'America/Mexico_City' }).format(new Date()).toUpperCase()}
        title={`Bienvenido, ${shellProps.profileName}`}
        description={shellProps.isAdmin ? 'ADMINISTRACIÓN' : 'INVENTARIO'}
        actions={<>
          <button className="main-button subtle" type="button" onClick={() => shellProps.onNavigate('Registro de movimientos', 'entrada')}><ArrowDownToLine size={15} />Nueva Entrada</button>
          <button className="main-button primary" type="button" onClick={() => shellProps.onNavigate('Registro de movimientos', 'salida')}><ArrowUpFromLine size={15} />Nueva Salida</button>
        </>}
      />
      <ApiStatus result={result} />
      {result.data && <>
        <section className="main-metrics-grid" aria-label="Indicadores del día">
          <Metric icon={Package} label="PRODUCTOS ACTIVOS" value={activos.length} detail="Catálogo de productos" />
          <Metric icon={AlertTriangle} label="STOCK BAJO" value={alertas.length} detail="En el mínimo o por debajo" tone="danger" />
          <Metric icon={ArrowDownToLine} label="ENTRADAS HOY" value={movimientosHoy.filter(({ tipo }) => tipo === 'entrada').length} detail="Movimientos registrados" tone="green" />
          <Metric icon={Truck} label="SALIDAS HOY" value={movimientosHoy.filter(({ tipo }) => tipo === 'salida').length} detail="Movimientos registrados" tone="blue" />
        </section>
        <section className="dashboard-lower-grid">
          <article className="main-surface dashboard-alerts">
            <SectionTitle title="Alertas de Stock Inmediatas" detail={`${alertas.length} productos`} action={<button className="main-link-button" type="button" onClick={() => shellProps.onNavigate('Catálogo de productos')}>Ver todas <ArrowUpRight size={14} /></button>} />
            <div className="main-table-wrap">
              <table className="main-table">
                <thead><tr><th>SKU</th><th>Producto</th><th>Saldo</th><th>Mínimo</th><th>Estado</th></tr></thead>
                <tbody>{alertas.slice(0, 5).map((item) => (
                  <tr key={item.id}><td><code>{item.coding}</code></td><td><strong>{item.nombre}</strong><small>{item.categoria}</small></td><td>{item.saldo_actual} {item.unidad}</td><td>{item.stock_min} {item.unidad}</td><td><span className="state-pill critical">Stock bajo</span></td></tr>
                ))}</tbody>
              </table>
            </div>
            {!alertas.length && <p className="main-table-footer">Sin alertas de stock.</p>}
          </article>
          <article className="main-surface movement-panel">
            <SectionTitle title="Últimos Movimientos" detail="Actividad reciente de almacén" />
            <div className="movement-list">
              {movimientos.slice(0, 5).map((item) => {
                const entrada = item.tipo === 'entrada'
                const salida = item.tipo === 'salida'
                const Icon = entrada ? ArrowDownToLine : salida ? ArrowUpFromLine : Activity
                const cantidad = Number(item.cantidad_base)
                return (
                  <article className="movement-item" key={item.id}>
                    <span className={`movement-symbol ${entrada ? 'incoming' : salida ? 'outgoing' : 'adjustment'}`}><Icon size={16} /></span>
                    <div className="movement-info">
                      <div className="movement-meta"><span>{item.tipo.toUpperCase()}</span><code>{item.folio}</code><time>{item.fecha}</time></div>
                      <strong>{item.producto}</strong><small>{item.usuario}</small>
                    </div>
                    <b className={salida || cantidad < 0 ? 'negative' : 'positive'}>{salida ? '−' : cantidad > 0 ? '+' : ''}{item.cantidad_base}</b>
                  </article>
                )
              })}
            </div>
            {!movimientos.length && <p className="main-table-footer">Todavía no hay movimientos.</p>}
            <button className="main-link-button history-link" type="button" onClick={() => shellProps.onNavigate(shellProps.isAdmin ? 'Reportes y Auditoría' : 'Registro de movimientos')}>
              {shellProps.isAdmin ? 'Ver registro histórico de auditoría' : 'Abrir movimientos'} <ChevronRight size={15} />
            </button>
          </article>
        </section>
      </>}
    </ViewShell>
  )
}
