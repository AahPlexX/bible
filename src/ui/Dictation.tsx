/** Speak instead of type, using the browser's own speech recognition. */
import { useEffect, useRef, useState } from 'react'
import { Mic, Pause, Square } from 'lucide-react'
import { Button } from './Button'

interface Recognition {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: () => void
  stop: () => void
  onresult: ((event: RecognitionEvent) => void) | null
  onend: (() => void) | null
  onerror: ((event: { error: string }) => void) | null
}

interface RecognitionEvent {
  resultIndex: number
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>
}

type Recognizer = new () => Recognition

function recognizer(): Recognizer | undefined {
  const scope = window as { SpeechRecognition?: Recognizer; webkitSpeechRecognition?: Recognizer }
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition
}

type State = 'idle' | 'listening' | 'paused'

const PROBLEMS: Record<string, string> = {
  'not-allowed': 'Microphone access was blocked.',
  'audio-capture': 'No microphone was found.',
  'no-speech': 'No speech was heard. Try again when you are ready.',
  network: 'Dictation needs a connection. Check your connection and try again.',
}

export function Dictation({
  onText,
  autoStart,
}: {
  /** Receives each finished phrase. */
  onText: (text: string) => void
  autoStart?: boolean
}) {
  const [state, setState] = useState<State>('idle')
  const [interim, setInterim] = useState('')
  const [problem, setProblem] = useState('')
  const session = useRef<Recognition>(null)
  const deliver = useRef(onText)
  useEffect(() => {
    deliver.current = onText
  })

  const Recognizer = recognizer()

  const stop = (next: State) => {
    const current = session.current
    session.current = null
    current?.stop()
    setInterim('')
    setState(next)
  }

  const start = () => {
    const recognition = new Recognizer!()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = navigator.language
    recognition.onresult = (event) => {
      let pending = ''
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index]
        if (result.isFinal) deliver.current(result[0].transcript.trim())
        else pending += result[0].transcript
      }
      setInterim(pending)
    }
    recognition.onerror = (event) =>
      setProblem(PROBLEMS[event.error] ?? 'Dictation stopped. Try again.')
    // Some browsers end a session after a silence; the unfinished phrase is not kept.
    recognition.onend = () => {
      if (session.current !== recognition) return
      setInterim('')
      setState('paused')
    }
    session.current = recognition
    setProblem('')
    setInterim('')
    recognition.start()
    setState('listening')
  }

  useEffect(() => {
    if (autoStart && Recognizer) start()
    return () => {
      const current = session.current
      session.current = null
      current?.stop()
    }
    // Starting and stopping belong to this component's lifetime only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!Recognizer)
    return (
      <p className="text-sm text-muted">
        Dictation is not available in this browser. Your keyboard’s microphone key may still work.
      </p>
    )

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        {state === 'listening' ? (
          <Button onClick={() => stop('paused')}>
            <Pause aria-hidden="true" className="size-4" /> Pause dictation
          </Button>
        ) : (
          <Button onClick={start}>
            <Mic aria-hidden="true" className="size-4" />
            {state === 'paused' ? 'Resume dictation' : 'Dictate'}
          </Button>
        )}
        {state !== 'idle' && (
          <Button variant="ghost" onClick={() => stop('idle')}>
            <Square aria-hidden="true" className="size-4" /> Done speaking
          </Button>
        )}
      </div>
      <p role="status" className="text-sm">
        {problem || (state === 'listening' ? interim || 'Listening…' : '')}
      </p>
      <p className="text-xs text-muted">
        Your browser may send audio to its own speech service to turn it into text.
      </p>
    </div>
  )
}

/** Adds a dictated phrase to what is already written. */
export const appendSpoken = (text: string, spoken: string) =>
  text ? `${text.trimEnd()} ${spoken}` : spoken
