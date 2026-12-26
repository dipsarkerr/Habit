// What each worker does between page turns: [starts at second, activity].
// `lie` climbs onto the box and `down` climbs off it, so `down` always follows `lie`.
const minuteRoutine = [[0, 'stand'], [4, 'tap'], [10, 'look'], [15, 'drink'], [25, 'look'], [30, 'stretch'], [35, 'tap'], [40, 'look'], [44, 'paper'], [52, 'look'], [55, 'stand']]
// Repeats every two minutes.
const hourRoutine = [[0, 'stand'], [4, 'tap'], [8, 'look'], [13, 'sleep'], [28, 'look'], [33, 'lie'], [56, 'down'], [58, 'stretch'], [64, 'drink'], [78, 'look'], [83, 'paper'], [104, 'sleep'], [116, 'stretch']]
// His turn is close, so he stays awake for the last minute.
const lastMinuteRoutine = [[0, 'stretch'], [7, 'look'], [13, 'drink'], [24, 'look'], [30, 'tap'], [36, 'look'], [42, 'stretch'], [47, 'tap'], [51, 'look'], [55, 'stand']]

const activityAt = (routine, second) => routine.findLast(([start]) => start <= second)[1]

// The activities of the hour, minute and second workers.
export function workerActivities(seconds, running) {
  const second = seconds % 60
  const lastMinute = Math.floor(seconds / 60) % 60 === 59
  const turnIsNear = running && second >= 57
  return [
    lastMinute ? turnIsNear ? 'ready' : activityAt(lastMinuteRoutine, second) : activityAt(hourRoutine, seconds % 3600 % 120),
    turnIsNear ? 'ready' : activityAt(minuteRoutine, second),
    running ? 'ready' : seconds ? 'wipe' : 'stand',
  ]
}
