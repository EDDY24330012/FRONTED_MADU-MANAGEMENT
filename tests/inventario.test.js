import assert from 'node:assert/strict'
import test from 'node:test'
import { filtrarAuditorias, filtrarMovimientos, filtrarProductos } from '../src/inventario/filtros.js'
import { ErrorMovimiento, prepararMovimiento } from '../src/inventario/movimientos.js'
import { resumirReporteInventario } from '../src/inventario/reportes.js'

const producto = {
  id: 3,
  activo: true,
  saldo_actual: '21.00',
  presentaciones: [{ id: 14, presentacion_id: 5, factor_conversion: '10.5000' }],
}
const salida = { producto, asignacionId: '14', cantidad: '1', tipo: 'salida' }

test('el movimiento usa el ID de asociación y redondea a centésimas', () => {
  const resultado = prepararMovimiento({
    ...salida,
    cantidad: '-0.25',
    tipo: 'ajuste',
    motivo: '  Merma  ',
    referencia: null,
    folio: '  INV-15 ',
  })

  assert.deepEqual(resultado, {
    datos: {
      producto: 3,
      producto_presentacion: 14,
      tipo: 'ajuste',
      cantidad: '-0.25',
      motivo: 'Merma',
      folio: 'INV-15',
    },
    cantidadBase: '-2.63',
    saldoAnterior: '21.00',
    saldoPosterior: '18.37',
  })
  assert.equal(prepararMovimiento({ ...salida, cantidad: '2' }).saldoPosterior, '0.00')
})

test('se rechazan la sobreventa, los ajustes sin motivo y el ID de catálogo', () => {
  for (const [cambios, campo] of [
    [{ cantidad: '2.01' }, 'cantidad'],
    [{ cantidad: '0' }, 'cantidad'],
    [{ tipo: 'ajuste', motivo: ' ' }, 'motivo'],
    [{ asignacionId: 5 }, 'producto_presentacion'],
    [{ producto: { ...producto, activo: false } }, 'producto'],
  ]) {
    assert.throws(
      () => prepararMovimiento({ ...salida, ...cambios }),
      (error) => error instanceof ErrorMovimiento && error.campo === campo,
    )
  }
})

test('los límites se comprueban después de convertir a unidad base', () => {
  for (const [cantidad, factor_conversion] of [['0.01', '0.0001'], ['99999999.99', '9999.9999']]) {
    assert.throws(
      () => prepararMovimiento({
        ...salida,
        tipo: 'entrada',
        cantidad,
        producto: { ...producto, presentaciones: [{ id: 14, factor_conversion }] },
      }),
      (error) => error instanceof ErrorMovimiento && error.campo === 'cantidad',
    )
  }
})

test('el filtro de stock bajo combina categoría y búsqueda e incluye el mínimo exacto', () => {
  const bajos = { nombre: 'Café', categoria_id: 1, activo: true, stock_min: 4, saldo_actual: '4.00' }
  const productos = [
    bajos,
    { ...bajos, saldo_actual: '4.01' },
    { ...bajos, saldo_actual: null },
    { ...bajos, activo: false },
    { ...bajos, categoria_id: 2 },
  ]

  assert.deepEqual(filtrarProductos(productos, { busqueda: 'CAFE', categoriaId: '1', stock: 'bajo' }), [bajos])
  assert.deepEqual(filtrarProductos(productos, { categoriaId: 1, stock: 'disponible' }), [productos[1]])
})

test('el historial filtra fechas inclusivas y combina tipo con búsqueda', () => {
  const fin = { tipo: 'ajuste', fecha: '2026-11-28 23:59:59', motivo: 'Conciliación' }
  const movimientos = [
    fin,
    { ...fin, fecha: '2026-11-29 00:00:00' },
    { ...fin, tipo: 'salida' },
    { ...fin, motivo: 'Merma' },
  ]

  assert.deepEqual(filtrarMovimientos(movimientos, {
    tipo: 'ajuste', desde: '2026-11-28', hasta: '2026-11-28', busqueda: 'conciliacion',
  }), [fin])
})

test('el historial combina producto, usuario y presentación además de filtros de texto', () => {
  const coincide = {
    producto_id: 7,
    presentacion_id: 3,
    usuario: 'Ana López',
    folio: 'ENT-100',
    referencia: 'Compra semanal',
  }
  const movimientos = [
    coincide,
    { ...coincide, producto_id: 8 },
    { ...coincide, presentacion_id: 4 },
    { ...coincide, usuario: 'Luis' },
  ]

  assert.deepEqual(filtrarMovimientos(movimientos, {
    productoId: '7',
    usuario: 'ana lópez',
    presentacionId: 3,
    busqueda: 'compra',
  }), [coincide])
})

test('el filtro de auditorías combina usuario, operación y fechas inclusivas', () => {
  const registro = { usuario: 12, operacion: 'ajuste', fecha: '2026-12-01T22:30:00Z' }
  const auditorias = [
    registro,
    { ...registro, operacion: 'entrada' },
    { ...registro, usuario: 13 },
    { ...registro, fecha: '2026-12-02T00:00:00Z' },
  ]

  assert.deepEqual(filtrarAuditorias(auditorias, {
    usuario: '12',
    operacion: 'ajuste',
    desde: '2026-12-01',
    hasta: '2026-12-01',
  }), [registro])
})

test('el reporte conserva unidades distintas y alinea indicadores con filas filtradas', () => {
  const reporte = {
    cantidades_por_producto: [
      { producto_id: 1, unidad_id: 2, tipo: 'entrada', movimientos: 2, cantidad_base: '8.00' },
      { producto_id: 1, unidad_id: 3, tipo: 'salida', movimientos: 1, cantidad_base: '2.00' },
      { producto_id: 2, unidad_id: 3, tipo: 'ajuste', movimientos: 1, cantidad_base: '-1.00' },
    ],
    existencias: [
      { id: 1, activo: true },
      { id: 2, activo: true },
      { id: 3, activo: false },
    ],
    productos_en_minimo: [1, 3],
  }

  const resumen = resumirReporteInventario(reporte, { productoId: '1' })
  assert.deepEqual(resumen.movimientos, { entradas: 2, salidas: 1, ajustes: 0, total: 3 })
  assert.deepEqual(resumen.cantidades.map((item) => item.unidad_id), [2, 3])
  assert.deepEqual(resumen.productos.map((item) => item.id), [1])
  assert.deepEqual(resumen.productosEnMinimo.map((item) => item.id), [1])
})
