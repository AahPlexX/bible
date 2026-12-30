import type { ComponentProps, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cx } from './cx'

type Variant = 'solid' | 'soft' | 'ghost'

const VARIANTS: Record<Variant, string> = {
  solid: 'bg-accent text-on-accent hover:opacity-90',
  soft: 'border border-line bg-surface hover:bg-sunken',
  ghost: 'hover:bg-sunken',
}

const BASE =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors disabled:opacity-40 aria-disabled:opacity-40'

export function Button({
  variant = 'soft',
  className,
  ...props
}: ComponentProps<'button'> & { variant?: Variant }) {
  return <button type="button" className={cx(BASE, VARIANTS[variant], className)} {...props} />
}

export function ButtonLink({
  variant = 'soft',
  className,
  ...props
}: LinkProps & { variant?: Variant }) {
  return <Link className={cx(BASE, VARIANTS[variant], className)} {...props} />
}

/** A square button that shows only an icon; `label` is what assistive technology reads. */
export function IconButton({
  label,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, 'children'> & { label: string; children: ReactNode }) {
  return (
    <Button variant="ghost" aria-label={label} title={label} {...props}>
      {children}
    </Button>
  )
}
