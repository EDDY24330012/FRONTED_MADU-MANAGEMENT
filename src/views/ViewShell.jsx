import Sidebar from '../components/Sidebar.jsx'
import MainContent from '../components/MainContent.jsx'
export default function ViewShell({
  activeItem,
  isAdmin,
  title,
  onNavigate,
  profileName,
  sessionError,
  topbarActions,
  children,
}) {
  return (
    <main className="inventory-shell">
      <Sidebar isAdmin={isAdmin} activeItem={activeItem} onNavigate={onNavigate} profileName={profileName} />
      <MainContent
        breadcrumbs={{ section: 'Inventario', page: title }}
        branch="Sucursal Torreón"
        topbarActions={topbarActions}
        footer={<footer className="page-footer"><span>© 2026 Distribuciones MADU</span><span>Inventario <b>·</b> v2.4.0</span></footer>}
      >
        {sessionError && <p className="session-error" role="alert">{sessionError}</p>}
        {children}
      </MainContent>
    </main>
  )
}
