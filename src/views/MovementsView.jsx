import { useCallback, useRef, useState } from 'react'
import { Activity, ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Boxes, Check, ChevronDown, FileText, Minus, Package, Plus, Search, SlidersHorizontal } from 'lucide-react'
import Sidebar from '../components/Sidebar.jsx'
import MainContent from '../components/MainContent.jsx'
import PageHeading from '../components/PageHeading.jsx'
import CancelButton from '../components/CancelButton.jsx'
import ConfirmButton from '../components/ConfirmButton.jsx'
import { ApiStatus } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import { filtrarProductos } from '../inventario/filtros.js'
import { prepararMovimiento } from '../inventario/movimientos.js'
import './MovementsView.css'

export default function InventoryMovements({ api, initialType, isAdmin, onNavigate, profileName, sessionError, topbarActions }) {
  const [operation, setOperation] = useState(initialType === 'entrada' ? 'Entrada' : 'Salida')
  const [adjustmentSign, setAdjustmentSign] = useState('negative')
  const [unidadElegida, setUnidadElegida] = useState(null)
  const [quantity, setQuantity] = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [category, setCategory] = useState('Todas')
  const [stockType, setStockType] = useState('Todos')
  const [selectedId, setSelectedId] = useState(null)
  const [showProducts, setShowProducts] = useState(false)
  const [reference, setReference] = useState('')
  const [motivo, setMotivo] = useState('')
  const [saved, setSaved] = useState(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [ultimo, setUltimo] = useState(null)
  const attempt = useRef(null)
  const form = useRef(null)

  const productos = useApiData(api.productos.listar)
  const activos = filtrarProductos(productos.data ?? [], { soloActivos: true })
  const categorias = new Map(activos.filter(({ categoria_id }) => categoria_id != null).map((item) => [item.categoria_id, item.categoria]))
  const filteredProducts = filtrarProductos(activos, {
    busqueda: productSearch,
    categoriaId: category === 'Todas' ? undefined : category,
    stock: stockType === 'Todos' ? undefined : stockType.toLowerCase(),
  })
  const productId = selectedId ?? String(activos[0]?.id ?? '')
  const load = useCallback((signal) => productId ? api.productos.obtener(productId, signal) : Promise.resolve(null), [api, productId])
  const detalle = useApiData(load)
  const producto = detalle.data
  const presentaciones = producto?.presentaciones?.filter(({ activo }) => activo !== false) ?? []
  const asignacion = presentaciones.find((item) => item.id === unidadElegida) ?? presentaciones[0]
  const unit = asignacion?.nombre ?? '—'
  const saldo = ultimo && ultimo.productId === productId ? ultimo.movimiento.saldo_posterior : producto?.saldo_actual
  const unidadBase = producto?.unidad ?? ''
  const tipo = operation.toLowerCase()
  const isPositive = operation === 'Entrada' || (operation === 'Ajuste' && adjustmentSign === 'positive')

  function prepare() {
    return prepararMovimiento({
      producto: producto && { ...producto, presentaciones, saldo_actual: saldo },
      asignacionId: asignacion?.id,
      tipo,
      cantidad: tipo === 'ajuste' && adjustmentSign === 'negative' ? `-${quantity}` : quantity,
      motivo,
      referencia: reference,
    })
  }

  let preview
  if (asignacion && Number(quantity) > 0) {
    try {
      preview = prepare()
    } catch {
      // Submit shows the validation message for the current draft.
    }
  }

  function reset() {
    setQuantity('')
    setMotivo('')
    setReference('')
    setSaved(null)
    setError('')
  }

  function selectProduct(id) {
    setSelectedId(String(id))
    setUnidadElegida(null)
    setShowProducts(false)
    setProductSearch('')
    setCategory('Todas')
    setStockType('Todos')
    reset()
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
      setSelectedId(productId)
      setUltimo({ productId, movimiento })
      reset()
      setSaved(movimiento)
      productos.reload()
    } catch (failure) {
      setError(failure.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="inventory-shell">
      <Sidebar isAdmin={isAdmin} activeItem="Registro de movimientos" onNavigate={onNavigate} profileName={profileName} />
      <MainContent
        breadcrumbs={{ section: 'Inventario', page: 'Movimientos' }}
        branch="Sucursal Torreón"
        topbarActions={topbarActions}
        footer={<footer className="page-footer"><span>© 2026 Distribuciones MADU</span><span>Inventario <b>·</b> v2.4.0</span></footer>}
      >
          {sessionError && <p className="session-error" role="alert">{sessionError}</p>}
          <PageHeading
            eyebrow="MOVIMIENTOS"
            title="Registro de Movimientos"
            description="Captura de entradas, despachos y conciliaciones con trazabilidad de lote y factor de conversión."
            actions={
              <>
                <CancelButton variant="heading" showIcon disabled={pending} onClick={() => { reset() }} />
                <span className="draft-pill heading-draft"><span />Borrador</span>
                <ConfirmButton variant="heading" operation={operation} disabled={pending || !asignacion} onClick={() => form.current?.requestSubmit()} />
              </>
            }
          />

          <ApiStatus result={productos} />
          {productId && <ApiStatus result={detalle} />}
          <section className="product-search-toolbar" aria-label="Buscador de productos">
            <label className="product-search-input">
              <Search size={15} />
              <input type="search" disabled={pending} value={productSearch} onFocus={() => setShowProducts(true)} onChange={(event) => setProductSearch(event.target.value)} placeholder="Buscar producto por nombre o SKU..." />
            </label>
            <label className="product-filter">
              <SlidersHorizontal size={14} />
              <span>Categoría</span>
              <select disabled={pending} value={category} onChange={(event) => setCategory(event.target.value)}>
                <option>Todas</option>
                {[...categorias].map(([id, name]) => <option key={id} value={id}>{name ?? id}</option>)}
              </select>
              <ChevronDown size={14} />
            </label>
            <label className="product-filter">
              <Package size={14} />
              <span>Tipo de stock</span>
              <select disabled={pending} value={stockType} onChange={(event) => setStockType(event.target.value)}>
                <option>Todos</option>
                <option>Disponible</option>
                <option>Bajo</option>
              </select>
              <ChevronDown size={14} />
            </label>
            <span className="product-results-count">{filteredProducts.length} producto{filteredProducts.length === 1 ? '' : 's'}</span>
          </section>
          {(showProducts || productSearch || category !== 'Todas' || stockType !== 'Todos') && (
            <div className="product-search-results" role="listbox" aria-label="Resultados de productos">
              {filteredProducts.map((product) => (
                <button key={product.id} disabled={pending} type="button" role="option" aria-selected={productId === String(product.id)} onClick={() => selectProduct(product.id)}>
                  <span className="product-thumbnail"><Boxes size={19} /></span>
                  <span className="product-info"><strong>{product.nombre}</strong><small>SKU: {product.coding}</small></span>
                  <span className={`search-stock-chip ${product.stock_min != null && Number(product.saldo_actual) <= Number(product.stock_min) ? 'bajo' : 'disponible'}`}><i />{product.saldo_actual} {product.unidad}</span>
                </button>
              ))}
              {filteredProducts.length === 0 && <p className="no-product-results">No se encontraron productos con los filtros seleccionados.</p>}
            </div>
          )}

          <div className="work-area">
            <form className="form-card" ref={form} aria-label="Formulario de movimiento" onSubmit={submit}>
              <div className="card-topline"><div><span className="card-kicker">NUEVO REGISTRO</span><h2>Detalle del movimiento</h2></div><span className="draft-pill"><span />Borrador</span></div>
              <div className="form-divider" />
              <fieldset className="movement-fields" disabled={pending}>
              <div className="operation-label">TIPO DE OPERACIÓN</div>
              <div className="operation-switch" role="group" aria-label="Tipo de operación">
                {([{ label: 'Entrada', icon: ArrowDownToLine, sub: 'RECEPCIÓN' }, { label: 'Salida', icon: ArrowUpFromLine, sub: 'DESPACHO' }, { label: 'Ajuste', icon: Activity, sub: 'AUDITORÍA' }]).map(({ label, icon: Icon, sub }) => <button key={label} onClick={() => { setOperation(label); setSaved(null); setError('') }} className={`operation-option operation-${label.toLowerCase()}${label === 'Ajuste' ? ` adjustment-${adjustmentSign}` : ''}${operation === label ? ' selected' : ''}`} type="button"><span className="operation-icon"><Icon size={18} /></span><span className="operation-text"><strong>{label}</strong><small>{sub}</small></span>{operation === label && <Check className="operation-check" size={15} />}</button>)}
              </div>
              {operation === 'Ajuste' && (
                <div className="adjustment-direction-field">
                  <span className="field-label">Sentido Contable del Ajuste <b>*</b></span>
                  <div className="adjustment-direction-switch" role="group" aria-label="Sentido contable del ajuste">
                    <button className={`adjustment-direction-option negative${adjustmentSign === 'negative' ? ' selected' : ''}`} type="button" onClick={() => { setAdjustmentSign('negative'); setSaved(null); setError('') }}><Minus size={17} /><strong>Merma</strong></button>
                    <button className={`adjustment-direction-option positive${adjustmentSign === 'positive' ? ' selected' : ''}`} type="button" onClick={() => { setAdjustmentSign('positive'); setSaved(null); setError('') }}><Plus size={17} /><strong>Sobrante</strong></button>
                  </div>
                </div>
              )}

              <div className="fields-grid product-grid">
                <div className="field full-field"><span className="field-label">Producto en Catálogo <b>*</b></span><button className="field-control product-control" type="button" onClick={() => setShowProducts(!showProducts)} aria-expanded={showProducts}><span className="product-thumbnail"><Boxes size={19} /></span><span className="product-info"><strong>{producto?.nombre ?? 'Selecciona un producto'}</strong><small>SKU: {producto?.coding ?? '—'}</small></span><span className="stock-chip"><i />{saldo ?? '—'} {unidadBase}</span><ChevronDown size={16} className="control-chevron" /></button><span className="field-hint">Selecciona el producto sobre el que deseas registrar el movimiento.</span></div>
                <div className="product-detail full-field"><div className="bottle"><span className="bottle-cap" /><span className="bottle-label">{producto?.nombre?.[0]?.toUpperCase() ?? "—"}</span></div><div className="product-description"><span className="product-description-title">{producto?.descripcion || producto?.nombre || "Sin producto seleccionado"}</span><span className="product-meta">SKU: {producto?.coding ?? "—"} <span className="meta-separator">/</span> Lote: — <span className="meta-separator">/</span> Caducidad: —</span></div><span className="product-availability"><span />{saldo == null ? "Sin datos" : Number(saldo) > 0 ? "En stock" : "Sin existencias"}</span></div>
                <label className="field"><span className="field-label">Tipo de Operación / Subtipo <b>*</b></span><span className="field-control select-control">{operation === 'Entrada' ? 'Recepción de compra' : operation === 'Ajuste' ? 'Ajuste por conteo físico' : 'Despacho de Ruta de Mayoreo'}<ChevronDown size={16} className="control-chevron" /></span></label>
                <label className="field"><span className="field-label">Referencia Documental <span className="optional-label">OPCIONAL</span></span><span className="field-control reference-control"><FileText size={16} /><input aria-label="Referencia documental" type="text" maxLength={255} value={reference} onChange={(event) => { setReference(event.target.value); setSaved(null); setError('') }} placeholder={operation === 'Salida' ? 'Factura / Guía de Embarque' : operation === 'Entrada' ? 'Factura de proveedor' : 'Acta de ajuste'} /></span></label>
                <div className="field full-field"><div className="field-label">Unidad de Medida &amp; Volumen</div><div className="unit-description">Configure si el movimiento se efectúa por embalaje completo o suelto.</div><div className="unit-selector" role="group" aria-label="Unidad de medida">{
                  presentaciones.map((item) => (
                    <button key={item.id} className={`unit-option${asignacion.id === item.id ? ' chosen' : ''}`} type="button" aria-pressed={asignacion.id === item.id} onClick={() => { setUnidadElegida(item.id); setSaved(null); setError('') }}>
                      <span className="unit-icon"><Package size={16} /></span><span><strong>{item.nombre}</strong><small>× {item.factor_conversion} {unidadBase}</small></span>{asignacion.id === item.id && <span className="unit-radio" />}
                    </button>
                  ))
                }{!presentaciones.length && <p>Sin presentaciones asignadas.</p>}</div></div>
                <label className="field quantity-field"><span className="field-label">Cantidad a {operation === 'Entrada' ? 'recibir' : operation === 'Ajuste' ? 'ajustar' : 'despachar'} ({unit.toUpperCase()}) <b>*</b></span><span className="quantity-control"><input aria-label="Cantidad" inputMode="decimal" min="0.01" step="0.01" max="99999999.99" required type="number" value={quantity} onChange={(event) => { setQuantity(event.target.value); setSaved(null); setError('') }} /><span>{unit}</span></span><span className="field-hint">Existencia actual: {saldo ?? '—'} {unidadBase}</span></label>
                <div className="equivalence-card"><div className="equivalence-top"><span className="equivalence-icon"><ArrowLeftRight size={15} /></span><span>EQUIVALENCIA LOGÍSTICA</span></div><div className="equivalence-equation"><strong>{quantity || '0'} {unit}</strong><span>× {asignacion?.factor_conversion ?? '—'}</span><ArrowLeftRight size={14} /><strong className="equivalence-total">{preview?.cantidadBase ?? '—'} {unidadBase}</strong></div><div className="equivalence-caption">{operation === 'Salida' || (operation === 'Ajuste' && adjustmentSign === 'negative') ? 'Volumen total que se descontará del inventario' : 'Volumen total que se registrará en el inventario'}</div></div>
                <label className="field full-field notes-field"><span className="field-label">{operation === 'Ajuste' ? 'Motivo del ajuste' : 'Observaciones'} {operation === 'Ajuste' ? <b>*</b> : <span className="optional-label">OPCIONAL</span>}</span><textarea placeholder="Agrega el motivo u observaciones para este movimiento..." rows={2} value={motivo} maxLength={255} required={operation === 'Ajuste'} onChange={(event) => { setMotivo(event.target.value); setSaved(null); setError('') }} /></label>
              </div>
              {error && <p className="session-error" role="alert">{error}</p>}
              {saved && <div className="success-message" role="status"><Check size={16} />Movimiento guardado correctamente. Folio {saved.folio}.</div>}
              <div className="form-footer"><span className="required-note"><b>*</b> Campos obligatorios</span><div className="form-actions"><CancelButton disabled={pending} onClick={() => { reset() }} /><ConfirmButton operation={operation} disabled={pending || !asignacion} onClick={() => form.current?.requestSubmit()} /></div></div>
              </fieldset>
            </form>

            <aside className="summary-column">
              <section className="summary-card balance-summary">
                <div className="summary-heading balance-heading">
                  <span className="summary-icon"><FileText size={17} /></span>
                  <span>Resumen</span>
                </div>

                <div className="balance-row current-stock">
                  <span className="balance-label"><Package size={13} />Existencia Actual</span>
                  <span className="balance-value">
                    <strong>{saldo ?? '—'}</strong>
                    <small>{unidadBase}</small>
                  </span>
                </div>

                <div className={`balance-row adjustment-row ${operation === 'Entrada' || (operation === 'Ajuste' && adjustmentSign === 'positive') ? 'positive' : 'negative'}`}>
                  <span className="balance-label">{operation === 'Entrada' ? <ArrowDownToLine size={13} /> : operation === 'Ajuste' ? (adjustmentSign === 'positive' ? <Plus size={13} /> : <Minus size={13} />) : <ArrowUpFromLine size={13} />}{operation === 'Entrada' ? 'Entrada' : operation === 'Ajuste' ? (adjustmentSign === 'positive' ? 'Ajuste positivo · Sobrante' : 'Ajuste negativo · Merma') : 'Salida'}</span>
                  <span className="balance-value">
                    <strong>{quantity ? `${isPositive ? '+' : '−'}${quantity} ${unit}` : '—'}</strong>
                    <small>{preview ? `${isPositive ? '+' : '−'}${Math.abs(Number(preview.cantidadBase))} ${unidadBase}` : '—'}</small>
                  </span>
                </div>

                <div className="balance-row conversion-row">
                  <span className="balance-label"><ArrowLeftRight size={13} />Factor de conversión</span>
                  <span className="balance-value">
                    <strong>{asignacion ? `1 ${unit} = ${asignacion.factor_conversion}` : '—'}</strong>
                    <small>{unidadBase}</small>
                  </span>
                </div>

                <div className="balance-divider" />

                <div className="posterior-card">
                  <div className="posterior-top">
                    <strong>SALDO POSTERIOR<br />AJUSTADO</strong>
                    {saldo != null && <span className="stock-health"><i />{Number(preview?.saldoPosterior ?? saldo) > 0 ? 'CON EXISTENCIA' : 'SIN EXISTENCIA'}</span>}
                  </div>
                  <div className="posterior-total"><strong>{preview?.saldoPosterior ?? saldo ?? '—'}</strong><span>{unidadBase}</span></div>
                  {asignacion && <p>Presentación: <b>{unit}</b></p>}
                </div>
                <div className="registration-details">
                  <div><span>Operador responsable:</span><strong>{profileName}</strong></div>
                  <div><span>Hora de registro:</span><strong>{saved?.fecha ?? '—'}</strong></div>
                </div>
              </section>
            </aside>
          </div>
      </MainContent>
    </main>
  )
}
