'use client'

import { useEffect, useState } from 'react'

type DeviceSession = {
  id: string
  product: string
  expires_at: string
  last_seen_at: string | null
}

export default function ConnectedDevices({ products }: { products: readonly { id: string; label: string }[] }) {
  const [sessions, setSessions] = useState<DeviceSession[] | null>(null)
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/account/sessions', { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error('Could not load connected devices.')
      const { sessions } = await response.json() as { sessions: DeviceSession[] }
      if (!controller.signal.aborted) setSessions(sessions)
    }).catch(() => {
      if (!controller.signal.aborted) setError('Could not load connected devices.')
    })
    return () => controller.abort()
  }, [])

  async function disconnect(id: string) {
    setPending(id)
    setError('')
    try {
      const response = await fetch(`/api/account/sessions?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Could not disconnect the device.')
      setSessions((current) => current?.filter((session) => session.id !== id) ?? null)
    } catch {
      setError('Could not disconnect the device. Try again.')
    } finally {
      setPending('')
    }
  }

  return (
    <section className="connect-card" aria-labelledby="connected-devices-title">
      <h2 id="connected-devices-title">Connected devices</h2>
      {error && <p role="alert">{error}</p>}
      {!sessions && !error && <p role="status">Loading connected devices…</p>}
      {sessions?.length === 0 && <p>No active device sessions.</p>}
      {!!sessions?.length && <ul>
        {sessions.map((session) => (
          <li key={session.id}>
            <strong>{products.find(({ id }) => id === session.product)?.label ?? session.product}</strong>
            {' · Expires '}{new Date(session.expires_at).toLocaleDateString()}{' '}
            <button type="button" className="connect-secondary-button" disabled={Boolean(pending)}
              onClick={() => void disconnect(session.id)}>
              {pending === session.id ? 'Disconnecting…' : 'Disconnect'}
            </button>
          </li>
        ))}
      </ul>}
    </section>
  )
}
