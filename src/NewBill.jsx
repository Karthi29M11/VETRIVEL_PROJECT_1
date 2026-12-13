import { useEffect, useRef, useState } from 'react'
import './NewBill.css'
import { API_URL } from './config'
import BillView from './BillView'
import { Action, Actions } from './ActionIcon'
import { nameInput, phoneInput } from './inputRules'

const money = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2 })
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100
const label = (c) => `${c.name} · ${c.phone || 'no phone'} · ${c.code}`
const emptyCustomer = { name: '', phone: '', address: '' }

export default function NewBill() {
  const [products, setProducts] = useState([])
  const [customers, setCustomers] = useState([])
  const [cart, setCart] = useState([])
  const [code, setCode] = useState('')
  const [customer, setCustomer] = useState(null)
  const [customerText, setCustomerText] = useState('')
  const [adding, setAdding] = useState(false)
  const [newCustomer, setNewCustomer] = useState(emptyCustomer)
  const [discPct, setDiscPct] = useState('')
  const [discAmt, setDiscAmt] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [shown, setShown] = useState(null)
  const scan = useRef(null)

  async function loadProducts() {
    try {
      setProducts(await (await fetch(`${API_URL}/products`)).json())
    } catch {
      setError('Cannot reach the API.')
    }
  }
  async function loadCustomers() {
    try {
      setCustomers(await (await fetch(`${API_URL}/customers`)).json())
    } catch {
      setError('Cannot reach the API.')
    }
  }

  useEffect(() => { loadProducts(); loadCustomers() }, [])

  function add(e) {
    e.preventDefault()
    setMessage('')
    const text = code.trim().toLowerCase()
    setCode('')
    if (!text) return
    const p = products.find((x) => x.barcode.toLowerCase() === text)
    if (!p) return setError(`No product with barcode ${text}`)
    const inCart = cart.find((x) => x.id === p.id)
    if ((inCart?.qty ?? 0) >= p.stock) return setError(`Only ${p.stock} of ${p.name} in stock.`)
    setError('')
    setCart(inCart ? cart.map((x) => (x.id === p.id ? { ...x, qty: x.qty + 1 } : x)) : [...cart, { ...p, qty: 1 }])
  }

  function change(id, delta) {
    setCart(cart
      .map((x) => (x.id === id ? { ...x, qty: Math.min(x.qty + delta, x.stock) } : x))
      .filter((x) => x.qty > 0))
  }

  function pickCustomer(text) {
    setCustomerText(text)
    setCustomer(customers.find((c) => label(c) === text) ?? null)
  }

  function clearCustomer() {
    setCustomer(null)
    setCustomerText('')
  }

  async function saveCustomer(e) {
    e.preventDefault()
    const res = await fetch(`${API_URL}/customers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCustomer),
    })
    if (!res.ok) return setError(await res.text())
    const saved = await res.json()
    await loadCustomers()
    setCustomer(saved)
    setCustomerText(label(saved))
    setNewCustomer(emptyCustomer)
    setAdding(false)
    setError('')
  }

  // Discount: either a percentage or a rupee amount
  const subtotal = round2(cart.reduce((sum, x) => sum + x.price * x.qty, 0))
  const discount = discPct !== ''
    ? round2((subtotal * Math.min(Math.max(Number(discPct) || 0, 0), 100)) / 100)
    : Math.min(Math.max(Number(discAmt) || 0, 0), subtotal)
  const total = round2(subtotal - discount)

  async function save() {
    try {
      const res = await fetch(`${API_URL}/bills`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((x) => ({ productId: x.id, quantity: x.qty })),
          customerId: customer?.id ?? null,
          discountPercent: discPct === '' ? null : Number(discPct),
          discountAmount: discAmt === '' ? null : Number(discAmt),
        }),
      })
      if (!res.ok) return setError(await res.text())
      const bill = await res.json()
      setMessage(`Bill #${bill.id} saved. Total ${money(bill.total)}. Stock updated.`)
      setShown(await (await fetch(`${API_URL}/bills/${bill.id}`)).json())
      setError('')
      setCart([])
      clearCustomer()
      setDiscPct('')
      setDiscAmt('')
      loadProducts()
      scan.current?.focus()
    } catch {
      setError('Cannot reach the API.')
    }
  }

  return (
    <>
      <header><h1>New bill</h1></header>
      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      <form className="scan-box" onSubmit={add}>
        <input ref={scan} autoFocus value={code} onChange={(e) => setCode(e.target.value)}
          placeholder="Scan barcode or type it, then press Enter" />
        <button className="primary">Add</button>
      </form>

      <section>
        <table>
          <thead><tr><th>Item</th><th>Price</th><th>Qty</th><th>Amount</th><th></th></tr></thead>
          <tbody>
            {cart.map((x) => (
              <tr key={x.id}>
                <td>{x.name}</td>
                <td>{money(x.price)}</td>
                <td>
                  <button onClick={() => change(x.id, -1)}>−</button>
                  <span className="qty">{x.qty}</span>
                  <button onClick={() => change(x.id, 1)}>+</button>
                </td>
                <td>{money(x.price * x.qty)}</td>
                <td><Actions><Action type="delete" label="Remove" onClick={() => change(x.id, -x.qty)} /></Actions></td>
              </tr>
            ))}
            {cart.length === 0 && <tr><td colSpan="5" className="empty">Scan a dress to start the bill.</td></tr>}
          </tbody>
        </table>
      </section>

      <div className="bill-panel">
        <b>Customer (optional)</b>
        <div className="panel-row">
          <input list="customer-list" className="wide" placeholder="Search saved customer by name, phone or ID"
            value={customerText} onChange={(e) => pickCustomer(e.target.value)} />
          <datalist id="customer-list">
            {customers.map((c) => <option key={c.id} value={label(c)} />)}
          </datalist>
          <button type="button" onClick={() => setAdding(!adding)}>{adding ? 'Cancel' : 'New customer'}</button>
          {customerText && <button type="button" onClick={clearCustomer}>Clear</button>}
        </div>
        {customer && (
          <div className="picked">
            <b>{customer.name}</b> ({customer.code}) · {customer.phone || 'no phone'}
            {customer.address && <> · {customer.address}</>}
          </div>
        )}
        {adding && (
          <form className="panel-row" onSubmit={saveCustomer}>
            <input required placeholder="Name (letters only)" {...nameInput(newCustomer.name, (v) => setNewCustomer({ ...newCustomer, name: v }))} />
            <input placeholder="Phone (10 digits)" {...phoneInput(newCustomer.phone, (v) => setNewCustomer({ ...newCustomer, phone: v }))} />
            <input className="wide" placeholder="Address" value={newCustomer.address} onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })} />
            <button className="primary">Save customer</button>
          </form>
        )}
      </div>

      <div className="bill-panel">
        <b>Discount (use either % or ₹ amount)</b>
        <div className="panel-row">
          <label>Discount %
            <input type="number" min="0" max="100" step="0.01" value={discPct} disabled={discAmt !== ''}
              onChange={(e) => setDiscPct(e.target.value)} />
          </label>
          <label>Discount ₹
            <input type="number" min="0" step="0.01" value={discAmt} disabled={discPct !== ''}
              onChange={(e) => setDiscAmt(e.target.value)} />
          </label>
          {(discPct !== '' || discAmt !== '') && (
            <button type="button" onClick={() => { setDiscPct(''); setDiscAmt('') }}>Clear discount</button>
          )}
        </div>
      </div>

      <div className="bill-footer">
        <div className="sums">
          <div>Subtotal <b>{money(subtotal)}</b></div>
          <div>Discount <b>- {money(discount)}</b></div>
        </div>
        <div className="total">Total <strong>{money(total)}</strong></div>
        <button className="primary" disabled={cart.length === 0} onClick={save}>Save bill</button>
      </div>

      {shown && <BillView bill={shown} onClose={() => setShown(null)} />}
    </>
  )
}