import { Activity, ArrowDownToLine, ArrowUpFromLine, ArrowUpRight, AlertTriangle, ChevronRight, MoreHorizontal, Package, Truck } from 'lucide-react'
import ViewShell from './ViewShell.jsx'
import { Metric, PageIntro, SectionTitle } from '../components/MainViewComponents.jsx'
import './DashboardView.css'

const stockAlerts = [
  { sku: 'ABR-ACE-092', name: 'Aceite Vegetal Puro 1L (Caja 12pz)', category: 'Abarrotes Secos', current: '18 cjas', minimum: '120 cjas', deficit: '-85%' },
  { sku: 'LAC-LECH-014', name: 'Leche Entera Tetra 1L (Caja 12pz)', category: 'Lácteos y Derivados', current: '42 cjas', minimum: '250 cjas', deficit: '-83%' },
  { sku: 'GRA-ARR-50K', name: 'Arroz Súper Extra Bulto 50Kg', category: 'Granos y Semillas', current: '8 bultos', minimum: '40 bultos', deficit: '-80%' },
  { sku: 'BEB-REF-355', name: 'Refresco Cola Lata 355ml (Charola 24)', category: 'Bebidas y Líquidos', current: '35 charolas', minimum: '150 charolas', deficit: 'Crítico' },
  { sku: 'LIM-DET-10K', name: 'Detergente Multiusos Polvo 10Kg', category: 'Cuidado del Hogar', current: '12 sacos', minimum: '60 sacos', deficit: '-80%' },
]

const movements = [
  { type: 'ENTRADA', id: 'MOV-2024-0891', time: 'Hace 4 min', name: 'Frijol Negro San Luis 1Kg', sku: 'GRA-FRJ-008', amount: '+180 Cajas (1,800 pzs)' },
  { type: 'SALIDA', id: 'MOV-2024-0890', time: 'Hace 18 min', name: 'Azúcar Estándar Bulto 50Kg', sku: 'ABR-AZU-050', amount: '−45 Bultos (Tarima 2)' },
  { type: 'AJUSTE MERMA', id: 'MOV-2024-0889', time: 'Hace 42 min', name: 'Mayonesa Clásica Frasco 900g', sku: 'ABR-MAY-900', amount: '−4 Piezas rotas' },
  { type: 'SALIDA', id: 'MOV-2024-0888', time: 'Hace 1h 05m', name: 'Atún en Agua Lata 140g (Caja 48)', sku: 'ABR-ATU-140', amount: '−60 Cajas (2,880 pzs)' },
]

function InventoryDashboardMain() {
  return (
    <>
      <PageIntro eyebrow="VIERNES, 25 DE SEPTIEMBRE DE 2026" title="Bienvenido, Ing. Roberto Garza" description="ADMINISTRADOR GENERAL" actions={<><span className="main-location">Almacén Joyas <span>·</span> Torreón</span><button className="main-button subtle" type="button"><ArrowDownToLine size={15} />Nueva Entrada</button><button className="main-button primary" type="button"><ArrowUpFromLine size={15} />Nueva Salida</button></>} />
      <div className="warehouse-status"><div><span className="warehouse-dot" />Capacidad de almacén <strong>78% ocupado</strong></div><div className="capacity-track"><span /></div></div>
      <section className="main-metrics-grid" aria-label="Indicadores del día">
        <Metric icon={Package} label="PRODUCTOS ACTIVOS" value="1,542" detail="Catálogo central mayorista" />
        <Metric icon={AlertTriangle} label="STOCK CRÍTICO" value="24" detail="Acción inmediata requerida" tone="danger" />
        <Metric icon={ArrowDownToLine} label="ENTRADAS HOY" value="14" detail="Órdenes de entrada" tone="green" />
        <Metric icon={Truck} label="SALIDAS HOY" value="38" detail="Despachos a ruta" tone="blue" />
      </section>
      <section className="dashboard-lower-grid">
        <article className="main-surface dashboard-alerts">
          <SectionTitle title="Alertas de Stock Inmediatas" detail="24 críticos · Reabastecimiento sugerido" action={<button className="main-link-button" type="button">Ver todas <ArrowUpRight size={14} /></button>} />
          <div className="main-table-wrap"><table className="main-table"><thead><tr><th>Código SKU</th><th>Producto / categoría</th><th>Saldo actual</th><th>Mínimo</th><th>Estado</th></tr></thead><tbody>{stockAlerts.map((item) => <tr key={item.sku}><td><code>{item.sku}</code></td><td><strong>{item.name}</strong><small>{item.category}</small></td><td>{item.current}</td><td>{item.minimum}</td><td><span className={`state-pill ${item.deficit === 'Crítico' ? 'critical' : 'critical'}`}>{item.deficit}</span></td></tr>)}</tbody></table></div>
          <div className="main-table-footer">Mostrando 5 de 24 productos con orden de reabastecimiento sugerida.</div>
        </article>
        <article className="main-surface movement-panel">
          <SectionTitle title="Últimos Movimientos" detail="Actividad reciente de almacén" action={<button className="icon-action" type="button" aria-label="Más opciones"><MoreHorizontal size={18} /></button>} />
          <div className="movement-list">{movements.map((movement) => <article className="movement-item" key={movement.id}><span className={`movement-symbol ${movement.type === 'ENTRADA' ? 'incoming' : movement.type === 'SALIDA' ? 'outgoing' : 'adjustment'}`}>{movement.type === 'ENTRADA' ? <ArrowDownToLine size={16} /> : movement.type === 'SALIDA' ? <ArrowUpFromLine size={16} /> : <Activity size={16} />}</span><div className="movement-info"><div className="movement-meta"><span>{movement.type}</span><code>{movement.id}</code><time>{movement.time}</time></div><strong>{movement.name}</strong><small>SKU: {movement.sku}</small></div><b className={movement.type === 'ENTRADA' ? 'positive' : 'negative'}>{movement.amount}</b></article>)}</div>
          <button className="main-link-button history-link" type="button">Ver registro histórico de auditoría <ChevronRight size={15} /></button>
        </article>
      </section>
    </>
  )
}

export default function DashboardView({ onNavigate }) {
  return <ViewShell activeItem="Panel principal" title="Panel Principal" onNavigate={onNavigate}><InventoryDashboardMain /></ViewShell>
}
