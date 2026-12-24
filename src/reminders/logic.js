// Dates are plain wall-clock strings: a day is 'YYYY-MM-DD', a moment is 'YYYY-MM-DDTHH:MM'.
// They sort correctly as text, and a reminder set for 9:00 stays at 9:00 if the time zone changes.

export const listColors = ['#657e69', '#b5654a', '#a87a24', '#347b91', '#8066aa', '#b05a72', '#5d6b78', '#7a7a35']
export const listIcons = ['list', 'home', 'work', 'cart', 'heart', 'book', 'star', 'leaf']
export const priorities = ['None', 'Low', 'Medium', 'High']
export const smartViews = { today: 'Today', scheduled: 'Scheduled', all: 'All', completed: 'Completed' }
export const repeatPresets = [['', 'Never'], ['1 hour', 'Hourly'], ['1 day', 'Daily'], ['weekdays', 'Weekdays'], ['weekends', 'Weekends'], ['1 week', 'Weekly'], ['2 week', 'Every 2 weeks'], ['1 month', 'Monthly'], ['3 month', 'Every 3 months'], ['6 month', 'Every 6 months'], ['1 year', 'Yearly']]
export const earlyPresets = [['', 'None'], ['5 minute', '5 minutes before'], ['15 minute', '15 minutes before'], ['30 minute', '30 minutes before'], ['1 hour', '1 hour before'], ['2 hour', '2 hours before'], ['1 day', '1 day before'], ['2 day', '2 days before'], ['1 week', '1 week before'], ['1 month', '1 month before']]
export const sortOptions = [['manual', 'Manual'], ['due', 'Due date'], ['created', 'Date created'], ['priority', 'Priority'], ['title', 'Title']]

// All-day reminders alert in the morning, as they do on iPhone.
const allDayAlertTime = '09:00'

export const blankReminder = { title: '', notes: '', url: '', image: '', date: '', time: '', repeat: '', repeatEnd: '', early: '', priority: 0, tags: [], listId: '', sectionId: '', parentId: '', done: false, completedAt: '', completedWith: '', createdAt: '', alerted: '', snooze: '', anchorDay: 0, spawnedFrom: '' }

export function createDefaultData() {
  return { lists: [{ id: 'reminders', name: 'Reminders', color: listColors[0], icon: 'list', sections: [] }], reminders: [], prefs: {} }
}

export const dayOf = (key) => key.slice(0, 10)
const toDate = (key) => new Date(`${key.length === 10 ? `${key}T00:00` : key}Z`)
const toKey = (date, length) => date.toISOString().slice(0, length)

export function shiftKey(key, amount, unit, anchorDay = 0) {
  const date = toDate(key)
  if (unit === 'month' || unit === 'year') {
    const day = anchorDay || date.getUTCDate()
    date.setUTCDate(1)
    date.setUTCMonth(date.getUTCMonth() + amount * (unit === 'year' ? 12 : 1))
    const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
    date.setUTCDate(Math.min(day, lastDay))
  } else {
    date.setTime(date.getTime() + amount * { minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5 }[unit])
  }
  return toKey(date, key.length)
}

const isWeekend = (day) => [0, 6].includes(toDate(day).getUTCDay())

export function nextWeekend(today) {
  let day = today
  while (toDate(day).getUTCDay() !== 6) day = shiftKey(day, 1, 'day')
  return day
}

export const isOverdue = (item, nowKey) => !item.done && !!item.date && (item.time ? `${item.date}T${item.time}` < nowKey : item.date < dayOf(nowKey))

// The first occurrence after both the current due date and now, or null once the repeat has ended.
export function nextOccurrence(item, nowKey) {
  const anchor = item.anchorDay || Number(item.date.slice(8))
  let key = item.time ? `${item.date}T${item.time}` : item.date
  const limit = item.time ? nowKey : dayOf(nowKey)
  do {
    if (item.repeat === 'weekdays' || item.repeat === 'weekends') {
      do key = shiftKey(key, 1, 'day')
      while (isWeekend(dayOf(key)) !== (item.repeat === 'weekends'))
    } else {
      const [amount, unit] = item.repeat.split(' ')
      key = shiftKey(key, Number(amount), unit, anchor)
    }
  } while (key <= limit)
  if (item.repeatEnd && dayOf(key) > item.repeatEnd) return null
  return { date: dayOf(key), time: item.time ? key.slice(11) : '', anchorDay: anchor }
}

export function repeatLabel(repeat) {
  const preset = repeatPresets.find(([value]) => value === repeat)
  if (preset) return preset[1]
  const [amount, unit] = repeat.split(' ')
  return `Every ${amount} ${unit}s`
}

const format = (key, options) => new Intl.DateTimeFormat('en', { timeZone: 'UTC', ...options }).format(toDate(key))

export function dayLabel(day, today, long = false) {
  if (day === today) return 'Today'
  if (day === shiftKey(today, 1, 'day')) return 'Tomorrow'
  if (day === shiftKey(today, -1, 'day')) return 'Yesterday'
  return format(day, { weekday: long ? 'long' : 'short', month: long ? 'long' : 'short', day: 'numeric', ...(day.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }) })
}

export function dueLabel(item, today) {
  return `${dayLabel(item.date, today)}${item.time ? `, ${format(`${item.date}T${item.time}`, { hour: 'numeric', minute: '2-digit' })}` : ''}`
}

/* Alerts */

export function dueAlert(item, nowKey) {
  if (item.done) return ''
  const keys = item.snooze ? [item.snooze] : []
  if (item.date) {
    const due = `${item.date}T${item.time || allDayAlertTime}`
    keys.push(due)
    if (item.early) {
      const [amount, unit] = item.early.split(' ')
      keys.push(shiftKey(due, -Number(amount), unit))
    }
  }
  return keys.filter((key) => key <= nowKey && key > item.alerted).sort().at(-1) ?? ''
}

/* Changes. Each takes the reminder array and returns a new one. */

export function completeReminder(reminders, id, nowKey, createId) {
  const item = reminders.find((entry) => entry.id === id)
  const next = item.repeat && item.date ? nextOccurrence(item, nowKey) : null
  const nextId = next ? createId() : ''
  const fresh = { done: false, completedAt: '', completedWith: '', alerted: nowKey, snooze: '' }
  return reminders.flatMap((entry) => {
    if (entry.id === id) {
      const completed = { ...entry, done: true, completedAt: nowKey, completedWith: '' }
      return next ? [{ ...entry, ...fresh, ...next, id: nextId, spawnedFrom: id }, completed] : [completed]
    }
    if (entry.parentId !== id) return [entry]
    const completed = entry.done ? entry : { ...entry, done: true, completedAt: nowKey, completedWith: id }
    return next ? [completed, { ...entry, ...fresh, id: createId(), parentId: nextId }] : [completed]
  })
}

export function reopenReminder(reminders, id) {
  const item = reminders.find((entry) => entry.id === id)
  const spawned = reminders.find((entry) => entry.spawnedFrom === id)
  const undoRepeat = spawned && !spawned.done
  return reminders
    .filter((entry) => !undoRepeat || (entry.id !== spawned.id && entry.parentId !== spawned.id))
    .map((entry) => {
      // If the next one is already done too, reopen this as a one-off so the repeat does not run twice.
      if (entry.id === id) return { ...entry, done: false, completedAt: '', completedWith: '', repeat: spawned && !undoRepeat ? '' : entry.repeat }
      if (entry.completedWith === id || entry.id === item.parentId) return { ...entry, done: false, completedAt: '', completedWith: '' }
      return entry
    })
}

export function moveReminder(reminders, id, targetId, after) {
  const item = reminders.find((entry) => entry.id === id)
  let target = reminders.find((entry) => entry.id === targetId)
  if (!item || !target || id === targetId || target.parentId === id) return reminders
  const hasChildren = reminders.some((entry) => entry.parentId === id)
  if (hasChildren && target.parentId) target = reminders.find((entry) => entry.id === target.parentId)
  const moved = { ...item, listId: target.listId, sectionId: target.sectionId, parentId: target.parentId }
  const rest = reminders.filter((entry) => entry.id !== id).map((entry) => entry.parentId === id ? { ...entry, listId: target.listId, sectionId: target.sectionId } : entry)
  rest.splice(rest.findIndex((entry) => entry.id === target.id) + (after ? 1 : 0), 0, moved)
  return rest
}

// Drop a reminder, with its subtasks, at the end of a list or section.
export function placeReminder(reminders, id, listId, sectionId) {
  const item = reminders.find((entry) => entry.id === id)
  if (!item) return reminders
  return [...reminders.filter((entry) => entry.id !== id).map((entry) => entry.parentId === id ? { ...entry, listId, sectionId } : entry), { ...item, listId, sectionId, parentId: '' }]
}

/* Views. A view is a smart view name, 'list:<id>' or 'tag:<name>'. */

export function matchesView(item, view, today) {
  if (view === 'completed') return item.done
  if (view === 'today') return !!item.date && item.date <= today
  if (view === 'scheduled') return !!item.date
  if (view.startsWith('list:')) return item.listId === view.slice(5)
  if (view.startsWith('tag:')) return item.tags.includes(view.slice(4))
  return true
}

// Subtasks sit under their parent, and only stand alone when the parent is not in the view.
function topLevel(items) {
  const ids = new Set(items.map((item) => item.id))
  return items.filter((item) => !ids.has(item.parentId))
}

export function countView(reminders, view, today) {
  return topLevel(reminders.filter((item) => (view === 'completed' || !item.done) && matchesView(item, view, today))).length
}

export function sortReminders(items, { sort = 'manual', descending = false } = {}) {
  if (sort === 'manual') return items
  const direction = descending ? -1 : 1
  const due = (item) => `${item.date}T${item.time || '00:00'}`
  return [...items].sort((a, b) => {
    if (sort === 'due') {
      if (!a.date || !b.date) return !a.date - !b.date
      return direction * due(a).localeCompare(due(b))
    }
    if (sort === 'priority') return direction * (b.priority - a.priority)
    if (sort === 'created') return direction * a.createdAt.localeCompare(b.createdAt)
    return direction * a.title.localeCompare(b.title)
  })
}

export function groupView(data, view, { nowKey, query = '', keep = new Set() }) {
  const today = dayOf(nowKey)
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const prefs = data.prefs[view] ?? {}
  const shown = (item) => !item.done || view === 'completed' || words.length > 0 || prefs.showCompleted || keep.has(item.id)
  const matching = data.reminders.filter((item) => {
    if (!shown(item)) return false
    if (!words.length) return matchesView(item, view, today)
    const text = `${item.title} ${item.notes} ${item.url} ${item.tags.map((tag) => `#${tag}`).join(' ')}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
  const byDue = (items) => prefs.sort && prefs.sort !== 'manual' ? sortReminders(items, prefs) : sortReminders(items, { sort: 'due' })
  const items = topLevel(matching)
  const childrenOf = (id) => sortReminders(data.reminders.filter((item) => item.parentId === id && shown(item)), words.length ? {} : prefs)
  const filled = (groups) => groups.filter((group) => group.items.length)
  const byList = (sorted) => filled(data.lists.map((list) => ({ id: list.id, title: list.name, color: list.color, items: sorted.filter((item) => item.listId === list.id) })))

  let groups
  if (words.length) groups = byList([...items].sort((a, b) => a.done - b.done))
  else if (view === 'all') groups = byList(sortReminders(items, prefs))
  else if (view === 'today') {
    const part = (item) => item.date < today ? 'Overdue' : !item.time ? 'Any time' : item.time < '12:00' ? 'Morning' : item.time < '17:00' ? 'Afternoon' : 'Tonight'
    groups = filled(['Overdue', 'Any time', 'Morning', 'Afternoon', 'Tonight'].map((title) => ({ id: title, title, items: byDue(items.filter((item) => part(item) === title)) })))
  } else if (view === 'scheduled') {
    const days = [...new Set(items.map((item) => item.date < today ? '' : item.date))].sort()
    groups = days.map((day) => ({ id: day || 'overdue', title: day ? dayLabel(day, today, true) : 'Overdue', items: byDue(items.filter((item) => day ? item.date === day : item.date < today)) }))
  } else if (view === 'completed') {
    const age = (item) => { const day = dayOf(item.completedAt || '0001-01-01'); return day >= today ? 0 : day >= shiftKey(today, -1, 'day') ? 1 : day >= shiftKey(today, -7, 'day') ? 2 : day >= shiftKey(today, -30, 'day') ? 3 : 4 }
    const sorted = [...items].sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    groups = filled(['Today', 'Yesterday', 'Previous 7 days', 'Previous 30 days', 'Older'].map((title, index) => ({ id: title, title, items: sorted.filter((item) => age(item) === index) })))
  } else if (view.startsWith('list:')) {
    const sections = data.lists.find((list) => list.id === view.slice(5))?.sections ?? []
    const sorted = sortReminders(items, prefs)
    const known = new Set(sections.map((section) => section.id))
    groups = [{ id: '', title: '', items: sorted.filter((item) => !known.has(item.sectionId)) }, ...sections.map((section) => ({ id: section.id, title: section.name, isSection: true, items: sorted.filter((item) => item.sectionId === section.id) }))]
  } else groups = [{ id: '', title: '', items: sortReminders(items, prefs) }]

  return groups.map((group) => ({ ...group, items: group.items.map((item) => ({ item, children: childrenOf(item.id) })) }))
}

/* Input */

export const parseTags = (text) => [...new Set(text.split(/[\s,#]+/).filter(Boolean).map((tag) => tag.toLowerCase()))]

// "Buy milk #errands" becomes a title and a tag.
export function parseQuickTitle(text) {
  const tags = []
  const title = text.replace(/(^|\s)#([\p{L}\p{N}_-]+)/gu, (_, space, tag) => { tags.push(tag.toLowerCase()); return space }).replace(/\s+/g, ' ').trim()
  return title ? { title, tags: [...new Set(tags)] } : { title: text.trim(), tags: [] }
}

// Returns '' for an empty link and null for one that is not a web address.
export function cleanUrl(text) {
  if (!text.trim()) return ''
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text.trim()) ? text.trim() : `https://${text.trim()}`)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}
