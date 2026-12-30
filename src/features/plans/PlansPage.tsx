import { useState } from 'react'
import { Check } from 'lucide-react'
import { Link } from 'react-router'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { PLANS, type Plan } from '../../content/plans'
import { useLibrary, useRecords } from '../../state/library'
import type { RecordOf } from '../../state/records'
import { Button } from '../../ui/Button'
import { Choices, Empty } from '../../ui/controls'
import { useAllPlans } from './allPlans'
import { dateOfReading, rescheduledStart, toIsoDate } from './schedule'

export function PlansPage() {
  const active = useRecords('plan')
  const all = useAllPlans()
  const [theme, setTheme] = useState('All')
  const [length, setLength] = useState<'any' | 'month' | 'quarter' | 'long'>('any')
  const [daysPerWeek, setDaysPerWeek] = useState(7)
  const themes = ['All', ...new Set(PLANS.map((plan) => plan.theme))]
  const fits = {
    any: () => true,
    month: (days: number) => days <= 31,
    quarter: (days: number) => days > 31 && days <= 100,
    long: (days: number) => days > 100,
  }
  const available = all.filter(
    (plan) =>
      (theme === 'All' || plan.theme === theme) &&
      fits[length](plan.days.length) &&
      !active.some((item) => item.planId === plan.id),
  )

  const start = (plan: Plan) =>
    useLibrary.getState().save({
      id: `plan:${plan.id}`,
      kind: 'plan',
      planId: plan.id,
      startDate: toIsoDate(new Date()),
      daysPerWeek,
    })

  return (
    <div className="page">
      <h1 className="page-title">Reading plans</h1>
      {active.map((item) => {
        const plan = all.find((candidate) => candidate.id === item.planId)
        return plan && <ActivePlan key={item.id} record={item} plan={plan} />
      })}
      <section aria-labelledby="find-plan">
        <h2 id="find-plan" className="mb-3 text-lg font-semibold">
          Start a plan
        </h2>
        <div className="mb-4 space-y-3">
          <Choices
            label="Theme"
            value={theme}
            onChange={setTheme}
            options={themes.map((value) => ({ value, label: value }))}
          />
          <Choices
            label="Length"
            value={length}
            onChange={setLength}
            options={[
              { value: 'any', label: 'Any' },
              { value: 'month', label: 'Up to a month' },
              { value: 'quarter', label: 'Up to 100 days' },
              { value: 'long', label: 'Longer' },
            ]}
          />
          <label className="block">
            <span className="text-sm font-medium text-muted">How often will you read?</span>
            <select
              className="field"
              value={daysPerWeek}
              onChange={(event) => setDaysPerWeek(Number(event.target.value))}
            >
              {[7, 6, 5, 4, 3, 2, 1].map((days) => (
                <option key={days} value={days}>
                  {days === 7 ? 'Every day' : `${days} day${days > 1 ? 's' : ''} a week`}
                </option>
              ))}
            </select>
          </label>
        </div>
        {!available.length && <Empty>No plans match these choices.</Empty>}
        <ul className="space-y-3">
          {available.map((plan) => (
            <li key={plan.id} className="card flex flex-wrap items-center gap-3">
              <div className="min-w-48 flex-1">
                <h3 className="font-semibold">{plan.name}</h3>
                <p className="text-sm text-muted">
                  {plan.description} {plan.days.length} readings.
                </p>
              </div>
              <Button onClick={() => start(plan)} aria-label={`Start ${plan.name}`}>
                Start
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function ActivePlan({ record, plan }: { record: RecordOf<'plan'>; plan: Plan }) {
  const done = useRecords('planDone').filter((item) => item.planId === plan.id)
  const [viewing, setViewing] = useState<number>()
  const completed = new Set(done.map((item) => item.day))
  const next = plan.days.findIndex((_, day) => !completed.has(day))
  const day = viewing ?? (next === -1 ? plan.days.length - 1 : next)
  const due = dateOfReading(record.startDate, record.daysPerWeek, day)
  const today = toIsoDate(new Date())
  const percent = Math.round((completed.size / plan.days.length) * 100)

  const toggle = () => {
    const { save, remove } = useLibrary.getState()
    const id = `planDone:${plan.id}:${day}`
    if (completed.has(day)) return remove(id)
    save({ id, kind: 'planDone', planId: plan.id, day })
    setViewing(undefined)
  }

  const reschedule = () =>
    useLibrary.getState().save({
      ...record,
      startDate: rescheduledStart(record.daysPerWeek, next, today),
    })

  const leave = () => {
    if (!window.confirm(`Stop “${plan.name}”? Its progress will be removed.`)) return
    useLibrary.getState().remove(record.id, ...done.map((item) => item.id))
  }

  return (
    <article className="card mb-5" aria-label={plan.name}>
      <h2 className="text-lg font-semibold">{plan.name}</h2>
      <progress
        className="my-2 h-2 w-full accent-accent"
        max={plan.days.length}
        value={completed.size}
        aria-label="Plan progress"
      />
      <p className="text-sm text-muted">
        {completed.size} of {plan.days.length} done ({percent}%)
      </p>
      <div className="my-3 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          aria-disabled={day === 0}
          onClick={() => day > 0 && setViewing(day - 1)}
        >
          Previous
        </Button>
        <p className="text-center text-sm font-semibold">
          Reading {day + 1}
          <span className="block font-normal text-muted">
            {due === today
              ? 'Today'
              : new Date(`${due}T12:00`).toLocaleDateString(undefined, { dateStyle: 'medium' })}
            {!completed.has(day) && due < today && ' · behind'}
          </span>
        </p>
        <Button
          variant="ghost"
          aria-disabled={day === plan.days.length - 1}
          onClick={() => day < plan.days.length - 1 && setViewing(day + 1)}
        >
          Next
        </Button>
      </div>
      <ul className="mb-3 flex flex-wrap gap-2">
        {plan.days[day].map((encoded) => {
          const ref = decodeRef(encoded)
          return (
            ref && (
              <li key={encoded}>
                <Link
                  className="block rounded-lg border border-line bg-sunken px-3 py-2"
                  to={readerPath(ref)}
                >
                  {formatRef(ref)}
                </Link>
              </li>
            )
          )
        })}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="solid" aria-pressed={completed.has(day)} onClick={toggle}>
          <Check aria-hidden="true" className="size-4" />
          {completed.has(day) ? 'Completed' : 'Mark complete'}
        </Button>
        {next !== -1 && dateOfReading(record.startDate, record.daysPerWeek, next) !== today && (
          <Button onClick={reschedule}>Reschedule from today</Button>
        )}
        <Button variant="ghost" onClick={leave}>
          Stop plan
        </Button>
      </div>
    </article>
  )
}
