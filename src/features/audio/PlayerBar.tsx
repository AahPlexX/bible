import { useEffect, useState } from 'react'
import { LocateFixed, Pause, Play, Settings2, SkipBack, SkipForward, Square } from 'lucide-react'
import { Link } from 'react-router'
import { formatRef, readerPath } from '../../bible/reference'
import { updateSettings, useSettings } from '../../state/settings'
import { IconButton } from '../../ui/Button'
import { Choices, Peek, Range } from '../../ui/controls'
import { usePlayer, type SleepTimer } from './player'

export function PlayerBar() {
  const { ref, playing, follow, message } = usePlayer()
  const { pause, resume, stop, skip, setFollow } = usePlayer.getState()

  // Scrolling by hand lets the visitor browse without being pulled back.
  useEffect(() => {
    const release = () => usePlayer.getState().setFollow(false)
    window.addEventListener('wheel', release, { passive: true })
    window.addEventListener('touchmove', release, { passive: true })
    return () => {
      window.removeEventListener('wheel', release)
      window.removeEventListener('touchmove', release)
    }
  }, [])

  if (!ref) return null

  return (
    <div
      role="region"
      aria-label="Narration"
      className="no-print flex items-center gap-1 border-t border-line bg-surface px-2 py-1"
    >
      <Link to={readerPath(ref)} className="min-w-0 flex-1 px-2 text-sm font-semibold">
        <span className="block truncate">{formatRef(ref)}</span>
        {message && (
          <span role="alert" className="block text-xs font-normal text-muted">
            {message}
          </span>
        )}
      </Link>
      {!follow && (
        <IconButton label="Follow narration" onClick={() => setFollow(true)}>
          <LocateFixed aria-hidden="true" className="size-5" />
        </IconButton>
      )}
      <IconButton label="Previous verse" onClick={() => skip(-1)}>
        <SkipBack aria-hidden="true" className="size-5" />
      </IconButton>
      <IconButton label={playing ? 'Pause' : 'Play'} onClick={playing ? pause : resume}>
        {playing ? (
          <Pause aria-hidden="true" className="size-5" />
        ) : (
          <Play aria-hidden="true" className="size-5" />
        )}
      </IconButton>
      <IconButton label="Next verse" onClick={() => skip(1)}>
        <SkipForward aria-hidden="true" className="size-5" />
      </IconButton>
      <Peek
        label="Narration settings"
        trigger={
          <IconButton label="Narration settings">
            <Settings2 aria-hidden="true" className="size-5" />
          </IconButton>
        }
      >
        <NarrationSettings />
      </Peek>
      <IconButton label="Stop narration" onClick={stop}>
        <Square aria-hidden="true" className="size-4" />
      </IconButton>
    </div>
  )
}

const TIMERS = [
  { value: 'off', label: 'Off' },
  { value: 'chapter', label: 'End of chapter' },
  { value: '5', label: '5 min' },
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
] as const

type TimerChoice = (typeof TIMERS)[number]['value']

function toTimer(choice: TimerChoice): SleepTimer {
  if (choice === 'off' || choice === 'chapter') return { type: choice }
  const minutes = Number(choice)
  return { type: 'time', at: Date.now() + minutes * 60_000, minutes }
}

function useVoices() {
  const [voices, setVoices] = useState(() => window.speechSynthesis?.getVoices() ?? [])
  useEffect(() => {
    const update = () => setVoices(speechSynthesis.getVoices())
    window.speechSynthesis?.addEventListener('voiceschanged', update)
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', update)
  }, [])
  return voices.filter((voice) => voice.lang.startsWith('en'))
}

function NarrationSettings() {
  const { speechRate, voice } = useSettings()
  const sleep = usePlayer((state) => state.sleep)
  const voices = useVoices()

  return (
    <div className="space-y-4">
      <Range
        label="Speed"
        value={speechRate}
        min={0.5}
        max={2}
        step={0.1}
        format={(value) => `${value.toFixed(1)}×`}
        onChange={(value) => updateSettings({ speechRate: value })}
      />
      <Choices
        label="Stop automatically"
        value={sleep.type === 'time' ? (String(sleep.minutes) as TimerChoice) : sleep.type}
        options={[...TIMERS]}
        onChange={(value) => usePlayer.getState().setSleep(toTimer(value))}
      />
      {voices.length > 0 && (
        <label className="block">
          <span className="text-muted">Voice</span>
          <select
            className="field"
            value={voice}
            onChange={(event) => updateSettings({ voice: event.target.value })}
          >
            <option value="">Device default</option>
            {voices.map((option) => (
              <option key={option.voiceURI} value={option.voiceURI}>
                {option.name}
                {option.localService ? ' (works offline)' : ''}
              </option>
            ))}
          </select>
        </label>
      )}
      <p className="text-xs text-muted">Speed and voice apply from the next verse.</p>
    </div>
  )
}
