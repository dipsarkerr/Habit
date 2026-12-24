import { useEffect, useRef, useState } from 'react'
import { Avatar } from './AccountPages'
import { useDismiss } from './hooks'
import './UserMenu.css'

const icons = {
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6" /></>,
  settings: <><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.6" /><circle cx="8" cy="17" r="2.6" /></>,
  logout: <><path d="M14 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H14M10 12h10M16.5 8.5 20 12l-3.5 3.5" /></>,
}

function MenuItem({ icon, label, onSelect }) {
  return <button type="button" role="menuitem" tabIndex={-1} className={`user-menu-item ${icon}`} onClick={onSelect}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[icon]}</svg>{label}
  </button>
}

export function UserMenu({ profile, onNavigate, onLogout }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const buttonRef = useRef(null)
  const menuRef = useRef(null)
  useDismiss(open, setOpen, wrapRef, buttonRef)

  useEffect(() => {
    if (open) menuRef.current?.querySelector('button').focus()
  }, [open])

  function moveFocus(event) {
    if (event.key === 'Tab') { setOpen(false); return }
    const items = [...menuRef.current.querySelectorAll('button')]
    const current = items.indexOf(document.activeElement)
    const next = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: items.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    items[(next + items.length) % items.length].focus()
  }

  return <div className="user-menu-wrap" ref={wrapRef}>
    <button type="button" ref={buttonRef} className="avatar-button" aria-label="Account menu" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}><Avatar account={profile} className="small-avatar" /></button>
    {open && <div className="user-menu" role="menu" aria-label="Account" tabIndex={-1} ref={menuRef} onKeyDown={moveFocus}>
      <MenuItem icon="profile" label="Profile" onSelect={() => onNavigate('profile')} />
      <MenuItem icon="settings" label="Settings" onSelect={() => onNavigate('settings')} />
      <MenuItem icon="logout" label="Log out" onSelect={onLogout} />
    </div>}
  </div>
}
