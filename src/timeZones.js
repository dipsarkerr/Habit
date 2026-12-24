export const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone

// Browsers still report some cities under their older names.
const currentNames = { Calcutta: 'Kolkata', Katmandu: 'Kathmandu', Saigon: 'Ho Chi Minh City', Rangoon: 'Yangon', Kiev: 'Kyiv' }

// An empty or unknown saved zone means "follow this device".
export function resolveTimeZone(timeZone) {
  if (!timeZone) return deviceTimeZone
  try {
    new Intl.DateTimeFormat('en', { timeZone })
    return timeZone
  } catch {
    return deviceTimeZone
  }
}

// A date whose UTC fields hold the wall-clock time in the given zone. Read it with getUTC* only.
export function toZonedTime(date, timeZone) {
  const parts = {}
  for (const { type, value } of new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(date)) parts[type] = Number(value)
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second))
}

export function zoneCity(timeZone) {
  const city = timeZone.split('/').pop().replaceAll('_', ' ')
  return currentNames[city] ?? city
}

function zoneName(timeZone, timeZoneName, date) {
  return new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName }).formatToParts(date).find((part) => part.type === 'timeZoneName').value
}

export function zoneOffset(timeZone, date = new Date()) {
  return zoneName(timeZone, 'shortOffset', date)
}

export function listTimeZones() {
  const now = new Date()
  const ids = new Set([...Intl.supportedValuesOf('timeZone'), 'UTC', deviceTimeZone])
  return [...ids].map((id) => {
    const city = zoneCity(id)
    const offset = zoneOffset(id, now)
    const name = zoneName(id, 'longGeneric', now)
    return { id, city, offset, name, minutes: toZonedTime(now, id).getTime(), search: `${id} ${city} ${offset} ${offset.replace('GMT', 'UTC')} ${name}`.replaceAll('_', ' ').toLowerCase() }
  }).sort((a, b) => a.minutes - b.minutes || a.city.localeCompare(b.city))
}
