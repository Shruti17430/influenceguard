
import { useEffect, useState, useCallback } from 'react'

export default function useFetch(fn, deps = []) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: null,
  })

  const load = useCallback(async () => {
    setState((prev) => ({
      ...prev,
      loading: true,
      error: null,
    }))

    try {
      const data = await fn()

      setState({
        data,
        loading: false,
        error: null,
      })
    } catch (error) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: error.response?.data?.detail || error.message || 'Something went wrong',
      }))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    load()
  }, [load])

  return {
    ...state,
    reload: load,
  }
}



// import { useEffect, useState, useCallback } from 'react'

// // fn must return a promise that resolves to the data itself.
// export default function useFetch(fn, deps = []) {
//   const [state, setState] = useState({ data: null, loading: true, error: null })

//   const load = useCallback(() => {
//     setState((s) => ({ ...s, loading: true, error: null }))
//     fn()
    
//       .then((data) => setState({ data, loading: false, error: null }))
//       .catch((e) => setState({ data: null, loading: false, error: e.message }))
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, deps)

//   useEffect(() => { load() }, [load])

//   return { ...state, reload: load }
// }