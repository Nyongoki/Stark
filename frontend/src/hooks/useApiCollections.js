import { useCallback, useEffect, useState } from 'react'

import { apiRequest, getErrorMessage } from '../api/client.js'

export default function useApiCollections(endpoints) {
  const [collections, setCollections] = useState(() =>
    Object.fromEntries(endpoints.map((endpoint) => [endpoint, []])),
  )
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshVersion, setRefreshVersion] = useState(0)

  const refresh = useCallback(() => {
    setError('')
    setIsLoading(true)
    setRefreshVersion((version) => version + 1)
  }, [])

  useEffect(() => {
    let active = true

    Promise.all(endpoints.map((endpoint) => apiRequest(endpoint)))
      .then((results) => {
        if (active) {
          setCollections(
            Object.fromEntries(
              endpoints.map((endpoint, index) => [endpoint, results[index]]),
            ),
          )
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getErrorMessage(requestError))
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [endpoints, refreshVersion])

  return { collections, isLoading, error, refresh }
}
