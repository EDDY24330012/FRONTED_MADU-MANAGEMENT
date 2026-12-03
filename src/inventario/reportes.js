export function resumirReporteInventario(reporte, { productoId = '', tipo = '' } = {}) {
  const cantidades = (reporte?.cantidades_por_producto ?? []).filter((fila) => (
    (!productoId || String(fila.producto_id) === String(productoId))
      && (!tipo || fila.tipo === tipo)
  ))
  const movimientos = cantidades.reduce((totales, fila) => {
    if (fila.tipo in totales) totales[fila.tipo] += Number(fila.movimientos) || 0
    return totales
  }, { entrada: 0, salida: 0, ajuste: 0 })
  const productos = (reporte?.existencias ?? []).filter((producto) => (
    producto.activo && (!productoId || String(producto.id) === String(productoId))
  ))
  const idsEnMinimo = new Set((reporte?.productos_en_minimo ?? []).map(String))

  return {
    cantidades,
    movimientos: {
      entradas: movimientos.entrada,
      salidas: movimientos.salida,
      ajustes: movimientos.ajuste,
      total: movimientos.entrada + movimientos.salida + movimientos.ajuste,
    },
    productos,
    productosEnMinimo: productos.filter((producto) => idsEnMinimo.has(String(producto.id))),
  }
}
