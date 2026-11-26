import { useState } from 'react'
import { Activity, Boxes, ChevronDown, ChevronLeft, ChevronRight, Clock3, Download, Filter, Mail, MoreHorizontal, Plus, SlidersHorizontal, Truck, Users } from 'lucide-react'
import ViewShell from './ViewShell.jsx'
import { Metric, PageIntro, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import './PurchaseOrdersView.css'

const suppliers = [
  { name: 'Aceites de México S.A. de C.V.', rfc: 'AME980312XX1', contact: 'Lic. Elena Morales', phone: '871 450 1122', brands: 'Nutrioli / 1-2-3 / Capullo', category: 'Aceites y Grasas', terms: 'Crédito · 30 días', lead: '24h', skus: '28', status: 'Activo' },
  { name: 'Granos y Semillas del Bajío S.A.', rfc: 'GSB040815YY9', contact: 'Ing. Marco Antonio Ramos', phone: '477 129 8831', brands: 'Verde Valle / Schettino', category: 'Granos, Frijol, Arroz', terms: 'Crédito · 15 días', lead: '48h', skus: '46', status: 'Activo' },
  { name: 'Pesquera del Pacífico S.A. de C.V.', rfc: 'PPA890124ZZ3', contact: 'Lic. Sofía Valenzuela', phone: '646 910 4422', brands: 'Atún Dolores / El Dorado', category: 'Enlatados y Pescados', terms: 'Crédito · 45 días', lead: '72h', skus: '19', status: 'Alerta' },
  { name: 'Química Industrial Madu & Norte S.A.', rfc: 'QIM120530KL8', contact: 'Ing. Héctor Garza', phone: '871 300 9500', brands: 'Cloralex / Madu Clean / Pinol', category: 'Limpieza y Químicos', terms: 'Contado / 15 d', lead: '24h', skus: '34', status: 'Activo' },
  { name: 'Distribuidora Nacional de Harinas y Trigo', rfc: 'DNH950618MN2', contact: 'C.P. Alberto Lozano', phone: '818 200 4401', brands: 'Harina Selecta / San Antonio', category: 'Granos & Harinas', terms: 'Crédito · 30 días', lead: '48h', skus: '14', status: 'Activo' },
]

function ProvidersMain() {
  const [selected, setSelected] = useState(suppliers[0])
  return (
    <>
      <PageIntro eyebrow="ABASTECIMIENTO" title="Directorio Maestro de Proveedores" description="Relación comercial, condiciones de suministro y desempeño de entrega." actions={<button className="main-button primary" type="button"><Plus size={15} />Agregar proveedor</button>} />
      <section className="main-metrics-grid provider-metrics" aria-label="Resumen de proveedores">
        <Metric icon={Users} label="PROVEEDORES ACTIVOS" value="38" detail="5 con revisión pendiente" tone="green" />
        <Metric icon={Boxes} label="SKUS SUMINISTRADOS" value="1,542" detail="Catálogos vivos" />
        <Metric icon={Activity} label="CUMPLIMIENTO ON-TIME" value="96.4%" detail="+1.8% vs. mes anterior" tone="blue" />
      </section>
      <section className="main-surface provider-directory">
        <div className="provider-toolbar"><SearchField placeholder="Buscar por nombre, razón social, RFC, contacto o categoría..." /><button className="main-filter-button" type="button"><Filter size={15} />Categoría <ChevronDown size={14} /></button><button className="main-filter-button" type="button">Estatus <ChevronDown size={14} /></button><button className="main-filter-button" type="button">Lead time <ChevronDown size={14} /></button><button className="icon-action" type="button" aria-label="Más filtros"><SlidersHorizontal size={17} /></button></div>
        <div className="main-section-title directory-title"><div><h2>Proveedores</h2><p>5 proveedores mostrados · selecciona una fila para inspeccionar sus SKUs</p></div><button className="main-button subtle" type="button"><Download size={15} />Exportar</button></div>
        <div className="main-table-wrap"><table className="main-table provider-table"><thead><tr><th>Proveedor / razón social</th><th>Marcas &amp; categoría</th><th>Condición &amp; lead time</th><th>SKUs</th><th>Estatus</th><th><span className="sr-only">Acciones</span></th></tr></thead><tbody>{suppliers.map((supplier) => <tr key={supplier.rfc} className={selected.rfc === supplier.rfc ? 'selected-row' : ''} aria-selected={selected.rfc === supplier.rfc} onClick={() => setSelected(supplier)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') setSelected(supplier) }} tabIndex={0}><td><strong>{supplier.name}</strong><small>{supplier.rfc} · {supplier.contact} · {supplier.phone}</small></td><td><strong>{supplier.brands}</strong><small>{supplier.category}</small></td><td><strong>{supplier.terms}</strong><small><Clock3 size={12} />Reposición {supplier.lead}</small></td><td><b>{supplier.skus}</b><small>SKUs</small></td><td><span className={`state-pill ${supplier.status === 'Alerta' ? 'warning' : 'healthy'}`}>{supplier.status}</span></td><td><button type="button" className="icon-action row-action" aria-label={`Abrir ${supplier.name}`}><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table></div>
        <div className="main-table-footer">Mostrando 5 de 38 proveedores registrados en Bodega Central Joyas <span><button type="button" aria-label="Página anterior"><ChevronLeft size={15} /></button><b>1</b><button type="button">2</button><button type="button">3</button><button type="button" aria-label="Página siguiente"><ChevronRight size={15} /></button></span></div>
      </section>
      <section className="provider-details-grid">
        <article className="provider-detail-card supplier-feature">
          <div className="supplier-feature-top"><div><span className="main-eyebrow">FICHA TÉCNICA DE PROVEEDURÍA</span><h2>{selected.name}</h2><p>RFC: {selected.rfc} <span>·</span> {selected.terms} <span>·</span> Surtido: {selected.lead}</p></div><button className="icon-action" type="button" aria-label="Opciones del proveedor"><MoreHorizontal size={18} /></button></div>
          <div className="supplier-contact"><span className="supplier-monogram">{selected.name.slice(0, 2).toUpperCase()}</span><div><strong>{selected.contact}</strong><small>{selected.phone} · contacto@aceitesmexico.com</small></div><button className="icon-action" type="button" aria-label="Enviar correo"><Mail size={16} /></button></div>
          <SectionTitle title="Matriz de SKUs vinculados" detail="4 productos listados · precios pactados en MXN" />
          <div className="main-table-wrap"><table className="main-table compact-table"><thead><tr><th>SKU / producto</th><th>Empaque</th><th>Costo</th><th>Venta may.</th><th>Stock</th></tr></thead><tbody><tr><td><code>MADU-ACE-892</code><strong>Aceite Nutrioli 850ml</strong></td><td>Caja máster ×12</td><td>$32.50</td><td>$41.00</td><td>180 CJ</td></tr><tr><td><code>MADU-ACE-104</code><strong>Aceite 1-2-3 Canola 1L</strong></td><td>Caja ×12 botellas</td><td>$28.90</td><td>$36.50</td><td>245 CJ</td></tr><tr><td><code>MADU-ACE-552</code><strong>Aceite Capullo Puro Maíz</strong></td><td>Caja ×12 pzas</td><td>$44.20</td><td>$55.00</td><td>96 CJ</td></tr><tr><td><code>MADU-GRA-034</code><strong>Manteca Vegetal Inca 1kg</strong></td><td>Caja ×24 barras</td><td>$51.00</td><td>$64.00</td><td>62 CJ</td></tr></tbody></table></div>
        </article>
        <aside className="provider-side-stack"><article className="provider-detail-card performance-card"><span className="main-eyebrow">DESEMPEÑO · ÚLTIMOS 90 DÍAS</span><h3>Eficiencia de embarques</h3><p>32 de 33 pedidos recibidos sin mermas ni faltantes.</p><div className="performance-score"><strong>97.0%</strong><span><i /></span></div></article><article className="provider-detail-card supply-route-card"><span className="main-eyebrow">RUTA DE SUMINISTRO DIRECTA</span><h3><Truck size={17} />Almacén Joyas · Torreón</h3><strong>Parque Industrial Lagunero, Gómez Palacio, Dgo.</strong><p>Tiempo de tránsito en patio: 45 min · Entrega con cita consolidada</p></article></aside>
      </section>
    </>
  )
}

export default function PurchaseOrdersView({ onNavigate }) {
  return <ViewShell activeItem="Órdenes de compra/Proveedores" title="Órdenes de Compra" onNavigate={onNavigate}><ProvidersMain /></ViewShell>
}
