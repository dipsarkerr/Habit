import { useRef, useState } from 'react'
import { useDismiss, useNow } from './hooks'
import { toZonedTime } from './timeZones'
import './NavClock.css'

const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
// `now` and `view` below are zoned dates: their UTC fields hold the chosen zone's wall-clock time.
const shortDate = new Intl.DateTimeFormat('en', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' })
const fullDate = new Intl.DateTimeFormat('en', { timeZone: 'UTC', dateStyle: 'full' })
const monthTitle = new Intl.DateTimeFormat('en', { timeZone: 'UTC', month: 'long', year: 'numeric' })

const pad = (value) => String(value).padStart(2, '0')

function Digits({ value }) {
  return [...value].map((digit, index) => <span className="clock-digit" key={index}>{digit}</span>)
}

function DigitalClock({ now }) {
  const hours = pad(now.getUTCHours() % 12 || 12)
  const minutes = pad(now.getUTCMinutes())
  const period = now.getUTCHours() < 12 ? 'AM' : 'PM'
  return <div className="nav-clock" role="timer" aria-label={`${hours}:${minutes} ${period}`}>
    <span aria-hidden="true"><Digits value={hours} /><i>:</i><Digits value={minutes} /><i>:</i><span className="clock-seconds"><Digits value={pad(now.getUTCSeconds())} /></span><small>{period}</small></span>
  </div>
}

function Calendar({ now }) {
  const [view, setView] = useState(() => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)))
  const year = view.getUTCFullYear()
  const month = view.getUTCMonth()
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const isThisMonth = year === now.getUTCFullYear() && month === now.getUTCMonth()

  return <div className="calendar-popover" id="nav-calendar" role="dialog" aria-label="Calendar">
    <div className="calendar-head">
      <h2 aria-live="polite">{monthTitle.format(view)}</h2>
      <button type="button" aria-label="Previous month" onClick={() => setView(new Date(Date.UTC(year, month - 1, 1)))}>‹</button>
      <button type="button" aria-label="Next month" onClick={() => setView(new Date(Date.UTC(year, month + 1, 1)))}>›</button>
    </div>
    <div className="calendar-grid">
      {weekdays.map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
      {Array.from({ length: daysInMonth }, (_, index) => {
        const isToday = isThisMonth && index + 1 === now.getUTCDate()
        return <span key={index} className={`calendar-day ${isToday ? 'is-today' : ''}`} aria-current={isToday ? 'date' : undefined} style={index === 0 ? { gridColumnStart: view.getUTCDay() + 1 } : undefined}>{index + 1}</span>
      })}
    </div>
    <div className="calendar-foot"><span>✳ {shortDate.format(now)}</span><button type="button" disabled={isThisMonth} onClick={() => setView(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)))}>Back to today</button></div>
  </div>
}

export function NavClock({ timeZone }) {
  const now = toZonedTime(useNow(), timeZone)
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const buttonRef = useRef(null)

  useDismiss(open, setOpen, wrapRef, buttonRef)

  return <div className="nav-datetime" ref={wrapRef}>
    <button type="button" ref={buttonRef} className="calendar-toggle" aria-label={`Calendar, ${fullDate.format(now)}`} aria-expanded={open} aria-controls="nav-calendar" onClick={() => setOpen(!open)}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 2.8v4M16 2.8v4" /></svg>
      <span>{shortDate.format(now)}</span>
    </button>
    <DigitalClock now={now} />
    {open && <Calendar now={now} />}
  </div>
}
