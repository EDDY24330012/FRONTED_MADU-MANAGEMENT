import { useEffect, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { mensajeCampo, reportarError } from './inventario/errores.js'

const catalogos = {
  categorias: {
    titulo: 'Categorías',
    campos: [
      { id: 'nombre', label: 'Nombre', required: true },
      { id: 'descripcion', label: 'Descripción' },
    ],
  },
  unidades: {
    titulo: 'Unidades',
    campos: [
      { id: 'nombre', label: 'Nombre', required: true },
      { id: 'abreviatura', label: 'Abreviatura', required: true },
    ],
  },
  proveedores: {
    titulo: 'Proveedores',
    campos: [
      { id: 'nombre', label: 'Nombre', required: true },
      { id: 'rfc', label: 'RFC', required: true },
      { id: 'telefono', label: 'Teléfono' },
      { id: 'mail', label: 'Correo', type: 'email' },
      { id: 'direccion', label: 'Dirección' },
    ],
  },
  presentaciones: {
    titulo: 'Presentaciones',
    campos: [
      { id: 'nombre', label: 'Nombre', required: true },
      { id: 'descripcion', label: 'Descripción' },
    ],
  },
}

function valorVacio(tipo) {
  return Object.fromEntries(catalogos[tipo].campos.map(({ id }) => [id, '']))
}

export default function CatalogManagement({ api, onUnauthorized, rol, tipoInicial = 'categorias' }) {
  const [tipo, setTipo] = useState(tipoInicial)
  const [registros, setRegistros] = useState([])
  const [cargando, setCargando] = useState(true)
  const [editorVisible, setEditorVisible] = useState(false)
  const [editando, setEditando] = useState(null)
  const [formulario, setFormulario] = useState(valorVacio(tipoInicial))
  const [error, setError] = useState('')
  const [errorApi, setErrorApi] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const esAdmin = rol === 'administrador'

  async function cargar(signal) {
    setCargando(true)
    try {
      setRegistros(await api[tipo].listar(signal))
    } catch (requestError) {
      if (requestError?.name !== 'AbortError') reportarError(requestError, onUnauthorized, setError)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    const controlador = new AbortController()
    let activo = true
    async function cargarInicial() {
      try {
        setRegistros(await api[tipo].listar(controlador.signal))
      } catch (requestError) {
        if (activo && requestError?.name !== 'AbortError') reportarError(requestError, onUnauthorized, setError)
      } finally {
        if (activo) setCargando(false)
      }
    }

    void cargarInicial()
    return () => controlador.abort()
  }, [api, onUnauthorized, tipo])

  function nuevoRegistro() {
    setEditando(null)
    setFormulario(valorVacio(tipo))
    setErrorApi(null)
    setError('')
    setEditorVisible(true)
  }

  function editarRegistro(registro) {
    setEditando(registro)
    setFormulario(Object.fromEntries(catalogos[tipo].campos.map(({ id }) => [id, registro[id] ?? ''])))
    setErrorApi(null)
    setError('')
    setEditorVisible(true)
  }

  async function guardar(event) {
    event.preventDefault()
    setError('')
    setErrorApi(null)
    setGuardando(true)
    const datos = Object.fromEntries(
      Object.entries(formulario).map(([id, value]) => [id, typeof value === 'string' ? value.trim() : value]),
    )
    if (tipo === 'proveedores') datos.rfc = datos.rfc.toLocaleUpperCase()

    try {
      if (editando) {
        await api[tipo].actualizar(editando.id, datos)
      } else {
        await api[tipo].crear(datos)
      }
      setEditorVisible(false)
      await cargar()
    } catch (requestError) {
      setErrorApi(requestError)
      reportarError(requestError, onUnauthorized, setError)
    } finally {
      setGuardando(false)
    }
  }

  async function desactivar(registro) {
    if (!window.confirm(`¿Desactivar ${registro.nombre}?`)) return

    setError('')
    try {
      await api[tipo].desactivar(registro.id)
      await cargar()
    } catch (requestError) {
      reportarError(requestError, onUnauthorized, setError)
    }
  }

  const descripcionRegistro = (registro) => {
    if (tipo === 'unidades') return registro.abreviatura
    if (tipo === 'proveedores') return [registro.rfc, registro.mail, registro.telefono].filter(Boolean).join(' · ')
    return registro.descripcion || '—'
  }

  return (
    <section className="management-page">
      <header className="management-heading">
        <div>
          <span className="management-eyebrow">DATOS MAESTROS</span>
          <h1>{catalogos[tipo].titulo}</h1>
          <p>Consulta y administra los valores usados por productos y movimientos.</p>
        </div>
        {esAdmin && <button className="primary-button compact" onClick={nuevoRegistro} type="button"><Plus size={16} />Nuevo registro</button>}
      </header>

      {error && <p className="feedback-message error" role="alert">{error}</p>}

      <section className="management-card">
        <div className="catalog-tabs" role="tablist" aria-label="Tipo de catálogo">
          {Object.entries(catalogos).map(([id, definition]) => (
            <button
              aria-selected={tipo === id}
              className={`catalog-tab${tipo === id ? ' selected' : ''}`}
              key={id}
              onClick={() => { setCargando(true); setTipo(id); setEditorVisible(false); setEditando(null); setError('') }}
              role="tab"
              type="button"
            >
              {definition.titulo}
            </button>
          ))}
        </div>

        {editorVisible && (
          <form className="catalog-editor" onSubmit={guardar}>
            <div className="card-title-row">
              <div><h2>{editando ? `Editar ${editando.nombre}` : `Nuevo registro · ${catalogos[tipo].titulo}`}</h2></div>
              <button aria-label="Cerrar formulario" className="icon-action" onClick={() => setEditorVisible(false)} type="button"><X size={17} /></button>
            </div>
            <div className="form-grid">
              {catalogos[tipo].campos.map(({ id, label, type, required }) => (
                <label className="form-field" key={id}>
                  <span>{label}</span>
                  <input
                    autoComplete="off"
                    maxLength={255}
                    onChange={(event) => setFormulario((actual) => ({ ...actual, [id]: event.target.value }))}
                    required={required}
                    type={type ?? 'text'}
                    value={formulario[id]}
                  />
                  {mensajeCampo(errorApi, id) && <small className="field-error">{mensajeCampo(errorApi, id)}</small>}
                </label>
              ))}
            </div>
            <div className="form-actions">
              <button className="secondary-button" onClick={() => setEditorVisible(false)} type="button">Cancelar</button>
              <button className="primary-button" disabled={guardando} type="submit">{guardando ? 'Guardando…' : 'Guardar'}</button>
            </div>
          </form>
        )}

        {cargando ? <p className="empty-state" role="status">Cargando {catalogos[tipo].titulo.toLocaleLowerCase()}…</p> : error ? null : registros.length === 0 ? (
          <p className="empty-state">No hay registros en este catálogo.</p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Nombre</th><th>Información</th><th>Estado</th>{esAdmin && <th>Acciones</th>}</tr></thead>
              <tbody>
                {registros.map((registro) => (
                  <tr key={registro.id}>
                    <td><strong>{registro.nombre}</strong></td>
                    <td>{descripcionRegistro(registro)}</td>
                    <td><span className={`status-pill ${registro.activo ? 'activo' : 'inactivo'}`}>{registro.activo ? 'Activo' : 'Inactivo'}</span></td>
                    {esAdmin && <td className="row-actions"><button className="text-button" onClick={() => editarRegistro(registro)} type="button">Editar</button>{registro.activo && <button className="text-button danger" onClick={() => desactivar(registro)} type="button">Desactivar</button>}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  )
}
