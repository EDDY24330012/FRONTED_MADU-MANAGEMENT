import { useCallback } from 'react'
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Package } from 'lucide-react'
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
      <PageIntro title={`Bienvenido, ${shellProps.profileName}`} description="Resumen de inventario" />
      <ApiStatus result={result} />
      {result.data && <>
        <section className="main-metrics-grid" aria-label="Indicadores del día">
          <Metric icon={Package} label="PRODUCTOS ACTIVOS" value={activos.length} detail="Catálogo de productos" />
          <Metric icon={AlertTriangle} label="STOCK BAJO" value={alertas.length} detail="En el mínimo o por debajo" tone="danger" />
          <Metric icon={ArrowDownToLine} label="ENTRADAS HOY" value={movimientosHoy.filter(({ tipo }) => tipo === 'entrada').length} detail="Movimientos registrados" tone="green" />
          <Metric icon={ArrowUpFromLine} label="SALIDAS HOY" value={movimientosHoy.filter(({ tipo }) => tipo === 'salida').length} detail="Movimientos registrados" tone="blue" />
        </section>
        <section className="dashboard-lower-grid">
          <article className="main-surface dashboard-alerts">
            <SectionTitle title="Alertas de stock" detail={`${alertas.length} productos`} action={<button className="main-link-button" type="button" onClick={() => shellProps.onNavigate('Catálogo de productos')}>Abrir catálogo</button>} />
            <div className="main-table-wrap">
              <table className="main-table">
                <thead><tr><th>SKU</th><th>Producto</th><th>Saldo</th><th>Mínimo</th></tr></thead>
                <tbody>{alertas.slice(0, 5).map((item) => (
                  <tr key={item.id}><td><code>{item.coding}</code></td><td><strong>{item.nombre}</strong><small>{item.categoria}</small></td><td>{item.saldo_actual} {item.unidad}</td><td>{item.stock_min} {item.unidad}</td></tr>
                ))}</tbody>
              </table>
            </div>
            {!alertas.length && <p className="main-table-footer">Sin alertas de stock.</p>}
          </article>
          <article className="main-surface movement-panel">
            <SectionTitle title="Últimos movimientos" action={<button className="main-link-button" type="button" onClick={() => shellProps.onNavigate('Registro de movimientos')}>Abrir movimientos</button>} />
            {movimientos.length ? (
              <div className="main-table-wrap">
                <table className="main-table">
                  <thead><tr><th>Folio</th><th>Producto</th><th>Tipo</th><th>Fecha</th></tr></thead>
                  <tbody>{movimientos.slice(0, 5).map((item) => (
                    <tr key={item.id}><td><code>{item.folio}</code></td><td>{item.producto}</td><td>{item.tipo}</td><td>{item.fecha}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className="main-table-footer">Todavía no hay movimientos.</p>}
          </article>
        </section>
      </>}
    </ViewShell>
  )
}
