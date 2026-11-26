import { useState } from 'react'
import { Check, ChevronDown, ChevronLeft, ChevronRight, Filter, Plus, SlidersHorizontal } from 'lucide-react'
import ViewShell from './ViewShell.jsx'
import { PageIntro, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import './UsersView.css'

const users = [
  { name: 'Ing. Roberto Garza', id: 'USR-2026-001', email: 'roberto.garza@distribucionesmadu.com', role: 'Administrador General', status: 'ACTIVO', initials: 'RG' },
  { name: 'Lic. Sofía Morales', id: 'USR-2026-002', email: 'sofia.morales@distribucionesmadu.com', role: 'Operativo', status: 'ACTIVO', initials: 'SM' },
  { name: 'Luis Mendoza', id: 'USR-2026-003', email: 'luis.mendoza@distribucionesmadu.com', role: 'Operativo', status: 'ACTIVO', initials: 'LM' },
  { name: 'Javier Morales', id: 'USR-2026-004', email: 'j.morales@distribucionesmadu.com', role: 'Operativo', status: 'ACTIVO', initials: 'JM' },
  { name: 'Ana Torres', id: 'USR-2026-005', email: 'ana.torres@distribucionesmadu.com', role: 'Operativo', status: 'ACTIVO', initials: 'AT' },
  { name: 'Jorge Alanís', id: 'USR-2026-006', email: 'jorge.alanis@distribucionesmadu.com', role: 'Auditoría', status: 'CONSULTA', initials: 'JA' },
  { name: 'Laura Méndez', id: 'USR-2026-007', email: 'laura.mendez@distribucionesmadu.com', role: 'Compras', status: 'ACTIVO', initials: 'LM' },
  { name: 'Carlos Valles', id: 'USR-2026-008', email: 'carlos.valles@distribucionesmadu.com', role: 'Ruta', status: 'INACTIVO', initials: 'CV' },
]

function UsersPermissionsMain() {
  const [activeUser, setActiveUser] = useState(users[0])
  return (
    <>
      <PageIntro eyebrow="ADMINISTRACIÓN" title="Usuarios y permisos" description="Gestiona los perfiles, roles y accesos del equipo." actions={<button className="main-button primary" type="button"><Plus size={15} />Nuevo usuario</button>} />
      <div className="main-tabs" role="tablist" aria-label="Sección de administración"><button className="active" type="button" role="tab" aria-selected="true">Usuarios <span>12</span></button><button type="button" role="tab" aria-selected="false">Catálogos secundarios <span>Categorías</span></button></div>
      <div className="users-layout">
        <section className="main-surface user-directory"><div className="user-toolbar"><SearchField placeholder="Buscar usuario por ID o nombre" /><button className="main-filter-button" type="button">Todos los roles <ChevronDown size={14} /></button><button className="icon-action" type="button" aria-label="Filtrar usuarios"><Filter size={16} /></button></div><SectionTitle title="Equipo de trabajo" detail="12 usuarios registrados · Actividad reciente" /><div className="user-list" role="list">{users.map((user) => <button className={`user-list-item ${activeUser.id === user.id ? 'selected' : ''}`} key={user.id} onClick={() => setActiveUser(user)} type="button"><span className="user-avatar">{user.initials}</span><span className="user-list-copy"><strong>{user.name}</strong><small>{user.id} · {user.role}</small><small>{user.email}</small></span><span className={`user-status ${user.status === 'ACTIVO' ? 'on' : user.status === 'CONSULTA' ? 'read' : 'off'}`}>{user.status}</span></button>)}</div><div className="main-table-footer">Mostrando 8 de 12 usuarios <span><button type="button" aria-label="Página anterior"><ChevronLeft size={15} /></button><b>1</b><button type="button">2</button><button type="button" aria-label="Página siguiente"><ChevronRight size={15} /></button></span></div></section>
        <section className="main-surface user-profile"><div className="profile-card-head"><div><span className="main-eyebrow">PERFIL SELECCIONADO</span><h2>{activeUser.name}</h2><p>{activeUser.role}</p></div><span className="user-avatar large">{activeUser.initials}</span></div><div className="profile-contact-block"><h3>Datos de contacto y sesión</h3><div><span>Correo institucional</span><strong>{activeUser.email}</strong></div><div><span>Teléfono celular directo</span><strong>+52 871 235 6789</strong></div></div><div className="role-matrix-heading"><div><h3>Matriz de rol y permisos</h3><p>Determina qué módulos y facultades logísticas posee este perfil.</p></div><button className="icon-action" type="button" aria-label="Editar matriz"><SlidersHorizontal size={16} /></button></div><div className="role-options"><label className="role-option selected"><input type="radio" name="user-role" defaultChecked /><span><strong>Administrador General</strong><small>Control total de configuración, usuarios y catálogos globales.</small></span><Check size={15} /></label><label className="role-option"><input type="radio" name="user-role" /><span><strong>Responsable de Inventario</strong><small>Gestión de productos, movimientos, órdenes de compra y stock.</small></span></label><label className="role-option"><input type="radio" name="user-role" /><span><strong>Operador de Almacén</strong><small>Captura de entradas, salidas y conteos cíclicos en handheld.</small></span></label><label className="role-option"><input type="radio" name="user-role" /><span><strong>Personal de Consulta / Auditoría</strong><small>Solo lectura de existencias, reportes y trazabilidad.</small></span></label></div><div className="profile-actions"><button className="main-button danger-outline" type="button">Desactivar cuenta</button><button className="main-button subtle" type="button">Restablecer contraseña</button><button className="main-button primary" type="button"><Check size={15} />Guardar cambios de perfil</button></div></section>
      </div>
    </>
  )
}

export default function UsersView({ onNavigate }) {
  return <ViewShell activeItem="Usuarios y permisos" title="Usuarios y Permisos" onNavigate={onNavigate}><UsersPermissionsMain /></ViewShell>
}
