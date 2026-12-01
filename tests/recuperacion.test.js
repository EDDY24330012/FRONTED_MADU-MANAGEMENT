import assert from 'node:assert/strict'
import test from 'node:test'
import { confirmarContacto, restablecerPassword, solicitarRecuperacion } from '../src/api/recuperacion.js'

test('la solicitud pública y el cambio por pregunta conservan el contrato sin emitir sesión', async (t) => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.headers.Authorization, undefined)
    calls.push([url, options.method, JSON.parse(options.body)])
    return Response.json({ success: true, data: null }, { status: url.endsWith('/solicitar') ? 202 : 200 })
  })

  const identity = { correo: 'persona@madu.example', metodo: 'pregunta' }
  const payload = {
    ...identity,
    codigo: '08263542',
    respuesta: 'Patio de pruebas',
    password_nueva: 'contrasena-nueva',
    password_nueva_confirmation: 'contrasena-nueva',
  }

  assert.equal(await solicitarRecuperacion(identity.correo, identity.metodo), null)
  assert.equal(await restablecerPassword(payload), null)
  assert.deepEqual(calls, [
    ['/api/recuperacion/solicitar', 'POST', identity],
    ['/api/recuperacion/restablecer', 'POST', payload],
  ])
})

test('la confirmación de contacto usa la sesión y conserva el código como cadena', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/recuperacion/contactos/confirmar')
    assert.equal(options.headers.Authorization, 'Bearer token-de-prueba')
    assert.deepEqual(JSON.parse(options.body), { canal: 'llamada', codigo: '08263542' })
    return Response.json({ success: true, data: { telefono_verificado: true } })
  })

  assert.deepEqual(await confirmarContacto('token-de-prueba', 'llamada', '08263542'), { telefono_verificado: true })
})
