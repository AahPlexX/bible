/** While the site is open, reminds once a day at the chosen time. */
import { getSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { toIsoDate } from '../plans/schedule'
import { isDue } from './schedule'

const SHOWN = 'bible-reminded'

export const todayLink = () => `${location.origin}${location.pathname}#/today`

async function remind() {
  if (window.Notification?.permission === 'granted') {
    const worker = await navigator.serviceWorker?.getRegistration()
    const options = { body: 'Tap to open where you left off.', icon: 'icon-192.png', tag: SHOWN }
    if (worker) return worker.showNotification('A quiet moment to read', options)
    new Notification('A quiet moment to read', options).onclick = () => location.assign(todayLink())
    return
  }
  useUi.getState().notify('It is your reading time.')
}

function check() {
  const { reminderDays: days, reminderTime: time, reminderPausedUntil: pausedUntil } = getSettings()
  const now = new Date()
  if (localStorage.getItem(SHOWN) === toIsoDate(now)) return
  if (!isDue({ days, time, pausedUntil }, now)) return
  localStorage.setItem(SHOWN, toIsoDate(now))
  void remind()
}

export function watchReminders() {
  check()
  const timer = window.setInterval(check, 30_000)
  return () => window.clearInterval(timer)
}
