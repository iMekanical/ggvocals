type RefreshResponse = {
  refresh?: boolean
}

const POLL_MS = 1000
const ENDPOINT = '/client-refresh'

export function startClientRefreshPolling (): void {
  if (import.meta.env.DEV) return
  let inFlight = false

  window.setInterval(() => {
    if (inFlight || document.hidden) return
    inFlight = true
    void fetch(`${ENDPOINT}?t=${Date.now()}`, {
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' }
    })
      .then(async response => {
        if (!response.ok) return null
        return await response.json() as RefreshResponse
      })
      .then(data => {
        if (data?.refresh === true) window.location.reload()
      })
      .catch(() => {})
      .finally(() => { inFlight = false })
  }, POLL_MS)
}
