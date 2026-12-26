import { timerName } from './logic'
import './Clock.css'

// Shown on every page, and rings until you answer it.
export function ClockAlerts({ clock }) {
  if (!clock.finished.length) return null
  return <div className="clock-alerts">
    {clock.finished.map((timer) => <section className="clock-alert" role="alert" key={timer.id}>
      <div><strong>{timerName(timer)}</strong><span>Timer finished</span></div>
      <button type="button" className="clock-button" onClick={() => clock.repeatTimer(timer.id)}>Repeat</button>
      <button type="button" className="clock-button main" onClick={() => clock.removeTimer(timer.id)}>Stop</button>
    </section>)}
  </div>
}
