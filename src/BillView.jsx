import { useState } from 'react'
import { createPortal } from 'react-dom'
import './BillView.css'
import { SHOP } from './config'

const money = (n) => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function BillView({ bill, onClose }) {
  const [layout, setLayout] = useState('receipt')
  const when = new Date(bill.date)
  const date = when.toLocaleDateString('en-IN')
  const subtotal = bill.subtotal ?? bill.total
  const discount = bill.discount ?? 0
  const rawGst = bill.items.reduce((s, i) => s + (i.quantity * i.unitPrice * i.gstPercent) / (100 + i.gstPercent), 0)
  const gst = subtotal > 0 ? (rawGst * bill.total) / subtotal : rawGst // GST shrinks with the discount
  const discountLabel = bill.discountPercent > 0 ? `Discount (${bill.discountPercent}%)` : 'Discount'
  const customer = bill.customer === 'Walk-in customer' ? '' : bill.customer

  return createPortal(
    <div className="overlay">
      <div className="toolbar">
        <button className={layout === 'receipt' ? 'on' : ''} onClick={() => setLayout('receipt')}>Receipt (80 mm)</button>
        <button className={layout === 'a4' ? 'on' : ''} onClick={() => setLayout('a4')}>A4 invoice</button>
        <button className="primary" onClick={() => window.print()}>Print / Save as PDF</button>
        <button onClick={onClose}>Close</button>
        <span>In the print window, choose your printer or “Save as PDF”.</span>
      </div>

      {layout === 'receipt' ? (
        <div className="paper receipt">
          <div className="center">
            <div className="shop">{SHOP.name.toUpperCase()}</div>
            <div>{SHOP.address}</div><div>GSTIN: {SHOP.gstin}</div><div>Ph: {SHOP.phone}</div>
          </div>
          <hr />
          <div>Bill #{bill.id} &nbsp; {date}</div>
          {customer && <div>Customer: {customer}{bill.customerCode ? ` (${bill.customerCode})` : ''}</div>}
          {bill.phone && <div>Phone: {bill.phone}</div>}
          <hr />
          {bill.items.map((i, n) => (
            <div key={n} className="line">
              <div>{i.name}</div>
              <div className="row"><span>{i.quantity} x {money(i.unitPrice)}</span><span>{money(i.quantity * i.unitPrice)}</span></div>
            </div>
          ))}
          <hr />
          {discount > 0 && (
            <>
              <div className="row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
              <div className="row"><span>{discountLabel}</span><span>- {money(discount)}</span></div>
            </>
          )}
          <div className="row big"><span>TOTAL</span><span>{money(bill.total)}</span></div>
          <div className="row"><span>GST included</span><span>{money(gst)}</span></div>
          <div className="row"><span>CGST / SGST</span><span>{money(gst / 2)} each</span></div>
          <hr />
          <div className="center">Thank you! Please visit again.<br />Exchange within 7 days with bill.</div>
        </div>
      ) : (
        <div className="paper a4">
          <div className="a4-head">
            <div><div className="a4-shop">{SHOP.name}</div><div>{SHOP.address}</div><div>GSTIN: {SHOP.gstin} | Ph: {SHOP.phone}</div></div>
            <div className="a4-title">TAX INVOICE</div>
          </div>
          <div className="a4-meta">
            <div><div className="muted">Billed to</div><b>{customer || 'Walk-in customer'}</b>{bill.customerCode && <span> ({bill.customerCode})</span>}<div>{bill.phone}</div><div>{bill.address}</div></div>
            <div className="right"><div><span className="muted">Invoice no.</span> <b>#{bill.id}</b></div><div><span className="muted">Date</span> <b>{date}</b></div></div>
          </div>
          <table className="a4-table">
            <thead><tr><th>#</th><th>Item</th><th>HSN</th><th>GST %</th><th className="right">Qty</th><th className="right">Rate</th><th className="right">Amount</th></tr></thead>
            <tbody>
              {bill.items.map((i, n) => (
                <tr key={n}><td>{n + 1}</td><td>{i.name}</td><td>{i.hsn || '—'}</td><td>{i.gstPercent}</td>
                  <td className="right">{i.quantity}</td><td className="right">{money(i.unitPrice)}</td><td className="right">{money(i.quantity * i.unitPrice)}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="a4-totals">
            {discount > 0 && (
              <>
                <div className="row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                <div className="row"><span>{discountLabel}</span><span>- {money(discount)}</span></div>
              </>
            )}
            <div className="row"><span>Taxable value</span><span>{money(bill.total - gst)}</span></div>
            <div className="row"><span>CGST</span><span>{money(gst / 2)}</span></div>
            <div className="row"><span>SGST</span><span>{money(gst / 2)}</span></div>
            <div className="row a4-grand"><span>Total</span><span>{money(bill.total)}</span></div>
          </div>
          <div className="a4-foot">Goods can be exchanged within 7 days with this bill. Thank you for shopping at {SHOP.name}.</div>
        </div>
      )}
    </div>,
    document.body,
  )
}