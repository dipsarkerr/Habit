import { useEffect, useMemo, useRef, useState } from 'react'
import { AuthPage, Avatar, ProfilePage } from './AccountPages'
import { readAccounts, readSession, writeAccounts, writeSession } from './accounts'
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
    return Array.isArray(saved) ? saved : key === storageKey ? starterNotes : []
  } catch {
    return key === storageKey ? starterNotes : []
  }
}

function formatDate(timestamp) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(timestamp))
}

function readGuest() {
  try { return JSON.parse(localStorage.getItem('daynote-guest-profile')) ?? { name: 'Guest', bio: '', photo: '', theme: 'sage' } }
  catch { return { name: 'Guest', bio: '', photo: '', theme: 'sage' } }
}

function App() {
  const [account, setAccount] = useState(readSession)
  const [guest, setGuest] = useState(readGuest)
  const [page, setPage] = useState('notes')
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
    setPage('notes')
  }

  return <div className="theme-root" data-theme={theme}>
    {page === 'login' || page === 'signup' ? <AuthPage key={page} initialMode={page} onBack={() => setPage('notes')} onLogin={(next) => { setAccount(next); setPage('notes') }} />
      : page === 'profile' ? <ProfilePage account={profile} signedIn={!!account} theme={theme} onTheme={(value) => updateProfile({ theme: value })} onSave={updateProfile} onBack={() => setPage('notes')} onLogout={logout} onAuth={setPage} />
      : <NotesWorkspace key={account?.id ?? 'guest'} profile={profile} signedIn={!!account} onProfile={() => setPage('profile')} onAuth={setPage} />}
  </div>
}

function NotesWorkspace({ profile, signedIn, onProfile, onAuth }) {
  const noteKey = signedIn ? `${storageKey}-${profile.id}` : storageKey
  const [notes, setNotes] = useState(() => readNotes(noteKey))
  const searchRef = useRef(null)
  const [query, setQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('All notes')
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState({ title: '', body: '' })
  const [todayLabel] = useState(() => new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase())

  useEffect(() => localStorage.setItem(noteKey, JSON.stringify(notes)), [notes, noteKey])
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

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#home" aria-label="Daynote home"><span className="brand-mark">✳</span><span>daynote</span></a>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <nav className="nav-list" aria-label="Note filters">
          {['All notes', 'Favorites'].map((item) => <button className={`nav-item ${activeFilter === item ? 'selected' : ''}`} key={item} onClick={() => setActiveFilter(item)}><span className="nav-icon">{item === 'All notes' ? '▤' : '♡'}</span>{item}<span className="nav-count">{item === 'All notes' ? notes.length : notes.filter((note) => note.favorite).length}</span></button>)}
        </nav>
        <button className="sidebar-bottom profile-trigger" onClick={onProfile}><Avatar account={profile} /><span className="profile-label"><strong>{profile.name}</strong><small>Profile &amp; settings</small></span><span className="more">···</span></button>
      </aside>

      <section className="main-panel" id="home">
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>{activeFilter}</strong></div><div className="topbar-right">{!signedIn && <><button className="text-button" onClick={() => onAuth('login')}>Log in</button><button className="text-button" onClick={() => onAuth('signup')}>Sign up</button></>}<button className="avatar-button" onClick={onProfile} aria-label="Your profile"><Avatar account={profile} className="small-avatar" /></button></div></header>
        <div className="content-wrap">
          <section className="welcome-row"><div><div className="eyebrow">{todayLabel}</div><h1>Your thoughts, <em>in one place.</em></h1><p className="intro">A quiet corner for all the things you want to remember.</p></div><button className="primary-button" onClick={() => openEditor()}><span>＋</span> New note</button></section>

          <section className="toolbar"><div className="note-count"><strong>{visibleNotes.length}</strong> {visibleNotes.length === 1 ? 'note' : 'notes'} <span>·</span> Recently updated</div><label className="search-box"><span>⌕</span><input ref={searchRef} aria-label="Search notes" placeholder="Search your notes..." value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>Ctrl/⌘ K</kbd></label></section>

          {visibleNotes.length ? <div className="notes-grid">{visibleNotes.map((note) => <article className={`note-card ${note.color}`} key={note.id} onClick={() => openEditor(note)}><div className="note-card-top"><span className="note-dot">✳</span><div className="card-actions"><button aria-label={note.favorite ? 'Remove favorite' : 'Add favorite'} title={note.favorite ? 'Remove favorite' : 'Add favorite'} onClick={(event) => { event.stopPropagation(); setNotes((current) => current.map((n) => n.id === note.id ? { ...n, favorite: !n.favorite } : n)) }}>{note.favorite ? '♥' : '♡'}</button><button aria-label="Delete note" title="Delete note" onClick={(event) => { event.stopPropagation(); deleteNote(note.id) }}>···</button></div></div><h2>{note.title}</h2><p className="note-body">{note.body || 'No additional details.'}</p><footer><span>{formatDate(note.updatedAt)}</span><span className="edit-hint">Open note ↗</span></footer></article>)}</div> : <div className="empty-state"><span>✳</span><h2>{query ? 'No notes found' : 'Nothing here just yet'}</h2><p>{query ? 'Try another search term.' : 'Start with a thought, a reminder, or anything on your mind.'}</p>{!query && <button className="primary-button" onClick={() => openEditor()}>＋ New note</button>}</div>}
          <div className="bottom-note"><span>✦</span> Your notes stay on this device. Take a breath, you have got this.</div>
        </div>
      </section>

      {editing && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null) }}><form className="editor" onSubmit={saveNote}><div className="editor-top"><span>{editing === 'new' ? 'A NEW THOUGHT' : 'EDITING NOTE'}</span><button type="button" className="close-button" aria-label="Close" onClick={() => setEditing(null)}>×</button></div><input autoFocus className="title-input" placeholder="Give your note a title..." value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} maxLength={80} /><textarea placeholder="Let your thoughts wander..." value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} rows={9} maxLength={2000} /><div className="editor-footer"><span>{draft.body.length}/2000</span><div><button type="button" className="cancel-button" onClick={() => setEditing(null)}>Cancel</button><button className="primary-button" type="submit">Save note</button></div></div></form></div>}
    </main>
  )
}

export default App
