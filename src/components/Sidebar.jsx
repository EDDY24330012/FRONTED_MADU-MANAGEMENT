import { Link } from 'react-router-dom'
import { viewPaths } from '../routes.js'
import { Activity, ArrowLeftRight, ClipboardList, LayoutDashboard, Package, Settings2, ShieldCheck, Warehouse } from 'lucide-react'

const navItems = [
  { label: 'Panel principal', icon: LayoutDashboard },
  { label: 'Catálogo de productos', icon: Package },
  { label: 'Registro de movimientos', icon: ArrowLeftRight },
  { label: 'Órdenes de compra/Proveedores', icon: ClipboardList },
]

export default function Sidebar({ activeItem = 'Registro de movimientos', profileName, isAdmin }) {
  const initials = profileName.trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase()

  const visibleItems = isAdmin ? [...navItems, { label: 'Reportes y Auditoría', icon: Activity }] : navItems

  return (
    <aside className="sidebar">
      <Link className="brand" to={viewPaths.get('Panel principal')} aria-label="MADU Inventario, inicio">
        <span className="brand-mark"><Warehouse size={21} strokeWidth={2.2} /></span>
        <span className="brand-copy"><strong>MADU</strong><small>INVENTARIO</small></span>
      </Link>

      <div className="workspace-label">OPERACIÓN</div>
      <nav className="side-nav" aria-label="Navegación principal">
        {visibleItems.map(({ label, icon: Icon }) => {
          const active = label === activeItem
          return (
            <Link className={`nav-item${active ? ' active' : ''}`} key={label} to={viewPaths.get(label)} aria-current={active ? 'page' : undefined}>
              <Icon size={17} strokeWidth={1.8} />
              <span>{label}</span>
              {active && <span className="nav-indicator" />}
            </Link>
          )
        })}
      </nav>

      <div className="workspace-label management-label">ADMINISTRACIÓN</div>
      <nav className="side-nav" aria-label="Administración">
        {isAdmin && <Link className={`nav-item${activeItem === 'Usuarios y permisos' ? ' active' : ''}`} to={viewPaths.get('Usuarios y permisos')} aria-current={activeItem === 'Usuarios y permisos' ? 'page' : undefined}><ShieldCheck size={17} strokeWidth={1.8} /><span>Usuarios y permisos</span></Link>}
        <Link className={`nav-item${activeItem === 'Configuración' ? ' active' : ''}`} to={viewPaths.get('Configuración')} aria-current={activeItem === 'Configuración' ? 'page' : undefined}><Settings2 size={17} strokeWidth={1.8} /><span>Configuración</span></Link>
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
