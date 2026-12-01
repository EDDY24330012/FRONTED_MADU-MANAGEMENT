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

  if (data?.requiere_mfa === true && typeof data.desafio === 'string' && /^[a-f0-9]{64}$/.test(data.desafio)) {
    return { desafio: data.desafio }
  }

  return sesionDe(data)
}

function sesionDe(data) {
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

export async function verificarMfa(desafio, codigo) {
  return sesionDe(await solicitar('/mfa/verificar', {
    metodo: 'POST',
    datos: { desafio, codigo },
  }))
}

export function consultarMfa(token, signal) {
  return solicitar('/mfa', { token, signal })
}

export function configurarMfa(token, password) {
  return solicitar('/mfa/configurar', { metodo: 'POST', token, datos: { password } })
}

export function confirmarMfa(token, codigo) {
  return solicitar('/mfa/confirmar', { metodo: 'POST', token, datos: { codigo } })
}
