import { useCallback, useRef, useState } from 'react'
import { Activity, ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Boxes, Check, FileText, Minus, Package, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { ApiStatus, SectionTitle } from '../components/MainViewComponents.jsx'
import CancelButton from '../components/CancelButton.jsx'
import PageHeading from '../components/PageHeading.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { filtrarMovimientos, filtrarProductos } from '../inventario/filtros.js'
import { prepararMovimiento } from '../inventario/movimientos.js'
import ViewShell from './ViewShell.jsx'
import './MovementsView.css'

const operaciones = [
  { tipo: 'entrada', nombre: 'Entrada', subtipo: 'RECEPCIÓN', icon: ArrowDownToLine },
  { tipo: 'salida', nombre: 'Salida', subtipo: 'DESPACHO', icon: ArrowUpFromLine },
  { tipo: 'ajuste', nombre: 'Ajuste', subtipo: 'AUDITORÍA', icon: Activity },
]

function MovementForm({ api, producto, perfil, onSaved, initialType }) {
  const [tipo, setTipo] = useState(initialType)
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

  function reset() {
    setCantidad('')
    setMotivo('')
    setReferencia('')
    setError('')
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
      reset()
      onSaved()
    } catch (failure) {
      setError(failure.message)
    } finally {
      setPending(false)
    }
  }

  const operacion = operaciones.find((item) => item.tipo === tipo).nombre
  const descuenta = tipo === 'salida' || (tipo === 'ajuste' && sentido === '-')

  return (
    <div className="work-area">
      <form className="form-card" aria-label="Formulario de movimiento" onSubmit={submit}>
        <div className="card-topline"><div><span className="card-kicker">NUEVO REGISTRO</span><h2>Detalle del movimiento</h2></div><span className="draft-pill"><span />Borrador</span></div>
        <div className="form-divider" />
        <fieldset className="movement-fields" disabled={pending || !presentaciones.length}>
          <legend className="operation-label">TIPO DE OPERACIÓN</legend>
          <div className="operation-switch" role="group" aria-label="Tipo de operación">
            {operaciones.map(({ tipo: opcion, nombre, subtipo, icon: Icon }) => (
              <button key={opcion} className={`operation-option operation-${opcion}${opcion === 'ajuste' ? ` adjustment-${sentido === '-' ? 'negative' : 'positive'}` : ''}${tipo === opcion ? ' selected' : ''}`} type="button" aria-pressed={tipo === opcion} onClick={() => setTipo(opcion)}>
                <span className="operation-icon"><Icon size={18} /></span>
                <span className="operation-text"><strong>{nombre}</strong><small>{subtipo}</small></span>
                {tipo === opcion && <Check className="operation-check" size={15} />}
              </button>
            ))}
          </div>
          {tipo === 'ajuste' && <div className="adjustment-direction-field">
            <span className="field-label">Sentido contable del ajuste <b>*</b></span>
            <div className="adjustment-direction-switch" role="group" aria-label="Sentido contable del ajuste">
              <button className={`adjustment-direction-option negative${sentido === '-' ? ' selected' : ''}`} type="button" aria-pressed={sentido === '-'} onClick={() => setSentido('-')}><Minus size={17} />Merma</button>
              <button className={`adjustment-direction-option positive${sentido === '+' ? ' selected' : ''}`} type="button" aria-pressed={sentido === '+'} onClick={() => setSentido('+')}><Plus size={17} />Sobrante</button>
            </div>
          </div>}
          <div className="fields-grid product-grid">
            <div className="field full-field">
              <span className="field-label">Producto en catálogo</span>
              <div className="field-control product-control">
                <span className="product-thumbnail"><Boxes size={19} /></span>
                <span className="product-info"><strong>{producto.nombre}</strong><small>SKU: {producto.coding}</small></span>
                <span className="stock-chip"><i />{saldo} {producto.unidad}</span>
              </div>
            </div>
            <label className="field">
              <span className="field-label">Referencia documental</span>
              <span className="field-control reference-control"><FileText size={16} /><input value={referencia} onChange={(event) => setReferencia(event.target.value)} maxLength={255} /></span>
            </label>
            {tipo === 'ajuste' && <label className="main-form-field"><span className="field-label">Motivo del ajuste <b>*</b></span><input value={motivo} onChange={(event) => setMotivo(event.target.value)} maxLength={255} required /></label>}
            <div className="field full-field">
              <span className="field-label">Unidad de medida y volumen <b>*</b></span>
              <div className="unit-selector" role="group" aria-label="Presentación">
                {presentaciones.map((item) => (
                  <button key={item.id} className={`unit-option${item.id === asignacion?.id ? ' chosen' : ''}`} type="button" aria-pressed={item.id === asignacion?.id} onClick={() => setAsignacionId(String(item.id))}>
                    <span className="unit-icon"><Package size={16} /></span><span><strong>{item.nombre}</strong><small>× {item.factor_conversion}</small></span>
                    {item.id === asignacion?.id && <span className="unit-radio" />}
                  </button>
                ))}
              </div>
            </div>
            <label className="field quantity-field">
              <span className="field-label">Cantidad <b>*</b></span>
              <span className="quantity-control">
                <input aria-label="Cantidad" type="number" step="0.01" min="0.01" max="99999999.99" required value={cantidad} onChange={(event) => setCantidad(event.target.value)} />
                <span>{asignacion?.nombre}</span>
              </span>
            </label>
            <div className="equivalence-card">
              <div className="equivalence-top"><span className="equivalence-icon"><ArrowLeftRight size={15} /></span><span>EQUIVALENCIA LOGÍSTICA</span></div>
              <div className="equivalence-equation"><strong>{cantidad || '0'}</strong><span>× {asignacion?.factor_conversion ?? '—'}</span><ArrowLeftRight size={14} /><strong className="equivalence-total">{preview?.cantidadBase ?? '—'} {producto.unidad}</strong></div>
            </div>
          </div>
          <div className="form-footer">
            <span className="required-note"><b>*</b> Campos obligatorios</span>
            <div className="form-actions"><CancelButton onClick={() => { reset() }} /><button className="submit-button" type="submit"><Check size={16} />{pending ? 'Registrando…' : `Confirmar y Guardar ${operacion}`}</button></div>
          </div>
        </fieldset>
        {!presentaciones.length && <p className="session-error" role="alert">Este producto no tiene presentaciones activas asignadas.</p>}
        {error && <p className="session-error" role="alert">{error}</p>}
        {ultimo && <p className="success-message" role="status">Movimiento registrado con folio {ultimo.folio}.</p>}
      </form>
      <aside className="summary-column">
        <section className="summary-card balance-summary">
          <div className="summary-heading balance-heading"><span className="summary-icon"><FileText size={17} /></span><span>Resumen</span></div>
          <div className="balance-row current-stock"><span className="balance-label"><Package size={13} />Existencia actual</span><span className="balance-value"><strong>{saldo} {producto.unidad}</strong></span></div>
          <div className={`balance-row adjustment-row ${descuenta ? 'negative' : 'positive'}`}>
            <span className="balance-label">{operacion}</span><span className="balance-value"><strong>{preview?.cantidadBase ?? '—'} {producto.unidad}</strong></span>
          </div>
          <div className="balance-row conversion-row"><span className="balance-label"><ArrowLeftRight size={13} />Factor de conversión</span><span className="balance-value">{asignacion?.factor_conversion ?? '—'}</span></div>
          <div className="balance-divider" />
          <div className="posterior-card">
            <div className="posterior-top"><strong>SALDO POSTERIOR ESTIMADO</strong></div>
            <div className="posterior-total"><strong>{preview?.saldoPosterior ?? saldo}</strong><span>{producto.unidad}</span></div>
          </div>
          <div className="registration-details"><div><span>Operador responsable</span><strong>{perfil}</strong></div></div>
        </section>
      </aside>
    </div>
  )
}

export default function MovementsView({ api, initialType, ...shellProps }) {
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('')
  const [stock, setStock] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')
  const productos = useApiData(api.productos.listar)
  const historial = useApiData(api.movimientos.listar)
  const activos = filtrarProductos(productos.data ?? [], { soloActivos: true })
  const categorias = new Map(activos.filter(({ categoria_id }) => categoria_id != null).map((item) => [item.categoria_id, item.categoria]))
  const disponibles = filtrarProductos(activos, { busqueda, categoriaId: categoria || undefined, stock })
  const loadProduct = useCallback((signal) => selectedId ? api.productos.obtener(selectedId, signal) : Promise.resolve(null), [api, selectedId])
  const detalle = useApiData(loadProduct)
  const movimientos = filtrarMovimientos(historial.data ?? [], { tipo: filtroTipo })

  return (
    <ViewShell {...shellProps} activeItem="Registro de movimientos" title="Movimientos">
      <PageHeading eyebrow="INVENTARIO" title="Registro de movimientos" description="Registra entradas, salidas y ajustes de inventario." />
      <ApiStatus result={productos} />
      {productos.data && <>
        <section className="product-search-toolbar" aria-label="Buscador de productos">
          <label className="product-search-input"><Search size={15} /><input aria-label="Buscar producto por nombre o SKU" type="search" value={busqueda} onChange={(event) => setBusqueda(event.target.value)} placeholder="Buscar producto por nombre o SKU..." /></label>
          <label className="product-filter"><SlidersHorizontal size={14} />Categoría<select aria-label="Categoría" value={categoria} onChange={(event) => setCategoria(event.target.value)}>
            <option value="">Todas</option>{[...categorias].map(([id, nombre]) => <option value={id} key={id}>{nombre ?? id}</option>)}
          </select></label>
          <label className="product-filter">Stock<select aria-label="Stock" value={stock} onChange={(event) => setStock(event.target.value)}>
            <option value="">Todos</option><option value="bajo">Bajo</option><option value="disponible">Disponible</option>
          </select></label>
          <span className="product-results-count">{disponibles.length} productos</span>
        </section>
        <div className="product-search-results" aria-label="Resultados de productos">
          {disponibles.map((item) => (
            <button type="button" key={item.id} aria-pressed={selectedId === String(item.id)} onClick={() => setSelectedId(String(item.id))}>
              <span className="product-thumbnail"><Boxes size={19} /></span>
              <span className="product-info"><strong>{item.nombre}</strong><small>SKU: {item.coding}</small></span>
              <span className={`search-stock-chip ${item.stock_min != null && Number(item.saldo_actual) <= Number(item.stock_min) ? 'bajo' : 'disponible'}`}><i />{item.saldo_actual} {item.unidad}</span>
            </button>
          ))}
          {!disponibles.length && <p className="no-product-results">No se encontraron productos activos.</p>}
        </div>
      </>}
      {selectedId && <ApiStatus result={detalle} />}
      {detalle.data && <MovementForm key={detalle.data.id} api={api} initialType={initialType} producto={detalle.data} perfil={shellProps.profileName} onSaved={() => { historial.reload(); productos.reload() }} />}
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
