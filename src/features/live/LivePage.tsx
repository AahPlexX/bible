import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { createCode, normaliseCode } from '../sync/pairing'
import { useLive } from './session'

export function LivePage() {
  const [params] = useSearchParams()
  const invited = normaliseCode(params.get('code') ?? '')
  const [entry, setEntry] = useState('')
  const { code, hosting, peers, join, leave } = useLive()
  const navigate = useNavigate()

  const enter = (room: string, host: boolean) => {
    join(room, host)
    navigate('/today')
  }

  const copyInvite = async () => {
    const link = `${location.origin}${location.pathname}#/live?code=${code}`
    try {
      await navigator.clipboard.writeText(link)
      useUi.getState().notify('Invite copied')
    } catch {
      window.prompt('Copy this link', link)
    }
  }

  return (
    <div className="page space-y-4">
      <h1 className="page-title">Read together live</h1>
      <p className="text-sm text-muted">
        One person leads; everyone else’s screen follows to the same verse. Nothing is recorded.
      </p>
      {code ? (
        <section className="card space-y-3" aria-label="Current session">
          <p role="status">
            {hosting ? `You are leading · ${peers} connected` : `Joined · ${peers} connected`}
          </p>
          <p className="rounded-lg bg-sunken p-3 text-center font-mono tracking-widest break-all select-all">
            {code}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="solid" onClick={() => navigate('/today')}>
              Go to the text
            </Button>
            <Button onClick={copyInvite}>Copy invite link</Button>
            <Button variant="ghost" onClick={leave}>
              End for me
            </Button>
          </div>
        </section>
      ) : invited ? (
        <section className="card space-y-3">
          <p>You have been invited to follow along.</p>
          <Button variant="solid" onClick={() => enter(invited, false)}>
            Join the session
          </Button>
        </section>
      ) : (
        <>
          <Button variant="solid" onClick={() => enter(createCode(), true)}>
            Lead a session
          </Button>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              enter(normaliseCode(entry), false)
            }}
          >
            <label className="flex-1">
              <span className="sr-only">Session code</span>
              <input
                className="field font-mono"
                placeholder="Or enter a session code"
                value={entry}
                autoComplete="off"
                onChange={(event) => setEntry(event.target.value)}
              />
            </label>
            <Button type="submit" disabled={normaliseCode(entry).length !== 16}>
              Join
            </Button>
          </form>
        </>
      )}
    </div>
  )
}
