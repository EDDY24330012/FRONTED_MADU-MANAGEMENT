import { useState } from 'react'
import { AlertTriangle, Boxes, Package } from 'lucide-react'
import { ApiStatus, Metric, PageIntro, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { filtrarProductos } from '../inventario/filtros.js'
import ViewShell from './ViewShell.jsx'
import './CatalogView.css'

export default function CatalogView({ api, ...shellProps }) {
  const [busqueda, setBusqueda] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const [stock, setStock] = useState('')
  const result = useApiData(api.productos.listar)
  const productos = result.data ?? []
  const categorias = new Map(productos.filter(({ categoria_id }) => categoria_id != null).map((item) => [item.categoria_id, item.categoria]))
  const visibles = filtrarProductos(productos, { busqueda, categoriaId: categoriaId || undefined, stock })
  const activos = filtrarProductos(productos, { soloActivos: true })

  return (
    <ViewShell {...shellProps} activeItem="Catálogo de productos" title="Catálogo de Productos">
      <PageIntro eyebrow="INVENTARIO" title="Catálogo de productos" description="Existencias y mínimos por producto." />
      <ApiStatus result={result} />
      {result.data && <>
        <section className="main-metrics-grid" aria-label="Resumen del catálogo">
          <Metric icon={Boxes} label="PRODUCTOS" value={productos.length} detail="Registros en catálogo" />
          <Metric icon={Package} label="ACTIVOS" value={activos.length} detail="Productos operativos" tone="green" />
          <Metric icon={AlertTriangle} label="STOCK BAJO" value={filtrarProductos(activos, { stock: 'bajo' }).length} detail="En el mínimo o por debajo" tone="danger" />
        </section>
        <section className="main-surface">
          <div className="provider-toolbar">
            <SearchField placeholder="Buscar por nombre o SKU" value={busqueda} onChange={setBusqueda} />
            <select className="main-filter-button" aria-label="Categoría" value={categoriaId} onChange={(event) => setCategoriaId(event.target.value)}>
              <option value="">Todas las categorías</option>
              {[...categorias].map(([id, nombre]) => <option key={id} value={id}>{nombre ?? id}</option>)}
            </select>
            <select className="main-filter-button" aria-label="Nivel de stock" value={stock} onChange={(event) => setStock(event.target.value)}>
              <option value="">Todo el stock</option><option value="bajo">Stock bajo</option><option value="disponible">Disponible</option>
            </select>
          </div>
          <SectionTitle title="Existencias físicas" detail={`${visibles.length} de ${productos.length} productos`} />
          <div className="main-table-wrap">
            <table className="main-table inventory-table">
              <thead><tr><th>SKU</th><th>Producto / categoría</th><th>Existencia</th><th>Mínimo</th><th>Estado</th></tr></thead>
              <tbody>{visibles.map((item) => (
                <tr key={item.id}>
                  <td><code>{item.coding}</code></td>
                  <td><strong>{item.nombre}</strong><small>{item.categoria}</small></td>
                  <td>{item.saldo_actual} {item.unidad}</td><td>{item.stock_min ?? '—'}</td>
                  <td>{!item.activo ? 'Inactivo' : item.stock_min != null && Number(item.saldo_actual) <= Number(item.stock_min) ? 'Stock bajo' : 'Activo'}</td>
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
