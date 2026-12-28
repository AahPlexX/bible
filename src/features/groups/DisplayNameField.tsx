import { updateSettings, useSettings } from '../../state/settings'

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
