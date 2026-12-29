import { useState } from 'react'
import { updateSettings, useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { toIsoDate } from '../plans/schedule'
import { calendarFile } from './schedule'
import { todayLink } from './watch'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const FULL_TIME = /^\d{2}:\d{2}$/

export function RemindersSection() {
  const { reminderDays, reminderTime, reminderPausedUntil } = useSettings()
  const [time, setTime] = useState(reminderTime)
  const cadence = { days: reminderDays, time: reminderTime, pausedUntil: reminderPausedUntil }
  const paused = reminderPausedUntil >= toIsoDate(new Date())

  const toggle = (day: number) =>
    updateSettings({
      reminderDays: reminderDays.includes(day)
        ? reminderDays.filter((value) => value !== day)
        : [...reminderDays, day].sort(),
    })

  const pauseFor = (days: number) => {
    const until = new Date()
    until.setDate(until.getDate() + days)
    updateSettings({ reminderPausedUntil: toIsoDate(until) })
  }

  const download = () => {
    const blob = new Blob([calendarFile(cadence, todayLink())], { type: 'text/calendar' })
    const url = URL.createObjectURL(blob)
    Object.assign(document.createElement('a'), { href: url, download: 'reading.ics' }).click()
    URL.revokeObjectURL(url)
  }

  const allow = async () => {
    const result = await window.Notification?.requestPermission()
    useUi
      .getState()
      .notify(result === 'granted' ? 'Notifications are on.' : 'Notifications were not allowed.')
  }

  return (
    <section className="card space-y-3" aria-labelledby="reminders-heading">
      <h2 id="reminders-heading" className="text-lg font-semibold">
        Gentle reminders
      </h2>
      <p className="text-sm text-muted">Entirely optional. Choose no days to have none.</p>
      <fieldset>
        <legend className="mb-1 text-sm text-muted">Days</legend>
        <div className="flex flex-wrap gap-1">
          {DAYS.map((label, day) => (
            <Button
              key={label}
              variant={reminderDays.includes(day) ? 'solid' : 'soft'}
              aria-pressed={reminderDays.includes(day)}
              onClick={() => toggle(day)}
            >
              {label}
            </Button>
          ))}
        </div>
      </fieldset>
      {reminderDays.length > 0 && (
        <>
          <label className="block">
            <span className="text-sm text-muted">Time</span>
            <input
              type="time"
              className="field"
              value={time}
              onChange={(event) => {
                setTime(event.target.value)
                // A cleared or partly typed time reads as empty; only full times are saved.
                if (FULL_TIME.test(event.target.value))
                  updateSettings({ reminderTime: event.target.value })
              }}
            />
          </label>
          {!FULL_TIME.test(time) && (
            <p role="status" className="text-sm text-muted">
              Enter a full time, such as 19:30. Reminders keep the last full time you entered.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="solid" disabled={!FULL_TIME.test(reminderTime)} onClick={download}>
              Add to my calendar
            </Button>
            <Button onClick={allow}>Allow notifications</Button>
          </div>
          <p className="text-sm text-muted">
            A website cannot wake itself when closed. The calendar entry reminds you on any device
            and opens your place; notifications only appear while this site is open.
          </p>
          <div className="border-t border-line pt-3">
            {paused ? (
              <>
                <p className="mb-2 text-sm">
                  Paused until {new Date(`${reminderPausedUntil}T12:00`).toLocaleDateString()}.
                </p>
                <Button onClick={() => updateSettings({ reminderPausedUntil: '' })}>
                  Resume now
                </Button>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span>Pause for</span>
                {[3, 7, 30].map((days) => (
                  <Button key={days} onClick={() => pauseFor(days)}>
                    {days} days
                  </Button>
                ))}
              </div>
            )}
            <p className="mt-2 text-sm text-muted">
              Reading progress is unaffected. If you use the calendar entry, add it again after
              pausing and your calendar will update it.
            </p>
          </div>
        </>
      )}
    </section>
  )
}
