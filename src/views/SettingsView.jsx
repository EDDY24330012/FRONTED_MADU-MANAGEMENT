import MfaSettings from '../components/MfaSettings.jsx'
import RecoverySettings from '../components/RecoverySettings.jsx'
import { useState } from 'react'
import { Boxes, Check, ChevronDown, ChevronRight, Plus } from 'lucide-react'
import ViewShell from './ViewShell.jsx'
import { PageIntro, SearchField } from '../components/MainViewComponents.jsx'
import './SettingsView.css'

const categories = [
  { name: 'Abarrotes y Despensa', code: 'CAT-ABAR-01', skus: 142, subcategories: 6, active: true },
  { name: 'Bebidas y Líquidos', code: 'CAT-BEB-02', skus: 64, subcategories: 3, active: true },
  { name: 'Snacks, Dulces y Confitería', code: 'CAT-SNK-03', skus: 64, subcategories: 3, active: true },
  { name: 'Higiene y Cuidado Personal', code: 'CAT-HIG-04', skus: 52, subcategories: 3, active: true },
  { name: 'Limpieza y Cuidado del Hogar', code: 'CAT-LMP-05', skus: 48, subcategories: 4, active: true },
  { name: 'Lácteos y Derivados', code: 'CAT-LAC-06', skus: 34, subcategories: 0, detail: 'Cadena Fría / FIFO', active: true },
  { name: 'Desechables y Plásticos', code: 'CAT-DES-07', skus: 22, subcategories: 2, active: true },
  { name: 'Promociones y Temporada', code: 'CAT-PRM-08', skus: 0, subcategories: 0, active: false },
]

function CategoriesMain() {
  const [activeCategory, setActiveCategory] = useState(categories[0])
  const [saved, setSaved] = useState(false)
  return (
    <>
      <PageIntro eyebrow="ADMINISTRACIÓN · CATÁLOGO" title="Gestión de Categorías" description="Organiza las familias de productos y las reglas de manejo del catálogo mayorista." actions={<button className="main-button primary" type="button"><Plus size={15} />Nueva categoría</button>} />
      <div className="categories-layout">
        <section className="main-surface category-directory"><div className="category-toolbar"><SearchField placeholder="Buscar categoría por ID o nombre" /><button className="main-filter-button" type="button">Todas las categorías <ChevronDown size={14} /></button></div><div className="directory-stat"><div><span>DIRECTORIO DE CATEGORÍAS</span><strong>8 <small>totales</small></strong></div><div><span>ACTIVAS</span><strong>7</strong></div></div><div className="category-list" role="list">{categories.map((category) => <button type="button" key={category.code} className={`category-list-item ${activeCategory.code === category.code ? 'selected' : ''}`} onClick={() => { setActiveCategory(category); setSaved(false) }}><span className={`category-mark ${category.active ? '' : 'inactive'}`}><Boxes size={17} /></span><span className="category-copy"><strong>{category.name}</strong><small><code>{category.code}</code><span className={`state-pill ${category.active ? 'healthy' : 'muted'}`}>{category.active ? 'Activo' : 'Baja lógica'}</span></small><small>{category.skus} SKUs asociados · {category.subcategories ? `${category.subcategories} subcategorías` : category.detail || 'Sin asignación activa'}</small></span><ChevronRight size={16} /></button>)}</div><div className="main-table-footer">Mostrando 8 de 8 categorías <span>1 / 1</span></div></section>
        <section className="main-surface category-editor"><div className="category-summary"><div><span className="main-eyebrow">CATEGORÍA PRIMARIA · {activeCategory.code}</span><h2>{activeCategory.name}</h2><p>Línea troncal de distribución mayorista: aceites, granos, conservas y alimentos empaquetados de rotación continua.</p></div><span className="category-status"><i />{activeCategory.active ? 'Activa' : 'Baja lógica'}</span></div><div className="category-stats"><div><span>SKUs VINCULADOS</span><strong>{activeCategory.skus} <small>Activos</small></strong></div><div><span>SUBCATEGORÍAS</span><strong>{activeCategory.subcategories} <small>Familias</small></strong></div><div><span>CLAVE DE CATÁLOGO</span><strong>{activeCategory.code}</strong></div></div><div className="editor-tabs" role="tablist" aria-label="Detalles de categoría"><button className="active" type="button" role="tab" aria-selected="true">Información general</button><button type="button" role="tab" aria-selected="false">Subcategorías y familias ({activeCategory.subcategories})</button><button type="button" role="tab" aria-selected="false">SKUs asignados ({activeCategory.skus})</button></div><form className="category-form" key={activeCategory.code} onSubmit={(event) => { event.preventDefault(); setSaved(true) }}><label className="main-form-field"><span>Nombre de la categoría <b>*</b><small>OBLIGATORIO</small></span><input defaultValue={activeCategory.name} /><small>Visible en el catálogo mayorista y órdenes de compra del cliente.</small></label><label className="main-form-field"><span>Descripción logística &amp; especificación de manejo</span><textarea rows={3} defaultValue="Artículos secos de alta rotación, empaque primario no perecedero a temperatura ambiente. Máximo 4 tendidos por tarima estándar americana." /></label><div className="subcategory-heading"><div><strong>Subcategorías y familias vinculadas</strong><small>Desglose de líneas secundarias bajo {activeCategory.code}</small></div><button className="main-button subtle" type="button"><Plus size={14} />Añadir subcategoría</button></div><div className="subcategory-list"><div><span>Aceites y Grasas Comestibles</span><small>32 SKUs</small></div><div><span>Granos, Semillas y Legumbres</span><small>28 SKUs</small></div><div><span>Enlatados y Conservas</span><small>45 SKUs</small></div><div><span>Pastas, Harinas y Masas</span><small>37 SKUs</small></div></div>{saved && <div className="save-confirmation" role="status"><Check size={15} />Cambios guardados localmente.</div>}<div className="category-form-footer"><button className="main-button danger-outline" type="button">Desactivar categoría</button><div><button className="main-button subtle" type="button">Ver {activeCategory.skus} productos</button><button className="main-button primary" type="submit"><Check size={15} />Guardar cambios</button></div></div></form></section>
      </div>
    </>
  )
}

export default function SettingsView({ token, onMfaEnabled, ...shellProps }) {
  return (
    <ViewShell activeItem="Configuración" title="Configuración" {...shellProps}>
      {shellProps.rol === 'administrador' && <CategoriesMain />}
      <MfaSettings token={token} onEnabled={onMfaEnabled} />
      <RecoverySettings token={token} />
    </ViewShell>
  )
}
