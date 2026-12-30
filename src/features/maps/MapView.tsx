import { useEffect, useMemo, useRef, useState } from 'react'
import { geoDistance, geoMercator, geoPath } from 'd3-geo'
import { select } from 'd3-selection'
import { zoom as d3Zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Minus, Plus } from 'lucide-react'
import type { Geography } from '../../bible/data'
import type { Place } from '../../bible/types'
import { REGIONS, type Journey, type LonLat } from '../../content/geography'
import { IconButton } from '../../ui/Button'
import { chipName } from './chipName'

const WIDTH = 800
const HEIGHT = 600
const EARTH_KM = 6371
/** How far one pan button moves the map, in view units. */
const PAN = 120

const projection = geoMercator()
  .center([35.5, 33])
  .scale(1100)
  .translate([WIDTH / 2, HEIGHT / 2])
const path = geoPath(projection)
const project = (point: LonLat) => projection(point)!

export const distanceKm = (a: LonLat, b: LonLat) => Math.round(geoDistance(a, b) * EARTH_KM)

/** Labels that fit without overlapping at this zoom level; the focused place wins. */
function readableLabels(places: Place[], focus: Place | undefined, zoom: number): Set<string> {
  const ordered = focus ? [focus, ...places.filter((place) => place !== focus)] : places
  const taken: [number, number, number][] = []
  const visible = new Set<string>()
  for (const place of ordered) {
    const [x, y] = project([place.lon, place.lat]).map((value) => value * zoom)
    const width = place.name.length * 7 + 10
    if (taken.some(([tx, ty, tw]) => Math.abs(ty - y) < 14 && x < tx + tw && tx < x + width))
      continue
    taken.push([x, y, width])
    visible.add(place.id)
  }
  return visible
}

interface Props {
  geography: Geography
  places: Place[]
  focus?: Place
  journey?: Journey
  ancient: boolean
  modern: boolean
  onPlace: (place: Place) => void
}

export function MapView({ geography, places, focus, journey, ancient, modern, onPlace }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const behaviour = useRef<ZoomBehavior<SVGSVGElement, unknown>>(null)
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity)

  // Country shapes are large; project them, and find their label points, once.
  const shapes = useMemo(
    () => ({
      land: geography.countries.features.map((feature) => path(feature) ?? ''),
      lakes: path(geography.lakes) ?? '',
      rivers: path(geography.rivers) ?? '',
      names: geography.countries.features.map((feature) => ({
        name: feature.properties?.name,
        at: path.centroid(feature),
      })),
    }),
    [geography],
  )

  useEffect(() => {
    const zoom = d3Zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.4, 40])
      .on('zoom', (event: { transform: ZoomTransform }) => setTransform(event.transform))
    behaviour.current = zoom
    select(svg.current!).call(zoom)
  }, [])

  // Centre on the chosen place, route or set of places.
  useEffect(() => {
    const points: LonLat[] = focus
      ? [[focus.lon, focus.lat]]
      : journey
        ? journey.stops.map(([, lon, lat]) => [lon, lat])
        : places.map((place) => [place.lon, place.lat])
    if (!points.length) return
    const projected = points.map(project)
    const xs = projected.map(([x]) => x)
    const ys = projected.map(([, y]) => y)
    const width = Math.max(...xs) - Math.min(...xs)
    const height = Math.max(...ys) - Math.min(...ys)
    const scale = Math.min(12, 0.8 / Math.max(width / WIDTH, height / HEIGHT, 0.001))
    const next = zoomIdentity
      .translate(WIDTH / 2, HEIGHT / 2)
      .scale(scale)
      .translate(-(Math.min(...xs) + width / 2), -(Math.min(...ys) + height / 2))
    behaviour.current!.transform(select(svg.current!), next)
  }, [focus, journey, places])

  const zoomBy = (factor: number) => behaviour.current!.scaleBy(select(svg.current!), factor)
  const panBy = (x: number, y: number) => behaviour.current!.translateBy(select(svg.current!), x, y)
  const unit = 1 / transform.k
  const route = journey?.stops.map(([, lon, lat]) => project([lon, lat]))
  const labelled = readableLabels(places, focus, transform.k)

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line">
      <svg
        ref={svg}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={journey ? `Map of ${journey.name}` : 'Map of Bible lands'}
        className="block aspect-[4/3] max-h-[70dvh] w-full touch-none bg-hl-blue"
      >
        <g transform={transform.toString()}>
          {shapes.land.map((shape, index) => (
            <path
              key={index}
              d={shape}
              className={modern ? 'fill-surface stroke-muted' : 'fill-surface stroke-surface'}
              strokeWidth={unit}
            />
          ))}
          <path d={shapes.lakes} className="fill-hl-blue" />
          <path d={shapes.rivers} className="fill-none stroke-accent/40" strokeWidth={1.2 * unit} />
          {modern &&
            shapes.names.map(({ name, at: [x, y] }, index) => (
              <text
                key={index}
                x={x}
                y={y}
                fontSize={11 * unit}
                textAnchor="middle"
                className="fill-muted uppercase"
              >
                {name}
              </text>
            ))}
          {ancient &&
            REGIONS.map((region) => {
              const points = region.outline.map(project)
              const [x, y] = project([
                region.outline.reduce((sum, [lon]) => sum + lon, 0) / region.outline.length,
                region.outline.reduce((sum, [, lat]) => sum + lat, 0) / region.outline.length,
              ])
              return (
                <g key={region.name}>
                  <polygon
                    points={points.join(' ')}
                    className="fill-accent/10 stroke-accent"
                    strokeWidth={1.5 * unit}
                    strokeDasharray={`${5 * unit} ${4 * unit}`}
                  />
                  <text
                    x={x}
                    y={y}
                    fontSize={14 * unit}
                    textAnchor="middle"
                    className="fill-accent font-book italic"
                  >
                    {region.name}
                  </text>
                </g>
              )
            })}
          {route && (
            <polyline
              points={route.join(' ')}
              className="fill-none stroke-accent"
              strokeWidth={3 * unit}
            />
          )}
          {journey?.stops.map(([name, lon, lat], index) => {
            const [x, y] = project([lon, lat])
            return (
              <g key={index}>
                <circle cx={x} cy={y} r={4 * unit} className="fill-accent" />
                <text
                  x={x + 6 * unit}
                  y={y - 4 * unit}
                  fontSize={12 * unit}
                  className="fill-ink font-semibold"
                >
                  {name}
                </text>
              </g>
            )
          })}
          {places.map((place) => {
            const [x, y] = project([place.lon, place.lat])
            const active = place.id === focus?.id
            return (
              // The place list beside the map offers the same action to keyboard users.
              <g key={place.id} onClick={() => onPlace(place)} className="cursor-pointer">
                <circle cx={x} cy={y} r={14 * unit} fill="transparent" />
                <circle
                  cx={x}
                  cy={y}
                  r={(active ? 7 : 4) * unit}
                  className={active ? 'fill-accent' : 'fill-ink'}
                />
                {labelled.has(place.id) && (
                  <text x={x + 7 * unit} y={y + 4 * unit} fontSize={12 * unit} className="fill-ink">
                    {chipName(place, places)}
                  </text>
                )}
              </g>
            )
          })}
        </g>
      </svg>
      <div className="absolute bottom-2 left-2 flex rounded-lg bg-surface shadow">
        <IconButton label="Pan left" onClick={() => panBy(PAN, 0)}>
          <ArrowLeft aria-hidden="true" className="size-5" />
        </IconButton>
        <IconButton label="Pan up" onClick={() => panBy(0, PAN)}>
          <ArrowUp aria-hidden="true" className="size-5" />
        </IconButton>
        <IconButton label="Pan down" onClick={() => panBy(0, -PAN)}>
          <ArrowDown aria-hidden="true" className="size-5" />
        </IconButton>
        <IconButton label="Pan right" onClick={() => panBy(-PAN, 0)}>
          <ArrowRight aria-hidden="true" className="size-5" />
        </IconButton>
      </div>
      <div className="absolute right-2 bottom-2 flex rounded-lg bg-surface shadow">
        <IconButton label="Zoom in" onClick={() => zoomBy(1.6)}>
          <Plus aria-hidden="true" className="size-5" />
        </IconButton>
        <IconButton label="Zoom out" onClick={() => zoomBy(1 / 1.6)}>
          <Minus aria-hidden="true" className="size-5" />
        </IconButton>
      </div>
    </div>
  )
}
