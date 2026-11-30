import { Activity, ArrowLeftRight, ClipboardList, LayoutDashboard, Package, Settings2, ShieldCheck, Warehouse } from 'lucide-react'

const navItems = [
  { label: 'Panel principal', icon: LayoutDashboard },
  { label: 'Catálogo de productos', icon: Package },
  { label: 'Registro de movimientos', icon: ArrowLeftRight },
  { label: 'Órdenes de compra/Proveedores', icon: ClipboardList },
]

export default function Sidebar({ activeItem = 'Registro de movimientos', onNavigate, profileName, isAdmin }) {
  const initials = profileName.trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase()

  const visibleItems = isAdmin ? [...navItems, { label: 'Reportes y Auditoría', icon: Activity }] : navItems

  return (
    <aside className="sidebar">
      <a className="brand" href="#inicio" aria-label="MADU Inventario, inicio">
        <span className="brand-mark"><Warehouse size={21} strokeWidth={2.2} /></span>
        <span className="brand-copy"><strong>MADU</strong><small>INVENTARIO</small></span>
      </a>

      <div className="workspace-label">OPERACIÓN</div>
      <nav className="side-nav" aria-label="Navegación principal">
        {visibleItems.map(({ label, icon: Icon }) => {
          const active = label === activeItem
          return (
            <button className={`nav-item${active ? ' active' : ''}`} key={label} type="button" onClick={() => onNavigate?.(label)}>
              <Icon size={17} strokeWidth={1.8} />
              <span>{label}</span>
              {active && <span className="nav-indicator" />}
            </button>
          )
        })}
      </nav>

      <div className="workspace-label management-label">ADMINISTRACIÓN</div>
      <nav className="side-nav" aria-label="Administración">
        {isAdmin && <button className={`nav-item${activeItem === 'Usuarios y permisos' ? ' active' : ''}`} type="button" onClick={() => onNavigate?.('Usuarios y permisos')}><ShieldCheck size={17} strokeWidth={1.8} /><span>Usuarios y permisos</span></button>}
        <button className={`nav-item${activeItem === 'Configuración' ? ' active' : ''}`} type="button" onClick={() => onNavigate?.('Configuración')}><Settings2 size={17} strokeWidth={1.8} /><span>Configuración</span></button>
      </nav>

      <div className="sidebar-bottom">
        <div className="profile" title={profileName}>
          <span className="avatar" aria-hidden="true">{initials}</span>
          <span className="profile-copy"><strong>{profileName}</strong></span>
        </div>
      </div>
    </aside>
  )
}
