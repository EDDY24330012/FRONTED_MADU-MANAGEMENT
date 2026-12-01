import { solicitar } from './cliente.js'

export function solicitarRecuperacion(correo, metodo) {
  return solicitar('/recuperacion/solicitar', { metodo: 'POST', datos: { correo, metodo } })
}

export function restablecerPassword(datos) {
  return solicitar('/recuperacion/restablecer', { metodo: 'POST', datos })
}

export function consultarRecuperacion(token, signal) {
  return solicitar('/recuperacion/configuracion', { token, signal })
}

export function enviarVerificacion(token, canal, password) {
  return solicitar('/recuperacion/contactos', { token, metodo: 'POST', datos: { canal, password } })
}

export function confirmarContacto(token, canal, codigo) {
  return solicitar('/recuperacion/contactos/confirmar', { token, metodo: 'POST', datos: { canal, codigo } })
}

export function guardarPregunta(token, password, respuesta) {
  return solicitar('/recuperacion/pregunta', { token, metodo: 'PUT', datos: { password, respuesta } })
}
