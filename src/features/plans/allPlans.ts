/** Built-in plans plus those the visitor imported from a shared pack. */
import { useMemo } from 'react'
import { PLANS, type Plan } from '../../content/plans'
import { useRecords } from '../../state/library'

export function useAllPlans(): Plan[] {
  const custom = useRecords('customPlan')
  return useMemo(
    () => [
      ...PLANS,
      ...custom.map((plan) => ({
        id: plan.id,
        name: plan.name,
        description: plan.description,
        theme: 'Topical' as const,
        days: plan.days,
      })),
    ],
    [custom],
  )
}
