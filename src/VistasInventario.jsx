import { useState } from 'react'
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Boxes, ClipboardList } from 'lucide-react'

const tipos = { entrada: 'Entrada', salida: 'Salida', ajuste: 'Ajuste' }
const bajoMinimo = (producto) => producto.activo && Number(producto.saldo_actual) <= Number(producto.stock_min)

function Tabla({ titulo, columnas, filas }) {
  return (
    <section className="form-card">
      <h2>{titulo}</h2>
      {filas.length ? (
        <div className="inventario-tabla">
          <table>
            <thead><tr>{columnas.map((nombre) => <th key={nombre} scope="col">{nombre}</th>)}</tr></thead>
            <tbody>{filas.map(({ id, valores }) => <tr key={id}>{valores.map((valor, i) => <td key={columnas[i]}>{valor}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : <p>No hay registros para mostrar.</p>}
    </section>
  )
}

function Indicadores({ items }) {
  return (
    <div className="madu-indicadores">
      {items.map(({ label, valor, icon: Icon, alerta }) => (
        <section key={label} className={`form-card madu-indicador${alerta ? ' madu-alerta' : ''}`}>
          <span>{label}</span><Icon size={19} aria-hidden="true" /><strong>{valor}</strong>
        </section>
      ))}
    </div>
  )
}

function tablaMovimientos(movimientos, titulo) {
  return <Tabla titulo={titulo}
    columnas={['Folio', 'Fecha', 'Producto', 'Tipo', 'Cantidad base', 'Saldo resultante']}
    filas={movimientos.map((movimiento) => ({
      id: movimiento.id,
      valores: [movimiento.folio, movimiento.fecha, movimiento.producto, <span className={`madu-tipo ${movimiento.tipo}`}>{tipos[movimiento.tipo] ?? movimiento.tipo}</span>, movimiento.cantidad_base, movimiento.saldo_posterior],
    }))}
  />
}

export function PanelPrincipal({ datos, profileName, irAMovimiento, irAReportes }) {
  const hoy = new Date()
  const fecha = [hoy.getFullYear(), String(hoy.getMonth() + 1).padStart(2, '0'), String(hoy.getDate()).padStart(2, '0')].join('-')
  const movimientosHoy = datos.movimientos.filter((item) => item.fecha?.startsWith(fecha))
  const alertas = datos.productos.filter(bajoMinimo)
  return (
    <>
      <section className="form-card madu-bienvenida">
        <div><h2>Bienvenido, {profileName}</h2><p>Almacén · Sucursal Torreón</p></div>
        <div className="madu-acciones">
          <button className="submit-button" onClick={() => irAMovimiento('entrada')}>Nueva entrada</button>
          <button className="session-logout" onClick={() => irAMovimiento('salida')}>Nueva salida</button>
        </div>
      </section>
      <Indicadores items={[
        { label: 'Productos activos', valor: datos.productos.filter((item) => item.activo).length, icon: Boxes },
        { label: 'Stock crítico', valor: alertas.length, icon: AlertTriangle, alerta: true },
        { label: 'Entradas hoy', valor: movimientosHoy.filter((item) => item.tipo === 'entrada').length, icon: ArrowDownToLine },
        { label: 'Salidas hoy', valor: movimientosHoy.filter((item) => item.tipo === 'salida').length, icon: ArrowUpFromLine },
      ]} />
      <div className="madu-panel-tablas">
        <Tabla titulo="Alertas de stock inmediatas" columnas={['SKU', 'Producto', 'Saldo actual', 'Mínimo']}
          filas={alertas.slice(0, 5).map((item) => ({ id: item.id, valores: [item.coding, item.nombre, item.saldo_actual, item.stock_min] }))} />
        <section className="form-card">
          <h2>Últimos movimientos</h2>
          {datos.movimientos.length ? (
            <ul className="madu-movimientos-recientes">
              {datos.movimientos.slice(0, 4).map((item) => <li key={item.id}><span className={`madu-tipo ${item.tipo}`}>{tipos[item.tipo]}</span> <strong>{item.folio}</strong><p>{item.producto} · {item.cantidad_base}</p></li>)}
            </ul>
          ) : <p>Aún no hay movimientos.</p>}
          <button className="session-logout" onClick={irAReportes}>Ver historial</button>
        </section>
      </div>
    </>
  )
}

export function Reportes({ movimientos }) {
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [tipo, setTipo] = useState('')
  const [producto, setProducto] = useState('')
  const filtrados = movimientos.filter((item) => {
    const fecha = item.fecha?.slice(0, 10) ?? ''
    const nombre = item.producto?.toLowerCase() ?? ''
    return (!desde || fecha >= desde) && (!hasta || fecha <= hasta)
      && (!tipo || item.tipo === tipo) && nombre.includes(producto.trim().toLowerCase())
  })
  return (
    <>
      <section className="form-card">
        <h2>Parámetros de auditoría y conciliación</h2>
        <div className="inventario-campos">
          <label>Desde<input type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} /></label>
          <label>Hasta<input type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} /></label>
          <label>Producto<input type="search" value={producto} onChange={(e) => setProducto(e.target.value)} /></label>
          <label>Tipo de movimiento<select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Todos los movimientos</option>
            {Object.entries(tipos).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
          </select></label>
        </div>
      </section>
      <Indicadores items={[
        { label: 'Total entradas', valor: filtrados.filter((item) => item.tipo === 'entrada').length, icon: ArrowDownToLine },
        { label: 'Total salidas', valor: filtrados.filter((item) => item.tipo === 'salida').length, icon: ArrowUpFromLine },
        { label: 'Total ajustes', valor: filtrados.filter((item) => item.tipo === 'ajuste').length, icon: AlertTriangle },
        { label: 'Total registros', valor: filtrados.length, icon: ClipboardList },
      ]} />
      {tablaMovimientos(filtrados, 'Bitácora de movimientos')}
    </>
  )
}

export function Catalogo({ registros, productos, api, actualizar, proveedores = false }) {
  const [editando, setEditando] = useState(null)
  const [formulario, setFormulario] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const singular = proveedores ? 'proveedor' : 'categoría'

  function abrir(item = null) {
    setEditando(item)
    setError('')
    setFormulario(true)
  }

  async function guardar(event) {
    event.preventDefault()
    const campos = Object.fromEntries(new FormData(event.currentTarget))
    if (proveedores) campos.rfc = campos.rfc.trim().toUpperCase()
    setOcupado(true)
    setError('')
    try {
      if (editando) await api.actualizar(editando.id, campos)
      else await api.crear(campos)
      actualizar()
      setFormulario(false)
    } catch (error) {
      setError(error.message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      {formulario && (
        <section className="form-card">
          <h2>{editando ? 'Editar' : proveedores ? 'Nuevo' : 'Nueva'} {singular}</h2>
          {editando && <p>ID {editando.id}{!proveedores && ` · ${productos.filter((item) => item.categoria_id === editando.id).length} productos vinculados`}</p>}
          <form key={editando?.id ?? 'nuevo'} onSubmit={guardar}>
            <fieldset className="inventario-campos" disabled={ocupado}>
              <label>Nombre<input name="nombre" required maxLength={255} defaultValue={editando?.nombre} /></label>
              {proveedores ? (
                <>
                  <label>RFC<input name="rfc" required minLength={12} maxLength={13} defaultValue={editando?.rfc} /></label>
                  <label>Correo<input name="mail" type="email" maxLength={255} defaultValue={editando?.mail} /></label>
                  <label>Teléfono<input name="telefono" type="tel" maxLength={255} defaultValue={editando?.telefono} /></label>
                  <label>Dirección<input name="direccion" maxLength={255} defaultValue={editando?.direccion} /></label>
                </>
              ) : <label>Descripción<input name="descripcion" defaultValue={editando?.descripcion} /></label>}
              <button className="submit-button" type="submit">{ocupado ? 'Guardando…' : 'Guardar'}</button>
              <button className="session-logout" type="button" onClick={() => setFormulario(false)}>Cancelar</button>
            </fieldset>
          </form>
          {error && <p className="session-error" role="alert">{error}</p>}
        </section>
      )}
      <div><button className="submit-button" onClick={() => abrir()} disabled={ocupado}>{proveedores ? 'Nuevo proveedor' : 'Nueva categoría'}</button></div>
      <Tabla titulo={proveedores ? 'Directorio de proveedores' : 'Categorías'}
        columnas={['Nombre', proveedores ? 'RFC' : 'Descripción', 'Estado', 'Acciones']}
        filas={registros.map((item) => ({
          id: item.id,
          valores: [item.nombre, (proveedores ? item.rfc : item.descripcion) || '—', item.activo ? 'Activo' : 'Inactivo',
            <button className="session-logout" onClick={() => abrir(item)} disabled={ocupado}>Editar</button>],
        }))} />
    </>
  )
}
