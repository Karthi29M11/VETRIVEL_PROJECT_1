import { useEffect, useState } from 'react'
import './Products.css'
import './Lists.css'
import { API_URL } from './config'
import DataGrid from './DataGrid'
import { Action, Actions } from './ActionIcon'
import { nameInput, phoneInput } from './inputRules'
import SupplierDetail from './SupplierDetail'

const money = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2 })
const empty = { name: '', phone: '', city: '' }

export default function Suppliers() {
  const [list, setList] = useState([])
  const [form, setForm] = useState(empty)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')

  async function load() {
    try {
      const res = await fetch(`${API_URL}/suppliers`)
      if (!res.ok) throw new Error()
      setList(await res.json())
      setError('')
    } catch {
      setError('Cannot reach the API. Check that it is running.')
    }
  }

  useEffect(() => { load() }, [])

  async function add(e) {
    e.preventDefault()
    const res = await fetch(`${API_URL}/suppliers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (!res.ok) return setError(await res.text())
    setForm(empty)
    load()
  }

  if (selected) return <SupplierDetail id={selected} onBack={() => { setSelected(null); load() }} />

  const purchased = list.reduce((s, x) => s + x.purchased, 0)
  const paid = list.reduce((s, x) => s + x.paid, 0)
  const cards = [['Total purchased', money(purchased)], ['Total paid', money(paid)], ['Balance to pay', money(purchased - paid)]]

  const columns = [
    { label: 'Supplier', key: 'name' },
    { label: 'Phone', key: 'phone' },
    { label: 'City', key: 'city' },
    { label: 'Purchased', align: 'right', render: (s) => money(s.purchased) },
    { label: 'Paid', align: 'right', render: (s) => money(s.paid) },
    { label: 'Balance to pay', align: 'right', render: (s) => <b className={s.purchased - s.paid > 0 ? 'balance' : ''}>{money(s.purchased - s.paid)}</b> },
    { label: 'Action', render: (s) => <Actions><Action type="view" onClick={() => setSelected(s.id)} /></Actions> },
  ]

  return (
    <>
      <header><h1>Suppliers</h1></header>
      {error && <p className="error">{error}</p>}

      <div className="cards">
        {cards.map(([label, value]) => (
          <div className="card" key={label}><div>{label}</div><strong>{value}</strong></div>
        ))}
      </div>

      <form className="product-form" onSubmit={add}>
        <label>Supplier name (letters only)<input required {...nameInput(form.name, (v) => setForm({ ...form, name: v }))} /></label>
        <label>Phone (10 digits)<input {...phoneInput(form.phone, (v) => setForm({ ...form, phone: v }))} /></label>
        <label>City (letters only)<input {...nameInput(form.city, (v) => setForm({ ...form, city: v }))} /></label>
        <button className="primary">Add supplier</button>
      </form>

      <DataGrid columns={columns} rows={list} rowKey={(s) => s.id}
        searchText={(s) => `${s.name} ${s.phone} ${s.city}`} empty="No suppliers yet." />
    </>
  )
}