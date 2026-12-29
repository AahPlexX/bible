/** Original-language study, based on the Strong's tagging of the King James Version. */
import { useState } from 'react'
import { ArrowLeft, Volume2 } from 'lucide-react'
import { Link } from 'react-router'
import { loadLexicon, loadWords, useResource } from '../../bible/data'
import { decodeRef, formatRef, readerPath, type Ref } from '../../bible/reference'
import { useUi } from '../../state/ui'
import { Button, ButtonLink } from '../../ui/Button'
import { Empty, Status } from '../../ui/controls'
import { Definition } from '../reader/VerseText'
import { speechAvailable } from '../audio/player'

const matches = (english: string, word: string) =>
  english.toLowerCase().split(' ').includes(word.toLowerCase())

export function Words({ verse, word }: { verse: Ref; word?: string }) {
  const { data, error, retry } = useResource(`words:${verse.book}`, () => loadWords(verse.book))
  const tagged = data?.[verse.chapter - 1]?.[verse.verse! - 1] ?? []
  const [chosen, setChosen] = useState<string>()
  if (!data) return <Status error={error} retry={retry} />

  const initial = word ? tagged.find(([english]) => matches(english, word))?.[1] : undefined
  const strongs = chosen ?? initial

  return (
    <div className="space-y-4">
      {word && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => spotlight(word)}>Light up “{word}” nearby</Button>
          <ButtonLink to={`/words?w=${encodeURIComponent(word)}`}>Across the Bible</ButtonLink>
        </div>
      )}
      {word && <Definition term={word} />}
      {word && !initial && !chosen && (
        <p className="text-sm text-muted">
          “{word}” is not tagged to an original word. Choose from this verse’s words.
        </p>
      )}
      {!tagged.length && <Empty>No original-language tagging for this verse.</Empty>}
      <ul className="flex flex-wrap gap-2" aria-label="Words in this verse">
        {tagged.map(([english, id], index) => (
          <li key={index}>
            <Button
              variant={id === strongs ? 'solid' : 'soft'}
              aria-pressed={id === strongs}
              onClick={() => setChosen(id)}
            >
              {english}
            </Button>
          </li>
        ))}
      </ul>
      {strongs && <Entry key={strongs} strongs={strongs} />}
      {tagged.length > 0 && (
        <p className="text-xs text-muted">Word links follow the King James Version.</p>
      )}
    </div>
  )
}

function spotlight(word: string) {
  const { setSpotlight, openPanel, select } = useUi.getState()
  setSpotlight(word)
  openPanel(null)
  select(null)
}

function pronounce(lemma: string, language: 'he' | 'el') {
  speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(lemma)
  utterance.lang = language === 'he' ? 'he-IL' : 'el-GR'
  utterance.rate = 0.7
  speechSynthesis.speak(utterance)
}

const PAGE = 20

function Entry({ strongs }: { strongs: string }) {
  const { data, error, retry } = useResource(`lexicon:${strongs}`, () => loadLexicon(strongs))
  const [shown, setShown] = useState(0)
  if (!data) return <Status error={error} retry={retry} />

  const hebrew = strongs.startsWith('H')
  const language = hebrew ? 'Hebrew' : 'Greek'
  const canSpeak =
    speechAvailable() &&
    speechSynthesis.getVoices().some((voice) => voice.lang.startsWith(hebrew ? 'he' : 'el'))

  return (
    <section className="card space-y-2" aria-label={`${language} word ${data.translit}`}>
      <div className="flex items-center justify-between gap-2">
        <p
          lang={hebrew ? 'he' : 'el'}
          dir={hebrew ? 'rtl' : 'ltr'}
          className={hebrew ? 'font-hebrew text-3xl' : 'font-book text-3xl'}
        >
          {data.lemma}
        </p>
        {canSpeak && (
          <Button onClick={() => pronounce(data.lemma, hebrew ? 'he' : 'el')}>
            <Volume2 aria-hidden="true" className="size-4" /> Hear it
          </Button>
        )}
      </div>
      <p>
        <strong>{data.translit}</strong>
        {data.pronunciation && <span className="text-muted"> · say “{data.pronunciation}”</span>}
        <span className="text-muted">
          {' '}
          · {language} · {strongs}
        </span>
      </p>
      <p>{data.definition}</p>
      {data.usage && (
        <p className="text-sm text-muted">
          <strong>Translated as:</strong> {data.usage}
        </p>
      )}
      <ButtonLink className="w-full" to={`/words?strongs=${strongs}`}>
        Which books use this root most?
      </ButtonLink>
      <Button
        className="w-full"
        onClick={() => setShown(shown ? 0 : PAGE)}
        aria-expanded={shown > 0}
      >
        Used in {data.refs.length} verses
      </Button>
      {shown > 0 && (
        <>
          <ul className="grid grid-cols-2 gap-1 text-sm">
            {data.refs.slice(0, shown).map((encoded) => {
              const ref = decodeRef(encoded)!
              return (
                <li key={encoded}>
                  <Link className="block py-2 text-accent underline" to={readerPath(ref)}>
                    {formatRef(ref)}
                  </Link>
                </li>
              )
            })}
          </ul>
          {shown < data.refs.length && (
            <Button variant="ghost" onClick={() => setShown(shown + 100)}>
              <ArrowLeft aria-hidden="true" className="size-4 -rotate-90" /> Show more
            </Button>
          )}
        </>
      )}
    </section>
  )
}
