const pad = (value) => String(value).padStart(2, '0')

// Hours, minutes and seconds, two digits each.
export function clockParts(seconds) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(pad)
}

export const wholeSeconds = (ms) => Math.floor(ms / 1000)

// Short style for a saved timer: 5:00 or 1:05:00.
export function formatDuration(ms) {
  const seconds = Math.round(ms / 1000)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  return hours ? `${hours}:${pad(minutes)}:${pad(seconds % 60)}` : `${minutes}:${pad(seconds % 60)}`
}

export function describeDuration(ms) {
  const seconds = Math.round(ms / 1000)
  return [[Math.floor(seconds / 3600), 'hr'], [Math.floor(seconds / 60) % 60, 'min'], [seconds % 60, 'sec']]
    .filter(([value]) => value).map(([value, unit]) => `${value} ${unit}`).join(' ')
}

export const timerName = (timer) => timer.label || describeDuration(timer.duration)

export function elapsedAt({ elapsed, startedAt }, now) {
  return startedAt === null ? elapsed : elapsed + Math.max(0, now - startedAt)
}

export function remainingAt({ status, remaining, endsAt }, now) {
  return status === 'running' ? Math.min(remaining, Math.max(0, endsAt - now)) : remaining
}

// Fastest and slowest are only worth marking once two laps are finished.
export function lapExtremes(laps) {
  if (laps.length < 2) return {}
  const fastest = Math.min(...laps)
  const slowest = Math.max(...laps)
  return fastest === slowest ? {} : { fastest: laps.indexOf(fastest), slowest: laps.indexOf(slowest) }
}
