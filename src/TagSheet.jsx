import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import JsBarcode from 'jsbarcode'
import './BillView.css'
import './Tags.css'
import * as config from './config'

const TAG = config.TAG ?? { widthMm: 50, heightMm: 30 }
const SHOP = config.SHOP

function Barcode({ value }) {
  const ref = useRef(null)
  useEffect(() => {
    try {
      JsBarcode(ref.current, value, { format: 'CODE128', displayValue: false, height: 40, margin: 0, width: 2 })
    } catch { /* ignore barcodes that cannot be drawn */ }
  }, [value])
  return <svg ref={ref} className="barcode" />
}

export default function TagSheet({ product, onClose }) {
  const [copies, setCopies] = useState(Math.max(1, product.stock))
  const count = Math.min(Math.max(1, Number(copies) || 1), 500)

  return createPortal(
    <div className="overlay">
      <style>{`@page { size: ${TAG.widthMm}mm ${TAG.heightMm}mm; margin: 0; }`}</style>
      <div className="toolbar">
        <label>Number of tags <input type="number" min="1" max="500" value={copies} onChange={(e) => setCopies(e.target.value)} style={{ width: 80 }} /></label>
        <button className="primary" onClick={() => window.print()}>Print tags</button>
        <button onClick={onClose}>Close</button>
        <span>Choose your label printer in the print window.</span>
      </div>
      <div className="tag-sheet">
        {Array.from({ length: count }, (_, n) => (
          <div className="tag" key={n} style={{ width: `${TAG.widthMm}mm`, height: `${TAG.heightMm}mm` }}>
            <div className="tag-shop">{SHOP.name}</div>
            <div className="tag-name">{product.name}</div>
            <Barcode value={product.barcode} />
            <div className="tag-row"><span>{product.barcode}</span><b>₹{product.price.toLocaleString('en-IN')}</b></div>
          </div>
        ))}
      </div>
    </div>,
    document.body,
  )
}
