import { useState } from 'react'
import { remainingAt } from './logic'
import './TimerWorker.css'

export function Head({ x, y }) {
  return <g transform={`translate(${x} ${y})`}><circle className="skin" r="7.5" /><path className="helmet" d="M-8.5-1a8.5 8.5 0 0 1 17 0z" /><line className="brim" x1="-12" y1="-1" x2="8.5" y2="-1" /></g>
}

export function Leg({ far = false, tilt = 0 }) {
  return <g transform={`rotate(${tilt} 43 46)`}><g className={`leg ${far ? 'far' : ''}`}>
    <line className="trousers" x1="43" y1="46" x2="43" y2="62" />
    <g className="shin"><line className="trousers" x1="43" y1="62" x2="43" y2="76" /><path className="shoe" d="M47 82H33.500q0-5 6-6H47z" /></g>
  </g></g>
}

// He faces left, with his hands on the end of the bar.
const poses = {
  push: <>
    <Leg far />
    <g className="body">
      <line className="sleeve far" x1="30" y1="25" x2="10" y2="28" />
      <line className="shirt" x1="29" y1="27" x2="42" y2="44" />
      <Head x={23} y={12} />
      <line className="sleeve" x1="30" y1="28" x2="10" y2="25" /><circle className="skin" cx="6" cy="26" r="4" />
      <circle className="sweat" cx="35" cy="9" r="2" /><circle className="sweat" cx="36" cy="15" r="1.6" />
    </g>
    <Leg />
  </>,
  rest: <>
    <Leg far tilt={9} /><Leg tilt={-9} />
    <g className="body">
      <line className="shirt" x1="43" y1="27" x2="43" y2="43" />
      <Head x={42} y={11} />
      <path className="sleeve" d="M39 27 30 36 41 42" /><circle className="skin" cx="42" cy="42" r="3.5" />
    </g>
  </>,
  cheer: <g className="hop">
    <Leg far tilt={14} /><Leg tilt={-14} />
    <line className="sleeve" x1="39" y1="27" x2="27" y2="10" /><circle className="skin" cx="25" cy="7" r="3.5" />
    <line className="sleeve" x1="47" y1="27" x2="59" y2="10" /><circle className="skin" cx="61" cy="7" r="3.5" />
    <line className="shirt" x1="43" y1="27" x2="43" y2="43" />
    <Head x={43} y={11} />
  </g>,
}

// The whole countdown is one CSS animation, joined part way through. Give this a new key whenever the timer starts or resumes.
export function TimerWorker({ timer, seconds }) {
  const [remaining] = useState(() => remainingAt(timer, Date.now()))
  const pose = { running: 'push', paused: 'rest', done: 'cheer' }[timer.status]

  return <div className={`worker-lane ${pose}`} aria-hidden="true" style={{ '--duration': `${timer.duration}ms`, '--delay': `${remaining - timer.duration}ms` }}>
    <div className="worker-track"><div className="worker-fill" /></div>
    <div className="worker-rail">
      <div className="worker-knob" />
      <svg className="worker-figure" width="70" height="86" viewBox="0 0 70 86"><ellipse className="shadow" cx="42" cy="83" rx="23" ry="2.5" />{poses[pose]}</svg>
      <span className="worker-bubble">{pose === 'cheer' ? 'Done!' : `${Math.min(100, Math.ceil(seconds * 100000 / timer.duration))}%`}</span>
    </div>
  </div>
}
