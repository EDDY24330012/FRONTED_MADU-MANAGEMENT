import { useCallback } from 'react'
import { Activity, ArrowDownToLine, ArrowUpFromLine, ArrowUpRight, AlertTriangle, ChevronRight, MoreHorizontal, Package, Truck } from 'lucide-react'
import ViewShell from './ViewShell.jsx'
import { ApiStatus, Metric, PageIntro, SectionTitle } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { filtrarProductos } from '../inventario/filtros.js'
import './DashboardView.css'

function InventoryDashboardMain({ api, profileName, isAdmin, onNavigate }) {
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

  const stockAlerts = alertas.slice(0, 5)
  const movements = movimientos.slice(0, 4)
  return (
    <>
      <PageIntro eyebrow={new Intl.DateTimeFormat('es-MX', { dateStyle: 'full', timeZone: 'America/Mexico_City' }).format(new Date()).toUpperCase()} title={`Bienvenido, ${profileName}`} description={isAdmin ? 'ADMINISTRACIÓN' : 'INVENTARIO'} actions={<><span className="main-location">Almacén Joyas <span>·</span> Torreón</span><button className="main-button subtle" type="button" onClick={() => onNavigate('Registro de movimientos', 'entrada')}><ArrowDownToLine size={15} />Nueva Entrada</button><button className="main-button primary" type="button" onClick={() => onNavigate('Registro de movimientos', 'salida')}><ArrowUpFromLine size={15} />Nueva Salida</button></>} />
      <ApiStatus result={result} />
      <div className="warehouse-status"><div><span className="warehouse-dot" />Capacidad de almacén <strong>Sin datos</strong></div><div className="capacity-track"><span style={{ width: 0 }} /></div></div>
      <section className="main-metrics-grid" aria-label="Indicadores del día">
        <Metric icon={Package} label="PRODUCTOS ACTIVOS" value={result.data ? activos.length : '—'} detail="Catálogo central mayorista" />
        <Metric icon={AlertTriangle} label="STOCK CRÍTICO" value={result.data ? alertas.length : '—'} detail="Acción inmediata requerida" tone="danger" />
        <Metric icon={ArrowDownToLine} label="ENTRADAS HOY" value={result.data ? movimientosHoy.filter(({ tipo }) => tipo === 'entrada').length : '—'} detail="Órdenes de entrada" tone="green" />
        <Metric icon={Truck} label="SALIDAS HOY" value={result.data ? movimientosHoy.filter(({ tipo }) => tipo === 'salida').length : '—'} detail="Despachos a ruta" tone="blue" />
      </section>
      <section className="dashboard-lower-grid">
        <article className="main-surface dashboard-alerts">
          <SectionTitle title="Alertas de Stock Inmediatas" detail={result.data ? `${alertas.length} alertas · Reabastecimiento sugerido` : undefined} action={<button className="main-link-button" type="button" onClick={() => onNavigate('Catálogo de productos')}>Ver todas <ArrowUpRight size={14} /></button>} />
          <div className="main-table-wrap"><table className="main-table"><thead><tr><th>Código SKU</th><th>Producto / categoría</th><th>Saldo actual</th><th>Mínimo</th><th>Estado</th></tr></thead><tbody>{stockAlerts.map((item) => <tr key={item.id}><td><code>{item.coding}</code></td><td><strong>{item.nombre}</strong><small>{item.categoria}</small></td><td>{item.saldo_actual} {item.unidad}</td><td>{item.stock_min} {item.unidad}</td><td><span className="state-pill critical">Stock bajo</span></td></tr>)}</tbody></table></div>
          <div className="main-table-footer">{result.data && (alertas.length ? `Mostrando ${stockAlerts.length} de ${alertas.length} alertas` : 'Sin alertas de stock.')}</div>
        </article>
        <article className="main-surface movement-panel">
          <SectionTitle title="Últimos Movimientos" detail="Actividad reciente de almacén" action={<button className="icon-action" type="button" aria-label="Más opciones" disabled><MoreHorizontal size={18} /></button>} />
          <div className="movement-list">{movements.map((movement) => <article className="movement-item" key={movement.id}><span className={`movement-symbol ${movement.tipo === 'entrada' ? 'incoming' : movement.tipo === 'salida' ? 'outgoing' : 'adjustment'}`}>{movement.tipo === 'entrada' ? <ArrowDownToLine size={16} /> : movement.tipo === 'salida' ? <ArrowUpFromLine size={16} /> : <Activity size={16} />}</span><div className="movement-info"><div className="movement-meta"><span>{movement.tipo.toUpperCase()}</span><code>{movement.folio}</code><time>{movement.fecha}</time></div><strong>{movement.producto}</strong><small>{movement.usuario}</small></div><b className={movement.tipo === 'salida' || Number(movement.cantidad_base) < 0 ? 'negative' : 'positive'}>{movement.tipo === 'salida' ? '−' : Number(movement.cantidad_base) > 0 ? '+' : ''}{movement.cantidad_base}</b></article>)}</div>
          {result.data && !movements.length && <p className="main-table-footer">Todavía no hay movimientos.</p>}
          <button className="main-link-button history-link" type="button" onClick={() => onNavigate(isAdmin ? 'Reportes y Auditoría' : 'Registro de movimientos')}>{isAdmin ? 'Ver registro histórico de auditoría' : 'Ver registro de movimientos'} <ChevronRight size={15} /></button>
        </article>
      </section>
    </>
  )
}

export default function DashboardView({ api, ...shellProps }) {
  return <ViewShell activeItem="Panel principal" title="Panel Principal" {...shellProps}><InventoryDashboardMain api={api} profileName={shellProps.profileName} isAdmin={shellProps.isAdmin} onNavigate={shellProps.onNavigate} /></ViewShell>
}
