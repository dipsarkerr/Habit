import { useEffect, useRef, useState } from 'react'
import { toZonedTime } from '../timeZones'
import { blankReminder, completeReminder, createDefaultData, dayOf, dueAlert, dueLabel, reopenReminder, shiftKey } from './logic'

const wallClock = (timeZone) => toZonedTime(new Date(), timeZone).toISOString().slice(0, 16)

// Checks every second but only re-renders when the minute changes.
function useMinute(timeZone) {
  const [minute, setMinute] = useState(() => wallClock(timeZone))
  useEffect(() => {
    const interval = window.setInterval(() => setMinute(wallClock(timeZone)), 1000)
    return () => window.clearInterval(interval)
  }, [timeZone])
  return minute
}

function parseData(text) {
  try {
    const saved = JSON.parse(text)
    if (!saved?.lists?.length || !Array.isArray(saved.reminders)) return createDefaultData()
    return { prefs: {}, ...saved, reminders: saved.reminders.map((item) => ({ ...blankReminder, ...item })) }
  } catch {
    return createDefaultData()
  }
}

export function useReminders(storageKey, timeZone) {
  const [data, setData] = useState(() => parseData(localStorage.getItem(storageKey)))
  const [lingering, setLingering] = useState(() => new Set())
  const [alerts, setAlerts] = useState([])
  const [notice, setNotice] = useState(null)
  const announced = useRef(new Set())
  const nowKey = useMinute(timeZone)
  const { reminders } = data

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(data)) }
    // Saving is the only way to learn that storage is full.
    // oxlint-disable-next-line react/set-state-in-effect
    catch { setNotice({ text: 'This browser is out of storage, so your last change is not saved. Try removing some pictures.' }) }
  }, [data, storageKey])

  // Keep a second open tab in step.
  useEffect(() => {
    function sync(event) { if (event.key === storageKey && event.newValue) setData(parseData(event.newValue)) }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [storageKey])

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(null), 7000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  useEffect(() => {
    const due = reminders.filter((item) => {
      const key = dueAlert(item, nowKey)
      return key && !announced.current.has(`${item.id} ${key}`)
    })
    if (!due.length) return
    for (const item of due) {
      announced.current.add(`${item.id} ${dueAlert(item, nowKey)}`)
      if ('Notification' in window && Notification.permission === 'granted') {
        try { new Notification(item.title, { body: item.date ? dueLabel(item, dayOf(nowKey)) : 'Reminder', tag: item.id, icon: '/favicon.svg' }) }
        catch { /* Some mobile browsers only allow the in-app alert. */ }
      }
    }
    const ids = due.map((item) => item.id)
    setAlerts((current) => [...current.filter((id) => !ids.includes(id)), ...ids])
    setData((current) => ({ ...current, reminders: current.reminders.map((item) => ids.includes(item.id) ? { ...item, alerted: nowKey } : item) }))
  }, [reminders, nowKey])

  const setReminders = (change) => setData((current) => ({ ...current, reminders: change(current.reminders) }))
  const setLists = (change) => setData((current) => ({ ...current, lists: change(current.lists) }))
  const dismissAlert = (id) => setAlerts((current) => current.filter((item) => item !== id))

  function toggle(id) {
    const item = reminders.find((entry) => entry.id === id)
    if (!item) return
    if (item.done) { setReminders((current) => reopenReminder(current, id)); return }
    // Leave it on screen, ticked, for a moment so a slip is easy to undo.
    const ids = [id, ...reminders.filter((entry) => entry.parentId === id && !entry.done).map((entry) => entry.id)]
    setLingering((current) => new Set([...current, ...ids]))
    window.setTimeout(() => setLingering((current) => new Set([...current].filter((entry) => !ids.includes(entry)))), 2500)
    setReminders((current) => completeReminder(current, id, nowKey, () => crypto.randomUUID()))
    dismissAlert(id)
  }

  function add(fields) {
    // Alerts already in the past stay quiet.
    setReminders((current) => [...current, { ...blankReminder, ...fields, id: crypto.randomUUID(), createdAt: new Date().toISOString(), alerted: nowKey }])
  }

  function update(id, changes) {
    const resetAlert = ['date', 'time', 'early'].some((field) => field in changes)
    setReminders((current) => current.map((item) => item.id === id ? { ...item, ...changes, ...(resetAlert && { alerted: nowKey, snooze: '' }), ...('date' in changes && changes.date !== item.date && { anchorDay: 0 }) } : item))
  }

  // Save the editor: the reminder itself, plus its subtasks as they now stand.
  function save({ subtasks, ...fields }) {
    const id = fields.id ?? crypto.randomUUID()
    const createdAt = new Date().toISOString()
    setReminders((current) => {
      const before = current.find((item) => item.id === id)
      const rescheduled = !before || ['date', 'time', 'early'].some((field) => before[field] !== fields[field])
      const saved = { ...blankReminder, createdAt, ...before, ...fields, id, ...(rescheduled && { alerted: nowKey, snooze: '' }), ...(before?.date !== fields.date && { anchorDay: 0 }) }
      if (saved.parentId) return current.map((item) => item.id === id ? saved : item)
      const children = subtasks.map((task) => ({ ...blankReminder, createdAt, alerted: nowKey, ...current.find((item) => item.id === task.id), id: task.id, title: task.title, parentId: id, listId: saved.listId, sectionId: saved.sectionId }))
      const others = current.filter((item) => item.parentId !== id)
      return [...(before ? others.map((item) => item.id === id ? saved : item) : [...others, saved]), ...children]
    })
  }

  function remove(id) {
    const removed = reminders.flatMap((item, index) => item.id === id || item.parentId === id ? [{ item, index }] : [])
    setReminders((current) => current.filter((item) => item.id !== id && item.parentId !== id))
    dismissAlert(id)
    setNotice({ text: 'Reminder deleted.', undo: () => setReminders((current) => {
      const restored = [...current]
      for (const { item, index } of removed) restored.splice(index, 0, item)
      return restored
    }) })
  }

  function snooze(id, amount, unit) {
    const key = unit === 'day' ? `${shiftKey(dayOf(nowKey), amount, 'day')}T09:00` : shiftKey(nowKey, amount, unit)
    setReminders((current) => current.map((item) => item.id === id ? { ...item, snooze: key } : item))
    dismissAlert(id)
  }

  function saveList(fields) {
    const id = fields.id ?? crypto.randomUUID()
    setLists((current) => fields.id ? current.map((list) => list.id === id ? { ...list, ...fields } : list) : [...current, { sections: [], ...fields, id }])
    return id
  }

  function removeList(id) {
    setData((current) => ({ ...current, lists: current.lists.filter((list) => list.id !== id), reminders: current.reminders.filter((item) => item.listId !== id) }))
  }

  function moveList(id, targetId) {
    setLists((current) => {
      const list = current.find((item) => item.id === id)
      const to = current.findIndex((item) => item.id === targetId)
      const rest = current.filter((item) => item.id !== id)
      rest.splice(to, 0, list)
      return rest
    })
  }

  function setPrefs(view, changes) {
    setData((current) => ({ ...current, prefs: { ...current.prefs, [view]: { ...current.prefs[view], ...changes } } }))
  }

  return {
    data, nowKey, today: dayOf(nowKey), lingering, notice, clearNotice: () => setNotice(null),
    alerts: alerts.map((id) => reminders.find((item) => item.id === id)).filter((item) => item && !item.done),
    setReminders, toggle, add, update, save, remove, snooze, dismissAlert, saveList, removeList, moveList, setPrefs,
  }
}
