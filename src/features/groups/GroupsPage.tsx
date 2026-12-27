import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { findPlan, PLANS } from '../../content/plans'
import { newId, useLibrary, useRecords } from '../../state/library'
import { updateSettings, useSettings } from '../../state/settings'
import { Button } from '../../ui/Button'
import { Empty } from '../../ui/controls'
import { createCode } from '../sync/pairing'
import { toIsoDate } from '../plans/schedule'

export function DisplayNameField() {
  const { displayName } = useSettings()
  return (
    <label className="block">
      <span className="text-sm font-medium text-muted">Your name in groups</span>
      <input
        className="field"
        value={displayName}
        maxLength={60}
        onChange={(event) => updateSettings({ displayName: event.target.value })}
      />
    </label>
  )
}

export function GroupsPage() {
  const groups = useRecords('group')
  const [name, setName] = useState('')
  const [planId, setPlanId] = useState(PLANS[0].id)
  const navigate = useNavigate()

  const create = () => {
    const id = useLibrary.getState().save({
      id: `group:${newId()}`,
      kind: 'group',
      name: name.trim(),
      secret: createCode(),
      planId,
      startDate: toIsoDate(new Date()),
    })
    navigate(`/groups/${id}`)
  }

  return (
    <div className="page space-y-5">
      <h1 className="page-title">Reading groups</h1>
      <p className="text-sm text-muted">
        Read a plan together and talk about each day. Comments go directly between members. Your
        private notes are never shared.
      </p>
      {groups.length === 0 && (
        <Empty>Start a group, or open an invite link a friend sends you.</Empty>
      )}
      <ul className="space-y-2">
        {groups.map((group) => (
          <li key={group.id}>
            <Link className="card block hover:bg-sunken" to={`/groups/${group.id}`}>
              <span className="font-semibold">{group.name}</span>
              <span className="block text-sm text-muted">{findPlan(group.planId)?.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      <form className="card space-y-3" onSubmit={(event) => (event.preventDefault(), create())}>
        <h2 className="text-lg font-semibold">New group</h2>
        <DisplayNameField />
        <label className="block">
          <span className="text-sm font-medium text-muted">Group name</span>
          <input
            className="field"
            value={name}
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-muted">Shared reading plan</span>
          <select
            className="field"
            value={planId}
            onChange={(event) => setPlanId(event.target.value)}
          >
            {PLANS.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="solid" disabled={!name.trim()}>
          Create group
        </Button>
      </form>
    </div>
  )
}
