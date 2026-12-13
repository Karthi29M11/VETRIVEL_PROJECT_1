import { useEffect, useState } from 'react'
import './Products.css'
import './Lists.css'
import { API_URL } from './config'
import DataGrid from './DataGrid'
import { Action, Actions } from './ActionIcon'
import { intInput } from './inputRules'

const money = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2 })
const today = () => new Date().toLocaleDateString('en-CA')
const day = (d) => new Date(d).toLocaleDateString('en-IN')
const newPurchase = () => ({ date: today(), billNo: '', description: '', amount: '', stock: [] })
const newPayment = () => ({ date: today(), amount: '', mode: 'Cash', note: '' })

export default function SupplierDetail({ id, onBack }) {
  const [data, setData] = useState(null)
  const [purchase, setPurchase] = useState(newPurchase())
  const [payment, setPayment] = useState(newPayment())
  const [error, setError] = useState('')
  const [products, setProducts] = useState([])
  const [line, setLine] = useState({ productId: '', quantity: '' })

  async function load() {
    try {
      const res = await fetch(`${API_URL}/suppliers/${id}`)
      setData(await res.json())
    } catch {
      setError('Cannot reach the API.')
    }
  }

  useEffect(() => { load() }, [id])
  useEffect(() => {
    fetch(`${API_URL}/products`).then((r) => r.json()).then(setProducts).catch(() => {})
  }, [])

  function addLine() {
    if (!line.productId || !(Number(line.quantity) > 0)) return
    setPurchase({ ...purchase, stock: [...purchase.stock, { productId: Number(line.productId), quantity: Number(line.quantity) }] })
    setLine({ productId: '', quantity: '' })
  }
  const productName = (pid) => products.find((p) => p.id === pid)?.name ?? pid

  async function send(url, options, after) {
    const res = await fetch(url, options)
    if (!res.ok) return setError(await res.text())
    setError('')
    after?.()
    load()
  }

  const post = (path, body, after) => send(`${API_URL}/suppliers/${id}/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, amount: Number(body.amount) }),
  }, after)

  const remove = (kind, row) => window.confirm('Delete this entry?') &&
    send(`${API_URL}/suppliers/${kind}/${row.id}`, { method: 'DELETE' })

  if (!data) return <p>{error || 'Loading...'}</p>

  const purchased = data.purchases.reduce((s, x) => s + x.amount, 0)
  const paid = data.payments.reduce((s, x) => s + x.amount, 0)
  const cards = [['Total purchased', money(purchased)], ['Total paid', money(paid)], ['Balance to pay', money(purchased - paid)]]
  const set = (state, setState, key) => (e) => setState({ ...state, [key]: e.target.value })

  const purchaseColumns = [
    { label: 'Date', render: (p) => day(p.date) },
    { label: 'Bill no.', key: 'billNo' },
    {
      label: 'Description',
      render: (p) => (
        <>
          {p.description}
          {p.items?.length > 0 && <div className="muted">Stock added: {p.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}</div>}
        </>
      ),
    },
    { label: 'Amount', align: 'right', render: (p) => money(p.amount) },
    { label: 'Action', render: (p) => <Actions><Action type="delete" onClick={() => remove('purchases', p)} /></Actions> },
  ]
  const paymentColumns = [
    { label: 'Date', render: (p) => day(p.date) },
    { label: 'Mode', key: 'mode' },
    { label: 'Note', key: 'note' },
    { label: 'Amount', align: 'right', render: (p) => money(p.amount) },
    { label: 'Action', render: (p) => <Actions><Action type="delete" onClick={() => remove('payments', p)} /></Actions> },
  ]

  return (
    <>
      <header>
        <h1>{data.name}</h1>
        <button onClick={onBack}>Back to suppliers</button>
      </header>
      <div>{data.phone} {data.city && `· ${data.city}`}</div>
      {error && <p className="error">{error}</p>}

      <div className="cards">
        {cards.map(([label, value]) => (
          <div className="card" key={label}><div>{label}</div><strong>{value}</strong></div>
        ))}
      </div>

      <h2>Add purchase</h2>
      <form className="product-form" onSubmit={(e) => { e.preventDefault(); post('purchases', purchase, () => setPurchase(newPurchase())) }}>
        <label>Date<input type="date" required value={purchase.date} onChange={set(purchase, setPurchase, 'date')} /></label>
        <label>Bill no.<input value={purchase.billNo} onChange={set(purchase, setPurchase, 'billNo')} /></label>
        <label>What we bought<input value={purchase.description} onChange={set(purchase, setPurchase, 'description')} /></label>
        <label>Amount (₹)<input type="number" min="0.01" step="0.01" required value={purchase.amount} onChange={set(purchase, setPurchase, 'amount')} /></label>
        <div style={{ gridColumn: '1 / -1' }}>
          <b>Add to stock (optional)</b>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '8px 0' }}>
            <select value={line.productId} onChange={set(line, setLine, 'productId')}>
              <option value="">Choose dress</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.barcode})</option>)}
            </select>
            <input placeholder="Qty" style={{ width: 90 }} {...intInput(line.quantity, (v) => setLine({ ...line, quantity: v }), 6)} />
            <button type="button" onClick={addLine}>Add line</button>
          </div>
          {purchase.stock.map((l, n) => (
            <div key={n}>{productName(l.productId)} × {l.quantity}{' '}
              <Action type="delete" label="Remove" onClick={() => setPurchase({ ...purchase, stock: purchase.stock.filter((_, k) => k !== n) })} /></div>
          ))}
        </div>
        <button className="primary">Add purchase</button>
      </form>
      <DataGrid columns={purchaseColumns} rows={data.purchases} rowKey={(p) => p.id} maxHeight={320}
        searchText={(p) => `${p.billNo} ${p.description} ${p.items?.map((i) => i.name).join(' ')}`} empty="No purchases yet." />

      <h2>Payments given</h2>
      <form className="product-form" onSubmit={(e) => { e.preventDefault(); post('payments', payment, () => setPayment(newPayment())) }}>
        <label>Date<input type="date" required value={payment.date} onChange={set(payment, setPayment, 'date')} /></label>
        <label>Amount (₹)<input type="number" min="0.01" step="0.01" required value={payment.amount} onChange={set(payment, setPayment, 'amount')} /></label>
        <label>Mode
          <select value={payment.mode} onChange={set(payment, setPayment, 'mode')}>
            {['Cash', 'UPI', 'Bank transfer', 'Cheque'].map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
        <label>Note<input value={payment.note} onChange={set(payment, setPayment, 'note')} /></label>
        <button className="primary">Add payment</button>
      </form>
      <DataGrid columns={paymentColumns} rows={data.payments} rowKey={(p) => p.id} maxHeight={320}
        searchText={(p) => `${p.mode} ${p.note}`} empty="No payments yet." />
    </>
  )
}