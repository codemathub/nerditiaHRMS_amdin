import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLES, useAuth } from '../context/AuthContext'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import StatusBadge from '../components/common/StatusBadge'
import { formatLeaveTypeLabel } from '../components/common/LeaveAttendanceCell'
import ImagePreviewModal, { isImageFile } from '../components/common/ImagePreviewModal'

export default function ViewLeaveRequest() {
  const { id } = useParams()
  const { user } = useAuth()
  const [leave, setLeave] = useState(null)
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [previewImg, setPreviewImg] = useState(null)

  // Messaging state
  const [msgText, setMsgText] = useState('')
  const [msgFile, setMsgFile] = useState(null)
  const [sendingMsg, setSendingMsg] = useState(false)

  // Rejection reason confirmation modal / inline state
  const [showRejectBox, setShowRejectBox] = useState(false)
  const [rejectNote, setRejectNote] = useState('')
  const [splitPreview, setSplitPreview] = useState(null)

  const isAdminOrHR = user?.user_type === ROLES.MASTER_ADMIN || user?.user_type === ROLES.HR

  const loadAll = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const [leaveRes, msgsRes] = await Promise.all([
        api.get(`/leaves/${id}`),
        api.get(`/leaves/${id}/messages`),
      ])
      setLeave(leaveRes.data)
      setMessages(msgsRes.data || [])
      if (leaveRes.data) {
        api
          .get('/leaves/preview', {
            params: {
              from_date: leaveRes.data.from_date,
              to_date: leaveRes.data.to_date,
              leave_type: leaveRes.data.leave_type || 'full',
              is_paid: leaveRes.data.is_paid ?? 1,
              short_hours: leaveRes.data.short_hours || 0,
              employee_id: leaveRes.data.employee_id,
            },
          })
          .then((pRes) => setSplitPreview(pRes.data))
          .catch(() => setSplitPreview(null))
      }
    } catch {
      if (!silent) toast.error('Failed to load leave request details')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [id])

  useAutoRefresh(['leaves'], () => loadAll(true))

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!msgText.trim() && !msgFile) {
      toast.error('Write a message or attach a file')
      return
    }
    setSendingMsg(true)
    try {
      const fd = new FormData()
      if (msgText.trim()) fd.append('message', msgText.trim())
      if (msgFile) fd.append('file', msgFile)

      await api.post(`/leaves/${id}/messages`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      toast.success('Message sent!')
      setMsgText('')
      setMsgFile(null)
      loadAll()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to send message')
    } finally {
      setSendingMsg(false)
    }
  }

  const handleApprove = async () => {
    if (!window.confirm(`Approve Leave #${leave.id} for ${leave.employee_name}? Once approved, it cannot be cancelled.`)) return
    try {
      await api.post(`/leaves/${id}/approve`)
      toast.success('Leave approved and synced to attendance log!')
      loadAll()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to approve')
    }
  }

  const handleReject = async (e) => {
    e.preventDefault()
    if (!window.confirm(`Reject Leave #${leave.id}? Attendance will be marked Absent for unpunched days.`)) return
    try {
      await api.post(`/leaves/${id}/reject`, { reason: rejectNote.trim() || null })
      toast.success('Leave rejected')
      setShowRejectBox(false)
      setRejectNote('')
      loadAll()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to reject')
    }
  }

  const handleCancel = async () => {
    if (!window.confirm(`Cancel Leave #${leave.id}? Once cancelled, it cannot be approved.`)) return
    try {
      await api.post(`/leaves/${id}/cancel`)
      toast.success('Leave cancelled')
      loadAll()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to cancel')
    }
  }

  if (loading || !leave) {
    return (
      <div className="card p-24">
        <span className="spinner-border spinner-border-sm me-2"></span>
        Loading leave details...
      </div>
    )
  }

  const isOpen = leave.status === 'pending' || leave.status === 'in_discussion'
  const isApproved = leave.status === 'approved'
  const isCancelled = leave.status === 'cancelled'

  return (
    <div>
      <PageHeader
        title={`Leave Request #${leave.id}`}
        breadcrumb="Leave Details & Discussion"
        actions={
          <Link
            to={isAdminOrHR ? '/leave-requests' : '/'}
            className="btn btn-sm btn-outline-secondary radius-8"
          >
            ← Back
          </Link>
        }
      />

      <div className="row gy-4">
        {/* Left: Leave Info & Final Actions */}
        <div className="col-lg-5">
          <div className="card radius-12 mb-24">
            <div className="card-header py-16 px-20 d-flex justify-content-between align-items-center border-bottom">
              <h6 className="mb-0 fw-semibold">Request Summary</h6>
              <StatusBadge status={leave.status} />
            </div>

            <div className="card-body p-20 d-flex flex-column gap-3">
              <div>
                <span className="text-xs text-secondary-light d-block">Employee</span>
                <strong>{leave.employee_name}</strong> ({leave.employee_id})
              </div>
              <div className="row g-2">
                <div className="col-6">
                  <span className="text-xs text-secondary-light d-block">From Date</span>
                  <strong>{leave.from_date}</strong>
                </div>
                <div className="col-6">
                  <span className="text-xs text-secondary-light d-block">To Date</span>
                  <strong>{leave.to_date}</strong>
                </div>
              </div>
              <div>
                <span className="text-xs text-secondary-light d-block">Type &amp; Timing</span>
                <span className="badge bg-primary-light text-primary-600 px-12 py-6 radius-6 mt-1">
                  {formatLeaveTypeLabel(leave)}
                </span>
              </div>
              {splitPreview && (
                <div className="p-10 radius-8 border bg-primary-50 text-xs">
                  <div className="fw-semibold text-primary-600 mb-1">
                    Working Days: {splitPreview.working_days_count}
                    {splitPreview.excluded_off_dates?.length > 0 &&
                      ` (${splitPreview.excluded_off_dates.length} Week Off / Holiday skipped)`}
                  </div>
                  {leave.is_paid ? (
                    <div className="text-dark">
                      Balance: <strong>{splitPreview.paid_leave_balance}d</strong> →{' '}
                      <span className="text-success-main fw-semibold">Paid: {splitPreview.paid_days_used}d</span>
                      {splitPreview.unpaid_days_count > 0 && (
                        <span className="text-warning-main fw-semibold ms-1">
                          + Unpaid: {splitPreview.unpaid_days_count}d
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="text-secondary-light">Marked Unpaid Leave ({splitPreview.unpaid_days_count}d)</div>
                  )}
                </div>
              )}
              <div>
                <span className="text-xs text-secondary-light d-block">Reason</span>
                <div className="p-12 radius-8 bg-neutral-50 border mt-1" style={{ whiteSpace: 'pre-wrap' }}>
                  {leave.reason}
                </div>
              </div>

              {leave.attachment_url && (
                <div>
                  <span className="text-xs text-secondary-light d-block mb-1">Uploaded Attachment / Proof</span>
                  {isImageFile(leave.attachment_url) ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setPreviewImg(leave.attachment_url)}
                        className="btn p-0 border-0 bg-transparent d-block"
                      >
                        <img
                          src={leave.attachment_url}
                          alt="Leave proof"
                          className="rounded-2 border"
                          style={{ maxHeight: 180, maxWidth: '100%', objectFit: 'cover' }}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewImg(leave.attachment_url)}
                        className="btn btn-xs btn-outline-primary mt-2 d-inline-flex align-items-center gap-1"
                      >
                        <iconify-icon icon="solar:eye-outline"></iconify-icon>
                        <span>Preview Image</span>
                      </button>
                    </>
                  ) : (
                    <a
                      href={leave.attachment_url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-xs btn-outline-primary mt-2 d-inline-flex align-items-center gap-1"
                    >
                      <iconify-icon icon="solar:paperclip-outline"></iconify-icon>
                      <span>Open Attached Document / PDF</span>
                    </a>
                  )}
                </div>
              )}

              {leave.hr_employee_id && (
                <div>
                  <span className="text-xs text-secondary-light d-block">Processed By</span>
                  <strong>{leave.hr_employee_id}</strong>
                </div>
              )}

              {/* Lock Status Notice */}
              {isApproved && (
                <div className="alert alert-success py-8 px-12 mb-0 text-sm">
                  This leave is <strong>Approved</strong> and locked (cannot be cancelled).
                </div>
              )}
              {isCancelled && (
                <div className="alert alert-secondary py-8 px-12 mb-0 text-sm">
                  This leave is <strong>Cancelled</strong> and locked (cannot be approved).
                </div>
              )}

              {/* Admin / HR Decision Controls */}
              {isAdminOrHR && isOpen && (
                <div className="pt-12 border-top d-flex flex-column gap-2">
                  <div className="d-flex flex-wrap gap-2">
                    <button className="btn btn-sm btn-success-600 flex-grow-1" onClick={handleApprove}>
                      Approve Leave
                    </button>
                    <button
                      className="btn btn-sm btn-danger-600 flex-grow-1"
                      onClick={() => setShowRejectBox((v) => !v)}
                    >
                      Final Reject
                    </button>
                    <button className="btn btn-sm btn-outline-warning" onClick={handleCancel}>
                      Cancel
                    </button>
                  </div>

                  {showRejectBox && (
                    <form onSubmit={handleReject} className="p-12 border border-danger-subtle rounded-2 bg-danger-focus mt-2">
                      <label className="form-label text-xs fw-semibold mb-1">
                        Final Rejection Note (optional)
                      </label>
                      <textarea
                        className="form-control form-control-sm mb-2"
                        rows="2"
                        placeholder="Reason after discussion..."
                        value={rejectNote}
                        onChange={(e) => setRejectNote(e.target.value)}
                      />
                      <div className="d-flex gap-2">
                        <button type="submit" className="btn btn-xs btn-danger-600">
                          Confirm Reject
                        </button>
                        <button
                          type="button"
                          className="btn btn-xs btn-outline-secondary"
                          onClick={() => setShowRejectBox(false)}
                        >
                          Keep Discussing
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* Employee Cancel while still pending/in_discussion */}
              {!isAdminOrHR && isOpen && (
                <div className="pt-12 border-top">
                  <button className="btn btn-sm btn-outline-warning w-100" onClick={handleCancel}>
                    Cancel Request
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: In-House Discussion Thread */}
        <div className="col-lg-7">
          <div className="card radius-12 h-100">
            <div className="card-header py-16 px-20 border-bottom d-flex justify-content-between align-items-center">
              <div>
                <h6 className="mb-0 fw-semibold">In-House Leave Discussion</h6>
                <small className="text-secondary-light">
                  Admin/HR can request clarification or proof before final approval/rejection.
                </small>
              </div>
              <span className="badge bg-primary-light text-primary-600">
                {messages.length} msg{messages.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="card-body p-20 d-flex flex-column justify-content-between">
              {/* Message Feed */}
              <div
                className="d-flex flex-column gap-3 mb-20"
                style={{ maxHeight: 420, overflowY: 'auto' }}
              >
                {messages.length === 0 ? (
                  <div className="text-center py-24 text-secondary-light border rounded-2 bg-neutral-50">
                    <iconify-icon icon="solar:chat-round-dots-outline" className="text-3xl mb-1"></iconify-icon>
                    <p className="mb-0 text-sm">
                      No messages yet. Start a conversation below to ask questions or upload supporting documents.
                    </p>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMine = m.sender_employee_id === user?.employee_id
                    return (
                      <div
                        key={m.id}
                        className={`p-12 rounded-3 border ${
                          isMine ? 'bg-primary-50 border-primary-subtle ms-4' : 'bg-neutral-50 me-4'
                        }`}
                      >
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="fw-semibold text-sm">
                            {m.sender_name || m.sender_employee_id}{' '}
                            <span className="badge bg-neutral-200 text-dark ms-1" style={{ fontSize: 10 }}>
                              {m.sender_role_label}
                            </span>
                          </span>
                          <small className="text-secondary-light" style={{ fontSize: 11 }}>
                            {m.created_at ? new Date(m.created_at).toLocaleString() : ''}
                          </small>
                        </div>

                        {m.message && (
                          <p className="mb-1 text-sm text-dark" style={{ whiteSpace: 'pre-wrap' }}>
                            {m.message}
                          </p>
                        )}

                        {m.attachment_url && (
                          <div className="mt-2">
                            {isImageFile(m.attachment_url) ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setPreviewImg(m.attachment_url)}
                                  className="btn p-0 border-0 bg-transparent d-block mb-1"
                                >
                                  <img
                                    src={m.attachment_url}
                                    alt="Message attachment"
                                    className="rounded-2 border"
                                    style={{ maxHeight: 160, maxWidth: '100%', objectFit: 'cover' }}
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPreviewImg(m.attachment_url)}
                                  className="btn btn-xs btn-outline-primary d-inline-flex align-items-center gap-1"
                                >
                                  <iconify-icon icon="solar:eye-outline"></iconify-icon>
                                  <span>Preview Image</span>
                                </button>
                              </>
                            ) : (
                              <a
                                href={m.attachment_url}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-xs btn-outline-primary d-inline-flex align-items-center gap-1"
                              >
                                <iconify-icon icon="solar:paperclip-outline"></iconify-icon>
                                <span>Open Document / PDF</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>

              {/* Message Composer (Allowed while open or anytime before final lock if needed; let's allow while open OR allow replying unless cancelled) */}
              {!isCancelled && (
                <form onSubmit={handleSendMessage} className="border-top pt-16">
                  <label className="form-label text-sm fw-semibold">
                    {isAdminOrHR ? 'Ask Employee / Send Message' : 'Reply to Admin / HR'}
                  </label>
                  <textarea
                    className="form-control mb-2"
                    rows="2"
                    placeholder={
                      isAdminOrHR
                        ? 'Ask for clarification, medical slip, timing adjustment...'
                        : 'Write your response or explanation...'
                    }
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                  />
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <input
                        type="file"
                        accept="image/*,.pdf,.doc,.docx"
                        className="form-control form-control-sm w-auto"
                        onChange={(e) => setMsgFile(e.target.files?.[0] || null)}
                      />
                    </div>
                    <button type="submit" className="btn btn-sm btn-primary-600" disabled={sendingMsg}>
                      {sendingMsg ? 'Sending...' : 'Send Message'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      <ImagePreviewModal
        imageUrl={previewImg}
        title="Leave Proof Preview"
        onClose={() => setPreviewImg(null)}
      />
    </div>
  )
}
