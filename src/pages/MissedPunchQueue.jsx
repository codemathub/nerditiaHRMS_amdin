import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLES, useAuth } from '../context/AuthContext'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import StatusBadge from '../components/common/StatusBadge'
import { LoadingState, EmptyState } from '../components/common/LoadingState'
import { getLocalMonthString } from '../utils/date'

export default function MissedPunchQueue({ mode = 'admin' }) {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const highlightId = Number(searchParams.get('highlight') || 0)
  const isAdminOrHR = user?.user_type === ROLES.MASTER_ADMIN || user?.user_type === ROLES.HR
  const isQueueMode = mode === 'admin' && isAdminOrHR

  const [month, setMonth] = useState(() => getLocalMonthString())
  const [employeeFilter, setEmployeeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [includeToday, setIncludeToday] = useState(false)
  const [employees, setEmployees] = useState([])
  const [data, setData] = useState({ items: [], max_free_monthly: 3, penalty_hours: 4.0 })
  const [loading, setLoading] = useState(true)

  // Warning Modal
  const [warnTarget, setWarnTarget] = useState(null)
  const [warnNote, setWarnNote] = useState('')
  const [sendingWarn, setSendingWarn] = useState(false)

  // Employee Fix Request Modal
  const [fixTarget, setFixTarget] = useState(null)
  const [fixOutTime, setFixOutTime] = useState('18:30')
  const [fixReason, setFixReason] = useState('')
  const [submittingFix, setSubmittingFix] = useState(false)

  useEffect(() => {
    if (isQueueMode) {
      api.get('/users?status=1').then((res) => {
        setEmployees((res.data || []).filter((u) => u.user_type !== ROLES.MASTER_ADMIN))
      }).catch(() => {})
    }
  }, [isQueueMode])

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      if (isQueueMode) {
        const params = { month, include_today: includeToday }
        if (employeeFilter) params.employee_id = employeeFilter
        const res = await api.get('/missed-punch/queue', { params })
        setData(res.data || { items: [], max_free_monthly: 3, penalty_hours: 4.0, default_check_out_time: '18:30' })
      } else {
        const res = await api.get('/missed-punch/my', { params: { month } })
        setData(res.data || { items: [], max_free_monthly: 3, warnings_count: 0, approved_fixes_count: 0, remaining_fixes: 3, default_check_out_time: '18:30' })
        if (res.data?.default_check_out_time) {
          setFixOutTime((prev) => prev || res.data.default_check_out_time)
        }
      }
    } catch {
      if (!silent) toast.error('Failed to load missed punch-out records')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [month, employeeFilter, includeToday, isQueueMode])

  useAutoRefresh(['missed_punch', 'attendance'], () => load(true))

  const handleSendWarning = async (e) => {
    e.preventDefault()
    if (!warnTarget) return
    setSendingWarn(true)
    try {
      const res = await api.post(`/missed-punch/${warnTarget.attendance_id}/warn`, {
        note: warnNote.trim() || null,
      })
      toast.success(res.data?.message || 'Warning sent!')
      setWarnTarget(null)
      setWarnNote('')
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to send warning')
    } finally {
      setSendingWarn(false)
    }
  }

  const handleReviewFix = async (row, action) => {
    const label = action === 'approve' ? 'Approve Punch-Out Fix' : 'Reject Punch-Out Fix'
    if (!window.confirm(`${label} for ${row.user_name} (${row.att_date})?`)) return
    try {
      const res = await api.post(`/missed-punch/requests/${row.log_id}/review`, { action })
      toast.success(res.data?.message || 'Updated')
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Action failed')
      load()
    }
  }

  const toHHMM = (iso) => {
    const fallback = data?.default_check_out_time || '18:30'
    if (!iso) return fallback
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return fallback
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }

  const handleSubmitFix = async (e) => {
    e.preventDefault()
    if (!fixTarget || !fixReason.trim()) {
      toast.error('Enter a valid reason')
      return
    }
    const isEdit = fixTarget.request_status === 'pending'
    setSubmittingFix(true)
    try {
      if (isEdit) {
        await api.put(`/missed-punch/${fixTarget.attendance_id}/request-fix`, {
          out_time: fixOutTime,
          reason: fixReason.trim(),
        })
        toast.success('Punch-Out fix request updated!')
      } else {
        await api.post(`/missed-punch/${fixTarget.attendance_id}/request-fix`, {
          out_time: fixOutTime,
          reason: fixReason.trim(),
        })
        toast.success('Punch-Out fix request submitted!')
      }
      setFixTarget(null)
      setFixReason('')
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not submit request')
      load()
    } finally {
      setSubmittingFix(false)
    }
  }

  const items = (data.items || []).filter((r) => {
    if (statusFilter === 'pending_fix') return r.request_status === 'pending'
    if (statusFilter === 'unwarned') return (r.warning_count_in_month || 0) === 0 && !r.penalty_applied
    if (statusFilter === 'warned') return (r.warning_count_in_month || 0) > 0 && !r.penalty_applied
    if (statusFilter === 'penalized') return r.penalty_applied
    return true
  })

  const fmtTime = (iso) =>
    iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '-'

  return (
    <div>
      <PageHeader
        title={isQueueMode ? 'Missed Punch-Out Queue (HR & Admin)' : 'My Missed Punch-Outs & Warnings'}
        breadcrumb="Missed Punch-Outs"
        actions={
          <div className="d-flex flex-wrap gap-2 align-items-center">
            {!isQueueMode && (
              <span className="badge bg-warning-focus text-warning-main px-12 py-8 radius-8 fw-bold">
                {data.warnings_count || 0}/{data.max_free_monthly || 3} Warnings • {data.approved_fixes_count || 0}/{data.max_free_monthly || 3} Fixes
              </span>
            )}
            {isQueueMode && (
              <>
                <select
                  className="form-select w-auto"
                  value={employeeFilter}
                  onChange={(e) => setEmployeeFilter(e.target.value)}
                >
                  <option value="">All Employees</option>
                  {employees.map((e) => (
                    <option key={e.employee_id} value={e.employee_id}>
                      {e.user_name} ({e.employee_id})
                    </option>
                  ))}
                </select>
                <label className="d-flex align-items-center gap-1 text-sm mb-0 px-8">
                  <input
                    type="checkbox"
                    className="form-check-input mt-0"
                    checked={includeToday}
                    onChange={(e) => setIncludeToday(e.target.checked)}
                  />
                  <span>Include Today</span>
                </label>
              </>
            )}
            <select className="form-select w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="unwarned">Unwarned</option>
              <option value="warned">Warned (1-3)</option>
              <option value="pending_fix">Pending Fix Request</option>
              <option value="penalized">Penalized (4th+)</option>
            </select>
            <input type="month" className="form-control w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />
          </div>
        }
      />

      {loading ? (
        <LoadingState text="Loading missed punch-outs..." />
      ) : (
        <div className="card radius-12">
          <div className="card-body table-responsive">
            {items.length === 0 ? (
              <EmptyState title="No missed punch-out records found" subtitle="All punches are clean for this filter." />
            ) : (
              <table className="table bordered-table mb-0 align-middle">
                <thead>
                  <tr>
                    {isQueueMode && <th>Employee</th>}
                    <th>Date</th>
                    <th>Punch IN</th>
                    <th>Punch OUT</th>
                    <th>Monthly Count</th>
                    <th>Fix Request &amp; Reason</th>
                    <th>Warning / Penalty</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr
                      key={r.attendance_id}
                      className={highlightId && r.log_id === highlightId ? 'table-warning' : ''}
                    >
                      {isQueueMode && (
                        <td>
                          <strong>{r.user_name}</strong>
                          <small className="d-block text-secondary-light">{r.employee_id}</small>
                        </td>
                      )}
                      <td className="text-nowrap fw-semibold">{r.att_date}</td>
                      <td className="text-nowrap">{fmtTime(r.in_time)}</td>
                      <td className="text-nowrap">
                        {r.out_time ? (
                          <span className="text-success-main fw-semibold">{fmtTime(r.out_time)}</span>
                        ) : (
                          <span className="badge bg-danger-focus text-danger-main">Missing OUT</span>
                        )}
                      </td>
                      <td className="text-nowrap">
                        <span className={`badge me-1 ${r.monthly_warnings_count >= r.max_free_monthly ? 'bg-danger-focus text-danger-main' : 'bg-warning-focus text-warning-main'}`}>
                          Warn: {r.monthly_warnings_count}/{r.max_free_monthly}
                        </span>
                        <span className="badge bg-info-focus text-info-main">
                          Fixes: {r.monthly_approved_fixes}/{r.max_free_monthly}
                        </span>
                      </td>
                      <td style={{ maxWidth: 260 }}>
                        {r.request_status !== 'none' ? (
                          <div>
                            <div className="d-flex align-items-center gap-2 mb-1">
                              <StatusBadge status={r.request_status} />
                              {r.requested_out_time && (
                                <small className="fw-semibold text-primary-600">
                                  OUT: {fmtTime(r.requested_out_time)}
                                </small>
                              )}
                            </div>
                            <small className="text-secondary-light d-block">{r.request_reason}</small>
                          </div>
                        ) : (
                          <span className="text-secondary-light text-sm">—</span>
                        )}
                      </td>
                      <td className="text-nowrap">
                        {r.penalty_applied ? (
                          <span className="badge bg-danger-600 text-white px-8 py-4">
                            Penalty: -{r.penalty_hours}h (Warn #{r.warning_count_in_month || 4})
                          </span>
                        ) : r.warning_count_in_month > 0 ? (
                          <span className="badge bg-warning-600 text-white px-8 py-4">
                            Warn {r.warning_count_in_month}/{r.max_free_monthly}
                            {r.acknowledged_at ? ' ✓' : ' (Unread)'}
                          </span>
                        ) : (
                          <span className="badge bg-neutral-200 text-secondary-light">No Warning</span>
                        )}
                      </td>
                      <td className="text-nowrap">
                        <div className="d-flex flex-wrap gap-2">
                          {isQueueMode ? (
                            <>
                              {!r.out_time && !r.penalty_applied && (r.warning_count_in_month || 0) === 0 && !r.warning_sent_at ? (
                                <button
                                  type="button"
                                  className="btn btn-xs btn-warning-600"
                                  onClick={() => {
                                    setWarnTarget(r)
                                    setWarnNote('')
                                  }}
                                >
                                  Send Warning
                                </button>
                              ) : ((r.warning_count_in_month || 0) > 0 || r.warning_sent_at) && !r.penalty_applied && (
                                <span className="badge bg-neutral-200 text-secondary-light px-8 py-4">
                                  Warning Sent
                                </span>
                              )}
                              {r.request_status === 'pending' && r.log_id && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-xs btn-success-600"
                                    onClick={() => handleReviewFix(r, 'approve')}
                                  >
                                    Approve ({r.monthly_approved_fixes}/{r.max_free_monthly})
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-xs btn-outline-danger"
                                    onClick={() => handleReviewFix(r, 'reject')}
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </>
                          ) : (
                            !r.out_time && !r.penalty_applied && (r.request_status === 'none' || r.request_status === 'pending') && (
                              <button
                                type="button"
                                className={`btn btn-xs ${r.request_status === 'pending' ? 'btn-outline-primary' : 'btn-primary-600'}`}
                                onClick={() => {
                                  setFixTarget(r)
                                  setFixOutTime(
                                    r.request_status === 'pending'
                                      ? toHHMM(r.requested_out_time)
                                      : (data?.default_check_out_time || '18:30')
                                  )
                                  setFixReason(r.request_status === 'pending' ? (r.request_reason || '') : '')
                                }}
                              >
                                {r.request_status === 'pending' ? 'Edit Request' : 'Request Punch-Out Fix'}
                              </button>
                            )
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

      {/* HR Warning Modal */}
      {warnTarget && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(15,23,42,0.55)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content radius-12">
              <div className="modal-header">
                <h6 className="modal-title fw-bold">
                  Send Warning — {warnTarget.user_name} ({warnTarget.att_date})
                </h6>
                <button type="button" className="btn-close" onClick={() => setWarnTarget(null)}></button>
              </div>
              <form onSubmit={handleSendWarning}>
                <div className="modal-body">
                  <p className="text-sm mb-12">
                    Monthly warnings so far: <strong>{warnTarget.monthly_warnings_count} / {warnTarget.max_free_monthly}</strong>.
                    {warnTarget.monthly_warnings_count >= warnTarget.max_free_monthly && !warnTarget.warning_count_in_month ? (
                      <span className="text-danger-main d-block mt-1 fw-semibold">
                        This is the 4th strike — {data.penalty_hours}h salary penalty will be deducted automatically!
                      </span>
                    ) : null}
                  </p>
                  <label className="form-label fw-semibold">Note to Employee (Optional)</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    placeholder="Reminder note for popup & notification..."
                    value={warnNote}
                    onChange={(e) => setWarnNote(e.target.value)}
                  />
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setWarnTarget(null)}>Cancel</button>
                  <button type="submit" className="btn btn-sm btn-warning-600" disabled={sendingWarn}>
                    {sendingWarn ? 'Sending...' : 'Send Warning Alert'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Employee Fix Request Modal */}
      {fixTarget && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(15,23,42,0.55)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content radius-12">
              <div className="modal-header">
                <h6 className="modal-title fw-bold">
                  {fixTarget.request_status === 'pending' ? 'Edit Punch-Out Fix Request' : 'Request Punch-Out Fix'} — {fixTarget.att_date}
                </h6>
                <button type="button" className="btn-close" onClick={() => setFixTarget(null)}></button>
              </div>
              <form onSubmit={handleSubmitFix}>
                <div className="modal-body">
                  <p className="text-xs text-secondary-light mb-12">
                    Monthly free fixes remaining: <strong>{data.remaining_fixes ?? Math.max(0, 3 - (fixTarget.monthly_approved_fixes || 0))} / {fixTarget.max_free_monthly}</strong>
                  </p>
                  <div className="mb-12">
                    <label className="form-label fw-semibold">Actual OUT Time *</label>
                    <input type="time" className="form-control" value={fixOutTime} onChange={(e) => setFixOutTime(e.target.value)} required />
                  </div>
                  <div>
                    <label className="form-label fw-semibold">Valid Reason *</label>
                    <textarea className="form-control" rows="3" placeholder="Explain why you missed Mark OUT..." value={fixReason} onChange={(e) => setFixReason(e.target.value)} required />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setFixTarget(null)}>Cancel</button>
                  <button type="submit" className="btn btn-sm btn-primary-600" disabled={submittingFix}>
                    {submittingFix
                      ? 'Saving...'
                      : (fixTarget.request_status === 'pending' ? 'Update Request' : 'Submit Request')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
