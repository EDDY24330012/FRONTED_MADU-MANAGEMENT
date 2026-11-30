import { useSyncExternalStore } from 'react'

export const rutas = {
  acceso: '/login',
  panel: '/panel',
  productos: '/productos',
  movimientos: '/movimientos',
  reportes: '/reportes',
  proveedores: '/proveedores',
  categorias: '/categorias',
  registro: '/usuarios/nuevo',
}

function escuchar(listener) {
  window.addEventListener('popstate', listener)
  return () => window.removeEventListener('popstate', listener)
}

export function useRuta() {
  return useSyncExternalStore(escuchar, () => window.location.pathname)
}

export function irA(ruta, reemplazar = false) {
  if (window.location.pathname === ruta) return
  window.history[reemplazar ? 'replaceState' : 'pushState'](null, '', ruta)
  window.dispatchEvent(new PopStateEvent('popstate'))
}
