import { useCallback, useRef, useState } from 'react'
import { Activity, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react'
import { ApiStatus, SearchField, SectionTitle } from '../components/MainViewComponents.jsx'
import PageHeading from '../components/PageHeading.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { filtrarMovimientos, filtrarProductos } from '../inventario/filtros.js'
import { prepararMovimiento } from '../inventario/movimientos.js'
import ViewShell from './ViewShell.jsx'
import './MovementsView.css'

const operaciones = [
  { tipo: 'entrada', nombre: 'Entrada', icon: ArrowDownToLine },
  { tipo: 'salida', nombre: 'Salida', icon: ArrowUpFromLine },
  { tipo: 'ajuste', nombre: 'Ajuste', icon: Activity },
]

function MovementForm({ api, producto, perfil, onSaved }) {
  const [tipo, setTipo] = useState('salida')
  const [sentido, setSentido] = useState('-')
  const [asignacionId, setAsignacionId] = useState('')
  const [cantidad, setCantidad] = useState('')
  const [motivo, setMotivo] = useState('')
  const [referencia, setReferencia] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [ultimo, setUltimo] = useState(null)
  const attempt = useRef(null)
  const presentaciones = producto.presentaciones?.filter(({ activo }) => activo !== false) ?? []
  const asignacion = presentaciones.find(({ id }) => String(id) === asignacionId)
    ?? (presentaciones.length === 1 ? presentaciones[0] : null)
  const saldo = ultimo?.saldo_posterior ?? producto.saldo_actual

  function prepare() {
    return prepararMovimiento({
      producto: { ...producto, presentaciones, saldo_actual: saldo },
      asignacionId: asignacion?.id,
      tipo,
      cantidad: tipo === 'ajuste' && sentido === '-' ? `-${cantidad}` : cantidad,
      motivo,
      referencia,
    })
  }

  let preview
  if (asignacion && Number(cantidad) > 0) {
    try {
      preview = prepare()
    } catch {
      // The form reports the validation message when submitted.
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    setError('')
    try {
      const { datos } = prepare()
      const fingerprint = JSON.stringify(datos)
      if (attempt.current?.fingerprint !== fingerprint) {
        const bytes = crypto.getRandomValues(new Uint8Array(16))
        const folio = `MOV-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`
        attempt.current = { fingerprint, folio }
      }
      const { folio } = attempt.current
      setPending(true)
      let movimiento
      try {
        movimiento = await api.movimientos.registrar({ ...datos, folio })
      } catch (failure) {
        if (failure.status && failure.status < 500 && !failure.errores?.folio) throw failure
        const historial = await api.movimientos.listar().catch(() => [])
        movimiento = historial.find((item) => item.folio === folio)
        if (!movimiento) throw failure
      }
      attempt.current = null
      setUltimo(movimiento)
      setCantidad('')
      setMotivo('')
      setReferencia('')
      onSaved()
    } catch (failure) {
      setError(failure.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="work-area">
      <form className="form-card" aria-label="Formulario de movimiento" onSubmit={submit}>
        <div className="card-topline"><div><span className="card-kicker">NUEVO REGISTRO</span><h2>{producto.nombre}</h2></div><code>{producto.coding}</code></div>
        <fieldset className="movement-fields" disabled={pending || !presentaciones.length}>
          <legend className="operation-label">Tipo de operación</legend>
          <div className="operation-switch">
            {operaciones.map(({ tipo: opcion, nombre, icon: Icon }) => (
              <button key={opcion} className={`operation-option operation-${opcion}${tipo === opcion ? ' selected' : ''}`} type="button" aria-pressed={tipo === opcion} onClick={() => setTipo(opcion)}>
                <span className="operation-icon"><Icon size={18} /></span><strong>{nombre}</strong>
              </button>
            ))}
          </div>
          <div className="fields-grid product-grid">
            {tipo === 'ajuste' && <>
              <label className="main-form-field">Sentido del ajuste<select value={sentido} onChange={(event) => setSentido(event.target.value)}><option value="-">Merma</option><option value="+">Sobrante</option></select></label>
              <label className="main-form-field">Motivo del ajuste<input value={motivo} onChange={(event) => setMotivo(event.target.value)} maxLength={255} required /></label>
            </>}
            <label className="main-form-field">Presentación<select value={asignacion?.id ?? ''} onChange={(event) => setAsignacionId(event.target.value)} required>
              <option value="" disabled>Seleccionar presentación</option>
              {presentaciones.map((item) => <option key={item.id} value={item.id}>{item.nombre} × {item.factor_conversion}</option>)}
            </select></label>
            <label className="main-form-field">Cantidad<input type="number" step="0.01" min="0.01" max="99999999.99" required value={cantidad} onChange={(event) => setCantidad(event.target.value)} /></label>
            <label className="main-form-field full-field">Referencia documental<input value={referencia} onChange={(event) => setReferencia(event.target.value)} maxLength={255} /></label>
          </div>
          <div className="form-footer"><button className="main-button primary" type="submit">{pending ? 'Registrando…' : 'Registrar movimiento'}</button></div>
        </fieldset>
        {!presentaciones.length && <p className="session-error" role="alert">Este producto no tiene presentaciones activas asignadas.</p>}
        {error && <p className="session-error" role="alert">{error}</p>}
        {ultimo && <p className="success-message" role="status">Movimiento registrado con folio {ultimo.folio}.</p>}
      </form>
      <aside className="summary-column">
        <section className="summary-card balance-summary">
          <h2>Resumen</h2>
          <p>Saldo actual <strong>{saldo} {producto.unidad}</strong></p>
          {preview && <>
            <p>Cantidad en unidad base <strong>{preview.cantidadBase} {producto.unidad}</strong></p>
            <p>Saldo estimado <strong>{preview.saldoPosterior} {producto.unidad}</strong></p>
          </>}
          <p>Operador <strong>{perfil}</strong></p>
        </section>
      </aside>
    </div>
  )
}

export default function MovementsView({ api, ...shellProps }) {
  const [busqueda, setBusqueda] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')
  const productos = useApiData(api.productos.listar)
  const historial = useApiData(api.movimientos.listar)
  const activos = filtrarProductos(productos.data ?? [], { soloActivos: true })
  const disponibles = filtrarProductos(activos, { busqueda })
  const seleccionado = activos.find(({ id }) => String(id) === selectedId)
  if (seleccionado && !disponibles.includes(seleccionado)) disponibles.unshift(seleccionado)
  const loadProduct = useCallback((signal) => selectedId ? api.productos.obtener(selectedId, signal) : Promise.resolve(null), [api, selectedId])
  const detalle = useApiData(loadProduct)
  const movimientos = filtrarMovimientos(historial.data ?? [], { tipo: filtroTipo })

  return (
    <ViewShell {...shellProps} activeItem="Registro de movimientos" title="Movimientos">
      <PageHeading eyebrow="INVENTARIO" title="Registro de movimientos" description="Registra entradas, salidas y ajustes de inventario." />
      <ApiStatus result={productos} />
      {productos.data && (
        <div className="product-search-toolbar">
          <SearchField placeholder="Buscar producto por nombre o SKU" value={busqueda} onChange={setBusqueda} />
          <label className="product-filter">Producto
            <select aria-label="Producto" value={seleccionado ? selectedId : ''} onChange={(event) => setSelectedId(event.target.value)}>
              <option value="">Seleccionar producto</option>
              {disponibles.map((item) => <option key={item.id} value={item.id}>{item.nombre} · {item.coding}</option>)}
            </select>
          </label>
          {!disponibles.length && <p>No se encontraron productos activos.</p>}
        </div>
      )}
      {selectedId && <ApiStatus result={detalle} />}
      {detalle.data && <MovementForm key={detalle.data.id} api={api} producto={detalle.data} perfil={shellProps.profileName} onSaved={historial.reload} />}
      <section className="main-surface">
        <SectionTitle title="Historial de movimientos" action={
          <select className="main-filter-button" aria-label="Tipo de movimiento en historial" value={filtroTipo} onChange={(event) => setFiltroTipo(event.target.value)}>
            <option value="">Todos los movimientos</option>
            {operaciones.map(({ tipo, nombre }) => <option key={tipo} value={tipo}>{nombre}</option>)}
          </select>
        } />
        <ApiStatus result={historial} />
        {historial.data && (
          <div className="main-table-wrap">
            <table className="main-table">
              <thead><tr><th>Folio</th><th>Producto</th><th>Tipo</th><th>Cantidad base</th><th>Saldo final</th><th>Fecha</th></tr></thead>
              <tbody>{movimientos.map((item) => (
                <tr key={item.id}>
                  <td><code>{item.folio}</code></td><td>{item.producto}</td><td>{item.tipo}</td><td>{item.cantidad_base}</td><td>{item.saldo_posterior}</td><td>{item.fecha}</td>
                </tr>
              ))}</tbody>
            </table>
            {!movimientos.length && <p className="main-table-footer">No hay movimientos para mostrar.</p>}
          </div>
        )}
      </section>
    </ViewShell>
  )
}
