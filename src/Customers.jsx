import { useEffect, useState } from 'react'
import './Products.css'
import { API_URL } from './config'
import DataGrid from './DataGrid'
import { Action, Actions } from './ActionIcon'
import { nameInput, phoneInput } from './inputRules'

const money = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2 })
const empty = { name: '', phone: '', address: '' }

export default function Customers() {
  const [list, setList] = useState([])
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')

  async function load() {
    try {
      const res = await fetch(`${API_URL}/customers`)
      if (!res.ok) throw new Error()
      setList(await res.json())
    } catch {
      setError('Cannot reach the API. Check that it is running.')
    }
  }

  useEffect(() => { load() }, [])

  async function save(e) {
    e.preventDefault()
    const res = await fetch(editing ? `${API_URL}/customers/${editing.id}` : `${API_URL}/customers`, {
      method: editing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (!res.ok) return setError(await res.text())
    setError('')
    setForm(empty)
    setEditing(null)
    load()
  }

  function edit(c) {
    setEditing(c)
    setForm({ name: c.name, phone: c.phone, address: c.address })
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const columns = [
    { label: 'Customer ID', key: 'code' },
    { label: 'Name', key: 'name' },
    { label: 'Phone', key: 'phone' },
    { label: 'Address', key: 'address' },
    { label: 'Bills', key: 'bills', align: 'right' },
    { label: 'Total spent', align: 'right', render: (c) => money(c.spent) },
    { label: 'Last visit', render: (c) => (c.last ? new Date(c.last).toLocaleDateString('en-IN') : '—') },
    { label: 'Action', render: (c) => <Actions><Action type="edit" onClick={() => edit(c)} /></Actions> },
  ]

  return (
    <>
      <header><h1>Customers</h1></header>
      {error && <p className="error">{error}</p>}

      <form className="product-form" onSubmit={save}>
        <label>Name (letters only)<input required {...nameInput(form.name, (v) => setForm({ ...form, name: v }))} /></label>
        <label>Phone (10 digits)<input {...phoneInput(form.phone, (v) => setForm({ ...form, phone: v }))} /></label>
        <label>Address<input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
        <button className="primary">{editing ? `Save ${editing.code}` : 'Add customer'}</button>
        {editing && <button type="button" onClick={() => { setEditing(null); setForm(empty) }}>Cancel</button>}
      </form>

      <DataGrid columns={columns} rows={list} rowKey={(c) => c.id}
        searchText={(c) => `${c.code} ${c.name} ${c.phone} ${c.address}`} empty="No customers yet." />
    </>
  )
}