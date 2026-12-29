/** Verse-by-verse narration using the voices built into the visitor's device. */
import { create } from 'zustand'
import { loadBook } from '../../bible/data'
import { adjacentChapter, formatRef, type Ref } from '../../bible/reference'
import { getSettings } from '../../state/settings'
import { cancelSoundscapeFade, FADE_OUT_SECONDS, fadeSoundscapeIn } from './soundscape'

export type SleepTimer =
  { type: 'off' } | { type: 'chapter' } | { type: 'time'; at: number; minutes: number }

export const TIMERS = [
  { value: 'off', label: 'Off' },
  { value: 'chapter', label: 'End of chapter' },
  { value: '5', label: '5 min' },
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
] as const

export type TimerChoice = (typeof TIMERS)[number]['value']

export function toTimer(choice: TimerChoice): SleepTimer {
  if (choice === 'off' || choice === 'chapter') return { type: choice }
  const minutes = Number(choice)
  return { type: 'time', at: Date.now() + minutes * 60_000, minutes }
}

export function timerChoice(sleep: SleepTimer): TimerChoice {
  if (sleep.type !== 'time') return sleep.type
  return sleep.at > Date.now() ? (String(sleep.minutes) as TimerChoice) : 'off'
}

type VerseRef = Ref & { verse: number }

interface Player {
  ref: VerseRef | null
  playing: boolean
  /** Whether the page scrolls with the narration. */
  follow: boolean
  sleep: SleepTimer
  message: string
  play: (ref: VerseRef) => void
  pause: () => void
  resume: () => void
  stop: () => void
  skip: (step: 1 | -1) => void
  setSleep: (sleep: SleepTimer) => void
  setFollow: (follow: boolean) => void
}

export const speechAvailable = () => 'speechSynthesis' in window

/** Raised on every new utterance so that callbacks from cancelled ones are ignored. */
let generation = 0

const UNAVAILABLE = 'The text for this passage is not available.'

async function verseAt(ref: VerseRef, step: 1 | -1): Promise<VerseRef | undefined> {
  const book = await loadBook(getSettings().translation, ref.book)
  const chapter = book[ref.chapter - 1]
  const verse = ref.verse + step
  if (verse >= 1 && verse <= chapter.length) return { ...ref, verse }
  const next = adjacentChapter(ref, step)
  if (!next) return undefined
  if (step === 1) return { ...next, verse: 1 }
  const text = await loadBook(getSettings().translation, next.book)
  return { ...next, verse: text[next.chapter - 1].length }
}

async function speak(ref: VerseRef) {
  const current = ++generation
  speechSynthesis.cancel()
  usePlayer.setState({ ref, playing: true, message: '' })
  const { translation, speechRate, voice, narrationVolume } = getSettings()

  try {
    const book = await loadBook(translation, ref.book)
    if (current !== generation) return
    const text = book[ref.chapter - 1][ref.verse - 1]?.t
    const intro = ref.verse === 1 ? `${formatRef({ book: ref.book, chapter: ref.chapter })}. ` : ''
    const utterance = new SpeechSynthesisUtterance(intro + (text || ' '))
    utterance.rate = speechRate
    utterance.voice =
      speechSynthesis.getVoices().find((candidate) => candidate.voiceURI === voice) ?? null
    utterance.lang = utterance.voice?.lang ?? 'en'

    const { sleep } = usePlayer.getState()
    const fade =
      sleep.type === 'time'
        ? Math.max(0.1, Math.min(1, (sleep.at - Date.now()) / (FADE_OUT_SECONDS * 1000)))
        : 1
    utterance.volume = narrationVolume * fade

    utterance.onend = () => current === generation && void advance(ref)
    utterance.onerror = (event) => {
      if (current !== generation || ['canceled', 'interrupted'].includes(event.error)) return
      usePlayer.setState({ playing: false, message: 'This device could not play narration.' })
    }
    speechSynthesis.speak(utterance)
  } catch {
    usePlayer.setState({ playing: false, message: UNAVAILABLE })
  }
}

/** The listening timer has run out: narration and background sound end together. */
function finish() {
  usePlayer.getState().stop()
  fadeSoundscapeIn(FADE_OUT_SECONDS)
}

async function advance(ref: VerseRef) {
  const current = generation
  const { sleep } = usePlayer.getState()
  if (sleep.type === 'time' && Date.now() >= sleep.at) return finish()
  let next: VerseRef | undefined
  try {
    next = await verseAt(ref, 1)
  } catch {
    // Nothing is playing any more, so the bar must not keep offering Pause.
    if (current === generation) usePlayer.setState({ playing: false, message: UNAVAILABLE })
    return
  }
  if (current !== generation) return
  const sameChapter = next?.book === ref.book && next.chapter === ref.chapter
  if (!next || (sleep.type === 'chapter' && !sameChapter)) return finish()
  void speak(next)
}

export const usePlayer = create<Player>()((set, get) => ({
  ref: null,
  playing: false,
  follow: true,
  sleep: { type: 'off' },
  message: '',
  play: (ref) => {
    if (!speechAvailable()) return set({ ref, message: 'Narration is not supported here.' })
    set({ follow: true })
    get().setSleep(get().sleep)
    void speak(ref)
  },
  // Cancelling and restarting the verse is reliable; speechSynthesis.pause() is not on Android.
  pause: () => {
    generation++
    speechSynthesis.cancel()
    set({ playing: false })
  },
  resume: () => {
    const { ref } = get()
    if (ref) void speak(ref)
  },
  stop: () => {
    generation++
    if (speechAvailable()) speechSynthesis.cancel()
    cancelSoundscapeFade()
    set({ ref: null, playing: false, sleep: { type: 'off' }, message: '' })
  },
  skip: (step) => {
    const { ref } = get()
    // Narration may still be speaking the current verse, so only the message changes.
    if (ref)
      void verseAt(ref, step).then(
        (next) => next && speak(next),
        () => usePlayer.setState({ message: UNAVAILABLE }),
      )
  },
  setSleep: (sleep) => {
    const left = sleep.type === 'time' ? sleep.at - Date.now() : 0
    set({ sleep: sleep.type === 'time' && left <= 0 ? { type: 'off' } : sleep })
    if (left > 0) fadeSoundscapeIn(left / 1000)
    else cancelSoundscapeFade()
  },
  setFollow: (follow) => set({ follow }),
}))
