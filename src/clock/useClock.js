import { useEffect, useRef, useState } from 'react'
import { elapsedAt, remainingAt, timerName } from './logic'
import { ring, stopRing, unlockSound } from './sound'

const storageKey = 'daynote-clock-v1'
const emptyStopwatch = { startedAt: null, elapsed: 0, laps: [] }

function parseData(text) {
  try {
    const saved = JSON.parse(text)
    return {
      stopwatch: { ...emptyStopwatch, ...saved?.stopwatch },
      timers: Array.isArray(saved?.timers) ? saved.timers : [],
      recents: Array.isArray(saved?.recents) ? saved.recents : [],
    }
  } catch {
    return { stopwatch: emptyStopwatch, timers: [], recents: [] }
  }
}

function finishDue(data) {
  const now = Date.now()
  const isDue = (timer) => timer.status === 'running' && timer.endsAt <= now
  if (!data.timers.some(isDue)) return data
  return { ...data, timers: data.timers.map((timer) => isDue(timer) ? { ...timer, status: 'done', remaining: 0 } : timer) }
}

// Everything is stored as start and end times, so it stays right through page changes and reloads.
export function useClock() {
  const [data, setData] = useState(() => parseData(localStorage.getItem(storageKey)))
  const [tab, setTab] = useState('stopwatch')
  const { stopwatch, timers, recents } = data
  const announced = useRef(new Set(timers.filter((timer) => timer.status === 'done').map((timer) => timer.id)))
  const counting = timers.some((timer) => timer.status === 'running')
  const finished = timers.filter((timer) => timer.status === 'done')
  const tone = finished[0]?.sound ?? ''

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(data)) }
    catch { /* Storage is full: the clock still works until the page closes. */ }
  }, [data])

  // Keep a second open tab in step.
  useEffect(() => {
    function sync(event) { if (event.key === storageKey && event.newValue) setData(parseData(event.newValue)) }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  useEffect(() => {
    window.addEventListener('click', unlockSound)
    window.addEventListener('keydown', unlockSound)
    return () => {
      window.removeEventListener('click', unlockSound)
      window.removeEventListener('keydown', unlockSound)
    }
  }, [])

  useEffect(() => {
    if (!counting) return undefined
    const worker = new Worker(new URL('./ticker.js', import.meta.url), { type: 'module' })
    worker.onmessage = () => setData(finishDue)
    return () => worker.terminate()
  }, [counting])

  useEffect(() => {
    if (!tone) return undefined
    ring(tone)
    return stopRing
  }, [tone])

  useEffect(() => {
    for (const timer of timers) {
      if (timer.status !== 'done') { announced.current.delete(timer.id); continue }
      if (announced.current.has(timer.id)) continue
      announced.current.add(timer.id)
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          const notification = new Notification('Timer finished', { body: timerName(timer), tag: timer.id, icon: '/favicon.svg' })
          notification.onclick = () => { window.focus(); notification.close() }
        } catch { /* Some mobile browsers only allow the in-app alert. */ }
      }
    }
  }, [timers])

  const setStopwatch = (change) => setData((current) => ({ ...current, stopwatch: change(current.stopwatch) }))
  const updateTimer = (id, change) => setData((current) => ({ ...current, timers: current.timers.map((timer) => timer.id === id ? { ...timer, ...change(timer) } : timer) }))

  function startStopwatch() {
    const now = Date.now()
    setStopwatch((current) => current.startedAt === null ? { ...current, startedAt: now } : current)
  }

  function stopStopwatch() {
    const now = Date.now()
    setStopwatch((current) => ({ ...current, elapsed: elapsedAt(current, now), startedAt: null }))
  }

  function lap() {
    const now = Date.now()
    setStopwatch((current) => ({ ...current, laps: [...current.laps, elapsedAt(current, now) - current.laps.reduce((sum, item) => sum + item, 0)] }))
  }

  function startTimer({ duration, label, sound }) {
    const timer = { id: crypto.randomUUID(), duration, label, sound, status: 'running', remaining: duration, endsAt: Date.now() + duration }
    const recent = { id: crypto.randomUUID(), duration, label, sound }
    setData((current) => ({
      ...current,
      timers: [timer, ...current.timers],
      recents: [recent, ...current.recents.filter((item) => item.duration !== duration || item.label !== label)].slice(0, 8),
    }))
  }

  function pauseTimer(id) {
    const now = Date.now()
    updateTimer(id, (timer) => timer.status === 'running' ? { status: 'paused', remaining: remainingAt(timer, now) } : {})
  }

  function resumeTimer(id) {
    const now = Date.now()
    updateTimer(id, (timer) => ({ status: 'running', endsAt: now + timer.remaining }))
  }

  function repeatTimer(id) {
    const now = Date.now()
    updateTimer(id, (timer) => ({ status: 'running', remaining: timer.duration, endsAt: now + timer.duration }))
  }

  return {
    stopwatch, timers, recents, finished, tab, setTab,
    activeCount: timers.length + (stopwatch.startedAt === null ? 0 : 1),
    startStopwatch, stopStopwatch, lap, resetStopwatch: () => setStopwatch(() => emptyStopwatch),
    startTimer, pauseTimer, resumeTimer, repeatTimer,
    removeTimer: (id) => setData((current) => ({ ...current, timers: current.timers.filter((timer) => timer.id !== id) })),
    removeRecent: (id) => setData((current) => ({ ...current, recents: current.recents.filter((item) => item.id !== id) })),
  }
}
