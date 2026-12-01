import { Activity, ArrowLeftRight, BookOpen, LayoutDashboard, Package, Settings2, ShieldCheck, Truck, Warehouse } from 'lucide-react'

const navItems = [
  { label: 'Panel principal', icon: LayoutDashboard },
  { label: 'Productos', icon: Package },
  { label: 'Catálogos', icon: BookOpen },
  { label: 'Registro de movimientos', icon: ArrowLeftRight },
  { label: 'Proveedores', icon: Truck },
  { label: 'Reportes y Auditoría', icon: Activity },
  { label: 'Configuración', icon: Settings2 },
]

export default function Sidebar({ activeItem = 'Registro de movimientos', onNavigate, profileName, rol }) {
  const initials = profileName.trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase()

  return (
    <aside className="sidebar">
      <a className="brand" href="#inicio" aria-label="MADU Inventario, inicio">
        <span className="brand-mark"><Warehouse size={21} strokeWidth={2.2} /></span>
        <span className="brand-copy"><strong>MADU</strong><small>INVENTARIO</small></span>
      </a>

      <div className="workspace-label">OPERACIÓN</div>
      <nav className="side-nav" aria-label="Navegación principal">
        {navItems.map(({ label, icon: Icon }) => {
          const active = label === activeItem
          return (
            <button
              aria-current={active ? 'page' : undefined}
              className={`nav-item${active ? ' active' : ''}`}
              key={label}
              onClick={() => onNavigate?.(label)}
              type="button"
            >
              <Icon size={17} strokeWidth={1.8} />
              <span>{label}</span>
              {active && <span className="nav-indicator" />}
            </button>
          )
        })}
      </nav>

      {rol === 'administrador' && (
        <>
          <div className="workspace-label management-label">ADMINISTRACIÓN</div>
          <nav className="side-nav" aria-label="Administración">
            <button
              aria-current={activeItem === 'Usuarios y permisos' ? 'page' : undefined}
              className={`nav-item${activeItem === 'Usuarios y permisos' ? ' active' : ''}`}
              onClick={() => onNavigate?.('Usuarios y permisos')}
              type="button"
            >
              <ShieldCheck size={17} strokeWidth={1.8} />
              <span>Usuarios y permisos</span>
              {activeItem === 'Usuarios y permisos' && <span className="nav-indicator" />}
            </button>
          </nav>
        </>
      )}

      <div className="sidebar-bottom">
        <div className="profile" title={profileName}>
          <span className="avatar" aria-hidden="true">{initials}</span>
          <span className="profile-copy"><strong>{profileName}</strong></span>
        </div>
      </div>
    </aside>
  )
}
