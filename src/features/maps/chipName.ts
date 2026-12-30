import type { Place } from '../../bible/types'

/** A trailing number tells apart places sharing a name ("Ai 1", "Ai 3"); a lone one is noise. */
export const chipName = (place: Place, places: Place[]) =>
  places.filter((other) => other.names[0] === place.names[0]).length > 1
    ? place.name
    : place.names[0]
