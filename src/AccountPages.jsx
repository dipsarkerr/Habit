import { useState } from 'react'
import { passwordHash, readAccounts, readPhoto, writeAccounts, writeSession } from './accounts'
import './Account.css'

const themes = [
  { id: 'sage', name: 'Sage', color: '#657e69' },
  { id: 'dark', name: 'Dark', color: '#303640' },
  { id: 'lavender', name: 'Lavender', color: '#8066aa' },
  { id: 'ocean', name: 'Ocean', color: '#347b91' },
]

export function Avatar({ account, className = '' }) {
  return <span className={`avatar ${className}`}>{account?.photo ? <img src={account.photo} alt="" /> : (account?.name?.trim()[0] || 'D').toUpperCase()}</span>
}

export function ThemePicker({ value, onChange }) {
  return <div className="theme-options">{themes.map((theme) => <button type="button" className={`theme-option ${value === theme.id ? 'active' : ''}`} key={theme.id} aria-pressed={value === theme.id} onClick={() => onChange(theme.id)}><span className="theme-swatch" style={{ background: theme.color }} />{theme.name}</button>)}</div>
}

export function AuthPage({ initialMode, onBack, onLogin }) {
  const [mode, setMode] = useState(initialMode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const normalizedEmail = email.trim().toLowerCase()
      const accounts = readAccounts()
      const existing = accounts.find((item) => item.email === normalizedEmail)
      let account
      if (mode === 'signup') {
        if (!name.trim()) throw new Error('Please enter your name.')
        if (existing) throw new Error('An account with this email already exists. Log in instead.')
        if (password.length < 8) throw new Error('Use at least 8 characters for your password.')
        const salt = crypto.randomUUID()
        account = { id: crypto.randomUUID(), name: name.trim(), email: normalizedEmail, salt, hash: await passwordHash(password, salt), bio: '', photo: '', theme: 'sage' }
        writeAccounts([...accounts, account])
      } else {
        if (!existing || await passwordHash(password, existing.salt) !== existing.hash) throw new Error('Email or password is incorrect.')
        account = existing
      }
      writeSession(account.id)
      onLogin(account)
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function switchMode() {
    setMode(mode === 'signup' ? 'login' : 'signup')
    setError('')
  }

  return <main className="account-page"><button className="back-link" onClick={onBack}>← Back to notes</button><section className="account-card"><div className="account-brand"><span className="brand-mark">✳</span> daynote</div><div className="eyebrow">YOUR WORKSPACE</div><h1>{mode === 'signup' ? 'Create an account' : 'Welcome back'}</h1><p>{mode === 'signup' ? 'Set up your personal notes space.' : 'Log in to open your personal notes.'}</p><form className="account-form" onSubmit={submit}>
    {mode === 'signup' && <label>Name<input value={name} onChange={(event) => setName(event.target.value)} required maxLength={60} autoComplete="name" /></label>}
    <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label>
    <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={mode === 'signup' ? 8 : undefined} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></label>
    {error && <div className="form-error" role="alert">{error}</div>}
    <button className="primary-button" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Log in'}</button>
  </form><div className="account-switch">{mode === 'signup' ? 'Already have an account?' : 'New to Daynote?'} <button onClick={switchMode}>{mode === 'signup' ? 'Log in' : 'Sign up'}</button></div><small className="local-caption">Accounts and notes are stored in this browser.</small></section></main>
}

export function ProfilePage({ account, signedIn, theme, onTheme, onSave, onBack, onLogout, onAuth }) {
  const [name, setName] = useState(account?.name ?? '')
  const [bio, setBio] = useState(account?.bio ?? '')
  const [photo, setPhoto] = useState(account?.photo ?? '')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function choosePhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    try { setPhoto(await readPhoto(file)); setError(''); setSaved(false) }
    catch (err) { setError(err.message) }
  }

  function submit(event) {
    event.preventDefault()
    if (!name.trim()) { setError('Please enter your name.'); return }
    try { onSave({ name: name.trim(), bio: bio.trim(), photo }); setError(''); setSaved(true) }
    catch { setError('Could not save your profile. Try a smaller picture.') }
  }

  return <main className="account-page"><button className="back-link" onClick={onBack}>← Back to notes</button><section className="account-card profile-card"><div className="eyebrow">SETTINGS</div><h1>Your profile</h1><p>Manage your details and choose a look for Daynote.</p><form className="account-form" onSubmit={submit}><div className="photo-row"><Avatar account={{ name, photo }} className="profile-avatar" /><label className="photo-upload">Change picture<input type="file" accept="image/*" onChange={choosePhoto} /></label>{photo && <button type="button" className="text-button" onClick={() => { setPhoto(''); setSaved(false) }}>Remove</button>}</div>
    <label>Display name<input value={name} onChange={(event) => { setName(event.target.value); setSaved(false) }} maxLength={60} required /></label>
    {signedIn && <label>Email<input value={account.email} readOnly /></label>}
    <label>About you<textarea value={bio} onChange={(event) => { setBio(event.target.value); setSaved(false) }} maxLength={160} rows={3} placeholder="A short introduction" /></label>
    {error && <div className="form-error" role="alert">{error}</div>}
    <button className="primary-button">Save profile</button>{saved && <span className="save-message" role="status">Profile saved.</span>}
  </form><div className="theme-section"><h2>Appearance</h2><ThemePicker value={theme} onChange={onTheme} /></div>{signedIn ? <button className="text-button logout-button" onClick={onLogout}>Log out</button> : <div className="account-switch"><button onClick={() => onAuth('login')}>Log in</button> · <button onClick={() => onAuth('signup')}>Sign up</button></div>}</section></main>
}
