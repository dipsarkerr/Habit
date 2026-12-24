import { useState } from 'react'
import { Icon } from './Icon'
import { cleanUrl, dayOf, earlyPresets, listColors, listIcons, parseTags, priorities, repeatPresets, shiftKey } from './logic'

function Modal({ heading, onClose, onSubmit, children, footer }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }} onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}>
    <form className="editor rem-editor" role="dialog" aria-modal="true" aria-label={heading} onSubmit={onSubmit}>
      <div className="editor-top"><span>{heading.toUpperCase()}</span><button type="button" className="close-button" aria-label="Close" onClick={onClose}>×</button></div>
      <div className="rem-editor-body">{children}</div>
      <div className="editor-footer">{footer}<div><button type="button" className="cancel-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit">Save</button></div></div>
    </form>
  </div>
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(1, 900 / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.75))
    }
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That image could not be opened.')) }
    image.src = url
  })
}

export function ReminderEditor({ initial, currentSubtasks, lists, nowKey, onSave, onDelete, onClose }) {
  const [draft, setDraft] = useState(initial)
  const [subtasks, setSubtasks] = useState(() => currentSubtasks.map(({ id, title, isNew }) => ({ id, title, isNew })))
  const [tagText, setTagText] = useState(initial.tags.map((tag) => `#${tag}`).join(' '))
  const [customRepeat, setCustomRepeat] = useState(() => !repeatPresets.some(([value]) => value === initial.repeat))
  const [error, setError] = useState('')
  const set = (changes) => setDraft((current) => ({ ...current, ...changes }))
  const sections = lists.find((list) => list.id === draft.listId)?.sections ?? []
  const [every, unit] = customRepeat ? draft.repeat.split(' ') : []
  const isSubtask = !!draft.parentId

  function toggleDate(on) {
    if (on) set({ date: dayOf(nowKey) })
    else { set({ date: '', time: '', repeat: '', repeatEnd: '', early: '' }); setCustomRepeat(false) }
  }

  function toggleTime(on) {
    const nextHour = `${shiftKey(nowKey, 1, 'hour').slice(0, 13)}:00`
    if (on) set({ time: nextHour.slice(11), date: draft.date || dayOf(nextHour) })
    else set({ time: '', repeat: draft.repeat === '1 hour' ? '' : draft.repeat })
  }

  function chooseRepeat(value) {
    setCustomRepeat(value === 'custom')
    set({ repeat: value === 'custom' ? '2 day' : value, ...(!value && { repeatEnd: '' }) })
  }

  async function chooseImage(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try { set({ image: await readImage(file) }); setError('') }
    catch (err) { setError(err.message) }
  }

  function submit(event) {
    event.preventDefault()
    const url = cleanUrl(draft.url)
    if (!draft.title.trim()) { setError('Give your reminder a title.'); return }
    if (url === null) { setError('That link does not look right. Try something like example.com.'); return }
    if (draft.repeatEnd && draft.repeatEnd < draft.date) { setError('The repeat ends before the reminder is due.'); return }
    onSave({ ...draft, title: draft.title.trim(), notes: draft.notes.trim(), url, tags: parseTags(tagText), subtasks: subtasks.map((task) => ({ ...task, title: task.title.trim() })).filter((task) => task.title) })
  }

  const heading = !draft.id ? 'New reminder' : isSubtask ? 'Subtask details' : 'Reminder details'
  return <Modal heading={heading} onClose={onClose} onSubmit={submit} footer={draft.id ? <button type="button" className="cancel-button rem-delete" onClick={onDelete}>Delete</button> : <span />}>
    <input autoFocus className="title-input" aria-label="Title" placeholder="What should we remember?" value={draft.title} onChange={(event) => set({ title: event.target.value })} maxLength={200} />
    <textarea aria-label="Notes" placeholder="Notes" value={draft.notes} onChange={(event) => set({ notes: event.target.value })} rows={2} maxLength={2000} />
    <label className="rem-field"><span>Link</span><input value={draft.url} placeholder="example.com" inputMode="url" onChange={(event) => set({ url: event.target.value })} /></label>

    <div className="rem-field"><label className="rem-switch"><input type="checkbox" checked={!!draft.date} onChange={(event) => toggleDate(event.target.checked)} /> Date</label>{draft.date && <input type="date" aria-label="Due date" required value={draft.date} onChange={(event) => { if (event.target.value) set({ date: event.target.value }) }} />}</div>
    <div className="rem-field"><label className="rem-switch"><input type="checkbox" checked={!!draft.time} onChange={(event) => toggleTime(event.target.checked)} /> Time</label>{draft.time && <input type="time" aria-label="Due time" required value={draft.time} onChange={(event) => { if (event.target.value) set({ time: event.target.value }) }} />}</div>
    {draft.date && <>
      <label className="rem-field"><span>Early reminder</span><select value={draft.early} onChange={(event) => set({ early: event.target.value })}>{earlyPresets.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="rem-field"><span>Repeat</span><select value={customRepeat ? 'custom' : draft.repeat} onChange={(event) => chooseRepeat(event.target.value)}>{repeatPresets.filter(([value]) => value !== '1 hour' || draft.time).map(([value, label]) => <option key={value} value={value}>{label}</option>)}<option value="custom">Custom…</option></select></label>
      {customRepeat && <div className="rem-field"><span>Every</span><div className="rem-every"><input type="number" aria-label="Repeat interval" min="1" max="99" required value={every} onChange={(event) => { const amount = Math.min(99, Math.trunc(Number(event.target.value))); if (amount >= 1) set({ repeat: `${amount} ${unit}` }) }} /><select aria-label="Repeat unit" value={unit} onChange={(event) => set({ repeat: `${every} ${event.target.value}` })}>{['day', 'week', 'month', 'year'].map((name) => <option key={name} value={name}>{name}s</option>)}</select></div></div>}
      {draft.repeat && <label className="rem-field"><span>End repeat</span><input type="date" value={draft.repeatEnd} min={draft.date} onChange={(event) => set({ repeatEnd: event.target.value })} /></label>}
    </>}

    <label className="rem-field"><span>Priority</span><select value={draft.priority} onChange={(event) => set({ priority: Number(event.target.value) })}>{priorities.map((label, index) => <option key={label} value={index}>{label}</option>)}</select></label>
    {!isSubtask && <label className="rem-field"><span>List</span><select value={draft.listId} onChange={(event) => set({ listId: event.target.value, sectionId: '' })}>{lists.map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}</select></label>}
    {!isSubtask && sections.length > 0 && <label className="rem-field"><span>Section</span><select value={draft.sectionId} onChange={(event) => set({ sectionId: event.target.value })}><option value="">None</option>{sections.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}</select></label>}
    <label className="rem-field"><span>Tags</span><input value={tagText} placeholder="#errands #home" onChange={(event) => setTagText(event.target.value)} /></label>

    {!isSubtask && <div className="rem-subtasks"><span>Subtasks</span>
      {subtasks.map((task, index) => <div key={task.id}><input aria-label={`Subtask ${index + 1}`} autoFocus={task.isNew} placeholder="Subtask" value={task.title} maxLength={200} onChange={(event) => setSubtasks(subtasks.map((item) => item.id === task.id ? { ...item, title: event.target.value } : item))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); if (task.title.trim()) setSubtasks([...subtasks, { id: crypto.randomUUID(), title: '', isNew: true }]) } }} /><button type="button" aria-label={`Remove subtask ${index + 1}`} onClick={() => setSubtasks(subtasks.filter((item) => item.id !== task.id))}>×</button></div>)}
      <button type="button" className="text-button" onClick={() => setSubtasks([...subtasks, { id: crypto.randomUUID(), title: '', isNew: true }])}>＋ Add subtask</button>
    </div>}

    <div className="rem-picture">{draft.image && <img src={draft.image} alt="Attached" />}<label className="photo-upload">{draft.image ? 'Change picture' : 'Add picture'}<input type="file" accept="image/*" onChange={chooseImage} /></label>{draft.image && <button type="button" className="text-button" onClick={() => set({ image: '' })}>Remove</button>}</div>
    {error && <div className="form-error" role="alert">{error}</div>}
  </Modal>
}

export function ListEditor({ initial, canDelete, onSave, onDelete, onClose }) {
  const [draft, setDraft] = useState(initial)
  function submit(event) {
    event.preventDefault()
    if (draft.name.trim()) onSave({ ...draft, name: draft.name.trim() })
  }
  return <Modal heading={draft.id ? 'Edit list' : 'New list'} onClose={onClose} onSubmit={submit} footer={draft.id && canDelete ? <button type="button" className="cancel-button rem-delete" onClick={onDelete}>Delete list</button> : <span />}>
    <input autoFocus required className="title-input" aria-label="List name" placeholder="Name your list" value={draft.name} maxLength={60} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
    <div className="rem-choices" role="group" aria-label="Colour">{listColors.map((color, index) => <button type="button" key={color} className="rem-badge" style={{ '--list': color }} aria-label={`Colour ${index + 1}`} aria-pressed={draft.color === color} onClick={() => setDraft({ ...draft, color })} />)}</div>
    <div className="rem-choices" role="group" aria-label="Icon">{listIcons.map((icon) => <button type="button" key={icon} className="rem-badge" style={{ '--list': draft.color }} aria-label={icon} aria-pressed={draft.icon === icon} onClick={() => setDraft({ ...draft, icon })}><Icon name={icon} /></button>)}</div>
  </Modal>
}
