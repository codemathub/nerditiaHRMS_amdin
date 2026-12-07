import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLES, useAuth } from '../context/AuthContext'
import { useAutoRefresh } from '../context/SyncContext'

export default function MissedPunchWarningModal() {
  const { user } = useAuth()
  const [alerts, setAlerts] = useState([])
  const [meta, setMeta] = useState({ warnings_this_month: 0, remaining_fixes: 3, max_free_monthly: 3 })
  const [showFixForm, setShowFixForm] = useState(false)
  const [outTime, setOutTime] = useState('18:30')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const isEmployee = user && Number(user.user_type) !== ROLES.MASTER_ADMIN

  const fetchAlerts = async () => {
    if (!isEmployee) return
    try {
      const res = await api.get('/missed-punch/my-alerts')
      setAlerts(res.data?.alerts || [])
      if (res.data?.default_check_out_time) {
        setOutTime(res.data.default_check_out_time)
      }
      setMeta({
        warnings_this_month: res.data?.warnings_this_month || 0,
        remaining_fixes: res.data?.remaining_fixes ?? 3,
        max_free_monthly: res.data?.max_free_monthly || 3,
      })
    } catch {
      // ignore transient polling failure
    }
  }

  useEffect(() => {
    fetchAlerts()
  }, [user?.user_id])

  useAutoRefresh(['missed_punch'], fetchAlerts, Boolean(isEmployee))

  if (!isEmployee || alerts.length === 0) return null
  const current = alerts[0]

  const handleAcknowledge = async () => {
    setBusy(true)
    try {
      await api.post(`/missed-punch/${current.log_id}/acknowledge`)
      setShowFixForm(false)
      setReason('')
      await fetchAlerts()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to acknowledge alert')
    } finally {
      setBusy(false)
    }
  }

  const handleSubmitFix = async (e) => {
    e.preventDefault()
    if (!reason.trim()) {
      toast.error('Please enter a valid reason')
      return
    }
    const isEdit = current.request_status === 'pending'
    setBusy(true)
    try {
      if (isEdit) {
        await api.put(`/missed-punch/${current.attendance_id}/request-fix`, {
          out_time: outTime,
          reason: reason.trim(),
        })
        toast.success('Punch-Out fix request updated!')
      } else {
        await api.post(`/missed-punch/${current.attendance_id}/request-fix`, {
          out_time: outTime,
          reason: reason.trim(),
        })
        toast.success('Punch-Out fix request sent to HR!')
      }
      setShowFixForm(false)
      setReason('')
      await fetchAlerts()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not submit fix request')
      await fetchAlerts()
    } finally {
      setBusy(false)
    }
  }

  const inLabel = current.in_time
    ? new Date(current.in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
    : '--:--'
  const isPenalty = current.penalty_applied || current.warning_number > meta.max_free_monthly

  return (
    <div
      className="modal fade show d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.72)', zIndex: 1090 }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content radius-16 overflow-hidden border-0 shadow-lg">
          <div className={`modal-header py-14 px-20 ${isPenalty ? 'bg-danger-600' : 'bg-warning-600'} text-white`}>
            <div className="d-flex align-items-center gap-2">
              <iconify-icon icon="solar:danger-triangle-bold" className="text-2xl"></iconify-icon>
              <h6 className="modal-title fw-bold mb-0 text-white">
                {isPenalty
                  ? `Missed Punch Penalty (#${current.warning_number})`
                  : `Missed Punch-Out Warning (${current.warning_number} of ${meta.max_free_monthly})`}
              </h6>
            </div>
          </div>

          <div className="modal-body p-20">
            <div className="d-flex flex-wrap gap-2 mb-12">
              <span className="badge bg-neutral-100 text-dark border px-10 py-6">
                Date: {current.att_date}
              </span>
              <span className="badge bg-primary-50 text-primary-600 border px-10 py-6">
                Punch IN: {inLabel}
              </span>
              <span className="badge bg-warning-focus text-warning-main px-10 py-6">
                Monthly Warnings: {meta.warnings_this_month}/{meta.max_free_monthly}
              </span>
              <span className="badge bg-info-focus text-info-main px-10 py-6">
                Fixes Left: {meta.remaining_fixes}/{meta.max_free_monthly}
              </span>
            </div>

            {isPenalty ? (
              <div className="alert alert-danger mb-12 text-sm">
                You have exceeded the {meta.max_free_monthly} monthly missed punch-out warnings.{' '}
                <strong>{current.penalty_hours} hours</strong> salary penalty has been deducted for {current.att_date}.
              </div>
            ) : (
              <p className="text-sm text-secondary-light mb-12">
                You forgot to <strong>Mark OUT</strong> on <strong>{current.att_date}</strong>. Up to{' '}
                <strong>{meta.max_free_monthly}</strong> warnings/fixes are allowed per month. Repeating a{' '}
                <strong>4th time</strong> automatically deducts Half Day / penalty hours from salary.
              </p>
            )}

            {current.warning_note && (
              <div className="p-12 radius-8 bg-neutral-50 border text-sm mb-12">
                <strong>HR Note:</strong> {current.warning_note}
              </div>
            )}

            {showFixForm && !isPenalty && (
              <form onSubmit={handleSubmitFix} className="border-top pt-12 mt-12">
                <div className="mb-10">
                  <label className="form-label text-xs fw-semibold">Actual Punch-OUT Time *</label>
                  <input
                    type="time"
                    className="form-control"
                    value={outTime}
                    onChange={(e) => setOutTime(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-12">
                  <label className="form-label text-xs fw-semibold">Valid Reason *</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    placeholder="Explain why you forgot to punch OUT..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    required
                  />
                </div>
                <div className="d-flex justify-content-end gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setShowFixForm(false)}
                    disabled={busy}
                  >
                    Back
                  </button>
                  <button type="submit" className="btn btn-sm btn-primary-600" disabled={busy}>
                    {busy ? 'Sending...' : (current.request_status === 'pending' ? 'Update Fix Request' : 'Submit Fix Request')}
                  </button>
                </div>
              </form>
            )}
          </div>

          {!showFixForm && (
            <div className="modal-footer py-12 px-20 border-top d-flex justify-content-between">
              {!isPenalty && (current.request_status === 'none' || current.request_status === 'pending') && meta.remaining_fixes > 0 ? (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => {
                    if (current.request_status === 'pending') {
                      if (current.requested_out_time) {
                        const d = new Date(current.requested_out_time)
                        if (!Number.isNaN(d.getTime())) {
                          setOutTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)
                        }
                      }
                      setReason(current.request_reason || '')
                    }
                    setShowFixForm(true)
                  }}
                  disabled={busy}
                >
                  {current.request_status === 'pending'
                    ? 'Edit Fix Request'
                    : `Request Punch-Out Fix (${meta.remaining_fixes} left)`}
                </button>
              ) : (
                <span className="text-xs text-secondary-light">
                  {current.request_status !== 'none' ? `Request: ${current.request_status}` : ''}
                </span>
              )}
              <button
                type="button"
                className={`btn btn-sm ${isPenalty ? 'btn-danger-600' : 'btn-warning-600'}`}
                onClick={handleAcknowledge}
                disabled={busy}
              >
                {busy ? 'Saving...' : 'Acknowledge Alert'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
