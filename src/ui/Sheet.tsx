import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { IconButton } from './Button'
import { cx } from './cx'

const PLACEMENT = {
  /** Centred on large screens, full width from the bottom on phones. */
  center:
    'inset-x-0 bottom-0 max-h-[90dvh] rounded-t-2xl sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-[min(40rem,92vw)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl',
  /** A column beside the text on large screens, a bottom sheet on phones. */
  side: 'inset-x-0 bottom-0 max-h-[65dvh] rounded-t-2xl docked:inset-y-0 docked:right-0 docked:left-auto docked:max-h-none docked:w-[min(26rem,45vw)] docked:rounded-none',
}

let lastOpener: HTMLElement | null = null

/** The control to hand focus back to. A sheet opened from a sheet keeps the original. */
function findOpener() {
  const active = document.activeElement
  // A tap on plain text leaves focus on the body, so there is no control to return to.
  if (active instanceof HTMLElement && !active.closest('[role=dialog]'))
    lastOpener = active === document.body ? null : active
  return lastOpener
}

/** Scrolls just far enough that the bottom of `node` sits above `edge`, the top of a bar or sheet. */
export function scrollAbove(node: Element, edge: number) {
  const overlap = node.getBoundingClientRect().bottom - edge
  if (overlap > 0)
    window.scrollBy({
      top: overlap + 16,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
}

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  placement?: keyof typeof PLACEMENT
  /** Non-modal sheets leave the text behind them usable. */
  modal?: boolean
}

export function Sheet({ title, onClose, children, placement = 'center', modal = true }: Props) {
  const [opener] = useState(findOpener)
  const body = useRef<HTMLDivElement>(null)
  // A bottom sheet opened from a name or mark in the text would cover it, so the text moves up.
  // Judged at full height: the sheet is still short while its content loads.
  useEffect(() => {
    const height = body.current && parseFloat(getComputedStyle(body.current).maxHeight)
    if (placement === 'side' && height && opener?.closest('article'))
      scrollAbove(opener, window.innerHeight - height)
  }, [opener, placement])
  return (
    <Dialog.Root open modal={modal} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        {modal && <div className="fixed inset-0 z-40 bg-black/40" aria-hidden="true" />}
        <Dialog.Content
          ref={body}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            // Leave focus alone if the visitor has already put it somewhere else.
            if (document.activeElement === document.body)
              (opener?.isConnected ? opener : document.getElementById('main'))?.focus({
                preventScroll: true,
              })
          }}
          // Non-modal sheets stay open for taps on the text behind them; Escape and Close still dismiss.
          onInteractOutside={(event) => {
            if (!modal) event.preventDefault()
          }}
          className={cx(
            'fixed z-50 flex flex-col border border-line bg-surface shadow-2xl',
            PLACEMENT[placement],
          )}
        >
          <header className="flex items-center justify-between gap-2 border-b border-line py-2 pr-2 pl-4">
            <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton label="Close">
                <X aria-hidden="true" className="size-5" />
              </IconButton>
            </Dialog.Close>
          </header>
          <div className="overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
