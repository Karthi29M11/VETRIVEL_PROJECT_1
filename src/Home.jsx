import { useEffect, useState } from 'react'
import { API_URL } from './config'
import DataGrid from './DataGrid'
import { Action, Actions } from './ActionIcon'
import BillView from './BillView'

const LOW_STOCK_LIMIT = 5
const money = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2 })

export default function Home({ go }) {
  const [bills, setBills] = useState([])
  const [lowStock, setLowStock] = useState(0)
  const [shown, setShown] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(`${API_URL}/bills`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json() })
      .then(setBills)
      .catch(() => setError('Cannot reach the API. Check that it is running.'))
    fetch(`${API_URL}/products`)
      .then((r) => r.json())
      .then((list) => setLowStock(list.filter((p) => p.stock <= LOW_STOCK_LIMIT).length))
      .catch(() => {})
  }, [])

  const todayText = new Date().toDateString()
  const todays = bills.filter((b) => new Date(b.date).toDateString() === todayText)

  async function open(id) {
    const res = await fetch(`${API_URL}/bills/${id}`)
    if (res.ok) setShown(await res.json())
  }

  const columns = [
    { label: 'Bill no.', render: (b) => `#${b.id}` },
    { label: 'Time', render: (b) => new Date(b.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) },
    { label: 'Customer', key: 'customer' },
    { label: 'Phone', key: 'phone' },
    { label: 'Items', key: 'items', align: 'right' },
    { label: 'Amount', align: 'right', render: (b) => money(b.total) },
    { label: 'Action', render: (b) => <Actions><Action type="view" onClick={() => open(b.id)} /></Actions> },
  ]

  return (
    <>
      <header>
        <h1>Billing home</h1>
        <button className="primary" onClick={() => go('New bill')}>Create new bill</button>
      </header>
      {error && <p className="error">{error}</p>}

      <div className="cards">
        <div className="card"><div>Bills today</div><strong>{todays.length}</strong></div>
        <button className="card card-link" onClick={() => go('Low stock')}>
          <div>Low stock items</div>
          <strong className={lowStock > 0 ? 'danger' : ''}>{lowStock}</strong>
          <small>Click to see the list</small>
        </button>
      </div>

      <h2 style={{ margin: 0 }}>Today’s bills ({new Date().toLocaleDateString('en-IN')})</h2>
      <DataGrid
        columns={columns}
        rows={todays}
        rowKey={(b) => b.id}
        searchText={(b) => `#${b.id} ${b.customer} ${b.phone}`}
        empty="No bills today yet."
      />

      {shown && <BillView bill={shown} onClose={() => setShown(null)} />}
    </>
  )
}