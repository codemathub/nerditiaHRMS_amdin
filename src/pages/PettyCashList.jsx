import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import StatusBadge from '../components/common/StatusBadge'
import { LoadingState, EmptyState } from '../components/common/LoadingState'
import ImagePreviewModal, { isImageFile } from '../components/common/ImagePreviewModal'

export default function PettyCashList() {
  const [rows, setRows] = useState([])
  const [selected, setSelected] = useState([])
  const [month, setMonth] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [previewImg, setPreviewImg] = useState(null)

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const q = month ? `?month=${month}` : ''
      const res = await api.get(`/petty-cash${q}`)
      setRows(res.data)
      if (!silent) setSelected([])
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => { load() }, [month])
  useAutoRefresh(['petty_cash'], () => load(true))

  const bulkUpdate = async (status) => {
    if (!selected.length) return toast.error('Select at least one item')
    if (!window.confirm(`Mark ${selected.length} selected item(s) as ${status}?`)) return
    await api.patch('/petty-cash/bulk-status', { ids: selected, status })
    toast.success(`Updated ${selected.length} entries to ${status}`)
    load()
  }

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const exportCsv = () => {
    const q = month ? `?month=${month}` : ''
    window.open(`${import.meta.env.VITE_API_URL || '/api'}/export/petty-cash-csv${q}`, '_blank')
  }

  const filtered = rows.filter((r) => {
    const matchText = `${r.user_name} ${r.item_name}`.toLowerCase().includes(search.toLowerCase())
    const matchStatus = !statusFilter || r.status === statusFilter
    return matchText && matchStatus
  })

  return (
    <div>
      <PageHeader
        title="Petty Cash Expenses"
        breadcrumb="Petty Cash"
        actions={
          <div className="d-flex flex-wrap gap-2">
            <input
              type="text"
              className="form-control w-auto"
              placeholder="Search item or staff..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <input type="month" className="form-control w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />
            <select className="form-select w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="paid">Paid</option>
              <option value="rejected">Rejected</option>
            </select>
            <button className="btn btn-sm btn-success-600" onClick={() => bulkUpdate('approved')}>Approve</button>
            <button className="btn btn-sm btn-primary-600" onClick={() => bulkUpdate('paid')}>Mark Paid</button>
            <button className="btn btn-sm btn-danger-600" onClick={() => bulkUpdate('rejected')}>Reject</button>
            <button className="btn btn-sm btn-outline-secondary" onClick={exportCsv}>Export CSV</button>
          </div>
        }
      />

      {loading ? (
        <LoadingState text="Loading petty cash ledger..." />
      ) : (
        <div className="card radius-12">
          <div className="card-body table-responsive">
            {filtered.length === 0 ? (
              <EmptyState title="No petty cash records found" />
            ) : (
              <table className="table bordered-table mb-0">
                <thead><tr><th></th><th>Employee</th><th>Item</th><th>Amount</th><th>Date</th><th>Bill</th><th>Status</th></tr></thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id}>
                      <td><input type="checkbox" checked={selected.includes(r.id)} onChange={() => toggle(r.id)} /></td>
                      <td>{r.user_name}</td>
                      <td>{r.item_name}</td>
                      <td className="fw-semibold">₹{r.amount.toFixed(2)}</td>
                      <td className="text-nowrap">{r.purchase_date}</td>
                      <td>
                        {r.bill_path ? (
                          isImageFile(r.bill_path) ? (
                            <button
                              type="button"
                              onClick={() => setPreviewImg(`/uploads/${r.bill_path}`)}
                              className="btn btn-xs btn-outline-primary"
                            >
                              Preview Bill
                            </button>
                          ) : (
                            <a href={`/uploads/${r.bill_path}`} target="_blank" rel="noreferrer" className="btn btn-xs btn-outline-primary">
                              Open Bill PDF
                            </a>
                          )
                        ) : '-'}
                      </td>
                      <td><StatusBadge status={r.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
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
