import { useEffect, useState } from 'react'
import { API_URL } from './config'
import DataGrid from './DataGrid'

const LOW_STOCK_LIMIT = 5
const money = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2 })

export default function LowStock() {
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(`${API_URL}/products`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json() })
      .then((list) => setRows(list.filter((p) => p.stock <= LOW_STOCK_LIMIT).sort((a, b) => a.stock - b.stock)))
      .catch(() => setError('Cannot reach the API. Check that it is running.'))
  }, [])

  const columns = [
    { label: 'Dress name', key: 'name' },
    { label: 'Barcode', key: 'barcode' },
    { label: 'HSN code', key: 'hsnCode' },
    { label: 'Selling price', align: 'right', render: (p) => money(p.price) },
    {
      label: 'Stock left', align: 'right',
      render: (p) => <b className={p.stock === 0 ? 'danger' : ''}>{p.stock === 0 ? 'Out of stock' : p.stock}</b>,
    },
  ]

  return (
    <>
      <header><h1>Low stock items ({LOW_STOCK_LIMIT} or fewer)</h1></header>
      {error && <p className="error">{error}</p>}
      <DataGrid
        columns={columns}
        rows={rows}
        rowKey={(p) => p.id}
        searchText={(p) => `${p.name} ${p.barcode} ${p.hsnCode}`}
        empty="No low stock items."
      />
    </>
  )
}