import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { loadGeography, loadPlaces, useResource } from '../../bible/data'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import type { Place } from '../../bible/types'
import { JOURNEYS } from '../../content/geography'
import { Button } from '../../ui/Button'
import { Status, Toggle } from '../../ui/controls'
import { chipName } from './chipName'
import { distanceKm, MapView } from './MapView'

const JERUSALEM: [number, number] = [35.23, 31.78]

/** Sets or clears one query parameter. A plain object would drop the others, such as `ref`. */
const withParam =
  (name: string, value: string | undefined) =>
  (prev: URLSearchParams): URLSearchParams => {
    if (value) prev.set(name, value)
    else prev.delete(name)
    return prev
  }

export function MapPage() {
  const [params, setParams] = useSearchParams()
  const geography = useResource('geo', loadGeography)
  const all = useResource('places', loadPlaces)
  const passage = decodeRef(params.get('ref') ?? '')
  const journey = JOURNEYS.find((item) => item.id === params.get('journey'))
  const focus = all.data?.find((place) => place.id === params.get('place'))
  const [filter, setFilter] = useState('')
  const [ancient, setAncient] = useState(true)
  const [modern, setModern] = useState(false)

  const passageRef = params.get('ref')
  const places = useMemo(() => {
    const list = all.data ?? []
    if (passageRef)
      return list.filter((place) =>
        place.refs.some((ref) => `${ref}.`.startsWith(`${passageRef}.`)),
      )
    // Without a passage, show the most frequently mentioned places.
    return [...list].sort((a, b) => b.refs.length - a.refs.length).slice(0, 30)
  }, [all.data, passageRef])
  const shown = useMemo(
    () => (focus && !places.includes(focus) ? [...places, focus] : places),
    [places, focus],
  )
  const listed = filter
    ? (all.data ?? [])
        .filter((place) => place.name.toLowerCase().includes(filter.toLowerCase()))
        .slice(0, 30)
    : shown

  if (!geography.data || !all.data) {
    const failed = geography.error ? geography : all
    return (
      <div className="page">
        <Status error={failed.error} retry={failed.retry} />
      </div>
    )
  }

  const choose = (place: Place) => setParams(withParam('place', place.id), { replace: true })

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6">
      <h1 className="page-title">Maps{passage && ` · ${formatRef(passage)}`}</h1>
      <div className="mb-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Toggle label="Ancient regions" checked={ancient} onChange={setAncient} />
        <Toggle label="Modern borders" checked={modern} onChange={setModern} />
        <label className="grow">
          <span className="sr-only">Travel route</span>
          <select
            className="field"
            value={journey?.id ?? ''}
            onChange={(event) =>
              setParams(withParam('journey', event.target.value || undefined), { replace: true })
            }
          >
            <option value="">No travel route</option>
            {JOURNEYS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <MapView
        geography={geography.data}
        places={shown}
        focus={focus}
        journey={journey}
        ancient={ancient}
        modern={modern}
        onPlace={choose}
      />
      {journey && (
        <p className="mt-3 text-sm">
          <Link className="text-accent underline" to={readerPath(decodeRef(journey.reference)!)}>
            Read from {formatRef(decodeRef(journey.reference)!)}
          </Link>{' '}
          · about{' '}
          {journey.stops
            .slice(1)
            .reduce((sum, [, lon, lat], index) => {
              const [, fromLon, fromLat] = journey.stops[index]
              return sum + distanceKm([fromLon, fromLat], [lon, lat])
            }, 0)
            .toLocaleString()}{' '}
          km in straight lines
        </p>
      )}
      {focus && (
        <section className="card mt-4" aria-live="polite">
          <h2 className="text-lg font-semibold">{chipName(focus, all.data ?? [])}</h2>
          <p className="text-sm text-muted capitalize">
            {focus.type} · {distanceKm([focus.lon, focus.lat], JERUSALEM).toLocaleString()} km from
            Jerusalem
          </p>
          <ul className="mt-2 flex flex-wrap gap-x-4 text-sm">
            {focus.refs.slice(0, 24).map((encoded) => (
              <li key={encoded}>
                <Link
                  className="block py-2 text-accent underline"
                  to={readerPath(decodeRef(encoded)!)}
                >
                  {formatRef(decodeRef(encoded)!)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <label className="mt-4 block">
        <span className="text-sm text-muted">Find a place</span>
        <input
          type="search"
          className="field"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
      </label>
      <ul className="mt-2 flex flex-wrap gap-2" aria-label="Places">
        {listed.map((place) => (
          <li key={place.id}>
            <Button onClick={() => choose(place)}>{chipName(place, all.data ?? [])}</Button>
          </li>
        ))}
      </ul>
      {!listed.length && <p className="mt-2 text-sm text-muted">No mapped places here.</p>}
    </div>
  )
}
