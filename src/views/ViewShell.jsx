import Sidebar from '../components/Sidebar.jsx'
import MainContent from '../components/MainContent.jsx'
export default function ViewShell({
  activeItem,
  title,
  onNavigate,
  children,
}) {
  return (
    <main className="inventory-shell">
      <Sidebar activeItem={activeItem} onNavigate={onNavigate} />
      <MainContent
        breadcrumbs={{ section: 'Inventario', page: title }}
        branch="Sucursal Torreón"
        footer={<footer className="page-footer"><span>© 2026 Distribuciones MADU</span><span>Inventario <b>·</b> v2.4.0</span></footer>}
      >
        {children}
      </MainContent>
    </main>
  )
}
