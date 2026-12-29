import {
  Component,
  lazy,
  Suspense,
  useState,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
} from 'react'
import { useNavigation } from 'react-router'
import type { SecondPane } from '../features/split/SecondPane'
import { Status } from '../ui/controls'

type Load<P extends object> = () => Promise<{ default: ComponentType<P> }>

class Boundary extends Component<{ onRetry: () => void; children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="no-print fixed inset-x-4 top-4 z-[60]">
        <Status
          error={this.state.error}
          retry={() => {
            this.setState({ error: undefined })
            this.props.onRetry()
          }}
        />
      </div>
    )
  }
}

/** A lazily loaded part that offers Try again on failure, instead of replacing the page. */
export function LazyPart<P extends object>({ load, ...props }: { load: Load<P> } & P) {
  // React.lazy keeps a failed import, so each retry needs a new lazy component.
  const [Part, setPart] = useState(() => lazy(load))
  return (
    <Boundary onRetry={() => setPart(lazy(load))}>
      <Suspense fallback={null}>
        <Part {...(props as P)} />
      </Suspense>
    </Boundary>
  )
}

const loadSecondPane = () =>
  import('../features/split/SecondPane').then((m) => ({ default: m.SecondPane }))

/** The split pane, downloaded the first time it is shown. */
export function LazySecondPane(props: ComponentProps<typeof SecondPane>) {
  return <LazyPart load={loadSecondPane} {...props} />
}

/** A thin bar while a page's code downloads, so a tap does not look ignored. */
export function RouteProgress() {
  const loading = useNavigation().state === 'loading'
  return loading ? (
    <div
      role="progressbar"
      aria-label="Loading page"
      aria-busy
      className="no-print fixed inset-x-0 top-0 z-50 h-1 bg-accent motion-safe:animate-pulse"
    />
  ) : null
}
