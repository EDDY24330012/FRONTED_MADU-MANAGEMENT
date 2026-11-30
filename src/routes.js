export const viewPaths = new Map([
  ['Panel principal', '/panel'],
  ['Catálogo de productos', '/catalogo'],
  ['Registro de movimientos', '/movimientos'],
  ['Órdenes de compra/Proveedores', '/proveedores'],
  ['Reportes y Auditoría', '/auditoria'],
  ['Usuarios y permisos', '/usuarios'],
  ['Configuración', '/configuracion'],
])

export const loginPath = '/login'
export const registrationPath = '/usuarios/nuevo'
export const defaultPath = viewPaths.get('Registro de movimientos')
