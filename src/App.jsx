import { useState, useEffect } from 'react'

const CATS = {
  make: { n: 'Make', c: '#d9456b' },
  unwind: { n: 'Unwind', c: '#7b5cd6' },
  learn: { n: 'Learn', c: '#1d8bd1' },
  build: { n: 'Build', c: '#2a9d6f' },
  career: { n: 'Career', c: '#d98e0f' },
}
const SEED = [
  ['make', 'Crochet for 30 minutes'], ['make', 'Doodle freely, no rules'], ['make', 'Color pencil drawing'], ['make', 'Oil pastel session'],
  ['unwind', 'Watch a movie'], ['unwind', 'Watch an episode of a series'], ['unwind', 'Listen to an album start to finish'], ['unwind', 'Relax. Do nothing for 20 minutes'],
  ['learn', 'Linux practice for 45 minutes', 1], ['learn', 'One lesson from a course', 1], ['learn', 'Read about one networking concept'],
  ['build', 'Build a lab in Cisco Packet Tracer', 1], ['build', 'Push a commit to GitHub', 1], ['build', 'Work on a small project', 1],
  ['career', 'Apply to 3 jobs', 1], ['career', 'Update the resume', 1], ['career', 'Message one person on LinkedIn'],
].map((x, i) => ({ id: 's' + i, c: x[0], t: x[1], laptop: !!x[2], always: false }))

const LISTS = {
  watch: { label: 'Watch', kinds: ['Movie', 'Series', 'Short film', 'YouTube'], statuses: ['Want', 'Watching', 'Done'], pick: 'Pick something to watch' },
  learn: { label: 'Learn', kinds: ['Technical', 'Non-technical'], statuses: ['Want', 'Learning', 'Done'], pick: 'Pick something to learn' },
  wish: { label: 'Wishlist', kinds: ['Tech', 'Art supplies', 'Craft', 'Other'], statuses: ['Dreaming', 'Saving', 'Bought'], price: true, pick: 'Pick a dream' },
}
const EMPTY = { picks: [], done: [], extra: [] }

const fmt = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
const uid = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const safeLink = (u) => (/^https?:\/\//i.test(u) ? u : null)

function useStored(key, init) {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init } catch { return init }
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* storage unavailable */ } }, [key, v])
  return [v, setV]
}

function makeDay(pool, days) {
  const keys = Object.keys(days).sort()
  const last = keys.length ? days[keys[keys.length - 1]].picks : []
  const picks = pool.filter((p) => p.always).map((p) => p.id)
  for (const c in CATS) {
    const opts = pool.filter((p) => p.c === c && !p.always)
    const fresh = opts.filter((p) => !last.includes(p.id))
    const choice = pick(fresh.length ? fresh : opts)
    if (choice) picks.push(choice.id)
  }
  return { picks, done: [], extra: [] }
}

function streakOf(days) {
  const ok = (k) => {
    const x = days[k]
    if (!x) return false
    const t = x.picks.length + x.extra.length
    return t > 0 && x.done.length >= Math.min(3, t)
  }
  const d = new Date()
  let n = 0
  if (ok(fmt(d))) n++
  d.setDate(d.getDate() - 1)
  while (ok(fmt(d))) { n++; d.setDate(d.getDate() - 1) }
  return n
}

function Today({ pool, days, setDays }) {
  const k = fmt(new Date())
  const [one, setOne] = useState('')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setDays((d) => (d[k] ? d : { ...d, [k]: makeDay(pool, d) })) }, [k])
  const day = days[k] || EMPTY
  const update = (fn) => setDays((d) => ({ ...d, [k]: fn(d[k] || EMPTY) }))

  const rows = day.picks.map((id) => pool.find((p) => p.id === id)).filter(Boolean)
    .map((p) => ({ id: p.id, t: p.t, c: CATS[p.c]?.c || '#888', laptop: p.laptop, always: p.always }))
    .concat(day.extra.map((e) => ({ id: e.id, t: e.t, c: '#6f6a86', extra: true })))
  const done = rows.filter((r) => day.done.includes(r.id)).length

  const toggle = (id) => update((x) => ({ ...x, done: x.done.includes(id) ? x.done.filter((i) => i !== id) : [...x.done, id] }))
  const swap = (id) => update((x) => {
    const p = pool.find((q) => q.id === id)
    const opts = pool.filter((q) => q.c === p.c && !q.always && !x.picks.includes(q.id))
    if (!opts.length) return x
    return { ...x, picks: x.picks.map((i) => (i === id ? pick(opts).id : i)), done: x.done.filter((i) => i !== id) }
  })
  const more = () => update((x) => {
    const opts = pool.filter((p) => !x.picks.includes(p.id))
    return opts.length ? { ...x, picks: [...x.picks, pick(opts).id] } : x
  })
  const addOne = () => {
    if (!one.trim()) return
    update((x) => ({ ...x, extra: [...x.extra, { id: uid(), t: one.trim() }] }))
    setOne('')
  }

  return (
    <section>
      <div className="sub">{done} of {rows.length} done. Finish 3 to keep your streak.</div>
      <div className="bar"><i style={{ width: rows.length ? (done / rows.length) * 100 + '%' : 0 }} /></div>
      {rows.map((r) => {
        const isDone = day.done.includes(r.id)
        return (
          <div key={r.id} className={'task' + (isDone ? ' done' : '')} style={{ '--c': r.c }}>
            <button className="chk" aria-pressed={isDone} title={isDone ? 'Mark not done' : 'Mark done'} onClick={() => toggle(r.id)}>{isDone ? '✓' : ''}</button>
            <div className="t">
              <div>{r.t}</div>
              {r.laptop && <span className="tag">needs laptop</span>}
            </div>
            {r.extra
              ? <button className="mini" onClick={() => update((x) => ({ ...x, extra: x.extra.filter((e) => e.id !== r.id), done: x.done.filter((i) => i !== r.id) }))}>Remove</button>
              : !r.always && <button className="mini" onClick={() => swap(r.id)}>Swap</button>}
          </div>
        )
      })}
      {!rows.length && <p className="empty">Nothing here yet. Add ideas in the Ideas tab.</p>}
      <div className="row"><button onClick={more}>Surprise me with one more</button></div>
      <div className="row">
        <input type="text" value={one} onChange={(e) => setOne(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addOne()} placeholder="One-off task for today" aria-label="One-off task" />
        <button onClick={addOne}>Add</button>
      </div>
    </section>
  )
}

function ListView({ name, cfg, items, setItems }) {
  const blank = { title: '', kind: cfg.kinds[0], price: '', link: '' }
  const [f, setF] = useState(blank)
  const [edit, setEdit] = useState(null)
  const [flt, setFlt] = useState('All')
  const [chosen, setChosen] = useState(null)
  const mine = items.filter((i) => i.list === name)
  const shown = flt === 'All' ? mine : mine.filter((i) => i.status === flt)
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value })

  const save = () => {
    if (!f.title.trim()) return
    const data = { ...f, title: f.title.trim() }
    if (edit) setItems((a) => a.map((i) => (i.id === edit ? { ...i, ...data } : i)))
    else setItems((a) => [...a, { id: uid(), list: name, status: cfg.statuses[0], ...data }])
    setF(blank); setEdit(null)
  }
  const advance = (i) => setItems((a) => a.map((x) => (x.id === i.id ? { ...x, status: cfg.statuses[(cfg.statuses.indexOf(x.status) + 1) % cfg.statuses.length] } : x)))
  const remove = (id) => { setItems((a) => a.filter((i) => i.id !== id)); if (edit === id) { setEdit(null); setF(blank) } }
  const startEdit = (i) => { setEdit(i.id); setF({ title: i.title, kind: i.kind, price: i.price || '', link: i.link || '' }) }
  const roll = () => { const o = mine.filter((i) => i.status === cfg.statuses[0]); setChosen(o.length ? pick(o).id : null) }
  const total = mine.filter((i) => i.status !== 'Bought').reduce((s, i) => s + (Number(i.price) || 0), 0)

  return (
    <section>
      <div className="row">
        <input type="text" value={f.title} onChange={set('title')} onKeyDown={(e) => e.key === 'Enter' && save()} placeholder={edit ? 'Edit title' : 'Add to ' + cfg.label} aria-label="Title" />
        <select value={f.kind} onChange={set('kind')} aria-label="Type">{cfg.kinds.map((k) => <option key={k}>{k}</option>)}</select>
      </div>
      <div className="row">
        {cfg.price && <input type="text" inputMode="decimal" value={f.price} onChange={set('price')} placeholder="Price" aria-label="Price" style={{ maxWidth: 110 }} />}
        <input type="text" value={f.link} onChange={set('link')} placeholder="Link (optional)" aria-label="Link" />
      </div>
      <div className="row">
        <button className="go" onClick={save}>{edit ? 'Save changes' : 'Add'}</button>
        {edit && <button onClick={() => { setEdit(null); setF(blank) }}>Cancel</button>}
        <button onClick={roll}>{cfg.pick}</button>
      </div>
      {cfg.price && <p className="sub">Still to buy: {total.toLocaleString()}</p>}
      <div className="row chips">
        {['All', ...cfg.statuses].map((s) => <button key={s} className={flt === s ? 'on' : ''} onClick={() => setFlt(s)}>{s}</button>)}
      </div>
      {shown.map((i) => (
        <div key={i.id} className={'item' + (chosen === i.id ? ' chosen' : '')}>
          <div className="t">
            <div>{i.title}</div>
            <span className="tag">{i.kind}{i.price ? ' · ' + i.price : ''}</span>
            {safeLink(i.link) && <> <a className="tag" href={safeLink(i.link)} target="_blank" rel="noreferrer">open link</a></>}
          </div>
          <button className="mini" onClick={() => advance(i)} title="Move to next status">{i.status}</button>
          <button className="mini" onClick={() => startEdit(i)}>Edit</button>
          <button className="mini" onClick={() => remove(i.id)} aria-label={'Delete ' + i.title}>✕</button>
        </div>
      ))}
      {!shown.length && <p className="empty">Nothing here yet. Add your first one above.</p>}
    </section>
  )
}

function Ideas({ pool, setPool }) {
  const blank = { t: '', c: 'make', laptop: false, always: false }
  const [f, setF] = useState(blank)
  const [edit, setEdit] = useState(null)
  const save = () => {
    if (!f.t.trim()) return
    if (edit) setPool((a) => a.map((p) => (p.id === edit ? { ...p, ...f, t: f.t.trim() } : p)))
    else setPool((a) => [...a, { id: uid(), ...f, t: f.t.trim() }])
    setF(blank); setEdit(null)
  }
  return (
    <section>
      <p className="sub">Each morning Tudoo picks one idea from every group. Tap an idea to edit it.</p>
      <div className="row">
        <input type="text" value={f.t} onChange={(e) => setF({ ...f, t: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && save()} placeholder="e.g. Crochet a coaster" aria-label="Idea" />
        <select value={f.c} onChange={(e) => setF({ ...f, c: e.target.value })} aria-label="Group">{Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v.n}</option>)}</select>
      </div>
      <div className="row">
        <label className="chip"><input type="checkbox" checked={f.laptop} onChange={(e) => setF({ ...f, laptop: e.target.checked })} /> Needs laptop</label>
        <label className="chip"><input type="checkbox" checked={f.always} onChange={(e) => setF({ ...f, always: e.target.checked })} /> Show every day</label>
      </div>
      <div className="row">
        <button className="go" onClick={save}>{edit ? 'Save changes' : 'Add idea'}</button>
        {edit && <button onClick={() => { setEdit(null); setF(blank) }}>Cancel</button>}
        {edit && <button onClick={() => { setPool((a) => a.filter((p) => p.id !== edit)); setEdit(null); setF(blank) }}>Delete</button>}
      </div>
      {Object.entries(CATS).map(([k, v]) => (
        <div key={k}>
          <h2>{v.n}</h2>
          {pool.filter((p) => p.c === k).map((p) => (
            <button key={p.id} className="idea" style={{ '--c': v.c }} onClick={() => { setEdit(p.id); setF({ t: p.t, c: p.c, laptop: p.laptop, always: p.always }) }}>
              <span>{p.t}</span>
              <span className="tag">{[p.laptop && 'laptop', p.always && 'daily'].filter(Boolean).join(', ')}</span>
            </button>
          ))}
        </div>
      ))}
    </section>
  )
}

export default function App() {
  const [pool, setPool] = useStored('tudoo-pool', SEED)
  const [days, setDays] = useStored('tudoo-days', {})
  const [items, setItems] = useStored('tudoo-items', [])
  const [tab, setTab] = useState('today')
  const tabs = [['today', 'Today'], ...Object.entries(LISTS).map(([k, v]) => [k, v.label]), ['ideas', 'Ideas']]

  return (
    <main>
      <header>
        <div>
          <h1>Tudoo</h1>
          <p className="sub">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        <div className="streak">{streakOf(days)}<small>day streak</small></div>
      </header>
      <nav>
        {tabs.map(([k, label]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>)}
      </nav>
      {tab === 'today' && <Today pool={pool} days={days} setDays={setDays} />}
      {LISTS[tab] && <ListView key={tab} name={tab} cfg={LISTS[tab]} items={items} setItems={setItems} />}
      {tab === 'ideas' && <Ideas pool={pool} setPool={setPool} />}
    </main>
  )
}
