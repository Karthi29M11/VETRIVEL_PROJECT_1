import { useEffect, useState } from 'react'
import { API_URL } from './config'
import DataGrid from './DataGrid'
import { Action, Actions } from './ActionIcon'
import BillView from './BillView'

const money = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2 })

export default function Bills() {
  const [list, setList] = useState([])
  const [shown, setShown] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(`${API_URL}/bills`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json() })
      .then(setList)
      .catch(() => setError('Cannot reach the API. Check that it is running.'))
  }, [])

  async function open(id) {
    const res = await fetch(`${API_URL}/bills/${id}`)
    if (res.ok) setShown(await res.json())
  }

  const columns = [
    { label: 'Bill no.', render: (b) => `#${b.id}` },
    { label: 'Date', render: (b) => new Date(b.date).toLocaleString('en-IN') },
    { label: 'Customer', key: 'customer' },
    { label: 'Phone', key: 'phone' },
    { label: 'Items', key: 'items', align: 'right' },
    { label: 'Amount', align: 'right', render: (b) => money(b.total) },
    { label: 'Action', render: (b) => <Actions><Action type="view" onClick={() => open(b.id)} /></Actions> },
  ]

  return (
    <>
      <header><h1>Bills</h1></header>
      {error && <p className="error">{error}</p>}
      <DataGrid columns={columns} rows={list} rowKey={(b) => b.id}
        searchText={(b) => `#${b.id} ${b.customer} ${b.phone}`} empty="No bills found." />
      {shown && <BillView bill={shown} onClose={() => setShown(null)} />}
    </>
  )
}