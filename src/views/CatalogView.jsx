import { useState } from 'react'
import { AlertTriangle, ArrowUpRight, Boxes, Check, ChevronDown, ChevronLeft, ChevronRight, Download, SlidersHorizontal } from 'lucide-react'
import ViewShell from './ViewShell.jsx'
import { ApiStatus, Metric, PageIntro, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { filtrarProductos } from '../inventario/filtros.js'
import './CatalogView.css'

const pageSize = 10

function StockAlertsMain({ api }) {
  const [showEmpty, setShowEmpty] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const [stock, setStock] = useState('')
  const [page, setPage] = useState(1)
  const result = useApiData(api.productos.listar)
  const inventoryRows = result.data ?? []
  const categorias = new Map(inventoryRows.filter(({ categoria_id }) => categoria_id != null).map((item) => [item.categoria_id, item.categoria]))
  const activos = filtrarProductos(inventoryRows, { soloActivos: true })
  const alertas = activos.filter((item) => Number(item.saldo_actual) === 0 || (item.stock_min != null && Number(item.saldo_actual) <= Number(item.stock_min)))
  const enAlerta = new Set(alertas.map(({ id }) => id))
  const optimos = activos.filter((item) => item.stock_min != null && !enAlerta.has(item.id))
  const visibles = filtrarProductos(inventoryRows, { busqueda, categoriaId: categoriaId || undefined })
    .filter((item) => (!showEmpty || Number(item.saldo_actual) !== 0)
      && (!stock || (stock === 'bajo' ? enAlerta.has(item.id) : item.activo && item.stock_min != null && !enAlerta.has(item.id))))
  const pages = Math.max(1, Math.ceil(visibles.length / pageSize))
  const currentPage = Math.min(page, pages)
  const rows = visibles.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const unidades = new Set(activos.map(({ unidad }) => unidad))
  const existencia = unidades.size === 1 && activos[0].unidad
    ? `${activos.reduce((total, item) => total + Number(item.saldo_actual), 0).toLocaleString('es-MX')} ${activos[0].unidad}`
    : '—'
  const formatPercent = new Intl.NumberFormat('es-MX', { style: 'percent', maximumFractionDigits: 1 })

  function clearFilters() {
    setBusqueda('')
    setCategoriaId('')
    setStock('')
    setShowEmpty(false)
    setPage(1)
  }

  return (
    <>
      <PageIntro eyebrow="INVENTARIO · TORREÓN #04" title="Existencias y Alertas" description="Monitoreo de stock físico y reabastecimiento por almacén." actions={<button className="main-button subtle" type="button" disabled><Download size={15} />Exportar reporte</button>} />
      <ApiStatus result={result} />
      <section className="main-metrics-grid stock-metrics" aria-label="Estado general de inventario"><Metric icon={Boxes} label="EXISTENCIA TOTAL EN BODEGA" value={existencia} detail={`${activos.length} SKUs activos`} /><Metric icon={AlertTriangle} label="UMBRAL CRÍTICO / QUIEBRE" value={result.data ? alertas.length : '—'} detail={`${activos.filter((item) => Number(item.saldo_actual) === 0).length} sin existencia`} tone="danger" /><Metric icon={Check} label="STOCK SALUDABLE / ÓPTIMO" value={result.data ? optimos.length : '—'} detail="Cobertura dentro del objetivo" tone="green" /><Metric icon={ArrowUpRight} label="EXCEDENTE / SOBRE-STOCK" value="—" detail="Sin umbral máximo en la API" tone="blue" /></section>
      <section className="stock-alert-banner"><div className="alert-icon"><AlertTriangle size={18} /></div><div><span>ACCIÓN CRÍTICA INMEDIATA</span><h2>{result.data ? `${alertas.length} productos alcanzaron su umbral mínimo de seguridad.` : 'Alertas de existencias'}</h2><p>Incluye productos activos sin existencia.</p></div><button className="main-button dark" type="button" onClick={() => { clearFilters(); setStock('bajo') }}>Ver alertas <ChevronRight size={15} /></button></section>
      <section className="critical-products-grid">{alertas.slice(0, 3).map((item) => {
        const deficit = Number(item.stock_min) > 0 ? Math.max(0, 1 - Number(item.saldo_actual) / Number(item.stock_min)) : null
        return <article className="critical-product-card" key={item.id}><div className="critical-product-top"><code>{item.coding}</code><span className="state-pill critical">Reabastecer</span></div><h3>{item.nombre}</h3><p>{item.categoria}</p><div className="critical-product-stats"><div><small>Existencia actual</small><strong>{item.saldo_actual} {item.unidad}</strong></div><div><small>Stock mínimo fijado</small><strong>{item.stock_min ?? '—'} {item.unidad}</strong></div></div><div className="deficit-track"><span style={{ width: `${(deficit ?? 0) * 100}%` }} /></div><div className="deficit-label"><span>Déficit</span><strong>{deficit == null ? '—' : formatPercent.format(deficit)}</strong></div></article>
      })}{result.data && !alertas.length && <p className="main-table-footer">Sin alertas de stock.</p>}</section>
      <section className="main-surface stock-catalog">
        <div className="stock-toolbar">
          <SearchField placeholder="Buscar por SKU o descripción..." value={busqueda} onChange={(value) => { setBusqueda(value); setPage(1) }} />
          <select className="main-filter-button" aria-label="Categoría" value={categoriaId} onChange={(event) => { setCategoriaId(event.target.value); setPage(1) }}>
            <option value="">Categoría: Todas</option>
            {[...categorias].map(([id, name]) => <option value={id} key={id}>{name ?? id}</option>)}
          </select>
          <select className="main-filter-button" aria-label="Estado de stock" value={stock} onChange={(event) => { setStock(event.target.value); setPage(1) }}>
            <option value="">Estado de stock: Todos</option><option value="bajo">Stock bajo</option><option value="disponible">Disponible</option>
          </select>
          <button className="main-filter-button" type="button" disabled>Pasillos: Sin datos <ChevronDown size={14} /></button>
        </div>
        <div className="stock-filter-row"><label className="switch-label"><input type="checkbox" checked={showEmpty} onChange={(event) => { setShowEmpty(event.target.checked); setPage(1) }} />Ocultar productos sin existencia física (0 u.)</label><span>Solo almacén asignado: <strong>Torreón #04</strong></span><button className="main-link-button" type="button" onClick={clearFilters}>Limpiar filtros</button></div>
        <SectionTitle title="Catálogo Maestro de Existencias Físicas" detail={`Mostrando ${rows.length} de ${visibles.length} registros`} action={<button className="icon-action" type="button" aria-label="Configurar tabla" disabled><SlidersHorizontal size={17} /></button>} />
        <div className="main-table-wrap"><table className="main-table inventory-table"><thead><tr><th>SKU &amp; código</th><th>Descripción / categoría</th><th>Existencia física</th><th>Stock mínimo</th><th>Estado</th></tr></thead><tbody>{rows.map((item) => <tr key={item.id}><td><code>{item.coding}</code></td><td><strong>{item.nombre}</strong><small>{item.categoria}</small></td><td><strong>{item.saldo_actual} {item.unidad}</strong></td><td><strong>{item.stock_min ?? '—'} {item.unidad}</strong></td><td><span className={`state-pill ${!item.activo ? 'muted' : enAlerta.has(item.id) ? 'critical' : 'healthy'}`}>{!item.activo ? 'Inactivo' : enAlerta.has(item.id) ? 'Stock bajo' : 'Activo'}</span></td></tr>)}</tbody></table></div>
        <div className="main-table-footer">
          {result.data && !visibles.length ? 'No se encontraron productos.' : `Mostrando ${rows.length} de ${visibles.length} registros`}
          <span><button type="button" aria-label="Página anterior" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={15} /></button>
          <b>{currentPage} / {pages}</b>
          <button type="button" aria-label="Página siguiente" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}><ChevronRight size={15} /></button></span>
        </div>
      </section>
    </>
  )
}

export default function CatalogView({ api, ...shellProps }) {
  return <ViewShell activeItem="Catálogo de productos" title="Catálogo de Productos" {...shellProps}><StockAlertsMain api={api} /></ViewShell>
}
