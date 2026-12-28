import { Link } from 'react-router'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { useTrail, useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Empty } from '../../ui/controls'
import { Sheet } from '../../ui/Sheet'
import { useTabs } from '../tabs/store'
import { tabName, useGoToTab } from '../tabs/TabStrip'

export function TrailDrawer() {
  const stops = useTrail((state) => state.stops)
  const closed = useTabs((state) => state.closed)
  const goTo = useGoToTab()
  const close = () => useUi.getState().openDialog(null)
  const newestFirst = [...stops].reverse()

  return (
    <Sheet title="Recent passages" placement="side" onClose={close}>
      {!stops.length ? (
        <Empty>Passages you open in this session appear here.</Empty>
      ) : (
        <>
          <ol reversed className="divide-y divide-line">
            {newestFirst.map((stop, index) => {
              const ref = decodeRef(stop)!
              return (
                <li key={`${stop}-${index}`}>
                  <Link
                    className="block rounded-lg p-3 hover:bg-sunken"
                    to={readerPath(ref)}
                    onClick={close}
                  >
                    {formatRef(ref)}
                  </Link>
                </li>
              )
            })}
          </ol>
          <Button className="mt-4 w-full" onClick={() => useTrail.getState().clear()}>
            Clear trail
          </Button>
        </>
      )}
      {closed.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-2 font-semibold">Recently closed tabs</h3>
          <ul className="space-y-1">
            {closed.map((tab) => (
              <li key={tab.id}>
                <Button
                  className="w-full justify-start"
                  onClick={() => {
                    close()
                    goTo(useTabs.getState().reopen(tab.id))
                  }}
                >
                  Reopen {tabName(tab)}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Sheet>
  )
}
