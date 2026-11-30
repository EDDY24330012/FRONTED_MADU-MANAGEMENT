import { useEffect, useMemo, useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import MainContent from './components/MainContent.jsx'
import PageHeading from './components/PageHeading.jsx'
import { crearApiInventario } from './api/inventario.js'
import { prepararMovimiento } from './inventario/movimientos.js'
import { Catalogo, PanelPrincipal, Reportes } from './VistasInventario.jsx'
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
  ['entrada', 'Entrada'],
  ['salida', 'Salida'],
  ['ajuste', 'Ajuste'],
]

export default function InventoryMovements({ profileName, sessionError, topbarActions, token }) {
  const api = useMemo(() => crearApiInventario(token), [token])
  const [vista, setVista] = useState('movimientos')
  const [datos, setDatos] = useState(null)
  const [seleccion, setSeleccion] = useState('')
  const [detalle, setDetalle] = useState(null)
  const [errorCarga, setErrorCarga] = useState('')
  const [errorDetalle, setErrorDetalle] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [version, setVersion] = useState(0)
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

  function elegirProducto(id) {
    setDetalle(null)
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
    setVista(vistaNueva)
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
                <section className="form-card">
                  <h2>Nuevo movimiento</h2>
                  <div className="inventario-campos">
                    <label>Producto<select value={seleccion} onChange={(event) => elegirProducto(event.target.value)} disabled={ocupado}>
                      <option value="">Selecciona un producto</option>
                      {datos.productos.filter((item) => item.activo).map((item) => <option key={item.id} value={item.id}>{item.nombre} · {item.coding}</option>)}
                    </select></label>
                    <label>Tipo<select value={tipo} onChange={(event) => setTipo(event.target.value)} disabled={ocupado}>
                      {opciones.map(([valor, nombre]) => <option key={valor} value={valor}>{nombre}</option>)}
                    </select></label>
                  </div>
                  {errorDetalle && <p className="session-error" role="alert">{errorDetalle}</p>}
                  {seleccion && !producto && !errorDetalle && <p>Cargando producto…</p>}
                  {producto && (
                    <>
                      <p>Existencia actual <strong>{producto.saldo_actual} {producto.unidad}</strong></p>
                      <form key={producto.id} onSubmit={(event) => guardar(event, 'movimiento')}>
                        <fieldset className="inventario-campos" disabled={ocupado || !presentaciones.length}>
                          <label>Presentación<select name="asignacion" required defaultValue="">
                            <option value="" disabled>Selecciona una presentación</option>
                            {presentaciones.map((item) => <option key={item.id} value={item.id}>{item.nombre} × {item.factor_conversion}</option>)}
                          </select></label>
                          <label>Cantidad<input name="cantidad" type="number" step="0.01" min={tipo === 'ajuste' ? undefined : '0.01'} required /></label>
                          {tipo === 'ajuste' && <label>Motivo<input name="motivo" required maxLength={255} /></label>}
                          <label>Referencia<input name="referencia" maxLength={255} /></label>
                          <button className="submit-button" type="submit">Guardar movimiento</button>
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
