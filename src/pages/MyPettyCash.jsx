import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import StatusBadge from '../components/common/StatusBadge'
import ImagePreviewModal, { isImageFile } from '../components/common/ImagePreviewModal'
import { getLocalDateString } from '../utils/date'

export default function MyPettyCash() {
  const [data, setData] = useState({ balance: 0, expenses: [], deposits: [] })
  const [itemName, setItemName] = useState('')
  const [amount, setAmount] = useState('')
  const [purchaseDate, setPurchaseDate] = useState(() => getLocalDateString())
  const [bill, setBill] = useState(null)
  const [previewImg, setPreviewImg] = useState(null)

  const load = async () => {
    const res = await api.get('/petty-cash/my')
    setData(res.data)
  }

  useEffect(() => { load() }, [])
  useAutoRefresh(['petty_cash'], load)

  const submit = async (e) => {
    e.preventDefault()
    try {
      const fd = new FormData()
      fd.append('item_name', itemName)
      fd.append('amount', amount)
      if (purchaseDate) fd.append('purchase_date', purchaseDate)
      if (bill) fd.append('bill', bill)
      await api.post('/petty-cash', fd)
      toast.success('Expense submitted')
      setItemName('')
      setAmount('')
      setBill(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit claim')
    }
  }

  const resolveBill = (p) => {
    if (!p) return ''
    const clean = p.replace(/^\/?uploads\//, '')
    return `/uploads/${clean}`
  }

  return (
    <div>
      <div className="card p-20 mb-24 bg-primary-50">
        <h6 className="mb-0">Current Petty Cash Balance: <strong className="text-primary-600">₹{Number(data.balance || 0).toFixed(2)}</strong></h6>
      </div>

      <div className="card mb-24">
        <div className="card-header"><h6 className="mb-0">Submit Expense Claim</h6></div>
        <div className="card-body">
          <form onSubmit={submit} className="row g-3">
            <div className="col-md-3"><input className="form-control" placeholder="Item Name" value={itemName} onChange={(e) => setItemName(e.target.value)} required /></div>
            <div className="col-md-2"><input type="number" step="0.01" min="0.01" className="form-control" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} required /></div>
            <div className="col-md-2"><input type="date" className="form-control" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} /></div>
            <div className="col-md-3"><input type="file" accept="image/*,.pdf,.doc,.docx" className="form-control" onChange={(e) => setBill(e.target.files[0])} /></div>
            <div className="col-md-2"><button type="submit" className="btn btn-primary-600 w-100">Submit</button></div>
          </form>
        </div>
      </div>

      <div className="card mb-24">
        <div className="card-header"><h6 className="mb-0">My Expenses</h6></div>
        <div className="card-body table-responsive">
          <table className="table bordered-table mb-0">
            <thead><tr><th>Date</th><th>Item</th><th>Amount</th><th>Bill</th><th>Status</th></tr></thead>
            <tbody>
              {data.expenses.map((e) => {
                const href = resolveBill(e.bill_path)
                return (
                  <tr key={e.id}>
                    <td>{e.purchase_date}</td>
                    <td>{e.item_name}</td>
                    <td>₹{Number(e.amount).toFixed(2)}</td>
                    <td>
                      {e.bill_path ? (
                        isImageFile(href) ? (
                          <button type="button" className="btn btn-xs btn-outline-primary" onClick={() => setPreviewImg(href)}>Preview</button>
                        ) : (
                          <a href={href} target="_blank" rel="noreferrer" className="btn btn-xs btn-outline-info">Open Doc</a>
                        )
                      ) : '-'}
                    </td>
                    <td><StatusBadge status={e.status} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {data.deposits && data.deposits.length > 0 && (
        <div className="card">
          <div className="card-header"><h6 className="mb-0">Cash Deposits Received</h6></div>
          <div className="card-body table-responsive">
            <table className="table bordered-table mb-0">
              <thead><tr><th>Date</th><th>Amount</th><th>Notes</th></tr></thead>
              <tbody>
                {data.deposits.map((d) => (
                  <tr key={d.id}>
                    <td>{d.created_at ? new Date(d.created_at).toLocaleDateString() : '-'}</td>
                    <td className="fw-semibold text-success-main">+₹{Number(d.amount).toFixed(2)}</td>
                    <td>{d.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ImagePreviewModal
        imageUrl={previewImg}
        title="Expense Bill Preview"
        onClose={() => setPreviewImg(null)}
      />
    </div>
  )
}
