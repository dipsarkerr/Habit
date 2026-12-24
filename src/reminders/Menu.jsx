import { useRef, useState } from 'react'
import { useDismiss } from '../hooks'

// A "···" button with a small menu. Each item is [label, action], or null for a divider.
export function Menu({ label, items }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const buttonRef = useRef(null)
  useDismiss(open, setOpen, wrapRef, buttonRef)
  return <div className="rem-menu-wrap" ref={wrapRef}>
    <button type="button" ref={buttonRef} className="rem-more" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>···</button>
    {open && <div className="user-menu rem-menu">{items.filter((item) => item !== false).map((item, index) => item
      ? <button type="button" className="user-menu-item" key={item[0]} onClick={() => { setOpen(false); item[1]() }}>{item[0]}</button>
      : <hr key={index} />)}</div>}
  </div>
}
