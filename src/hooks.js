import { useEffect, useState } from 'react'

export function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timeout
    // Line each tick up with the start of the next second so the clock never drifts.
    function schedule() {
      timeout = window.setTimeout(() => { setNow(new Date()); schedule() }, 1000 - (Date.now() % 1000))
    }
    schedule()
    return () => window.clearTimeout(timeout)
  }, [])
  return now
}

// Close a popover on an outside click, or on Escape (which returns focus to its button).
export function useDismiss(open, setOpen, wrapRef, buttonRef) {
  useEffect(() => {
    if (!open) return undefined
    function closeOutside(event) {
      if (!wrapRef.current?.contains(event.target)) setOpen(false)
    }
    function closeOnEscape(event) {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open, setOpen, wrapRef, buttonRef])
}
