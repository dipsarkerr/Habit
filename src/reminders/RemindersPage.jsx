import { useState } from 'react'
import { ListEditor, ReminderEditor } from './Editors'
import { Icon } from './Icon'
import { blankReminder, countView, dueLabel, groupView, isOverdue, listColors, moveReminder, nextWeekend, parseQuickTitle, placeReminder, repeatLabel, shiftKey, smartViews, sortOptions } from './logic'
import { Menu } from './Menu'

export function NotificationPrompt() {
  const [permission, setPermission] = useState(() => 'Notification' in window ? Notification.permission : 'unsupported')
  if (permission !== 'default') return null
  return <button type="button" className="rem-pill" title="Get alerts while Daynote is open in any tab" onClick={async () => setPermission(await Notification.requestPermission())}><Icon name="bell" size={17} />Turn on notifications</button>
}

function DueInfo({ item, store }) {
  if (!item.date) return null
  return <span className={isOverdue(item, store.nowKey) ? 'overdue' : ''}>{dueLabel(item, store.today)}</span>
}

function Title({ item, onEdit }) {
  return <button type="button" className="note-title-button" onClick={() => onEdit(item)}>{item.priority > 0 && <b aria-label={`Priority ${item.priority} of 3`}>{'!'.repeat(item.priority)} </b>}{item.title}</button>
}

function Check({ item, store }) {
  return <button type="button" className="rem-check" role="checkbox" aria-checked={item.done} aria-label={`Complete ${item.title}`} onClick={() => store.toggle(item.id)} />
}

function ReminderCard({ item, subtasks, label, manual, store, listName, parentTitle, drag, onEdit }) {
  const { today, data } = store
  const siblings = data.reminders.filter((entry) => entry.listId === item.listId && entry.sectionId === item.sectionId && entry.parentId === item.parentId && !entry.done)
  const index = siblings.findIndex((entry) => entry.id === item.id)
  const swap = (target, after) => store.setReminders((current) => moveReminder(current, item.id, target.id, after))

  return <article className={`note-card rem-item ${item.done ? 'done' : ''} ${drag.over === item.id ? 'drop' : ''}`} style={{ '--list': data.lists.find((entry) => entry.id === item.listId)?.color }}
    onClick={(event) => { if (!event.target.closest('button, a, .rem-menu-wrap, .rem-subtask')) onEdit(item) }} {...drag.props(item, manual && !item.done, true)}>
    <div className="note-card-top"><Check item={item} store={store} />{label && <span className="rem-label">{label}</span>}<Menu label={`Options for ${item.title}`} items={[
      ['Details', () => onEdit(item)],
      !item.parentId && ['Add subtask', () => onEdit(item, true)],
      null,
      ['Due today', () => store.update(item.id, { date: today })],
      ['Due tomorrow', () => store.update(item.id, { date: shiftKey(today, 1, 'day') })],
      manual && index > 0 && ['Move earlier', () => swap(siblings[index - 1], false)],
      manual && index >= 0 && index < siblings.length - 1 && ['Move later', () => swap(siblings[index + 1], true)],
      null,
      ['Delete', () => store.remove(item.id)],
    ]} /></div>
    <h2><Title item={item} onEdit={onEdit} /></h2>
    {parentTitle && <p className="rem-parent">Part of {parentTitle}</p>}
    {item.notes && <p className="note-body">{item.notes}</p>}
    {item.image && <img src={item.image} alt="" draggable={false} />}
    {item.url && <a href={item.url} target="_blank" rel="noreferrer">{item.url.replace(/^https?:\/\/(www\.)?|\/$/g, '')} ↗</a>}
    {subtasks.length > 0 && <ul>{subtasks.map((task) => <li key={task.id} className={`rem-subtask ${task.done ? 'done' : ''} ${drag.over === task.id ? 'drop' : ''}`} {...drag.props(task, manual && !task.done, false)}><Check item={task} store={store} /><Title item={task} onEdit={onEdit} /><DueInfo item={task} store={store} /></li>)}</ul>}
    <footer><DueInfo item={item} store={store} />{item.repeat && <span className="rem-repeat"><Icon name="repeat" size={14} />{repeatLabel(item.repeat)}</span>}{item.tags.map((tag) => <span key={tag}>#{tag}</span>)}{listName && <span className="rem-list-name">{listName}</span>}</footer>
  </article>
}

function QuickAdd({ today, defaults, onAdd }) {
  const [text, setText] = useState('')
  const [date, setDate] = useState(null)
  const choices = [['Today', today], ['Tomorrow', shiftKey(today, 1, 'day')], ['This weekend', nextWeekend(today)]]
  const chosen = date ?? defaults.date ?? ''

  function submit(event) {
    event.preventDefault()
    if (!text.trim()) return
    const { title, tags } = parseQuickTitle(text)
    onAdd({ ...defaults, title, date: chosen, tags: [...new Set([...(defaults.tags ?? []), ...tags])] })
    setText('')
    setDate(null)
  }

  return <form className="note-card rem-quick" onSubmit={submit}><span className="rem-check" aria-hidden="true" />
    <input aria-label="Quick add a reminder" placeholder="Add a reminder..." value={text} maxLength={200} onChange={(event) => setText(event.target.value)} />
    {!text.trim() ? <small>Type #tag to tag it, then press Enter.</small> : <div className="rem-chips">{choices.map(([label, value]) => <button type="button" key={label} aria-pressed={chosen === value} onClick={() => setDate(chosen === value ? '' : value)}>{label}</button>)}<button type="submit" className="rem-add">Add</button></div>}
  </form>
}

function SectionTitle({ section, autoFocus, onRename }) {
  const [name, setName] = useState(section.title)
  function commit() {
    if (name.trim()) onRename(name.trim())
    else setName(section.title)
  }
  return <input className="rem-section-name" aria-label="Section name" autoFocus={autoFocus} onFocus={(event) => { if (autoFocus) event.target.select() }} value={name} maxLength={60} onChange={(event) => setName(event.target.value)} onBlur={commit} onKeyDown={(event) => { if (event.key === 'Enter') event.target.blur() }} />
}

export function RemindersPage({ store, searchRef, dateLabel }) {
  const { data, today, nowKey, lingering } = store
  const [selected, setSelected] = useState('today')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [editingList, setEditingList] = useState(null)
  const [newSection, setNewSection] = useState('')
  const [dragId, setDragId] = useState('')
  const [dragList, setDragList] = useState('')
  const [over, setOver] = useState('')

  const tags = [...new Set(data.reminders.filter((item) => !item.done).flatMap((item) => item.tags))].sort()
  const selectedList = data.lists.find((list) => `list:${list.id}` === selected)
  // A tag view closes itself once nothing carries the tag any more.
  const view = selectedList || smartViews[selected] || tags.includes(selected.slice(4)) ? selected : 'today'
  const list = view === selected ? selectedList : undefined
  const searching = !!query.trim()
  const prefs = data.prefs[view] ?? {}
  const groups = groupView(data, view, { nowKey, query, keep: lingering })
  const title = searching ? 'Search results' : smartViews[view] ?? list?.name ?? `#${view.slice(4)}`
  const count = groups.reduce((total, group) => total + group.items.length, 0)
  const quickDefaults = { listId: list?.id ?? data.lists[0].id, ...(['today', 'scheduled'].includes(view) && { date: today }), ...(view.startsWith('tag:') && { tags: [view.slice(4)] }) }
  const canDrop = !!list && !searching
  const manual = canDrop && (prefs.sort ?? 'manual') === 'manual'

  function endDrag() {
    setDragId('')
    setDragList('')
    setOver('')
  }

  const drag = {
    over,
    // Any reminder can be dragged to another list; dropping on one reorders, when the order is manual.
    props: (item, canReorder, sideBySide) => ({
      draggable: true,
      onDragStart: (event) => { event.stopPropagation(); event.dataTransfer.setData('text/plain', item.id); event.dataTransfer.effectAllowed = 'move'; setDragId(item.id) },
      onDragEnd: endDrag,
      ...(canReorder && {
        onDragOver: (event) => { if (dragId && dragId !== item.id) { event.preventDefault(); event.stopPropagation(); setOver(item.id) } },
        onDrop: (event) => {
          if (!dragId) return
          event.preventDefault()
          event.stopPropagation()
          const box = event.currentTarget.getBoundingClientRect()
          const after = sideBySide ? event.clientX > box.left + box.width / 2 : event.clientY > box.top + box.height / 2
          store.setReminders((current) => moveReminder(current, dragId, item.id, after))
          endDrag()
        },
      }),
    }),
  }

  function openView(next) {
    setSelected(next)
    setQuery('')
  }

  function openEditor(item, withSubtask = false) {
    const children = item.id ? data.reminders.filter((entry) => entry.parentId === item.id) : []
    setEditing({ item, children: withSubtask ? [...children, { id: crypto.randomUUID(), title: '', isNew: true }] : children })
  }

  function deleteList(target) {
    const count = data.reminders.filter((item) => item.listId === target.id).length
    if (count && !window.confirm(`Delete "${target.name}" and its ${count} ${count === 1 ? 'reminder' : 'reminders'}?`)) return
    store.removeList(target.id)
    setEditingList(null)
    setSelected('today')
  }

  function addSection() {
    const id = crypto.randomUUID()
    setNewSection(id)
    store.saveList({ id: list.id, sections: [...list.sections, { id, name: 'New section' }] })
  }

  function removeSection(id) {
    store.saveList({ id: list.id, sections: list.sections.filter((section) => section.id !== id) })
    store.setReminders((current) => current.map((item) => item.sectionId === id ? { ...item, sectionId: '' } : item))
  }

  function clearCompleted() {
    if (window.confirm('Delete all completed reminders? This cannot be undone.')) store.setReminders((current) => current.filter((item) => !item.done))
  }

  function dropOn(key, listId, sectionId) {
    return {
      onDragOver: (event) => { if (dragId) { event.preventDefault(); setOver(key) } },
      onDrop: (event) => { if (!dragId) return; event.preventDefault(); store.setReminders((current) => placeReminder(current, dragId, listId, sectionId)); endDrag() },
    }
  }

  const canQuickAdd = view !== 'completed' && !searching
  // Only a list keeps its sections apart. Other views share one grid, with the group named on the card where it helps.
  const showLabel = !searching && ['today', 'completed'].includes(view)
  const board = canDrop ? groups : [{ id: 'all', items: groups.flatMap((group) => group.items.map((entry) => ({ ...entry, label: showLabel ? group.title : '' }))) }]

  const smartSort = ['today', 'scheduled'].includes(view)

  return <div className="content-wrap reminders-page">
    <section className="welcome-row"><div>{dateLabel}<h1>Reminders, <em>right on time.</em></h1><p className="intro">Set it down here and let your mind wander.</p></div><button className="primary-button" onClick={() => openEditor({ ...blankReminder, ...quickDefaults })}><span>＋</span> New reminder</button></section>

    <section className="toolbar"><div className="rem-tabs" role="group" aria-label="Views">{Object.entries(smartViews).map(([id, name]) => <button type="button" key={id} aria-pressed={view === id && !searching} onClick={() => openView(id)}>{name}<b>{countView(data.reminders, id, today)}</b></button>)}</div>
      <label className="search-box"><span>⌕</span><input ref={searchRef} aria-label="Search reminders" placeholder="Search reminders..." value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>Ctrl/⌘ K</kbd></label></section>

    <div className="rem-lists" role="group" aria-label="Lists and tags">
      {data.lists.map((item) => <button type="button" key={item.id} className={`rem-pill ${over === `list:${item.id}` ? 'drop' : ''}`} style={{ '--list': item.color }} aria-pressed={view === `list:${item.id}` && !searching} onClick={() => openView(`list:${item.id}`)} draggable
        onDragStart={(event) => { event.dataTransfer.setData('text/plain', item.id); setDragList(item.id) }} onDragEnd={endDrag}
        {...(dragList ? { onDragOver: (event) => { event.preventDefault(); setOver(`list:${item.id}`) }, onDrop: (event) => { event.preventDefault(); store.moveList(dragList, item.id); endDrag() } } : dropOn(`list:${item.id}`, item.id, ''))}><Icon name={item.icon} size={18} />{item.name}<b>{countView(data.reminders, `list:${item.id}`, today)}</b></button>)}
      {tags.map((tag) => <button type="button" className="rem-pill" key={tag} aria-pressed={view === `tag:${tag}` && !searching} onClick={() => openView(`tag:${tag}`)}>#{tag}</button>)}
      <button type="button" className="rem-pill rem-new-list" onClick={() => setEditingList({ name: '', color: listColors[data.lists.length % listColors.length], icon: 'list' })}>＋ New list</button>
      <NotificationPrompt />
    </div>

    <section className="rem-board" aria-label={title}>
      <header><h2>{title}</h2><span>{count} {count === 1 ? 'reminder' : 'reminders'}</span>
        {view === 'completed' && !searching && count > 0 && <button type="button" className="rem-pill" onClick={clearCompleted}>Clear all</button>}
        {!!list && !searching && <><button type="button" className="rem-pill" onClick={addSection}>＋ Section</button><button type="button" className="rem-pill" onClick={() => setEditingList(list)}>Edit list</button></>}
        {view !== 'completed' && !searching && <>
          <button type="button" className="rem-pill" aria-pressed={!!prefs.showCompleted} onClick={() => store.setPrefs(view, { showCompleted: !prefs.showCompleted })}>Show completed</button>
          <label className="rem-pill">Sort <select value={prefs.sort ?? (smartSort ? 'due' : 'manual')} onChange={(event) => store.setPrefs(view, { sort: event.target.value })}>{sortOptions.filter(([value]) => value !== 'manual' || !smartSort).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          {!!prefs.sort && prefs.sort !== 'manual' && <button type="button" className="rem-pill" aria-label="Reverse order" title="Reverse order" aria-pressed={!!prefs.descending} onClick={() => store.setPrefs(view, { descending: !prefs.descending })}>⇅</button>}
        </>}
      </header>

      {board.map((group, index) => <div className={`rem-group ${over === `section:${group.id}` ? 'drop' : ''}`} key={group.id} {...(canDrop ? dropOn(`section:${group.id}`, list.id, group.id) : {})}>
        {group.isSection && <div className="rem-group-title"><SectionTitle section={group} autoFocus={newSection === group.id} onRename={(name) => store.saveList({ id: list.id, sections: list.sections.map((section) => section.id === group.id ? { ...section, name } : section) })} /><button type="button" aria-label={`Add a reminder to ${group.title}`} title="Add a reminder here" onClick={() => openEditor({ ...blankReminder, listId: list.id, sectionId: group.id })}>＋</button><button type="button" aria-label={`Remove section ${group.title}`} title="Remove section, keep its reminders" onClick={() => removeSection(group.id)}>×</button></div>}
        <div className="notes-grid">{index === 0 && canQuickAdd && <QuickAdd key={view} today={today} defaults={quickDefaults} onAdd={store.add} />}{group.items.map(({ item, children, label }) => <ReminderCard key={item.id} item={item} subtasks={children} label={label} manual={manual} store={store} drag={drag} onEdit={openEditor}
          listName={!canDrop ? data.lists.find((entry) => entry.id === item.listId)?.name : ''} parentTitle={data.reminders.find((entry) => entry.id === item.parentId)?.title} />)}</div>
      </div>)}

      {!count && <div className="empty-state"><span>✳</span><h2>{searching ? 'No reminders found' : view === 'today' ? 'Nothing due today' : view === 'completed' ? 'Nothing completed yet' : 'No reminders here'}</h2><p>{searching ? 'Try another search term.' : view === 'completed' ? 'Finished reminders will rest here.' : 'Enjoy the quiet, or add something above.'}</p></div>}
    </section>

    {editing && <ReminderEditor initial={editing.item} currentSubtasks={editing.children} lists={data.lists} nowKey={nowKey} onClose={() => setEditing(null)} onSave={(draft) => { store.save(draft); setEditing(null) }} onDelete={() => { store.remove(editing.item.id); setEditing(null) }} />}
    {editingList && <ListEditor initial={editingList} canDelete={data.lists.length > 1} onClose={() => setEditingList(null)} onDelete={() => deleteList(editingList)} onSave={(draft) => { const id = store.saveList(draft); setEditingList(null); openView(`list:${id}`) }} />}
  </div>
}
