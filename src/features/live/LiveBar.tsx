/** Keeps the reader in step with a live room: the host leads, guests follow. */
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { formatRef, readerPath, type Ref } from '../../bible/reference'
import { useUi, type Selection } from '../../state/ui'
import { Button } from '../../ui/Button'
import { topVerse } from '../reader/anchor'
import { verseElementId } from '../reader/verseId'
import { useLive, type Spotlight } from './session'

const fromSelection = ({ book, chapter, from, to, words }: Selection): Spotlight => ({
  book,
  chapter,
  verse: from,
  end: to > from ? to : undefined,
  words,
})

/** Sends the host's place a moment after a chapter loads or they stop scrolling. */
function useLead(leading: boolean, loaded: number) {
  useEffect(() => {
    if (!leading) return
    let timer = 0
    const send = () => {
      const anchor = topVerse()
      const { share, spotlight } = useLive.getState()
      if (anchor) share(anchor, spotlight)
    }
    const onScroll = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(send, 250)
    }
    timer = window.setTimeout(send, 600)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [leading, loaded])
}

/** Moves a guest to the host's verse, and lets them wander off by scrolling. */
function useFollow(target: Ref, loaded: number) {
  const { code, hosting, following, position } = useLive()
  const navigate = useNavigate()
  const guest = Boolean(code) && !hosting
  const broughtHere = Boolean((useLocation().state as { live?: boolean } | null)?.live)

  // A guest who opens another chapter stays there until they choose to return.
  useEffect(() => {
    const live = useLive.getState()
    const host = live.position
    const elsewhere = host && (host.book !== target.book || host.chapter !== target.chapter)
    if (guest && elsewhere && !broughtHere) live.setFollowing(false)
    // Only arriving at a passage matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!guest || !position || !useLive.getState().following) return
    const node = document.getElementById(
      verseElementId(position.book, position.chapter, position.verse ?? 1),
    )
    if (node) node.scrollIntoView({ block: 'start', behavior: 'smooth' })
    else if (position.book !== target.book || position.chapter !== target.chapter)
      navigate(readerPath(position), { state: { live: true } })
    // `loaded` retries once the chapter's text has arrived.
  }, [guest, following, position, target.book, target.chapter, loaded, navigate])

  useEffect(() => {
    if (!guest) return
    const wander = () => useLive.getState().setFollowing(false)
    window.addEventListener('wheel', wander, { passive: true })
    window.addEventListener('touchmove', wander, { passive: true })
    return () => {
      window.removeEventListener('wheel', wander)
      window.removeEventListener('touchmove', wander)
    }
  }, [guest])
}

export function LiveBar({ target, loaded }: { target: Ref; loaded: number }) {
  const { code, hosting, peers, following, position, spotlight } = useLive()
  const selection = useUi((state) => state.selection)
  useLead(Boolean(code) && hosting, loaded)
  useFollow(target, loaded)
  if (!code) return null
  const { share, leave, setFollowing } = useLive.getState()

  return (
    <div
      role="region"
      aria-label="Live session"
      className="no-print mx-auto mt-3 flex w-[min(42rem,calc(100%-1rem))] flex-wrap items-center gap-2 rounded-xl border border-accent bg-surface p-2 pl-4 text-sm"
    >
      <p role="status" className="min-w-40 flex-1">
        {hosting
          ? `You are leading · ${peers} following`
          : !position
            ? 'Waiting for the host…'
            : following
              ? `Following the host at ${formatRef(position)}`
              : 'Looking around on your own'}
      </p>
      {hosting && selection && (
        <Button
          variant="solid"
          onClick={() => {
            share(position, fromSelection(selection))
            useUi.getState().select(null)
          }}
        >
          Spotlight this
        </Button>
      )}
      {hosting && spotlight && (
        <Button onClick={() => share(position, null)}>Clear spotlight</Button>
      )}
      {!hosting && !following && (
        <Button variant="solid" onClick={() => setFollowing(true)}>
          Return to the group
        </Button>
      )}
      <Button variant="ghost" onClick={leave}>
        Leave
      </Button>
    </div>
  )
}
