import { useState } from 'react'
import './DataGrid.css'

// Page numbers with gaps, for example 1 … 4 5 6 … 20
function pageList(current, pages) {
  const shown = [...new Set([1, pages, current - 1, current, current + 1])]
    .filter((p) => p >= 1 && p <= pages)
    .sort((a, b) => a - b)
  const out = []
  shown.forEach((p, i) => {
    if (i > 0 && p - shown[i - 1] > 1) out.push(`gap${p}`)
    out.push(p)
  })
  return out
}

export default function DataGrid({
  columns, rows, rowKey, searchText,
  empty = 'No records found.', sizes = [10, 25, 50, 100], defaultSize = 10, maxHeight = 420,
}) {
  const [search, setSearch] = useState('')
  const [size, setSize] = useState(defaultSize)
  const [page, setPage] = useState(1)

  const q = search.trim().toLowerCase()
  const filtered = q ? rows.filter((r) => searchText(r).toLowerCase().includes(q)) : rows
  const pages = Math.max(1, Math.ceil(filtered.length / size))
  const current = Math.min(page, pages)
  const start = (current - 1) * size
  const visible = filtered.slice(start, start + size)

  return (
    <div className="grid">
      <div className="grid-bar">
        <label>
          Show{' '}
          <select value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(1) }}>
            {sizes.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>{' '}
          entries
        </label>
        <input className="grid-search" placeholder="Search..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
      </div>

      <div className="grid-scroll" style={{ maxHeight }}>
        <table>
          <thead>
            <tr>{columns.map((c) => <th key={c.label} style={{ textAlign: c.align }}>{c.label}</th>)}</tr>
          </thead>
          <tbody key={`${current}-${size}`}>
            {visible.map((r) => (
              <tr key={rowKey(r)}>
                {columns.map((c) => (
                  <td key={c.label} style={{ textAlign: c.align }}>{c.render ? c.render(r) : r[c.key]}</td>
                ))}
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan={columns.length} className="empty">{empty}</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="grid-foot">
        <span>
          Showing {filtered.length ? start + 1 : 0} to {start + visible.length} of {filtered.length} entries
          {filtered.length !== rows.length && ` (filtered from ${rows.length})`}
        </span>
        <div className="pager">
          <button disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
          {pageList(current, pages).map((p) =>
            typeof p === 'number'
              ? <button key={p} className={p === current ? 'on' : ''} onClick={() => setPage(p)}>{p}</button>
              : <span key={p}>…</span>)}
          <button disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
        </div>
      </div>
    </div>
  )
}
