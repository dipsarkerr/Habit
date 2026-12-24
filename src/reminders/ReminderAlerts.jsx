import { dueLabel } from './logic'
import './Reminders.css'

// Shown on every workspace page, so a reminder reaches you while you are writing notes too.
export function ReminderAlerts({ store }) {
  const { alerts, notice, today } = store
  if (!alerts.length && !notice) return null
  return <div className="rem-toasts">
    {alerts.slice(-3).map((item) => <section className="rem-toast" role="alert" key={item.id}>
      <button type="button" className="close-button" aria-label="Dismiss" onClick={() => store.dismissAlert(item.id)}>×</button>
      <strong>{item.title}</strong><span>{item.date ? dueLabel(item, today) : 'Reminder'}</span>
      <div><button type="button" onClick={() => store.toggle(item.id)}>Complete</button><button type="button" onClick={() => store.snooze(item.id, 15, 'minute')}>In 15 min</button><button type="button" onClick={() => store.snooze(item.id, 1, 'hour')}>In 1 hour</button><button type="button" onClick={() => store.snooze(item.id, 1, 'day')}>Tomorrow</button></div>
    </section>)}
    {notice && <section className="rem-toast" role="status"><button type="button" className="close-button" aria-label="Dismiss" onClick={store.clearNotice}>×</button><span>{notice.text}</span>{notice.undo && <div><button type="button" onClick={() => { notice.undo(); store.clearNotice() }}>Undo</button></div>}</section>}
  </div>
}
