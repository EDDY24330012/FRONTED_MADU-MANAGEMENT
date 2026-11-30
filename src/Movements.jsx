import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowDownToLine, ArrowUpFromLine, Check, FileText, Package } from 'lucide-react'
import Sidebar from './components/Sidebar.jsx'
import MainContent from './components/MainContent.jsx'
import PageHeading from './components/PageHeading.jsx'
import { crearApiInventario } from './api/inventario.js'
import { prepararMovimiento } from './inventario/movimientos.js'
import { Catalogo, PanelPrincipal, Reportes } from './VistasInventario.jsx'
import { irA, rutas } from './rutas.js'
import './Inventario.css'

const titulos = {
  panel: 'Panel principal',
  productos: 'Catálogo de productos',
  movimientos: 'Registro de movimientos',
  reportes: 'Reportes y auditoría',
  proveedores: 'Proveedores',
  categorias: 'Categorías',
}

const opciones = [
  ['entrada', 'Entrada', ArrowDownToLine, 'Recepción'],
  ['salida', 'Salida', ArrowUpFromLine, 'Despacho'],
  ['ajuste', 'Ajuste', Activity, 'Auditoría'],
]

export default function InventoryMovements({ profileName, sessionError, topbarActions, token, ruta }) {
  const api = useMemo(() => crearApiInventario(token), [token])
  const vista = Object.keys(titulos).find((clave) => rutas[clave] === ruta) ?? 'panel'
  const [datos, setDatos] = useState(null)
  const [seleccion, setSeleccion] = useState('')
  const [detalle, setDetalle] = useState(null)
  const [errorCarga, setErrorCarga] = useState('')
  const [errorDetalle, setErrorDetalle] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [version, setVersion] = useState(0)
  const [asignacion, setAsignacion] = useState('')
  const [cantidad, setCantidad] = useState('')
  const [motivo, setMotivo] = useState('')
  const [tipo, setTipo] = useState('entrada')

  useEffect(() => {
    const control = new AbortController()
    const { signal } = control
    Promise.all([
      api.productos.listar(signal), api.categorias.listar(signal), api.unidades.listar(signal),
      api.presentaciones.listar(signal), api.movimientos.listar(signal), api.proveedores.listar(signal),
    ]).then(([productos, categorias, unidades, presentaciones, movimientos, proveedores]) => {
      setDatos({ productos, categorias, unidades, presentaciones, movimientos, proveedores })
      setErrorCarga('')
    }).catch((error) => {
      if (!signal.aborted) setErrorCarga(error.message)
    })
    return () => control.abort()
  }, [api, version])

  useEffect(() => {
    if (!seleccion) return
    const control = new AbortController()
    api.productos.obtener(seleccion, control.signal).then(setDetalle).catch((error) => {
      if (!control.signal.aborted) setErrorDetalle(error.message)
    })
    return () => control.abort()
  }, [api, seleccion, version])

  const producto = String(detalle?.id) === seleccion ? detalle : null
  const presentaciones = producto?.presentaciones?.filter((item) => item.activo) ?? []

  let vistaPrevia
  if (producto && asignacion && cantidad) {
    try {
      vistaPrevia = prepararMovimiento({ producto, asignacionId: asignacion, tipo, cantidad, motivo })
    } catch {
      // Las restricciones se muestran al intentar guardar.
    }
  }

  function elegirProducto(id) {
    setDetalle(null)
    setAsignacion('')
    setCantidad('')
    setMotivo('')
    setErrorDetalle('')
    setSeleccion(String(id))
  }

  async function guardar(event, accion) {
    event.preventDefault()
    if (ocupado) return
    const formulario = event.currentTarget
    const campos = Object.fromEntries(new FormData(formulario))
    setError('')
    setAviso('')
    setOcupado(true)
    try {
      if (accion === 'producto') {
        await api.productos.crear({
          nombre: campos.nombre,
          coding: campos.coding,
          categoria: Number(campos.categoria),
          unidad: Number(campos.unidad),
          stock_min: Number(campos.stock_min),
        })
        setAviso('Producto creado.')
        formulario.reset()
      } else if (accion === 'presentacion') {
        await api.productos.guardarPresentacion(producto.id, campos.presentacion, campos.factor)
        setAviso('Presentación asignada.')
      } else {
        const { datos: movimiento } = prepararMovimiento({
          producto,
          asignacionId: campos.asignacion,
          tipo,
          cantidad: campos.cantidad,
          motivo: campos.motivo,
          referencia: campos.referencia,
        })
        const resultado = await api.movimientos.registrar(movimiento)
        setAviso(`Movimiento ${resultado.folio} guardado. Saldo: ${resultado.saldo_posterior}.`)
        formulario.reset()
        setAsignacion('')
        setCantidad('')
        setMotivo('')
      }
    } catch (error) {
      setError(error.message)
    } finally {
      setVersion((valor) => valor + 1)
      setOcupado(false)
    }
  }

  const enProductos = vista === 'productos'
  const titulo = titulos[vista]

  function navegar(vistaNueva) {
    irA(rutas[vistaNueva])
    setError('')
    setAviso('')
  }

  return (
    <main className="inventory-shell">
      <Sidebar profileName={profileName} activeItem={titulo} onNavigate={navegar} />
      <MainContent breadcrumbs={{ section: 'Inventario', page: titulo }} branch="Sucursal Torreón" topbarActions={topbarActions}>
        <PageHeading eyebrow="INVENTARIO" title={titulo} />
        {(errorCarga || error || sessionError) && <p className="session-error" role="alert">{errorCarga || error || sessionError}</p>}
        {errorCarga && <button className="session-logout" onClick={() => setVersion((valor) => valor + 1)}>Reintentar</button>}
        {aviso && <p className="success-message" role="status">{aviso}</p>}
        {!datos && !errorCarga && <p role="status">Cargando inventario…</p>}
        {datos && (
          <div className="inventario-api">
            {vista === 'panel' && <PanelPrincipal datos={datos} profileName={profileName}
              irAMovimiento={(tipoNuevo) => { setTipo(tipoNuevo); navegar('movimientos') }}
              irAReportes={() => navegar('reportes')} />}
            {vista === 'reportes' && <Reportes movimientos={datos.movimientos} />}
            {(vista === 'categorias' || vista === 'proveedores') && (
              <Catalogo key={vista} registros={datos[vista]} productos={datos.productos}
                api={api[vista]} actualizar={() => setVersion((valor) => valor + 1)} proveedores={vista === 'proveedores'} />
            )}
            {enProductos && (
              <>
                <section className="form-card">
                  <h2>Nuevo producto</h2>
                  <form onSubmit={(event) => guardar(event, 'producto')}>
                    <fieldset disabled={ocupado} className="inventario-campos">
                      <label>Nombre<input name="nombre" required maxLength={255} /></label>
                      <label>SKU<input name="coding" required maxLength={255} /></label>
                      <label>Categoría<select name="categoria" required defaultValue="">
                        <option value="" disabled>Selecciona una categoría</option>
                        {datos.categorias.filter((item) => item.activo).map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
                      </select></label>
                      <label>Unidad<select name="unidad" required defaultValue="">
                        <option value="" disabled>Selecciona una unidad</option>
                        {datos.unidades.filter((item) => item.activo).map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
                      </select></label>
                      <label>Stock mínimo<input name="stock_min" type="number" min="0" defaultValue="0" required /></label>
                      <button className="submit-button" type="submit">Crear producto</button>
                    </fieldset>
                  </form>
                </section>
                <section className="form-card">
                  <h2>Productos y existencias</h2>
                  <div className="inventario-tabla"><table><thead><tr><th>Producto</th><th>SKU</th><th>Categoría</th><th>Saldo actual</th></tr></thead>
                    <tbody>{datos.productos.map((item) => <tr key={item.id}>
                      <td>{item.nombre}</td><td>{item.coding}</td><td>{item.categoria}</td><td>{item.saldo_actual} {item.unidad}</td>
                    </tr>)}</tbody>
                  </table></div>
                  {!datos.productos.length && <p>Aún no hay productos.</p>}
                </section>
              </>
            )}
            {vista === 'movimientos' && (
              <>
                <div className="work-area movimiento-operativo">
                  <section className="form-card" aria-label="Formulario de movimiento">
                    <div className="card-topline"><div><span className="card-kicker">NUEVO REGISTRO</span><h2>Detalle del movimiento</h2></div></div>
                    <div className="form-divider" />
                    <div className="operation-label">TIPO DE OPERACIÓN</div>
                    <div className="operation-switch" role="group" aria-label="Tipo de operación">
                      {opciones.map(([valor, nombre, Icon, subtitulo]) => (
                        <button key={valor} type="button" disabled={ocupado} aria-pressed={tipo === valor}
                          className={`operation-option operation-${valor}${tipo === valor ? ' selected' : ''}`}
                          onClick={() => setTipo(valor)}>
                          <span className="operation-icon"><Icon size={18} /></span>
                          <span className="operation-text"><strong>{nombre}</strong><small>{subtitulo}</small></span>
                          {tipo === valor && <Check className="operation-check" size={15} />}
                        </button>
                      ))}
                    </div>
                    <div className="inventario-campos">
                      <label>Producto en catálogo<select value={seleccion} onChange={(event) => elegirProducto(event.target.value)} disabled={ocupado}>
                        <option value="">Selecciona un producto</option>
                        {datos.productos.filter((item) => item.activo).map((item) => <option key={item.id} value={item.id}>{item.nombre} · {item.coding}</option>)}
                      </select></label>
                    </div>
                    {errorDetalle && <p className="session-error" role="alert">{errorDetalle}</p>}
                    {seleccion && !producto && !errorDetalle && <p>Cargando producto…</p>}
                    {producto && (
                      <>
                        <form key={producto.id} onSubmit={(event) => guardar(event, 'movimiento')}>
                          <fieldset className="inventario-campos" disabled={ocupado || !presentaciones.length}>
                            <label>Presentación<select name="asignacion" required value={asignacion} onChange={(event) => setAsignacion(event.target.value)}>
                              <option value="">Selecciona una presentación</option>
                              {presentaciones.map((item) => <option key={item.id} value={item.id}>{item.nombre} × {item.factor_conversion}</option>)}
                            </select></label>
                            <label>Cantidad<input name="cantidad" type="number" step="0.01" min={tipo === 'ajuste' ? undefined : '0.01'} value={cantidad} onChange={(event) => setCantidad(event.target.value)} required /></label>
                            {tipo === 'ajuste' && <label>Motivo<input name="motivo" required maxLength={255} value={motivo} onChange={(event) => setMotivo(event.target.value)} /></label>}
                            <label>Referencia documental<input name="referencia" maxLength={255} /></label>
                            <button className="submit-button" type="submit">Confirmar y guardar {tipo}</button>
                          </fieldset>
                        </form>
                      <details>
                        <summary>Asignar presentación al producto</summary>
                        <form onSubmit={(event) => guardar(event, 'presentacion')}>
                          <fieldset className="inventario-campos" disabled={ocupado}>
                            <label>Presentación de catálogo<select name="presentacion" required defaultValue="">
                              <option value="" disabled>Selecciona una presentación</option>
                              {datos.presentaciones.filter((item) => item.activo).map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
                            </select></label>
                            <label>Factor de conversión<input name="factor" type="number" step="0.0001" min="0.0001" defaultValue="1" required /></label>
                            <button className="submit-button" type="submit">Guardar presentación</button>
                          </fieldset>
                        </form>
                      </details>
                        {!presentaciones.length && <p>Asigna una presentación activa para registrar movimientos.</p>}
                      </>
                    )}
                  </section>
                  <aside className="summary-column">
                    <section className="summary-card balance-summary">
                      <div className="summary-heading balance-heading"><FileText size={17} />Resumen</div>
                      <div className="balance-row current-stock">
                        <span className="balance-label"><Package size={13} />Existencia actual</span>
                        <strong>{producto ? `${producto.saldo_actual} ${producto.unidad}` : '—'}</strong>
                      </div>
                      <div className="balance-row">
                        <span>Cantidad en unidad base</span><strong>{vistaPrevia?.cantidadBase ?? '—'}</strong>
                      </div>
                      <div className="posterior-card">
                        <div className="posterior-top"><strong>SALDO POSTERIOR ESTIMADO</strong></div>
                        <div className="posterior-total"><strong>{vistaPrevia?.saldoPosterior ?? '—'}</strong><span>{producto?.unidad}</span></div>
                      </div>
                    </section>
                  </aside>
                </div>
                <section className="form-card">
                  <h2>Historial de movimientos</h2>
                  <div className="inventario-tabla"><table><thead><tr><th>Fecha</th><th>Folio</th><th>Producto</th><th>Tipo</th><th>Cantidad base</th><th>Saldo posterior</th></tr></thead>
                    <tbody>{datos.movimientos.map((item) => <tr key={item.id}>
                      <td>{item.fecha}</td><td>{item.folio}</td><td>{item.producto}</td><td>{item.tipo}</td><td>{item.cantidad_base}</td><td>{item.saldo_posterior}</td>
                    </tr>)}</tbody>
                  </table></div>
                  {!datos.movimientos.length && <p>Aún no hay movimientos.</p>}
                </section>
              </>
            )}
          </div>
        )}
      </MainContent>
    </main>
  )
}
