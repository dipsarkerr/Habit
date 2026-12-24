import { useState } from 'react'
import { ThemePicker } from './AccountPages'
import { useNow } from './hooks'
import { deviceTimeZone, listTimeZones, resolveTimeZone, zoneCity, zoneOffset } from './timeZones'
import './SettingsPage.css'

function CurrentTime({ timeZone }) {
  const now = useNow()
  const time = new Intl.DateTimeFormat('en', { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(now)
  const date = new Intl.DateTimeFormat('en', { timeZone, weekday: 'long', month: 'long', day: 'numeric' }).format(now)
  return <div className="zone-current"><strong>{time}</strong><span>{date}</span><span>{zoneCity(timeZone)}, {zoneOffset(timeZone, now)}</span></div>
}

function TimeZonePicker({ value, onChange }) {
  const [zones] = useState(listTimeZones)
  const [query, setQuery] = useState('')
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = zones.filter((zone) => words.every((word) => zone.search.includes(word)))

  function option(id, title, detail, offset) {
    return <button type="button" key={id || 'auto'} className={`zone-option ${value === id ? 'active' : ''}`} aria-pressed={value === id} onClick={() => onChange(id)}><span><strong>{title}</strong><small>{detail}</small></span><span className="zone-offset">{offset}</span></button>
  }

  return <>
    <input className="zone-search" type="search" aria-label="Search time zones" placeholder="Search a city, country or GMT+6" value={query} onChange={(event) => setQuery(event.target.value)} />
    <div className="zone-list" role="group" aria-label="Time zones">
      {!words.length && option('', 'Automatic', `Follow this device (${zoneCity(deviceTimeZone)})`, zoneOffset(deviceTimeZone))}
      {matches.map((zone) => option(zone.id, zone.city, zone.name, zone.offset))}
      {!matches.length && <p>No time zone found. Try a bigger city nearby.</p>}
    </div>
  </>
}

export function SettingsPage({ theme, timeZone, onSave, onBack }) {
  return <main className="account-page"><button className="back-link" onClick={onBack}>← Back to notes</button><section className="account-card profile-card settings-card">
    <h1>Settings</h1><p>Changes are saved as you make them.</p>
    <div className="theme-section"><h2>Theme</h2><ThemePicker value={theme} onChange={(value) => onSave({ theme: value })} /></div>
    <div className="theme-section"><h2>Time zone</h2><CurrentTime timeZone={resolveTimeZone(timeZone)} /><TimeZonePicker value={timeZone} onChange={(value) => onSave({ timeZone: value })} /></div>
  </section></main>
}
