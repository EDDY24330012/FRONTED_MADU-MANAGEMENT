import { useState } from 'react'
import { AlertTriangle, ArrowUpRight, Boxes, Check, ChevronRight } from 'lucide-react'
import { ApiStatus, Metric, PageIntro, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { filtrarProductos } from '../inventario/filtros.js'
import ViewShell from './ViewShell.jsx'
import './CatalogView.css'

export default function CatalogView({ api, ...shellProps }) {
  const [busqueda, setBusqueda] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const [stock, setStock] = useState('')
  const [showEmpty, setShowEmpty] = useState(false)
  const result = useApiData(api.productos.listar)
  const productos = result.data ?? []
  const categorias = new Map(productos.filter(({ categoria_id }) => categoria_id != null).map((item) => [item.categoria_id, item.categoria]))
  const visibles = filtrarProductos(productos, { busqueda, categoriaId: categoriaId || undefined, stock }).filter((item) => !showEmpty || Number(item.saldo_actual) !== 0)
  const activos = filtrarProductos(productos, { soloActivos: true })

  const alertas = filtrarProductos(activos, { stock: 'bajo' })
  const disponibles = filtrarProductos(activos, { stock: 'disponible' })
  const sinExistencia = activos.filter((item) => Number(item.saldo_actual) === 0)
  const formato = new Intl.NumberFormat('es-MX', { style: 'percent', maximumFractionDigits: 1 })

  return (
    <ViewShell {...shellProps} activeItem="Catálogo de productos" title="Catálogo de Productos">
      <PageIntro eyebrow="INVENTARIO · TORREÓN #04" title="Existencias y Alertas" description="Monitoreo de stock físico y reabastecimiento por almacén." />
      <ApiStatus result={result} />
      {result.data && <>
        <section className="main-metrics-grid stock-metrics" aria-label="Estado general de inventario">
          <Metric icon={Boxes} label="PRODUCTOS ACTIVOS" value={activos.length} detail={`${productos.length} registros en catálogo`} />
          <Metric icon={AlertTriangle} label="UMBRAL CRÍTICO / QUIEBRE" value={alertas.length} detail="En el mínimo o por debajo" tone="danger" />
          <Metric icon={Check} label="STOCK SALUDABLE / ÓPTIMO" value={disponibles.length} detail="Por encima del mínimo" tone="green" />
          <Metric icon={ArrowUpRight} label="SIN EXISTENCIA" value={sinExistencia.length} detail="Productos activos con saldo cero" tone="blue" />
        </section>
        {alertas.length > 0 && <>
          <section className="stock-alert-banner">
            <div className="alert-icon"><AlertTriangle size={18} /></div>
            <div><span>ALERTAS DE STOCK</span><h2>{alertas.length} productos alcanzaron su umbral mínimo de seguridad.</h2></div>
            <button className="main-button dark" type="button" onClick={() => setStock('bajo')}>Ver alertas <ChevronRight size={15} /></button>
          </section>
          <section className="critical-products-grid">
            {alertas.slice(0, 3).map((item) => {
              const deficit = Number(item.stock_min) - Number(item.saldo_actual)
              const proporcion = item.stock_min > 0 ? deficit / Number(item.stock_min) : 0
              return (
                <article className="critical-product-card" key={item.id}>
                  <div className="critical-product-top"><code>{item.coding}</code><span className="state-pill critical">Reabastecer</span></div>
                  <h3>{item.nombre}</h3><p>{item.categoria}</p>
                  <div className="critical-product-stats">
                    <div><small>Existencia actual</small><strong>{item.saldo_actual} {item.unidad}</strong></div>
                    <div><small>Stock mínimo fijado</small><strong>{item.stock_min} {item.unidad}</strong></div>
                  </div>
                  <div className="deficit-track"><span style={{ width: `${proporcion * 100}%` }} /></div>
                  <div className="deficit-label"><span>Déficit</span><strong>{formato.format(proporcion)}</strong></div>
                </article>
              )
            })}
          </section>
        </>}
        <section className="main-surface stock-catalog">
          <div className="stock-toolbar">
            <SearchField placeholder="Buscar por nombre o SKU" value={busqueda} onChange={setBusqueda} />
            <select className="main-filter-button" aria-label="Categoría" value={categoriaId} onChange={(event) => setCategoriaId(event.target.value)}>
              <option value="">Todas las categorías</option>
              {[...categorias].map(([id, nombre]) => <option key={id} value={id}>{nombre ?? id}</option>)}
            </select>
            <select className="main-filter-button" aria-label="Nivel de stock" value={stock} onChange={(event) => setStock(event.target.value)}>
              <option value="">Todo el stock</option><option value="bajo">Stock bajo</option><option value="disponible">Disponible</option>
            </select>
          </div>
          <div className="stock-filter-row">
            <label className="switch-label"><input type="checkbox" checked={showEmpty} onChange={(event) => setShowEmpty(event.target.checked)} />Ocultar productos sin existencia física (0 u.)</label>
            <button className="main-link-button" type="button" onClick={() => { setBusqueda(''); setCategoriaId(''); setStock(''); setShowEmpty(false) }}>Limpiar filtros</button>
          </div>
          <SectionTitle title="Catálogo Maestro de Existencias Físicas" detail={`${visibles.length} de ${productos.length} productos`} />
          <div className="main-table-wrap">
            <table className="main-table inventory-table">
              <thead><tr><th>SKU</th><th>Producto / categoría</th><th>Existencia</th><th>Mínimo</th><th>Estado</th></tr></thead>
              <tbody>{visibles.map((item) => (
                <tr key={item.id}>
                  <td><code>{item.coding}</code></td>
                  <td><strong>{item.nombre}</strong><small>{item.categoria}</small></td>
                  <td>{item.saldo_actual} {item.unidad}</td><td>{item.stock_min ?? '—'}</td>
                  <td><span className={`state-pill ${!item.activo ? 'muted' : Number(item.saldo_actual) === 0 ? 'critical' : item.stock_min != null && Number(item.saldo_actual) <= Number(item.stock_min) ? 'warning' : 'healthy'}`}>
                    {!item.activo ? 'Inactivo' : Number(item.saldo_actual) === 0 ? 'Quiebre' : item.stock_min != null && Number(item.saldo_actual) <= Number(item.stock_min) ? 'Stock bajo' : 'Activo'}
                  </span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          {!visibles.length && <p className="main-table-footer">No se encontraron productos.</p>}
        </section>
      </>}
    </ViewShell>
  )
}
