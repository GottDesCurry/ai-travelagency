import zones from '../data/airport-timezones.json'

// IANA time zone per airport (IATA code), from the MIT-licensed mwgg/Airports list
// (github.com/mwgg/Airports), grouped by zone to keep the file small. Used only to show the
// local arrival time of sources that send a departure time and a flight duration.
const byAirport = new Map<string, string>()
for (const [zone, codes] of Object.entries(zones as Record<string, string>)) for (const code of codes.split(' ')) byAirport.set(code, zone)

export function airportTimeZone(code: string): string | null {
  return byAirport.get(code) ?? null
}

const pad = (value: number) => String(value).padStart(2, '0')

/** Local wall-clock time «YYYY-MM-DDTHH:mm:00» of an instant in an airport's time zone. */
export function localAirportTime(instantMs: number, code: string): string | null {
  const zone = airportTimeZone(code)
  if (!zone || !Number.isFinite(instantMs)) return null
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(instantMs))
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find(item => item.type === type)?.value)
  const values = [part('year'), part('month'), part('day'), part('hour'), part('minute')]
  if (values.some(value => !Number.isInteger(value))) return null
  const [year, month, day, hour, minute] = values
  return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00`
}

