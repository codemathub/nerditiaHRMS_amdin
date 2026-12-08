import React from 'react'
import StatusBadge from './StatusBadge'

export function formatDurationText(sec, fallbackMin = 0) {
  const totalSec = sec > 0 ? sec : (fallbackMin || 0) * 60
  if (totalSec <= 0) return '0m'
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  if (m === 0) return `${s}s`
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}

export function formatHoursText(hours) {
  const val = Number(hours || 0)
  if (!Number.isFinite(val) || val <= 0) return '0m'
  const totalMin = Math.round(val * 60)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (h === 0) return `${m}m`
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

export function formatLeaveTypeLabel(leave) {
  const ltype = (leave?.leave_type || leave?.leave_duration || 'full').toLowerCase()
  const payText = leave?.is_paid || leave?.is_paid_leave ? 'Paid' : 'Unpaid'
  if (ltype === 'half') {
    const slotLabel =
      leave.half_slot === 'first_half'
        ? '1st Half'
        : leave.half_slot === 'second_half'
        ? '2nd Half'
        : 'Half Day'
    return `Half Leave (${slotLabel}) • ${payText}`
  }
  if (ltype === 'short') {
    const timing =
      leave.short_start_time && leave.short_end_time
        ? `${leave.short_start_time}–${leave.short_end_time}`
        : ''
    const hrs = leave.short_hours || leave.short_leave_hours || 0
    return `Short Leave${timing ? ` (${timing}` : ''}${hrs ? `${timing ? ', ' : ' ('}${hrs}h` : ''}${timing || hrs ? ')' : ''} • ${payText}`
  }
  return `Leave (${payText})`
}

export function AttendanceStatusCell({ day }) {
  const statusCode = day?.status_code
  const statusLabel = day?.status_label
  const payStatus = day?.pay_status
  const payLabel = day?.pay_label
  const reason = day?.status_reason

  if (statusCode && statusLabel) {
    if (statusCode === 'upcoming' || statusCode === 'not_joined') {
      return <span className="text-secondary-light">{statusLabel}</span>
    }
    if (statusCode === 'pending') {
      return <StatusBadge status="inactive" label="Not Marked" />
    }
    return (
      <div className="d-flex flex-column gap-1">
        <div className="d-flex flex-wrap align-items-center gap-1">
          <StatusBadge status={statusCode} label={statusLabel} />
          {payLabel && payLabel !== '-' && (
            <span
              className={`badge px-8 py-4 radius-6 text-xs fw-semibold ${
                payStatus === 'paid'
                  ? 'bg-success-focus text-success-main'
                  : statusCode === 'absent'
                  ? 'bg-danger-focus text-danger-main'
                  : 'bg-neutral-200 text-secondary-light'
              }`}
            >
              {payLabel}
            </span>
          )}
        </div>
        {reason && <small className="text-secondary-light fw-medium">{reason}</small>}
        {(statusCode === 'half_leave' || statusCode === 'short_leave') && day.worked > 0 && (
          <small className="text-secondary-light fw-medium">
            Worked: {day.worked}h | Total Payable: {day.payable_hours ?? day.worked}h
          </small>
        )}
      </div>
    )
  }

  // Fallback for legacy payloads without backend status_code
  if (day?.is_holiday) {
    return (
      <div className="d-flex flex-wrap align-items-center gap-1">
        <StatusBadge status="holiday" label="Holiday" />
        <span className="badge bg-success-focus text-success-main px-8 py-4 radius-6 text-xs">Paid</span>
      </div>
    )
  }
  if (day?.in_time && !day?.is_absent) {
    return (
      <div className="d-flex flex-wrap align-items-center gap-1">
        <StatusBadge status="present" label="Present" />
        <span className="badge bg-success-focus text-success-main px-8 py-4 radius-6 text-xs">Paid</span>
      </div>
    )
  }
  if (day?.leave_status === 'approved' || day?.is_paid_leave) {
    return (
      <div className="d-flex flex-wrap align-items-center gap-1">
        <StatusBadge status="leave" label="Leave" />
        <span className="badge bg-neutral-200 text-secondary-light px-8 py-4 radius-6 text-xs">
          {day?.is_paid_leave ? 'Paid' : 'Unpaid'}
        </span>
      </div>
    )
  }
  if (day?.is_absent || day?.leave_status === 'rejected') {
    return (
      <div className="d-flex flex-wrap align-items-center gap-1">
        <StatusBadge status="absent" label="Absent" />
        <span className="badge bg-danger-focus text-danger-main px-8 py-4 radius-6 text-xs">Unpaid</span>
      </div>
    )
  }
  return <span className="text-secondary-light">-</span>
}
