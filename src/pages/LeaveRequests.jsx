import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import StatusBadge from '../components/common/StatusBadge'
import { LoadingState, EmptyState } from '../components/common/LoadingState'
import { formatLeaveTypeLabel } from '../components/common/LeaveAttendanceCell'
import ImagePreviewModal, { isImageFile } from '../components/common/ImagePreviewModal'

export default function LeaveRequests() {
  const [leaves, setLeaves] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [previewImg, setPreviewImg] = useState(null)

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const q = statusFilter ? `?status=${statusFilter}` : ''
      const res = await api.get(`/leaves${q}`)
      setLeaves(res.data)
    } catch {
      if (!silent) toast.error('Failed to load leave requests')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [statusFilter])

  useAutoRefresh(['leaves'], () => load(true))

  const act = async (id, action) => {
    const promptMsg =
      action === 'approve'
        ? `Approve leave #${id}? Once approved, it cannot be cancelled.`
        : action === 'cancel'
        ? `Cancel leave #${id}? Once cancelled, it cannot be approved.`
        : `Reject leave #${id}?`
    if (!window.confirm(promptMsg)) return
    try {
      await api.post(`/leaves/${id}/${action}`)
      toast.success(`Leave ${action === 'cancel' ? 'cancelled' : action + 'ed'}`)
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
              <option value="in_discussion">In Discussion</option>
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
                    <th>Type &amp; Slot / Time</th>
                    <th>Reason &amp; Proof</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((l) => {
                    const isOpen = l.status === 'pending' || l.status === 'in_discussion'
                    return (
                      <tr key={l.id}>
                        <td>#{l.id}</td>
                        <td>
                          <strong>{l.employee_name}</strong>
                          <small className="d-block text-secondary-light">{l.employee_id}</small>
                        </td>
                        <td className="text-nowrap">{l.from_date}</td>
                        <td className="text-nowrap">{l.to_date}</td>
                        <td>
                          <span className="badge bg-neutral-100 text-dark border px-8 py-4 radius-6">
                            {formatLeaveTypeLabel(l)}
                          </span>
                        </td>
                        <td style={{ maxWidth: 260 }}>
                          <div>{l.reason}</div>
                          {l.attachment_url && (
                            isImageFile(l.attachment_url) ? (
                              <button
                                type="button"
                                onClick={() => setPreviewImg(l.attachment_url)}
                                className="badge bg-info-focus text-info-main mt-1 d-inline-flex align-items-center gap-1 border-0"
                              >
                                <iconify-icon icon="solar:eye-outline"></iconify-icon>
                                <span>Preview Image</span>
                              </button>
                            ) : (
                              <a
                                href={l.attachment_url}
                                target="_blank"
                                rel="noreferrer"
                                className="badge bg-info-focus text-info-main mt-1 d-inline-flex align-items-center gap-1 text-decoration-none"
                              >
                                <iconify-icon icon="solar:paperclip-outline"></iconify-icon>
                                <span>Open PDF / Doc</span>
                              </a>
                            )
                          )}
                        </td>
                        <td><StatusBadge status={l.status} /></td>
                        <td>
                          <div className="d-flex flex-wrap gap-2">
                            <Link to={`/leave-requests/${l.id}`} className="btn btn-xs btn-outline-info">
                              {isOpen ? `Discuss (${l.message_count || 0})` : `View (${l.message_count || 0})`}
                            </Link>
                            {isOpen && (
                              <button className="btn btn-xs btn-success-600" onClick={() => act(l.id, 'approve')}>
                                Approve
                              </button>
                            )}
                            {l.status === 'in_discussion' && (
                              <button className="btn btn-xs btn-danger-600" onClick={() => act(l.id, 'reject')}>
                                Reject
                              </button>
                            )}
                            {isOpen && (
                              <button className="btn btn-xs btn-outline-warning" onClick={() => act(l.id, 'cancel')}>
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      <ImagePreviewModal
        imageUrl={previewImg}
        title="Leave Proof Preview"
        onClose={() => setPreviewImg(null)}
      />
    </div>
  )
}
