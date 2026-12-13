import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import './Products.css'
import './Lists.css'
import './BillView.css'
import { API_URL } from './config'
import DataGrid from './DataGrid'
import { Action, Actions } from './ActionIcon'
import { buildSalesPdf, buildPurchasePdf } from './PdfReport'

const money = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2 })
const day = (d) => new Date(d).toLocaleDateString('en-IN')
const todayStr = () => new Date().toLocaleDateString('en-CA')
const firstOfMonth = () => { const d = new Date(); d.setDate(1); return d.toLocaleDateString('en-CA') }
const builders = { sales: buildSalesPdf, purchase: buildPurchasePdf }

const dailyColumns = [
  { label: 'Date', render: (d) => day(d.day) },
  { label: 'Bills', key: 'bills', align: 'right' },
  { label: 'Sales', align: 'right', render: (d) => money(d.total) },
]
const topColumns = [
  { label: 'Dress', key: 'name' },
  { label: 'Quantity sold', key: 'qty', align: 'right' },
  { label: 'Amount', align: 'right', render: (t) => money(t.amount) },
]
const lowColumns = [
  { label: 'Dress', key: 'name' },
  { label: 'Barcode', key: 'barcode' },
  { label: 'Stock left', align: 'right', render: (p) => <b className={p.stock === 0 ? 'danger' : ''}>{p.stock}</b> },
]
const backupColumns = [
  { label: 'File', key: 'name' },
  { label: 'Size (MB)', key: 'sizeMb', align: 'right' },
  { label: 'Created', render: (f) => new Date(f.date).toLocaleString('en-IN') },
]

export default function Reports() {
  const [from, setFrom] = useState(firstOfMonth())
  const [to, setTo] = useState(todayStr())
  const [data, setData] = useState(null)
  const [backup, setBackup] = useState({ folder: '', files: [] })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [month, setMonth] = useState(new Date().toLocaleDateString('en-CA').slice(0, 7))
  const [pdf, setPdf] = useState(null)
  const [pdfBusy, setPdfBusy] = useState(false)

  useEffect(() => {
    fetch(`${API_URL}/reports?from=${from}&to=${to}`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json() })
      .then((d) => { setData(d); setError('') })
      .catch(() => setError('Cannot load reports. Check that the API is running.'))
  }, [from, to])

  const loadBackups = () => fetch(`${API_URL}/backup`).then((r) => r.json()).then(setBackup).catch(() => {})
  useEffect(() => { loadBackups() }, [])

  async function backupNow() {
    setMessage('Backing up...')
    try {
      const res = await fetch(`${API_URL}/backup`, { method: 'POST' })
      setMessage(res.ok ? `Backup saved: ${(await res.json()).file}` : await res.text())
    } catch {
      setMessage('Cannot reach the API.')
    }
    loadBackups()
  }

  async function makePdf(kind, download) {
    setPdfBusy(true)
    try {
      const res = await fetch(`${API_URL}/reports/monthly?month=${month}`)
      if (!res.ok) throw new Error()
      const doc = builders[kind](await res.json())
      const name = `Vetrivel-Silks-${kind === 'sales' ? 'Sales' : 'Purchase'}-Report-${month}.pdf`
      if (download) doc.save(name)
      else setPdf({ doc, name, url: URL.createObjectURL(doc.output('blob')) })
      setError('')
    } catch {
      setError('Could not create the PDF. Check that the API is running.')
    }
    setPdfBusy(false)
  }

  function closePdf() {
    URL.revokeObjectURL(pdf.url)
    setPdf(null)
  }

  const pdfCards = [
    ['sales', 'Sales report', 'All bills with discount and GST'],
    ['purchase', 'Purchase report', 'All supplier purchases, by supplier'],
  ]

  return (
    <>
      <header><h1>Reports</h1></header>
      {error && <p className="error">{error}</p>}

      <h2>Monthly reports for audit (PDF)</h2>
      <div className="product-form">
        <label>Month<input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></label>
      </div>
      <div className="cards">
        {pdfCards.map(([kind, title, note]) => (
          <div className="card" key={kind}>
            <div><b>{title}</b></div>
            <small>{note}</small>
            <div style={{ marginTop: 10 }}>
              <Actions>
                <Action large type="view" disabled={pdfBusy || !month} onClick={() => makePdf(kind, false)} />
                <Action large type="download" disabled={pdfBusy || !month} onClick={() => makePdf(kind, true)} />
              </Actions>
            </div>
          </div>
        ))}
      </div>

      <h2>Sales summary</h2>
      <div className="product-form">
        <label>From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>

      {data && (
        <>
          <div className="cards">
            {[['Sales (incl. GST)', money(data.sales)], ['Bills', data.bills], ['GST included in sales', money(data.gst)], ['Balance to pay suppliers', money(data.supplierBalance)]].map(([label, value]) => (
              <div className="card" key={label}><div>{label}</div><strong>{value}</strong></div>
            ))}
          </div>

          <h2>Sales by day</h2>
          <DataGrid columns={dailyColumns} rows={data.daily} rowKey={(d) => d.day} maxHeight={320}
            searchText={(d) => day(d.day)} empty="No sales in this period." />

          <h2>Top selling dresses</h2>
          <DataGrid columns={topColumns} rows={data.top} rowKey={(t) => t.name} maxHeight={320}
            searchText={(t) => t.name} empty="Nothing sold in this period." />

          <h2>Low stock (5 or fewer)</h2>
          <DataGrid columns={lowColumns} rows={data.lowStock} rowKey={(p) => p.barcode} maxHeight={320}
            searchText={(p) => `${p.name} ${p.barcode}`} empty="No low stock items." />
        </>
      )}

      <h2>Backup</h2>
      <div>Saved in: <b>{backup.folder}</b>. A backup also runs automatically each day after 9 PM while the app is running.</div>
      <div><button className="primary" onClick={backupNow}>Back up now</button></div>
      {message && <p>{message}</p>}
      <DataGrid columns={backupColumns} rows={backup.files} rowKey={(f) => f.name} maxHeight={320}
        searchText={(f) => f.name} empty="No backups yet." />

      {pdf && createPortal(
        <div className="overlay">
          <div className="toolbar">
            <button className="primary" onClick={() => pdf.doc.save(pdf.name)}>Download PDF</button>
            <button onClick={() => window.open(pdf.url, '_blank')}>Open in new tab</button>
            <button onClick={closePdf}>Close</button>
          </div>
          <iframe title="Report" src={pdf.url} style={{ width: '100%', maxWidth: 900, height: 'calc(100vh - 90px)', display: 'block', margin: '12px auto', border: 0, background: '#fff', borderRadius: 8 }} />
        </div>,
        document.body,
      )}
    </>
  )
}