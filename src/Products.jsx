import { useEffect, useState } from 'react'
import './Products.css'
import TagSheet from './TagSheet'
import DataGrid from './DataGrid'
import { Action, Actions } from './ActionIcon'
import { intInput } from './inputRules'
import { API_URL } from './config'

const API = `${API_URL}/products`
const money = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2 })

const empty = { barcode: '', name: '', hsnCode: '', gstPercent: '', purchasePrice: '', price: '', stock: '' }
const fields = [
  ['barcode', 'Barcode', 'text'], ['name', 'Dress name', 'text'], ['hsnCode', 'HSN code', 'text'],
  ['gstPercent', 'GST %', 'number'], ['purchasePrice', 'Purchase price (₹)', 'number'],
  ['price', 'Selling price (₹)', 'number'], ['stock', 'Stock', 'number'],
]

export default function Products() {
  const [list, setList] = useState([])
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [tagFor, setTagFor] = useState(null)

  async function load() {
    try {
      const res = await fetch(API)
      if (!res.ok) throw new Error()
      setList(await res.json())
      setError('')
    } catch {
      setError('Cannot reach the API. Check that it is running and the port is correct.')
    }
  }

  useEffect(() => { load() }, [])

  async function send(url, options) {
    try {
      const res = await fetch(url, options)
      if (!res.ok) {
        setError(await res.text())
        return false
      }
      await load()
      return true
    } catch {
      setError('Cannot reach the API.')
      return false
    }
  }

  async function save(e) {
    e.preventDefault()
    const body = {
      ...form,
      gstPercent: Number(form.gstPercent), purchasePrice: Number(form.purchasePrice),
      price: Number(form.price), stock: Number(form.stock),
    }
    const ok = await send(form.id ? `${API}/${form.id}` : API, {
      method: form.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (ok) setForm(empty)
  }

  function remove(p) {
    if (window.confirm(`Delete ${p.name}?`)) send(`${API}/${p.id}`, { method: 'DELETE' })
  }

  function edit(p) {
    setForm(p)
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const columns = [
    { label: 'Barcode', key: 'barcode' },
    { label: 'Dress name', key: 'name' },
    { label: 'HSN code', key: 'hsnCode' },
    { label: 'GST %', key: 'gstPercent', align: 'right' },
    { label: 'Purchase price', align: 'right', render: (p) => money(p.purchasePrice) },
    { label: 'Selling price', align: 'right', render: (p) => money(p.price) },
    { label: 'Stock', align: 'right', render: (p) => <b className={p.stock <= 5 ? 'danger' : ''}>{p.stock}</b> },
    {
      label: 'Actions',
      render: (p) => (
        <Actions>
          <Action type="edit" onClick={() => edit(p)} />
          <Action type="tags" label="Tags" onClick={() => setTagFor(p)} />
          <Action type="delete" onClick={() => remove(p)} />
        </Actions>
      ),
    },
  ]

  return (
    <>
      <header><h1>Products</h1></header>
      {error && <p className="error">{error}</p>}

      <form className="product-form" onSubmit={save}>
        {fields.map(([key, label, type]) => (
          <label key={key}>
            {label}
            <input required={key !== 'hsnCode'}
              {...(key === 'stock'
                ? intInput(form.stock, (v) => setForm({ ...form, stock: v }))
                : { type, min: '0', step: '0.01', value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) })} />
          </label>
        ))}
        <button className="primary">{form.id ? 'Save changes' : 'Add product'}</button>
        {form.id && <button type="button" onClick={() => setForm(empty)}>Cancel</button>}
      </form>

      <DataGrid columns={columns} rows={list} rowKey={(p) => p.id}
        searchText={(p) => `${p.barcode} ${p.name} ${p.hsnCode}`} empty="No products yet." />

      {tagFor && <TagSheet product={tagFor} onClose={() => setTagFor(null)} />}
    </>
  )
}