import { useState } from 'react'
import InventoryMovements from './views/MovementsView.jsx'
import CatalogView from './views/CatalogView.jsx'
import DashboardView from './views/DashboardView.jsx'
import PurchaseOrdersView from './views/PurchaseOrdersView.jsx'
import UsersView from './views/UsersView.jsx'
import SettingsView from './views/SettingsView.jsx'
import './App.css'

function App() {
  const [activeView, setActiveView] = useState('Registro de movimientos')

  const views = {
    'Panel principal': <DashboardView key="panel" onNavigate={setActiveView} />,
    'Catálogo de productos': <CatalogView key="catalog" onNavigate={setActiveView} />,
    'Registro de movimientos': <InventoryMovements key="movements" onNavigate={setActiveView} />,
    'Órdenes de compra/Proveedores': <PurchaseOrdersView key="providers" onNavigate={setActiveView} />,
    'Usuarios y permisos': <UsersView key="users" onNavigate={setActiveView} />,
    'Configuración': <SettingsView key="settings" onNavigate={setActiveView} />,
  }

  const activeElement = views[activeView] || views['Panel principal']

  return activeElement
}

export default App
