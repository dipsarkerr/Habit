import { useEffect, useMemo, useRef, useState } from 'react'
import { AuthPage, Avatar, ProfilePage } from './AccountPages'
import { readAccounts, readSession, writeAccounts, writeSession } from './accounts'
import { ClockAlerts } from './clock/ClockAlerts'
import { ClockPage } from './clock/ClockPage'
import { useClock } from './clock/useClock'
import { createDemoNotes } from './demoNotes'
import { useNow } from './hooks'
import { NavClock } from './NavClock'
import { Icon } from './reminders/Icon'
import { ReminderAlerts } from './reminders/ReminderAlerts'
import { RemindersPage } from './reminders/RemindersPage'
import { useReminders } from './reminders/useReminders'
import { SettingsPage } from './SettingsPage'
import { resolveTimeZone } from './timeZones'
import { UserMenu } from './UserMenu'
import './App.css'

const starterNotes = [
  { id: 'welcome', title: 'A little space to think', body: 'Ideas are easier to find when you give them a place to land. Jot something down, make it yours, and come back whenever you need it.', color: 'lavender', updatedAt: Date.now() },
  { id: 'small-steps', title: 'Small steps count', body: 'You do not have to see the whole staircase. Just take the next step.', color: 'peach', updatedAt: Date.now() - 1000 * 60 * 60 * 3 },
  { id: 'weekend', title: 'Weekend list', body: '☕  Make a slow breakfast\n🌿  Water the plants\n📚  Read a few chapters\n🎧  Go for a long walk', color: 'mint', updatedAt: Date.now() - 1000 * 60 * 60 * 26 },
]

const colors = ['lavender', 'peach', 'mint', 'butter']
const storageKey = 'quick-notes-v1'

function readNotes(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    const existing = Array.isArray(saved) ? saved : key === storageKey ? starterNotes : []
    if (localStorage.getItem(`${key}-demo-added-v1`)) return existing
    const existingIds = new Set(existing.map((note) => note.id))
    return [...existing, ...createDemoNotes().filter((note) => !existingIds.has(note.id))]
  } catch {
    return key === storageKey ? starterNotes : []
  }
}

function formatDate(timestamp, timeZone) {
  return new Intl.DateTimeFormat('en', { timeZone, month: 'short', day: 'numeric' }).format(new Date(timestamp))
}

function TodayLabel({ timeZone }) {
  return <div className="eyebrow">{new Intl.DateTimeFormat('en', { timeZone, weekday: 'long', month: 'long', day: 'numeric' }).format(useNow()).toUpperCase()}</div>
}

function PinIcon({ filled }) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M16 3l5 5-3 1-4 5 1 3-2 2-8-8 2-2 3 1 5-4z" /><path d="M9 15l-6 6" /></svg>
}

function NoteCard({ note, timeZone, onOpen, onFavorite, onPin, onDelete }) {
  return <article className={`note-card ${note.color}`} onClick={() => onOpen(note)}>
    <div className="note-card-top"><span className="note-dot">✳</span><div className="card-actions">
      <button className={note.pinned ? 'pinned-action' : ''} aria-label={note.pinned ? 'Unpin note' : 'Pin note'} aria-pressed={!!note.pinned} title={note.pinned ? 'Unpin note' : 'Pin note'} onClick={(event) => { event.stopPropagation(); onPin(note.id) }}><PinIcon filled={note.pinned} /></button>
      <button aria-label={note.favorite ? 'Remove favorite' : 'Add favorite'} title={note.favorite ? 'Remove favorite' : 'Add favorite'} onClick={(event) => { event.stopPropagation(); onFavorite(note.id) }}>{note.favorite ? '♥' : '♡'}</button>
      <button aria-label="Delete note" title="Delete note" onClick={(event) => { event.stopPropagation(); onDelete(note.id) }}>···</button>
    </div></div>
    <h2><button className="note-title-button" onClick={(event) => { event.stopPropagation(); onOpen(note) }}>{note.title}</button></h2>
    <p className="note-body">{note.body || 'No additional details.'}</p><footer><span>{formatDate(note.updatedAt, timeZone)}</span><span className="edit-hint">Open note ↗</span></footer>
  </article>
}

function readGuest() {
  try { return JSON.parse(localStorage.getItem('daynote-guest-profile')) ?? { name: 'Guest', bio: '', photo: '', theme: 'sage' } }
  catch { return { name: 'Guest', bio: '', photo: '', theme: 'sage' } }
}

function App() {
  const [account, setAccount] = useState(readSession)
  const [guest, setGuest] = useState(readGuest)
  const [page, setPage] = useState('notes')
  const [section, setSection] = useState('All notes')
  const clock = useClock()
  const profile = account ?? guest
  const theme = profile.theme || 'sage'

  function updateProfile(changes) {
    const updated = { ...profile, ...changes }
    if (account) {
      writeAccounts(readAccounts().map((item) => item.id === account.id ? updated : item))
      setAccount(updated)
    } else {
      localStorage.setItem('daynote-guest-profile', JSON.stringify(updated))
      setGuest(updated)
    }
  }

  function logout() {
    writeSession(null)
    setAccount(null)
    setSection('All notes')
    // Until the landing page exists, logging out lands on the login screen.
    setPage('login')
  }

  return <div className="theme-root" data-theme={theme}>
    {page === 'login' || page === 'signup' ? <AuthPage key={page} initialMode={page} onBack={() => setPage('notes')} onLogin={(next) => { setAccount(next); setPage('notes') }} />
      : page === 'profile' ? <ProfilePage account={profile} signedIn={!!account} onSave={updateProfile} onBack={() => setPage('notes')} />
      : page === 'settings' ? <SettingsPage theme={theme} timeZone={profile.timeZone ?? ''} onSave={updateProfile} onBack={() => setPage('notes')} />
      : <NotesWorkspace key={account?.id ?? 'guest'} profile={profile} signedIn={!!account} clock={clock} activeFilter={section} setActiveFilter={setSection} onNavigate={setPage} onLogout={logout} />}
    <ClockAlerts clock={clock} />
  </div>
}

function NotesWorkspace({ profile, signedIn, clock, activeFilter, setActiveFilter, onNavigate, onLogout }) {
  const timeZone = resolveTimeZone(profile.timeZone)
  const noteKey = signedIn ? `${storageKey}-${profile.id}` : storageKey
  const [notes, setNotes] = useState(() => readNotes(noteKey))
  const reminders = useReminders(signedIn ? `daynote-reminders-v1-${profile.id}` : 'daynote-reminders-v1', timeZone)
  const searchRef = useRef(null)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState('')
  const [draft, setDraft] = useState({ title: '', body: '' })

  useEffect(() => {
    localStorage.setItem(noteKey, JSON.stringify(notes))
    localStorage.setItem(`${noteKey}-demo-added-v1`, 'true')
  }, [notes, noteKey])
  useEffect(() => {
    function focusSearch(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  const visibleNotes = useMemo(() => notes
    .filter((note) => activeFilter !== 'Favorites' || note.favorite)
    .filter((note) => `${note.title} ${note.body}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.updatedAt - a.updatedAt), [notes, query, activeFilter])
  const pinnedNotes = visibleNotes.filter((note) => note.pinned)

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(''), 4000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  function openEditor(note = null) {
    setEditing(note?.id ?? 'new')
    setDraft({ title: note?.title ?? '', body: note?.body ?? '' })
  }

  function saveNote(event) {
    event.preventDefault()
    const title = draft.title.trim() || 'Untitled note'
    const body = draft.body.trim()
    if (editing === 'new') {
      setNotes((current) => [{ id: crypto.randomUUID(), title, body, color: colors[Math.floor(Math.random() * colors.length)], updatedAt: Date.now() }, ...current])
    } else {
      setNotes((current) => current.map((note) => note.id === editing ? { ...note, title, body, updatedAt: Date.now() } : note))
    }
    setEditing(null)
  }

  function deleteNote(id) {
    if (window.confirm('Delete this note?')) setNotes((current) => current.filter((note) => note.id !== id))
  }

  function togglePin(id) {
    const note = notes.find((item) => item.id === id)
    if (!note) return
    if (!note.pinned && notes.filter((item) => item.pinned).length >= 4) {
      setNotice('You can pin up to 4 notes. Unpin one to pin another.')
      return
    }
    setNotes((current) => current.map((item) => item.id === id ? { ...item, pinned: !item.pinned } : item))
    setNotice(note.pinned ? 'Note unpinned.' : 'Note pinned.')
  }

  function toggleFavorite(id) {
    setNotes((current) => current.map((note) => note.id === id ? { ...note, favorite: !note.favorite } : note))
  }

  function renderCard(note) {
    return <NoteCard key={note.id} note={note} timeZone={timeZone} onOpen={openEditor} onFavorite={toggleFavorite} onPin={togglePin} onDelete={deleteNote} />
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#home" aria-label="Daynote home"><span className="brand-mark">✳</span><span>daynote</span></a>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <nav className="nav-list" aria-label="Workspace">
          {[['All notes', '▤', notes.length], ['Favorites', '♡', notes.filter((note) => note.favorite).length], ['Reminders', <Icon name="bell" key="bell" />, reminders.data.reminders.filter((item) => !item.done && !item.parentId).length], ['Clock', <Icon name="scheduled" key="clock" />, clock.activeCount]].map(([item, icon, count]) => <button className={`nav-item ${activeFilter === item ? 'selected' : ''}`} key={item} aria-label={`${item}, ${count}`} onClick={() => setActiveFilter(item)}><span className="nav-icon">{icon}</span>{item}<span className="nav-count">{count}</span></button>)}
        </nav>
        <button className="sidebar-bottom profile-trigger" onClick={() => onNavigate('profile')}><Avatar account={profile} /><span className="profile-label"><strong>{profile.name}</strong><small>View profile</small></span><span className="more">···</span></button>
      </aside>

      <section className="main-panel" id="home">
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>{activeFilter}</strong></div><div className="topbar-right"><NavClock timeZone={timeZone} /><UserMenu profile={profile} onNavigate={onNavigate} onLogout={onLogout} /></div></header>
        {activeFilter === 'Reminders' ? <RemindersPage store={reminders} searchRef={searchRef} dateLabel={<TodayLabel timeZone={timeZone} />} /> : activeFilter === 'Clock' ? <ClockPage clock={clock} timeZone={timeZone} dateLabel={<TodayLabel timeZone={timeZone} />} /> : <div className="content-wrap">
          <section className="welcome-row"><div><TodayLabel timeZone={timeZone} /><h1>Your thoughts, <em>in one place.</em></h1><p className="intro">A quiet corner for all the things you want to remember.</p></div><button className="primary-button" onClick={() => openEditor()}><span>＋</span> New note</button></section>

          <section className="toolbar"><div className="note-count"><strong>{visibleNotes.length}</strong> {visibleNotes.length === 1 ? 'note' : 'notes'} <span>·</span> Recently updated</div><label className="search-box"><span>⌕</span><input ref={searchRef} aria-label="Search notes" placeholder="Search your notes..." value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>Ctrl/⌘ K</kbd></label></section>

          {notice && <div className="pin-notice" role="status">{notice}</div>}
          {pinnedNotes.length > 0 && <section className="pinned-section" aria-label="Pinned notes"><div className="section-heading"><h2><PinIcon /> Pinned notes</h2><span>{pinnedNotes.length} of 4 pinned</span></div><div className="notes-grid">{pinnedNotes.map(renderCard)}</div></section>}
          {pinnedNotes.length > 0 && <div className="section-heading general-heading"><h2>{activeFilter === 'Favorites' ? 'Favorite notes' : 'All notes'}</h2></div>}
          {visibleNotes.length ? <div className="notes-grid">{visibleNotes.map(renderCard)}</div> : <div className="empty-state"><span>✳</span><h2>{query ? 'No notes found' : 'Nothing here just yet'}</h2><p>{query ? 'Try another search term.' : 'Start with a thought, a reminder, or anything on your mind.'}</p>{!query && <button className="primary-button" onClick={() => openEditor()}>＋ New note</button>}</div>}
          <div className="bottom-note"><span>✦</span> Your notes stay on this device. Take a breath, you have got this.</div>
        </div>}
      </section>

      <ReminderAlerts store={reminders} />
      {editing && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null) }}><form className="editor" onSubmit={saveNote}><div className="editor-top"><span>{editing === 'new' ? 'A NEW THOUGHT' : 'EDITING NOTE'}</span><button type="button" className="close-button" aria-label="Close" onClick={() => setEditing(null)}>×</button></div><input autoFocus className="title-input" placeholder="Give your note a title..." value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} maxLength={80} /><textarea placeholder="Let your thoughts wander..." value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} rows={9} maxLength={2000} /><div className="editor-footer"><span>{draft.body.length}/2000</span><div><button type="button" className="cancel-button" onClick={() => setEditing(null)}>Cancel</button><button className="primary-button" type="submit">Save note</button></div></div></form></div>}
    </main>
  )
}

export default App
