import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'

export default function OwnerExpenseList() {
  const [rows, setRows] = useState([])
  const [selected, setSelected] = useState([])

  const load = async (silent = false) => {
    const res = await api.get('/owner-expenses')
    setRows(res.data)
    if (!silent) setSelected([])
  }

  useEffect(() => { load() }, [])
  useAutoRefresh(['owner_expenses'], () => load(true))

  const bulkUpdate = async (status) => {
    if (!selected.length) return
    await api.patch('/owner-expenses/bulk-status', { ids: selected, status })
    toast.success('Updated')
    load()
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-24">
        <h6 className="fw-semibold mb-0">Owner Expenses</h6>
        <div className="d-flex gap-2">
          <button className="btn btn-sm btn-success-600" onClick={() => bulkUpdate('paid')}>Mark Paid</button>
          <button className="btn btn-sm btn-warning-600" onClick={() => bulkUpdate('pending')}>Mark Pending</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body table-responsive">
          <table className="table bordered-table mb-0">
            <thead><tr><th></th><th>Date</th><th>Item</th><th>Amount</th><th>Mode</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><input type="checkbox" checked={selected.includes(r.id)} onChange={() => setSelected((p) => p.includes(r.id) ? p.filter((x) => x !== r.id) : [...p, r.id])} /></td>
                  <td>{r.expense_date}</td>
                  <td>{r.item_name}</td>
                  <td>₹{Number(r.amount).toFixed(2)}</td>
                  <td>{r.payment_mode}</td>
                  <td>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
