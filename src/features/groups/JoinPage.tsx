import { useNavigate, useSearchParams } from 'react-router'
import { findPlan } from '../../content/plans'
import { useLibrary } from '../../state/library'
import { getSettings, useSettings } from '../../state/settings'
import { Button, ButtonLink } from '../../ui/Button'
import { Empty } from '../../ui/controls'
import { DisplayNameField } from './DisplayNameField'
import { decodeInvite } from './invite'

export function JoinPage() {
  const [params] = useSearchParams()
  const group = decodeInvite(params.get('g') ?? '')
  const { displayName } = useSettings()
  const navigate = useNavigate()

  if (!group)
    return (
      <div className="page">
        <h1 className="page-title">Join a group</h1>
        <Empty>This invite link is incomplete or damaged. Ask for a new one.</Empty>
        <ButtonLink className="mt-4" to="/groups">
          Go to groups
        </ButtonLink>
      </div>
    )

  const join = () => {
    const { records, save } = useLibrary.getState()
    if (!records[group.id] || records[group.id].deleted)
      save({ ...group, quiet: !getSettings().shareProgress })
    navigate(`/groups/${group.id}`, { replace: true })
  }

  return (
    <div className="page space-y-4">
      <h1 className="page-title">Join “{group.name}”</h1>
      <p>You have been invited to read {findPlan(group.planId)!.name} together.</p>
      <DisplayNameField />
      <Button variant="solid" disabled={!displayName.trim()} onClick={join}>
        Join group
      </Button>
    </div>
  )
}
