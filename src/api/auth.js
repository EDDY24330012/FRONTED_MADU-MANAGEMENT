import { ErrorApi, solicitar } from './cliente.js'

function credenciales(identificador, password) {
  const valor = identificador.trim()
  const campo = valor.includes('@') ? 'correo_institucional'
    : /^USR-/i.test(valor) ? 'id_colaborador' : 'nombre'
  return { [campo]: valor, password }
}

export async function signIn(identificador, password) {
  const data = await solicitar('/login', {
    metodo: 'POST',
    datos: credenciales(identificador, password),
    mensajeError: 'No se pudo iniciar sesión. Intenta de nuevo.',
  })

  const rol = typeof data?.usuario?.rol === 'string'
    ? data.usuario.rol
    : data?.usuario?.rol?.nombre
  if (
    typeof data?.token !== 'string'
    || !data.token
    || typeof data.usuario?.nombre !== 'string'
    || typeof rol !== 'string'
    || !rol.trim()
  ) {
    throw new Error('El servidor devolvió una sesión inválida.')
  }

  return { token: data.token, nombre: data.usuario.nombre, rol }
}

export async function signOut(token) {
  try {
    await solicitar('/logout', {
      metodo: 'POST',
      token,
      mensajeError: 'No se pudo cerrar sesión. Intenta de nuevo.',
    })
  } catch (error) {
    if (!(error instanceof ErrorApi) || error.status !== 401) throw error
  }
}

export function cambiarPasswordTemporal(identificador, password, nueva, confirmacion) {
  return solicitar('/cambiar-password-temporal', {
    metodo: 'POST',
    datos: {
      ...credenciales(identificador, password),
      password_nueva: nueva,
      password_nueva_confirmation: confirmacion,
    },
  })
}

export function listarRoles(token, signal) {
  return solicitar('/roles', { token, signal })
}

export function registrarUsuario(token, datos) {
  return solicitar('/usuarios', { metodo: 'POST', token, datos })
}
