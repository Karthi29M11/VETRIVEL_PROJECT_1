import { useState } from 'react'
import './App.css'
import Home from './Home'
import NewBill from './NewBill'
import Bills from './Bills'
import Products from './Products'
import LowStock from './LowStock'
import Customers from './Customers'
import Suppliers from './Suppliers'
import Reports from './Reports'
import Logo from './Logo'
import './Theme.css'
import './Layout.css'

const pages = {
  'New bill': NewBill,
  Bills,
  Products,
  'Low stock': LowStock,
  Customers,
  Suppliers,
  Reports,
}
const menu = ['Home', ...Object.keys(pages)]

export default function App() {
  const [page, setPage] = useState('Home')
  const Page = pages[page]

  return (
    <div className="layout">
      <nav className="sidebar">
        <Logo />
        {menu.map((item) => (
          <button key={item} className={item === page ? 'active' : ''} onClick={() => setPage(item)}>{item}</button>
        ))}
      </nav>
      <main key={page}>{page === 'Home' ? <Home go={setPage} /> : <Page />}</main>
    </div>
  )
}