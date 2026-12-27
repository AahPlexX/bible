import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { IconButton } from './Button'
import { cx } from './cx'

const PLACEMENT = {
  /** Centred on large screens, full width from the bottom on phones. */
  center:
    'inset-x-0 bottom-0 max-h-[90dvh] rounded-t-2xl sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-[min(40rem,92vw)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl',
  /** A column beside the text on large screens, a bottom sheet on phones. */
  side: 'inset-x-0 bottom-0 max-h-[65dvh] rounded-t-2xl lg:inset-y-0 lg:right-0 lg:left-auto lg:max-h-none lg:w-[26rem] lg:rounded-none',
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
  return (
    <Dialog.Root open modal={modal} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        {modal && <div className="fixed inset-0 z-40 bg-black/40" aria-hidden="true" />}
        <Dialog.Content
          aria-describedby={undefined}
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
