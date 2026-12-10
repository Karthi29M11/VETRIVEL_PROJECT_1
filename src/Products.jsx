import { useEffect, useState } from 'react'
import './Products.css'
import { API_URL } from './Config'

// Change 7000 to the port your API shows when you press F5
const API = `${API_URL}/products`

const empty = { barcode: '', name: '', hsnCode: '', gstPercent: '', price: '', stock: '' }
const fields = [
  ['barcode', 'Barcode', 'text'], ['name', 'Dress name', 'text'], ['hsnCode', 'HSN code', 'text'],
  ['gstPercent', 'GST %', 'number'], ['price', 'Price (₹)', 'number'], ['stock', 'Stock', 'number'],
]

export default function Products() {
  const [list, setList] = useState([])
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')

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
    const body = { ...form, gstPercent: Number(form.gstPercent), price: Number(form.price), stock: Number(form.stock) }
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

  return (
    <>
      <header><h1>Products</h1></header>
      {error && <p className="error">{error}</p>}

      <form className="product-form" onSubmit={save}>
        {fields.map(([key, label, type]) => (
          <label key={key}>
            {label}
            <input type={type} min="0" step={key === 'stock' ? '1' : '0.01'} required={key !== 'hsnCode'}
              value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
          </label>
        ))}
        <button className="primary">{form.id ? 'Save changes' : 'Add product'}</button>
        {form.id && <button type="button" onClick={() => setForm(empty)}>Cancel</button>}
      </form>

      <section>
        <table>
          <thead>
            <tr>{fields.map(([key, label]) => <th key={key}>{label}</th>)}<th>Actions</th></tr>
          </thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id}>
                {fields.map(([key]) => <td key={key}>{p[key]}</td>)}
                <td>
                  <button onClick={() => setForm(p)}>Edit</button>{' '}
                  <button onClick={() => remove(p)}>Delete</button>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="7" className="empty">No products yet.</td></tr>}
          </tbody>
        </table>
      </section>
    </>
  )
}
