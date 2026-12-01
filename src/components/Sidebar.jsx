import { Activity, ArrowLeftRight, BookOpen, Package, ShieldCheck, Warehouse } from 'lucide-react'

const navItems = [
  { id: 'movimientos', label: 'Movimientos', icon: ArrowLeftRight },
  { id: 'productos', label: 'Productos', icon: Package },
  { id: 'catalogos', label: 'Catálogos', icon: BookOpen },
  { id: 'reportes', label: 'Existencias y reportes', icon: Activity },
]

export default function Sidebar({ activeItem, profileName, rol, onNavigate }) {
  const initials = profileName.trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase()

  return (
    <aside className="sidebar">
      <a className="brand" href="#inicio" aria-label="MADU Inventario, inicio">
        <span className="brand-mark"><Warehouse size={21} strokeWidth={2.2} /></span>
        <span className="brand-copy"><strong>MADU</strong><small>INVENTARIO</small></span>
      </a>

      <div className="workspace-label">OPERACIÓN</div>
      <nav className="side-nav" aria-label="Navegación principal">
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = id === activeItem
          return (
            <button
              aria-current={active ? 'page' : undefined}
              className={`nav-item${active ? ' active' : ''}`}
              key={id}
              onClick={() => onNavigate(id)}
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
              aria-current={activeItem === 'usuarios' ? 'page' : undefined}
              className={`nav-item${activeItem === 'usuarios' ? ' active' : ''}`}
              onClick={() => onNavigate('usuarios')}
              type="button"
            >
              <ShieldCheck size={17} strokeWidth={1.8} />
              <span>Usuarios y roles</span>
              {activeItem === 'usuarios' && <span className="nav-indicator" />}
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
