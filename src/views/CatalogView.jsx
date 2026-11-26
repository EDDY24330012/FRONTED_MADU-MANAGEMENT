import { useState } from 'react'
import { AlertTriangle, ArrowUpRight, Boxes, Check, ChevronDown, ChevronLeft, ChevronRight, Download, SlidersHorizontal } from 'lucide-react'
import ViewShell from './ViewShell.jsx'
import { Metric, PageIntro, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import './CatalogView.css'

const inventoryRows = [
  { sku: 'MADU-ACE-892', barcode: '7501008044211', name: 'Aceite Vegetal Puro 1L (Patrona)', family: 'Alimentos y Despensa', pack: 'Caja c/12 pzas', current: '18 Cajas', volume: '216 Litros', minimum: '120 Cajas', minVolume: '1,440 Litros', state: 'Crítico', deficit: '-85%' },
  { sku: 'MADU-FRI-411', barcode: '7503021980012', name: 'Frijol Negro Querétaro 900g', family: 'Alimentos y Despensa', pack: 'Fardo c/20 bolsas', current: '12 Fardos', volume: '240 Bolsas', minimum: '80 Fardos', minVolume: '1,600 Bolsas', state: 'Crítico', deficit: '-85%' },
  { sku: 'MADU-ATU-109', barcode: '7501017004122', name: 'Atún Aleta Amarilla en Agua 140g', family: 'Alimentos y Despensa', pack: 'Caja c/48 latas', current: '320 Cajas', volume: '15,360 Latas', minimum: '100 Cajas', minVolume: '4,800 Latas', state: 'Óptimo', deficit: '' },
  { sku: 'MADU-CLO-720', barcode: '7501052441998', name: 'Cloro Concentrado 1 Galón (3.78L)', family: 'Limpieza y Químicos', pack: 'Caja c/6 galones', current: '42 Cajas', volume: '252 Galones', minimum: '80 Cajas', minVolume: '480 Galones', state: 'Bajo', deficit: '-48%' },
  { sku: 'MADU-LEC-014', barcode: '7501030451209', name: 'Leche Entera Tetra 1L', family: 'Lácteos y Derivados', pack: 'Caja c/12 piezas', current: '42 Cajas', volume: '504 Litros', minimum: '250 Cajas', minVolume: '3,000 Litros', state: 'Crítico', deficit: '-83%' },
  { sku: 'MADU-DET-551', barcode: '7502234500114', name: 'Detergente Multiusos 10Kg', family: 'Cuidado del Hogar', pack: 'Saco individual', current: '12 Sacos', volume: '120 Kg', minimum: '60 Sacos', minVolume: '600 Kg', state: 'Crítico', deficit: '-80%' },
  { sku: 'MADU-ARR-050', barcode: '7500104400509', name: 'Arroz Súper Extra Bulto 50Kg', family: 'Granos y Semillas', pack: 'Bulto individual', current: '8 Bultos', volume: '400 Kg', minimum: '40 Bultos', minVolume: '2,000 Kg', state: 'Quiebre', deficit: '-80%' },
]

function StockAlertsMain() {
  const [showEmpty, setShowEmpty] = useState(false)
  return (
    <>
      <PageIntro eyebrow="INVENTARIO · TORREÓN #04" title="Existencias y Alertas" description="Monitoreo de stock físico y reabastecimiento por almacén." actions={<button className="main-button subtle" type="button"><Download size={15} />Exportar reporte</button>} />
      <section className="main-metrics-grid stock-metrics" aria-label="Estado general de inventario"><Metric icon={Boxes} label="EXISTENCIA TOTAL EN BODEGA" value="184,250" detail="Piezas · 1,542 SKUs activos" /><Metric icon={AlertTriangle} label="UMBRAL CRÍTICO / QUIEBRE" value="24 SKUs" detail="8 con quiebre total (0 piezas físicas)" tone="danger" /><Metric icon={Check} label="STOCK SALUDABLE / ÓPTIMO" value="1,420 SKUs" detail="Cobertura dentro del objetivo" tone="green" /><Metric icon={ArrowUpRight} label="EXCEDENTE / SOBRE-STOCK" value="98 SKUs" detail="Revisar rotación y compras" tone="blue" /></section>
      <section className="stock-alert-banner"><div className="alert-icon"><AlertTriangle size={18} /></div><div><span>ACCIÓN CRÍTICA INMEDIATA</span><h2>24 productos han caído por debajo de su umbral mínimo de seguridad.</h2><p>Cobertura menor a 72 horas para surtido mayorista.</p></div><button className="main-button dark" type="button">Ver alertas <ChevronRight size={15} /></button></section>
      <section className="critical-products-grid">{inventoryRows.slice(0, 3).map((item) => <article className="critical-product-card" key={item.sku}><div className="critical-product-top"><code>{item.sku}</code><span className="state-pill critical">Reabastecer</span></div><h3>{item.name}</h3><p>{item.family} · Proveedor asignado</p><div className="critical-product-stats"><div><small>Existencia actual</small><strong>{item.current}</strong><span>{item.volume}</span></div><div><small>Stock mínimo fijado</small><strong>{item.minimum}</strong><span>{item.minVolume}</span></div></div><div className="deficit-track"><span /></div><div className="deficit-label"><span>Déficit</span><strong>{item.deficit}</strong></div></article>)}</section>
      <section className="main-surface stock-catalog">
        <div className="stock-toolbar"><SearchField placeholder="Buscar por SKU, descripción o código de barras..." /><button className="main-filter-button" type="button">Categoría: Todas <ChevronDown size={14} /></button><button className="main-filter-button" type="button">Estado de stock: Todos <ChevronDown size={14} /></button><button className="main-filter-button" type="button">Pasillos: 01–12 <ChevronDown size={14} /></button></div>
        <div className="stock-filter-row"><label className="switch-label"><input type="checkbox" checked={showEmpty} onChange={(event) => setShowEmpty(event.target.checked)} />Ocultar productos sin existencia física (0 u.)</label><span>Solo almacén asignado: <strong>Torreón #04</strong></span><button className="main-link-button" type="button">Limpiar filtros</button></div>
        <SectionTitle title="Catálogo Maestro de Existencias Físicas" detail="Mostrando 7 de 1,542 registros" action={<button className="icon-action" type="button" aria-label="Configurar tabla"><SlidersHorizontal size={17} /></button>} />
        <div className="main-table-wrap"><table className="main-table inventory-table"><thead><tr><th>SKU &amp; código</th><th>Descripción / categoría</th><th>Existencia física</th><th>Stock mínimo</th><th>Estado</th></tr></thead><tbody>{inventoryRows.filter((item) => !showEmpty || item.state !== 'Quiebre').map((item) => <tr key={item.sku}><td><code>{item.sku}</code><small>{item.barcode}</small></td><td><strong>{item.name}</strong><small>{item.family} · {item.pack}</small></td><td><strong>{item.current}</strong><small>{item.volume}</small></td><td><strong>{item.minimum}</strong><small>{item.minVolume}</small></td><td><span className={`state-pill ${item.state === 'Óptimo' ? 'healthy' : item.state === 'Bajo' ? 'warning' : 'critical'}`}>{item.state}<small>{item.deficit}</small></span></td></tr>)}</tbody></table></div>
        <div className="main-table-footer">Mostrando 7 de 1,542 registros <span><button type="button" aria-label="Página anterior"><ChevronLeft size={15} /></button><b>1</b><button type="button">2</button><button type="button">3</button><button type="button" aria-label="Página siguiente"><ChevronRight size={15} /></button></span></div>
      </section>
    </>
  )
}

const users = [
  { name: 'Ing. Roberto Garza', id: 'USR-2026-001', email: 'roberto.garza@distribucionesmadu.com', role: 'Administrador General', status: 'ACTIVO', initials: 'RG' },
  { name: 'Lic. Sofía Morales', id: 'USR-2026-002', email: 'sofia.morales@distribucionesmadu.com', role: 'Operativo', status: 'ACTIVO', initials: 'SM' },
  { name: 'Luis Mendoza', id: 'USR-2026-003', email: 'luis.mendoza@distribucionesmadu.com', role: 'Operativo', status: 'ACTIVO', initials: 'LM' },
  { name: 'Javier Morales', id: 'USR-2026-004', email: 'j.morales@distribucionesmadu.com', role: 'Operativo', status: 'ACTIVO', initials: 'JM' },
  { name: 'Ana Torres', id: 'USR-2026-005', email: 'ana.torres@distribucionesmadu.com', role: 'Operativo', status: 'ACTIVO', initials: 'AT' },
  { name: 'Jorge Alanís', id: 'USR-2026-006', email: 'jorge.alanis@distribucionesmadu.com', role: 'Auditoría', status: 'CONSULTA', initials: 'JA' },
  { name: 'Laura Méndez', id: 'USR-2026-007', email: 'laura.mendez@distribucionesmadu.com', role: 'Compras', status: 'ACTIVO', initials: 'LM' },
  { name: 'Carlos Valles', id: 'USR-2026-008', email: 'carlos.valles@distribucionesmadu.com', role: 'Ruta', status: 'INACTIVO', initials: 'CV' },
]

export default function CatalogView({ onNavigate }) {
  return <ViewShell activeItem="Catálogo de productos" title="Catálogo de Productos" onNavigate={onNavigate}><StockAlertsMain /></ViewShell>
}
