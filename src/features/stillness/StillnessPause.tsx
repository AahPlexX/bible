/** A brief, optional pause before reading. */
import { useEffect, useState } from 'react'
import { Dialog } from 'radix-ui'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'

const SECONDS = { breath: 10, moments: 60 }
type Length = keyof typeof SECONDS

export function StillnessPause() {
  const { stillness } = useSettings()
  const [length, setLength] = useState<Length | undefined>(
    stillness === 'off' ? undefined : stillness,
  )
  const { setStill, setFocus } = useUi.getState()

  useEffect(() => {
    if (!length) return
    const timer = window.setTimeout(() => {
      setStill(false)
      // The passage arrives in an uncluttered layout.
      setFocus(true)
    }, SECONDS[length] * 1000)
    return () => window.clearTimeout(timer)
  }, [length, setStill, setFocus])

  return (
    <Dialog.Root open onOpenChange={(open) => !open && setStill(false)}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-10 bg-page p-6 text-center"
        >
          <Dialog.Title className="sr-only">A pause before reading</Dialog.Title>
          <div
            aria-hidden="true"
            className="size-40 rounded-full border-2 border-accent bg-accent/20 motion-safe:animate-[breathe_8s_ease-in-out_infinite]"
          />
          <p className="font-book text-xl" role="status">
            {length ? 'Breathe in… and out.' : 'Take a moment before you read.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {!length && (
              <>
                <Button onClick={() => setLength('breath')}>One breath</Button>
                <Button onClick={() => setLength('moments')}>A few quiet moments</Button>
              </>
            )}
            <Button variant="solid" onClick={() => setStill(false)}>
              Go to the text
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
