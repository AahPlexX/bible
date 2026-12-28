import { PLANS } from '../../content/plans'
import { recordsOf } from '../../state/library'
import type { Records } from '../../state/records'

/** The first unread portion of the first active plan. */
export function nextPlanReading(records: Records) {
  const done = recordsOf(records, 'planDone')
  const plans = [...PLANS, ...recordsOf(records, 'customPlan')]
  for (const active of recordsOf(records, 'plan')) {
    const plan = plans.find((item) => item.id === active.planId)
    const next = plan?.days.findIndex(
      (_, day) => !done.some((item) => item.planId === active.planId && item.day === day),
    )
    if (plan && next !== undefined && next >= 0) return { name: plan.name, refs: plan.days[next] }
  }
  return undefined
}
