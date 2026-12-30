import { useEffect, useId, useState, type ReactNode } from 'react'
import { Popover, Slider, Switch } from 'radix-ui'
import { cx } from './cx'

interface ChoiceProps<T extends string> {
  label: string
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (value: T) => void
  /** Hide the visible caption when the choices explain themselves. */
  hideLabel?: boolean
}

/** A row of mutually exclusive choices, built on native radio buttons. */
export function Choices<T extends string>({
  label,
  value,
  options,
  onChange,
  hideLabel,
}: ChoiceProps<T>) {
  const name = useId()
  return (
    <fieldset>
      <legend className={cx('mb-2 text-sm font-medium text-muted', hideLabel && 'sr-only')}>
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-control px-3 text-sm has-checked:border-accent has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  const id = useId()
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <label htmlFor={id} className="text-sm">
        {label}
      </label>
      <Switch.Root
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        className="h-7 w-12 shrink-0 rounded-full border border-control bg-sunken p-0.5 data-[state=checked]:bg-accent"
      >
        <Switch.Thumb className="block size-5.5 rounded-full border border-control bg-surface shadow transition-transform data-[state=checked]:translate-x-5" />
      </Switch.Root>
    </div>
  )
}

export function Range({
  label,
  value,
  min,
  max,
  step,
  format = String,
  onChange,
  onCommit,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  format?: (value: number) => string
  /** Told of every move, for previews that must follow the thumb. */
  onChange?: (value: number) => void
  /** Told once the thumb is let go, for values that are saved. */
  onCommit?: (value: number) => void
}) {
  // The thumb moves at once; the owner's value catches up when it is passed back in.
  const [live, setLive] = useState(value)
  useEffect(() => setLive(value), [value])
  return (
    <div>
      <div className="flex justify-between text-sm font-medium text-muted">
        <span>{label}</span>
        <span aria-hidden="true">{format(live)}</span>
      </div>
      <Slider.Root
        className="relative flex h-11 touch-none items-center select-none"
        value={[live]}
        min={min}
        max={max}
        step={step}
        onValueChange={([next]) => {
          setLive(next)
          onChange?.(next)
        }}
        onValueCommit={([next]) => onCommit?.(next)}
      >
        <Slider.Track className="relative h-2 grow rounded-full border border-line bg-sunken">
          <Slider.Range className="absolute h-full rounded-full bg-accent" />
        </Slider.Track>
        <Slider.Thumb
          aria-label={label}
          aria-valuetext={format(live)}
          className="block size-6 rounded-full border-2 border-accent bg-surface shadow"
        />
      </Slider.Root>
    </div>
  )
}

/** Small floating card anchored to its trigger; closes on outside tap or Escape. */
export function Peek({
  trigger,
  label,
  children,
}: {
  trigger: ReactNode
  label: string
  children: ReactNode
}) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={label}
          sideOffset={6}
          collisionPadding={12}
          className="z-50 max-h-[50dvh] w-[min(20rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl border border-line bg-surface p-4 font-sans text-sm leading-relaxed text-ink shadow-xl"
        >
          {children}
          <Popover.Arrow className="fill-line" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="card text-center text-sm text-muted">{children}</p>
}

export function Status({ error, retry }: { error?: Error; retry?: () => void }) {
  if (error)
    return (
      <p role="alert" className="card text-sm">
        This content is not available right now.{' '}
        {!navigator.onLine && error instanceof TypeError
          ? 'You are offline and it has not been saved on this device.'
          : error.message}
        {retry && (
          <button type="button" className="ml-2 min-h-11 font-semibold underline" onClick={retry}>
            Try again
          </button>
        )}
      </p>
    )
  return (
    <p role="status" className="p-4 text-sm text-muted">
      Loading…
    </p>
  )
}
