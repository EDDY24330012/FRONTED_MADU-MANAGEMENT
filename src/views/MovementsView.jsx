import { useEffect, useState } from 'react'
import { Check, RefreshCw } from 'lucide-react'
import { reportarError, mensajeCampo } from '../inventario/errores.js'

const nombreTipo = { entrada: 'Entrada', salida: 'Salida', ajuste: 'Ajuste' }

function esAbortado(error) {
  return error?.name === 'AbortError'
}

function formatoSaldo(valor) {
  return Number(valor ?? 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function InventoryMovements({ api, onUnauthorized, rol }) {
  const [productos, setProductos] = useState([])
  const [movimientos, setMovimientos] = useState([])
  const [productoId, setProductoId] = useState('')
  const [asignacionId, setAsignacionId] = useState('')
  const [tipo, setTipo] = useState('entrada')
  const [cantidad, setCantidad] = useState('1')
  const [motivo, setMotivo] = useState('')
  const [referencia, setReferencia] = useState('')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [resultado, setResultado] = useState(null)
  const [errorMovimiento, setErrorMovimiento] = useState(null)

  async function cargarDatos(signal, mostrarCarga = false) {
    if (mostrarCarga) setCargando(true)

    try {
      const [listaProductos, listaMovimientos] = await Promise.all([
        api.productos.listar(signal),
        api.movimientos.listar(signal),
      ])
      setProductos(listaProductos)
      setMovimientos(listaMovimientos)
      setProductoId((actual) => (
        listaProductos.some((producto) => String(producto.id) === actual && producto.activo)
          ? actual
          : String(listaProductos.find((producto) => producto.activo)?.id ?? '')
      ))
    } catch (requestError) {
      if (!esAbortado(requestError)) reportarError(requestError, onUnauthorized, setError)
    } finally {
      if (mostrarCarga) setCargando(false)
    }
  }

  useEffect(() => {
    const controlador = new AbortController()
    let activo = true
    async function cargarInicial() {
      try {
        const [listaProductos, listaMovimientos] = await Promise.all([
          api.productos.listar(controlador.signal),
          api.movimientos.listar(controlador.signal),
        ])
        if (!activo) return
        setProductos(listaProductos)
        setMovimientos(listaMovimientos)
        setProductoId((actual) => (
          listaProductos.some((item) => String(item.id) === actual && item.activo)
            ? actual
            : String(listaProductos.find((item) => item.activo)?.id ?? '')
        ))
      } catch (requestError) {
        if (activo && !esAbortado(requestError)) reportarError(requestError, onUnauthorized, setError)
      } finally {
        if (activo) setCargando(false)
      }
    }

    void cargarInicial()
    return () => controlador.abort()
  }, [api, onUnauthorized])

  const productosActivos = productos.filter((producto) => producto.activo)
  const producto = productosActivos.find((item) => String(item.id) === productoId)
  const presentaciones = (producto?.presentaciones ?? []).filter((item) => item.activo)
  const asignacion = presentaciones.find((item) => String(item.id) === asignacionId) ?? presentaciones[0]

  async function guardarMovimiento(event) {
    event.preventDefault()
    setError('')
    setErrorMovimiento(null)
    setResultado(null)

    const valorCantidad = Number(cantidad)
    if (!producto || !asignacion) {
      setError('Selecciona un producto y una presentación activa.')
      return
    }
    if (!Number.isFinite(valorCantidad) || valorCantidad === 0 || (tipo !== 'ajuste' && valorCantidad < 0)) {
      setError('La cantidad debe ser positiva para entradas y salidas, y distinta de cero para ajustes.')
      return
    }
    if (tipo === 'ajuste' && !motivo.trim()) {
      setError('Escribe el motivo del ajuste.')
      return
    }

    const datos = {
      producto: Number(producto.id),
      producto_presentacion: Number(asignacion.id),
      tipo,
      cantidad: cantidad.trim(),
    }
    if (motivo.trim()) datos.motivo = motivo.trim()
    if (referencia.trim()) datos.referencia = referencia.trim()

    setGuardando(true)
    try {
      const movimiento = await api.movimientos.registrar(datos)
      setResultado(movimiento)
      setCantidad('1')
      setMotivo('')
      setReferencia('')
      await cargarDatos(undefined, false)
    } catch (requestError) {
      if (requestError?.status === 400) {
        setErrorMovimiento(requestError)
      }
      reportarError(requestError, onUnauthorized, setError)
      if (requestError?.status === 400) {
        await cargarDatos(undefined, false)
      }
    } finally {
      setGuardando(false)
    }
  }

  return (
    <section className="management-page">
      <header className="management-heading">
        <div>
          <span className="management-eyebrow">INVENTARIO</span>
          <h1>Movimientos</h1>
          <p>Registra entradas, salidas y ajustes sobre existencias vigentes.</p>
        </div>
        <button className="secondary-button" disabled={cargando} onClick={() => { setError(''); cargarDatos(undefined, true) }} type="button">
          <RefreshCw size={15} aria-hidden="true" />
          Actualizar
        </button>
      </header>

      {error && <p className="feedback-message error" role="alert">{error}</p>}
      {resultado && (
        <div className="feedback-message success" role="status">
          <Check size={16} aria-hidden="true" />
          Movimiento {resultado.folio} guardado. Saldo anterior: {formatoSaldo(resultado.saldo_anterior)} · Saldo posterior: {formatoSaldo(resultado.saldo_posterior)}.
        </div>
      )}

      <div className="movement-layout">
        <form className="management-card movement-form" onSubmit={guardarMovimiento}>
          <h2>Registrar movimiento</h2>
          {cargando ? (
            <p className="empty-state" role="status">Cargando productos y saldos…</p>
          ) : productosActivos.length === 0 ? (
            <p className="empty-state">No hay productos activos para mover.</p>
          ) : (
            <>
              <label className="form-field">
                <span>Tipo de movimiento</span>
                <select value={tipo} onChange={(event) => { setTipo(event.target.value); setResultado(null) }}>
                  <option value="entrada">Entrada</option>
                  <option value="salida">Salida</option>
                  {rol === 'administrador' && <option value="ajuste">Ajuste (solo administrador)</option>}
                </select>
              </label>
              <label className="form-field">
                <span>Producto</span>
                <select value={productoId} onChange={(event) => { setProductoId(event.target.value); setAsignacionId('') }} required>
                  {productosActivos.map((item) => <option key={item.id} value={item.id}>{item.nombre} · {item.coding}</option>)}
                </select>
              </label>
              <label className="form-field">
                <span>Presentación</span>
                <select value={asignacion?.id ?? ''} onChange={(event) => setAsignacionId(event.target.value)} disabled={presentaciones.length === 0} required>
                  {presentaciones.map((item) => (
                    <option key={item.id} value={item.id}>{item.nombre} · factor {item.factor_conversion}</option>
                  ))}
                </select>
                {presentaciones.length === 0 && <small className="field-error">Este producto no tiene presentaciones activas asignadas.</small>}
              </label>
              {producto && (
                <div className="stock-callout">
                  <span>Saldo actual confirmado por Laravel</span>
                  <strong>{formatoSaldo(producto.saldo_actual)} {producto.unidad}</strong>
                  <small>Mínimo: {formatoSaldo(producto.stock_min)} {producto.unidad}</small>
                </div>
              )}
              <label className="form-field">
                <span>Cantidad ({asignacion?.nombre ?? 'presentación'})</span>
                <input
                  inputMode="decimal"
                  max="99999999.99"
                  min={tipo === 'ajuste' ? '-99999999.99' : '0.01'}
                  onChange={(event) => setCantidad(event.target.value)}
                  required
                  step="0.01"
                  type="number"
                  value={cantidad}
                />
              </label>
              {tipo === 'ajuste' && (
                <label className="form-field">
                  <span>Motivo del ajuste</span>
                  <input maxLength={255} onChange={(event) => setMotivo(event.target.value)} required value={motivo} />
                  {mensajeCampo(errorMovimiento, 'motivo') && <small className="field-error">{mensajeCampo(errorMovimiento, 'motivo')}</small>}
                </label>
              )}
              <label className="form-field">
                <span>Referencia (opcional)</span>
                <input maxLength={255} onChange={(event) => setReferencia(event.target.value)} value={referencia} />
                {mensajeCampo(errorMovimiento, 'referencia') && <small className="field-error">{mensajeCampo(errorMovimiento, 'referencia')}</small>}
              </label>
              {mensajeCampo(errorMovimiento, 'cantidad') && <p className="field-error" role="alert">{mensajeCampo(errorMovimiento, 'cantidad')}</p>}
              <button className="primary-button" disabled={guardando || !asignacion} type="submit">
                {guardando ? 'Guardando…' : 'Registrar movimiento'}
              </button>
            </>
          )}
        </form>

        <section className="management-card movement-history">
          <div className="card-title-row">
            <div><h2>Últimos movimientos</h2><p>El saldo posterior se obtiene de la respuesta del API.</p></div>
          </div>
          {cargando ? (
            <p className="empty-state" role="status">Cargando historial…</p>
          ) : movimientos.length === 0 ? (
            <p className="empty-state">Todavía no hay movimientos registrados.</p>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th>Saldo posterior</th></tr></thead>
                <tbody>
                  {movimientos.slice(0, 10).map((item) => (
                    <tr key={item.id}>
                      <td>{item.fecha}</td>
                      <td><strong>{item.producto}</strong><small>{item.folio}</small></td>
                      <td><span className={`status-pill ${item.tipo}`}>{nombreTipo[item.tipo] ?? item.tipo}</span></td>
                      <td>{formatoSaldo(item.saldo_posterior)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
