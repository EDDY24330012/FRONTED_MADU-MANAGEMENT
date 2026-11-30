import { useCallback, useState } from 'react'
import { ApiStatus, PageIntro, SectionTitle } from '../components/MainViewComponents.jsx'
import { useApiData } from '../hooks/useApiData.js'
import ViewShell from './ViewShell.jsx'

export default function AuditView({ api, ...shellProps }) {
  const [page, setPage] = useState(1)
  const load = useCallback((signal) => api.auditorias(page, signal), [api, page])
  const result = useApiData(load)
  const { data: auditorias, meta } = result.data ?? {}

  return (
    <ViewShell {...shellProps} activeItem="Reportes y Auditoría" title="Auditoría">
      <PageIntro eyebrow="ADMINISTRACIÓN" title="Auditoría" description="Registro de operaciones del sistema." />
      <ApiStatus result={result} />
      {auditorias && <section className="main-surface">
        <SectionTitle title="Historial de auditoría" detail={`${meta.total} registros`} />
        <div className="main-table-wrap">
          <table className="main-table">
            <thead><tr><th>Fecha</th><th>Operación</th><th>Usuario</th><th>Tabla</th><th>Registro</th></tr></thead>
            <tbody>{auditorias.map((item) => (
              <tr key={item.id}>
                <td>{item.fecha ? new Date(item.fecha).toLocaleString('es-MX') : '—'}</td>
                <td>{item.operacion}</td><td>{item.usuario ?? '—'}</td><td>{item.tabla_afectada}</td><td>{item.registro_afectado}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {!auditorias.length && <p className="main-table-footer">Sin registros de auditoría.</p>}
        <div className="main-table-footer">
          <span>Página {meta.current_page} de {meta.last_page}</span>
          <button className="main-button subtle" type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
          <button className="main-button subtle" type="button" disabled={page >= meta.last_page} onClick={() => setPage(page + 1)}>Siguiente</button>
        </div>
      </section>}
    </ViewShell>
  )
}
