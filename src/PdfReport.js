import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { SHOP } from './config'

const MAROON = [107, 18, 48]
const GOLD = [232, 182, 71]
// The standard PDF fonts have no ₹ sign, so the PDFs use "Rs."
const rs = (n) => 'Rs. ' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const day = (d) => new Date(d).toLocaleDateString('en-IN')

// Right-align the headings and totals of number columns so they sit over the amounts
const rightHeads = (columns) => ({
  didParseCell: (hook) => {
    if ((hook.section === 'head' || hook.section === 'foot') && columns.includes(hook.column.index)) hook.cell.styles.halign = 'right'
  },
})

const common = {
  theme: 'grid',
  margin: { left: 40, right: 40 },
  styles: { fontSize: 9, cellPadding: 5 },
  headStyles: { fillColor: MAROON, textColor: 255 },
  footStyles: { fillColor: [245, 238, 225], textColor: 30, fontStyle: 'bold' },
}

function start(title) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const width = doc.internal.pageSize.getWidth()
  doc.setFillColor(...MAROON)
  doc.rect(0, 0, width, 72, 'F')
  doc.setFillColor(...GOLD)
  doc.rect(0, 72, width, 4, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(22).setTextColor(...GOLD)
  doc.text(SHOP.name, 40, 36)
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(255, 255, 255)
  doc.text(`${SHOP.address}  |  GSTIN: ${SHOP.gstin}  |  Ph: ${SHOP.phone}`, 40, 56)
  doc.setTextColor(30, 30, 30).setFont('helvetica', 'bold').setFontSize(15)
  doc.text(title, 40, 108)
  return doc
}

function summary(doc, rows) {
  autoTable(doc, {
    ...common,
    startY: 122,
    head: [['Summary', 'Amount']],
    body: rows,
    columnStyles: { 1: { halign: 'right' } },
    ...rightHeads([1]),
  })
  return doc.lastAutoTable.finalY + 28
}

function heading(doc, text, y) {
  const height = doc.internal.pageSize.getHeight()
  if (y > height - 120) { doc.addPage(); y = 50 }
  doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(30, 30, 30)
  doc.text(text, 40, y)
  return y + 8
}

function finish(doc) {
  const width = doc.internal.pageSize.getWidth()
  const height = doc.internal.pageSize.getHeight()
  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(110)
    doc.text(`Generated on ${new Date().toLocaleString('en-IN')}`, 40, height - 20)
    doc.text(`Page ${i} of ${pages}`, width - 40, height - 20, { align: 'right' })
  }
  return doc
}

export function buildSalesPdf(data) {
  const t = data.totals
  const doc = start(`Sales Report - ${data.month}`)
  let y = summary(doc, [
    ['Number of bills', String(data.sales.length)],
    ['Total sales (after discount, including GST)', rs(t.salesTotal)],
    ['Discount given to customers', rs(t.discountTotal)],
    ['GST included in sales', rs(t.gstTotal)],
    ['Sales excluding GST', rs(t.salesExGst)],
  ])

  y = heading(doc, `Bills (${data.sales.length})`, y)
  autoTable(doc, {
    ...common,
    startY: y,
    head: [['Date', 'Bill no.', 'Customer', 'Amount', 'Discount', 'GST incl.', 'Total']],
    body: data.sales.map((s) => [day(s.date), `#${s.id}`, s.customer, rs(s.subtotal), rs(s.discount), rs(s.gst), rs(s.total)]),
    foot: [['', '', 'Total', '', rs(t.discountTotal), rs(t.gstTotal), rs(t.salesTotal)]],
    showFoot: 'lastPage',
    columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } },
    ...rightHeads([3, 4, 5, 6]),
  })
  if (data.sales.length === 0) doc.text('No sales in this month.', 40, doc.lastAutoTable.finalY + 16)
  return finish(doc)
}

export function buildPurchasePdf(data) {
  const t = data.totals
  const doc = start(`Purchase Report - ${data.month}`)
  let y = summary(doc, [
    ['Number of purchase entries', String(data.purchases.length)],
    ['Total purchases from suppliers', rs(t.purchaseTotal)],
    ['Payments made to suppliers this month', rs(t.paidToSuppliers)],
    ['Closing stock value (at purchase price)', rs(t.stockValue)],
  ])

  // Totals for each supplier
  const bySupplier = {}
  data.purchases.forEach((p) => {
    bySupplier[p.supplier] ??= { count: 0, amount: 0 }
    bySupplier[p.supplier].count += 1
    bySupplier[p.supplier].amount += p.amount
  })
  y = heading(doc, 'By supplier', y)
  autoTable(doc, {
    ...common,
    startY: y,
    head: [['Supplier', 'Entries', 'Amount']],
    body: Object.entries(bySupplier).map(([name, v]) => [name, String(v.count), rs(v.amount)]),
    foot: [['Total', String(data.purchases.length), rs(t.purchaseTotal)]],
    showFoot: 'lastPage',
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
    ...rightHeads([1, 2]),
  })

  y = heading(doc, `All purchases (${data.purchases.length})`, doc.lastAutoTable.finalY + 28)
  autoTable(doc, {
    ...common,
    startY: y,
    head: [['Date', 'Supplier', 'Bill no.', 'Description', 'Amount']],
    body: data.purchases.map((p) => [day(p.date), p.supplier, p.billNo, p.description, rs(p.amount)]),
    foot: [['', '', '', 'Total', rs(t.purchaseTotal)]],
    showFoot: 'lastPage',
    columnStyles: { 4: { halign: 'right' } },
    ...rightHeads([4]),
  })
  if (data.purchases.length === 0) doc.text('No purchases in this month.', 40, doc.lastAutoTable.finalY + 16)
  return finish(doc)
}