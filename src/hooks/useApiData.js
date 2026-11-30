import { useEffect, useState } from 'react'

export function useApiData(load) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)
  const current = result?.load === load && result.version === version ? result : null

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ load, version, data })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ load, version, error })
      })
    return () => controller.abort()
  }, [load, version])

  return { data: current?.data, error: current?.error, loading: !current, reload: () => setVersion((value) => value + 1) }
}
