import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'

// Loads data from the API and tracks the loading and error states.
// Change "refreshKey" to make it load the same path again.
export function useLoad(path, refreshKey = 0) {
  const [state, setState] = useState({ data: null, error: '', loading: true })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let ignore = false // skip results from an outdated request
    setState((old) => ({ ...old, error: '', loading: true }))
    api(path)
      .then((data) => !ignore && setState({ data, error: '', loading: false }))
      .catch((err) => !ignore && setState((old) => ({ ...old, error: err.message, loading: false })))
    return () => {
      ignore = true
    }
  }, [path, version, refreshKey])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { ...state, reload }
}
