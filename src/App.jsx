import { useState } from 'react'
import './App.css'
import Products from './Products'

const menu = ['Home', 'New bill', 'Products', 'Customers', 'Reports']
const summary = [['Today’s sales', '₹ —'], ['Bills today', '—'], ['Low stock items', '—']]

function Home() {
  return (
    <>
      <header>
        <h1>Billing home</h1>
        <button className="primary">Create new bill</button>
      </header>
      <div className="cards">
        {summary.map(([label, value]) => (
          <div className="card" key={label}><div>{label}</div><strong>{value}</strong></div>
        ))}
      </div>
      <section>
        <h2>Recent bills</h2>
        <table>
          <thead><tr><th>Bill no.</th><th>Customer</th><th>Items</th><th>Amount</th></tr></thead>
          <tbody><tr><td colSpan="4" className="empty">No bills yet.</td></tr></tbody>
        </table>
      </section>
    </>
  )
}

export default function App() {
  const [page, setPage] = useState('Home')

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="brand">Vetrivel Silks</div>
        {menu.map((item) => (
          <button key={item} className={item === page ? 'active' : ''} onClick={() => setPage(item)}>{item}</button>
        ))}
      </nav>
      <main>
        {page === 'Home' && <Home />}
        {page === 'Products' && <Products />}
        {page !== 'Home' && page !== 'Products' && <h1>{page}: coming soon</h1>}
      </main>
    </div>
  )
}
