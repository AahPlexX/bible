import { useEffect, useState } from 'react'
import { Ellipsis } from 'lucide-react'
import { NavLink, useLocation } from 'react-router'
import { cx } from '../ui/cx'
import { Sheet } from '../ui/Sheet'
import { SECTION_GROUPS, SECTIONS, type Section } from './sections'

const ITEM =
  'flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[0.7rem] font-medium text-muted aria-[current=page]:text-accent aria-[current=page]:bg-sunken'

/** A bottom bar on narrow screens and a side rail on wide ones. */
export function Navigation() {
  const [more, setMore] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setMore(false), [pathname])

  return (
    <nav
      aria-label="Main"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] docked:inset-y-0 docked:right-auto docked:w-24 docked:overflow-y-auto docked:border-t-0 docked:border-r"
    >
      <ul className="flex h-16 items-center justify-around docked:h-auto docked:flex-col docked:gap-1 docked:py-3">
        {SECTIONS.filter((section) => section.pinned).map((section) => (
          <li key={section.to} className={cx(section.pinned === 'rail' && 'hidden lg:block')}>
            <SectionLink section={section} />
          </li>
        ))}
        <li>
          <button
            type="button"
            className={ITEM}
            aria-haspopup="dialog"
            onClick={() => setMore(true)}
          >
            <Ellipsis aria-hidden="true" className="size-5" />
            More
          </button>
        </li>
      </ul>
      {more && (
        <Sheet title="Everything" onClose={() => setMore(false)}>
          <div className="space-y-4">
            {SECTION_GROUPS.map((group) => (
              <section key={group.title} aria-label={group.title}>
                <h3 className="mb-1 text-xs font-bold text-muted uppercase">{group.title}</h3>
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {group.sections.map((section) => (
                    <li key={section.to} onClick={() => setMore(false)}>
                      <SectionLink section={section} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Sheet>
      )}
    </nav>
  )
}

function SectionLink({ section }: { section: Section }) {
  const { pathname } = useLocation()
  const reading = section.to === '/' && pathname.startsWith('/read')
  return (
    <NavLink
      to={section.to}
      className={cx(ITEM, 'text-center')}
      aria-current={reading ? 'page' : undefined}
      end={section.to === '/'}
    >
      <section.icon aria-hidden="true" className="size-5" />
      {section.label}
    </NavLink>
  )
}
