import { useState } from 'react'
import { clockParts } from './logic'
import { PageWorker } from './PageWorker'
import { workerActivities } from './routines'

// Every digit gets the same width, so nothing shifts sideways as the time changes.
export function Digits({ value }) {
  return [...value].map((digit, index) => <span className={digit === ':' ? 'clock-colon' : 'clock-figure'} key={index}>{digit}</span>)
}

function Half({ className, value }) {
  return <span className={`flip-half ${className}`}><span><Digits value={value} /></span></span>
}

// One page of a flip clock. The old top half falls away, then the new bottom half lands.
function FlipUnit({ unit, value, activity }) {
  const [page, setPage] = useState({ value, previous: value })
  if (page.value !== value) setPage({ value, previous: page.value })
  const { previous } = page
  const changed = previous !== value
  return <span className="flip-unit" aria-hidden="true">
    <span className="flip-page">
      <Half className="top" value={value} />
      <Half className="bottom" value={previous} />
      {changed && <span key={value}><Half className="top falling" value={previous} /><Half className="bottom landing" value={value} /></span>}
    </span>
    {activity && <><PageWorker unit={unit} value={value} changed={changed} activity={activity} /><small>{unit}</small></>}
  </span>
}

// With `workers`, someone looks after each page: they turn it, and keep themselves busy in between.
export function FlipTime({ seconds, workers = false, running = false }) {
  const parts = clockParts(seconds)
  const activities = workers ? workerActivities(seconds, running) : []
  return <div className={`flip-time ${workers ? 'large' : ''}`} role="timer" aria-label={parts.join(':')}>
    {['hours', 'minutes', 'seconds'].map((unit, index) => <FlipUnit key={unit} unit={unit} value={parts[index]} activity={activities[index]} />)}
  </div>
}
