import { useState } from 'react'
import { removeWithUndo, useLibrary } from '../../state/library'
import { Button } from '../../ui/Button'
import { applyProfile, BUILT_IN, saveProfile, useProfiles, type ProfileValue } from './profiles'

export function Profiles() {
  const profiles = useProfiles()
  const [name, setName] = useState('')
  const { save } = useLibrary.getState()

  const rename = (id: string) => {
    const profile = profiles.find((item) => item.id === id)!
    const next = window.prompt('Rename profile', profile.name)?.trim()
    if (next) save({ ...profile, name: next.slice(0, 60) })
  }

  return (
    <section aria-label="Reading profiles" className="space-y-2">
      <h3 className="text-sm font-medium text-muted">Reading profiles</h3>
      <div className="flex flex-wrap gap-2">
        {BUILT_IN.map((profile) => (
          <Button key={profile.name} onClick={() => applyProfile(profile.value)}>
            {profile.name}
          </Button>
        ))}
        {profiles.map((profile) => (
          <Button
            key={profile.id}
            variant="solid"
            onClick={() => applyProfile(profile.value as Partial<ProfileValue>)}
          >
            {profile.name}
          </Button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          saveProfile(name.trim())
          setName('')
        }}
      >
        <label className="flex-1">
          <span className="sr-only">Name for the current settings</span>
          <input
            className="field"
            placeholder="Save current as…"
            value={name}
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <Button type="submit" disabled={!name.trim()}>
          Save
        </Button>
      </form>
      {profiles.length > 0 && (
        <details>
          <summary className="min-h-9 text-sm font-medium">Edit my profiles</summary>
          <ul className="space-y-2">
            {profiles.map((profile) => (
              <li key={profile.id} className="flex flex-wrap items-center gap-1">
                <span className="flex-1 font-medium">{profile.name}</span>
                <Button
                  variant="ghost"
                  onClick={() =>
                    window.confirm(`Replace “${profile.name}” with the current settings?`) &&
                    saveProfile(profile.name, profile.id)
                  }
                >
                  Update to current
                </Button>
                <Button
                  variant="ghost"
                  aria-label={`Rename ${profile.name}`}
                  onClick={() => rename(profile.id)}
                >
                  Rename
                </Button>
                <Button
                  variant="ghost"
                  aria-label={`Delete ${profile.name}`}
                  onClick={() => removeWithUndo('Profile deleted', profile.id)}
                >
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
