import { updateSettings, useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Choices, Range } from '../../ui/controls'
import { Sheet } from '../../ui/Sheet'
import { timerChoice, TIMERS, toTimer, usePlayer } from './player'
import {
  playSoundscape,
  setSoundVolume,
  SOUNDSCAPES,
  stopSoundscape,
  type Soundscape,
  useSoundscape,
} from './soundscape'

export function SoundSheet() {
  const { soundscape, soundVolume } = useSettings()
  const playing = useSoundscape((state) => state.playing)
  const sleep = usePlayer((state) => state.sleep)

  const start = (kind: Soundscape) => {
    playSoundscape(kind, soundVolume)
    // A timer that is already running applies to the new sound too.
    usePlayer.getState().setSleep(usePlayer.getState().sleep)
  }

  return (
    <Sheet
      title="Background sound"
      placement="side"
      modal={false}
      onClose={() => useUi.getState().openDialog(null)}
    >
      <div className="space-y-5">
        <Choices
          label="Sound"
          value={playing ? soundscape : 'off'}
          options={[...SOUNDSCAPES]}
          onChange={(value) => {
            if (value !== 'off') updateSettings({ soundscape: value })
            start(value)
          }}
        />
        {!playing && soundscape !== 'off' && (
          <Button onClick={() => start(soundscape)}>Play your last choice</Button>
        )}
        <Range
          label="Sound volume"
          value={soundVolume}
          min={0.05}
          max={1}
          step={0.05}
          format={(value) => `${Math.round(value * 100)}%`}
          onChange={(value) => {
            updateSettings({ soundVolume: value })
            setSoundVolume(value)
          }}
        />
        <Choices
          label="Stop automatically"
          value={timerChoice(sleep)}
          options={[...TIMERS]}
          onChange={(value) => usePlayer.getState().setSleep(toTimer(value))}
        />
        {playing && <Button onClick={stopSoundscape}>Stop background sound</Button>}
        <p className="text-sm text-muted">
          Sounds are made on your device and work offline. Narration volume is set separately in the
          player. “End of chapter” applies while narration is playing.
        </p>
      </div>
    </Sheet>
  )
}
