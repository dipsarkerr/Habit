import { useEffect, useState } from 'react'
import { NotificationPrompt } from '../reminders/RemindersPage'
import { Digits, FlipTime } from './FlipTime'
import { clockParts, describeDuration, elapsedAt, formatDuration, lapExtremes, remainingAt, timerName, wholeSeconds } from './logic'
import { previewTone, toneNames } from './sound'
import { TimerWorker } from './TimerWorker'
import './Clock.css'

// The current time, updated exactly as each second counted from `origin` turns over.
function useSecondTime(active, origin) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return undefined
    const second = (time) => wholeSeconds(time - origin)
    let frame
    function tick() {
      const time = Date.now()
      setNow((current) => second(current) === second(time) ? current : time)
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [active, origin])
  return now
}

function LapTime({ ms }) {
  return <b><Digits value={clockParts(wholeSeconds(ms)).join(':')} /></b>
}

function Stopwatch({ clock }) {
  const { stopwatch } = clock
  const { laps } = stopwatch
  const running = stopwatch.startedAt !== null
  const now = useSecondTime(running, stopwatch.startedAt - stopwatch.elapsed)
  const elapsed = elapsedAt(stopwatch, now)
  const started = running || elapsed > 0
  const currentLap = Math.max(0, elapsed - laps.reduce((sum, item) => sum + item, 0))
  const { fastest, slowest } = lapExtremes(laps)

  return <div className="clock-layout">
    <section className="clock-card clock-stopwatch" aria-label="Stopwatch">
      <FlipTime seconds={wholeSeconds(elapsed)} workers running={running} />
      <div className="clock-actions">
        {started && !running
          ? <button type="button" className="clock-button" onClick={clock.resetStopwatch}>Reset</button>
          : <button type="button" className="clock-button" disabled={!running} onClick={clock.lap}>Lap</button>}
        <button type="button" className={`clock-button ${running ? 'stop' : 'main'}`} onClick={running ? clock.stopStopwatch : clock.startStopwatch}>{running ? 'Stop' : 'Start'}</button>
      </div>
    </section>
    <section className="clock-card" aria-label="Laps">
      <h2>Laps</h2>
      {started ? <ol className="clock-rows clock-laps">
        <li><span>Lap {laps.length + 1}</span><LapTime ms={currentLap} /></li>
        {laps.map((time, index) => <li key={index} className={index === fastest ? 'fastest' : index === slowest ? 'slowest' : ''}><span>Lap {index + 1}{index === fastest && <small>Fastest</small>}{index === slowest && <small>Slowest</small>}</span><LapTime ms={time} /></li>).reverse()}
      </ol> : <p className="clock-empty">Start the stopwatch, then press Lap to record a split.</p>}
    </section>
  </div>
}

const units = [['hours', 23], ['minutes', 59], ['seconds', 59]]

function NewTimer({ onStart }) {
  const [time, setTime] = useState({ hours: '0', minutes: '5', seconds: '0' })
  const [label, setLabel] = useState('')
  const [sound, setSound] = useState(toneNames[0])
  const duration = (Number(time.hours) * 3600 + Number(time.minutes) * 60 + Number(time.seconds)) * 1000

  function submit(event) {
    event.preventDefault()
    if (!duration) return
    onStart({ duration, label: label.trim(), sound })
    setLabel('')
  }

  function changeUnit(unit, max, text) {
    const digits = text.replace(/\D/g, '').slice(-2)
    setTime({ ...time, [unit]: digits && String(Math.min(max, Number(digits))) })
  }

  return <form className="clock-card" onSubmit={submit}>
    <h2>New timer</h2>
    <div className="clock-units">{units.map(([unit, max]) => <label key={unit}><input inputMode="numeric" autoComplete="off" value={time[unit]} placeholder="0" onFocus={(event) => event.target.select()} onChange={(event) => changeUnit(unit, max, event.target.value)} /><span>{unit}</span></label>)}</div>
    <label className="clock-field"><span>Label</span><input value={label} maxLength={60} placeholder="Timer" onChange={(event) => setLabel(event.target.value)} /></label>
    <label className="clock-field"><span>When timer ends</span><select value={sound} onChange={(event) => { setSound(event.target.value); previewTone(event.target.value) }}>{toneNames.map((name) => <option key={name}>{name}</option>)}</select></label>
    <div className="clock-actions"><button type="submit" className="clock-button main" disabled={!duration}>Start</button></div>
  </form>
}

function TimerRow({ timer, timeZone, clock }) {
  const running = timer.status === 'running'
  const now = useSecondTime(running, timer.endsAt)
  const seconds = Math.ceil(remainingAt(timer, now) / 1000)
  const name = timerName(timer)
  const status = running ? `Ends at ${new Intl.DateTimeFormat('en', { timeZone, hour: 'numeric', minute: '2-digit' }).format(timer.endsAt)}` : timer.status === 'paused' ? 'Paused' : 'Finished'

  return <li className="clock-timer">
    <div><FlipTime seconds={seconds} /><span>{name}</span><small>{status}</small></div>
    {timer.status === 'done' ? <>
      <button type="button" className="clock-button" aria-label={`Repeat ${name}`} onClick={() => clock.repeatTimer(timer.id)}>Repeat</button>
      <button type="button" className="clock-button main" aria-label={`Stop ${name}`} onClick={() => clock.removeTimer(timer.id)}>Stop</button>
    </> : <>
      <button type="button" className="clock-button" aria-label={`Cancel ${name}`} onClick={() => clock.removeTimer(timer.id)}>Cancel</button>
      <button type="button" className={`clock-button ${running ? '' : 'main'}`} aria-label={`${running ? 'Pause' : 'Resume'} ${name}`} onClick={() => running ? clock.pauseTimer(timer.id) : clock.resumeTimer(timer.id)}>{running ? 'Pause' : 'Resume'}</button>
    </>}
    <TimerWorker key={timer.endsAt} timer={timer} seconds={seconds} />
  </li>
}

function Timers({ clock, timeZone }) {
  return <div className="clock-layout">
    <NewTimer onStart={clock.startTimer} />
    <section className="clock-card" aria-label="Timers">
      <h2>Timers</h2>
      {clock.timers.length ? <ul className="clock-rows">{clock.timers.map((timer) => <TimerRow key={timer.id} timer={timer} timeZone={timeZone} clock={clock} />)}</ul> : <p className="clock-empty">Nothing running. You can run several timers at once.</p>}
      {clock.recents.length > 0 && <><h2>Recents</h2><ul className="clock-rows">{clock.recents.map((item) => <li key={item.id}>
        <div><b>{formatDuration(item.duration)}</b><span>{item.label || describeDuration(item.duration)}</span></div>
        <button type="button" className="clock-button" aria-label={`Delete ${timerName(item)} from recents`} onClick={() => clock.removeRecent(item.id)}>Delete</button>
        <button type="button" className="clock-button main" aria-label={`Start ${timerName(item)}`} onClick={() => clock.startTimer(item)}>Start</button>
      </li>)}</ul></>}
    </section>
  </div>
}

export function ClockPage({ clock, timeZone, dateLabel }) {
  return <div className="content-wrap clock-page">
    <section className="welcome-row"><div>{dateLabel}<h1>Clock, <em>at your pace.</em></h1><p className="intro">Time what you are doing, or count down to what is next.</p></div></section>
    <section className="toolbar"><div className="rem-tabs" role="group" aria-label="Clock tools">{[['stopwatch', 'Stopwatch'], ['timer', 'Timer']].map(([id, name]) => <button type="button" key={id} aria-pressed={clock.tab === id} onClick={() => clock.setTab(id)}>{name}</button>)}</div>{clock.tab === 'timer' && <NotificationPrompt />}</section>
    {clock.tab === 'stopwatch' ? <Stopwatch clock={clock} /> : <Timers clock={clock} timeZone={timeZone} />}
  </div>
}
