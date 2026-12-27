/** Verse-by-verse narration using the voices built into the visitor's device. */
import { create } from 'zustand'
import { loadBook } from '../../bible/data'
import { adjacentChapter, formatRef, type Ref } from '../../bible/reference'
import { getSettings } from '../../state/settings'

export type SleepTimer =
  { type: 'off' } | { type: 'chapter' } | { type: 'time'; at: number; minutes: number }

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

const FADE_MS = 20_000

/** Raised on every new utterance so that callbacks from cancelled ones are ignored. */
let generation = 0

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
  const { translation, speechRate, voice } = getSettings()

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
    if (sleep.type === 'time')
      utterance.volume = Math.max(0.1, Math.min(1, (sleep.at - Date.now()) / FADE_MS))

    utterance.onend = () => current === generation && void advance(ref)
    utterance.onerror = (event) => {
      if (current !== generation || ['canceled', 'interrupted'].includes(event.error)) return
      usePlayer.setState({ playing: false, message: 'This device could not play narration.' })
    }
    speechSynthesis.speak(utterance)
  } catch {
    usePlayer.setState({ playing: false, message: 'The text for this passage is not available.' })
  }
}

async function advance(ref: VerseRef) {
  const current = generation
  const { sleep, stop } = usePlayer.getState()
  if (sleep.type === 'time' && Date.now() >= sleep.at) return stop()
  const next = await verseAt(ref, 1)
  if (current !== generation) return
  if (!next || (sleep.type === 'chapter' && next.chapter !== ref.chapter)) return stop()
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
    set({ ref: null, playing: false, sleep: { type: 'off' }, message: '' })
  },
  skip: (step) => {
    const { ref } = get()
    if (ref) void verseAt(ref, step).then((next) => next && speak(next))
  },
  setSleep: (sleep) => set({ sleep }),
  setFollow: (follow) => set({ follow }),
}))
