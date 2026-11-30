import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import PageHeader from '../components/common/PageHeader'
import StatusBadge from '../components/common/StatusBadge'
import { LoadingState, EmptyState } from '../components/common/LoadingState'

export default function LeaveRequests() {
  const [leaves, setLeaves] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const q = statusFilter ? `?status=${statusFilter}` : ''
      const res = await api.get(`/leaves${q}`)
      setLeaves(res.data)
    } catch {
      toast.error('Failed to load leave requests')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [statusFilter])

  const act = async (id, action) => {
    if (!window.confirm(`Are you sure you want to ${action} leave #${id}?`)) return
    try {
      await api.post(`/leaves/${id}/${action}`)
      toast.success(`Leave ${action}d`)
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || `Failed to ${action}`)
    }
  }

  const filtered = leaves.filter((l) =>
    `${l.employee_name || ''} ${l.employee_id} ${l.reason}`.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <PageHeader
        title="Leave Requests"
        breadcrumb="Leave Requests"
        actions={
          <div className="d-flex flex-wrap gap-2">
            <input
              type="text"
              className="form-control w-auto"
              placeholder="Search employee or reason..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="form-select w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        }
      />

      {loading ? (
        <LoadingState text="Loading leave requests..." />
      ) : (
        <div className="card radius-12">
          <div className="card-body table-responsive">
            {filtered.length === 0 ? (
              <EmptyState title="No leave requests found" />
            ) : (
              <table className="table bordered-table mb-0">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Employee</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Type</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((l) => (
                    <tr key={l.id}>
                      <td>#{l.id}</td>
                      <td>
                        <strong>{l.employee_name}</strong>
                        <small className="d-block text-secondary-light">{l.employee_id}</small>
                      </td>
                      <td className="text-nowrap">{l.from_date}</td>
                      <td className="text-nowrap">{l.to_date}</td>
                      <td>{l.leave_type} ({l.is_paid ? 'Paid' : 'Unpaid'})</td>
                      <td style={{ maxWidth: 260 }}>{l.reason}</td>
                      <td><StatusBadge status={l.status} /></td>
                      <td>
                        <div className="d-flex gap-2">
                          <Link to={`/leave-requests/${l.id}`} className="btn btn-xs btn-outline-info">View</Link>
                          {l.status === 'pending' && (
                            <>
                              <button className="btn btn-xs btn-success-600" onClick={() => act(l.id, 'approve')}>Approve</button>
                              <button className="btn btn-xs btn-danger-600" onClick={() => act(l.id, 'reject')}>Reject</button>
                            </>
                          )}
                          {l.status === 'approved' && (
                            <button className="btn btn-xs btn-outline-warning" onClick={() => act(l.id, 'cancel')}>Cancel</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
