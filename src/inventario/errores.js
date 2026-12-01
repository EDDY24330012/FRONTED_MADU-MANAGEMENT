export function reportarError(error, onUnauthorized, setError) {
  if (error?.status === 401) {
    onUnauthorized(error)
    return
  }

  setError(error instanceof Error ? error.message : 'No se pudo completar la solicitud.')
}

export function mensajeCampo(error, campo) {
  const mensajes = error?.errores?.[campo]
  return Array.isArray(mensajes) ? mensajes[0] : ''
}
