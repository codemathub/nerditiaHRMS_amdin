import React from 'react'

const STYLES = {
  approved: 'bg-success-focus text-success-main',
  completed: 'bg-success-focus text-success-main',
  paid: 'bg-success-focus text-success-main',
  used: 'bg-success-focus text-success-main',
  present: 'bg-success-focus text-success-main',
  active: 'bg-success-focus text-success-main',
  week_off: 'bg-primary-light text-primary-600',
  leave: 'bg-info-focus text-info-main',
  half_leave: 'bg-info-focus text-info-main',
  short_leave: 'bg-info-focus text-info-main',
  pending: 'bg-warning-focus text-warning-main',
  unpaid: 'bg-neutral-200 text-secondary-light',
  in_discussion: 'bg-info-focus text-info-main',
  in_progress: 'bg-info-focus text-info-main',
  submitted: 'bg-primary-light text-primary-600',
  assigned: 'bg-neutral-200 text-primary-light',
  unused: 'bg-warning-focus text-warning-main',
  holiday: 'bg-info-focus text-info-main',
  paid_leave: 'bg-warning-focus text-warning-main',
  rejected: 'bg-danger-focus text-danger-main',
  revision: 'bg-danger-focus text-danger-main',
  absent: 'bg-danger-focus text-danger-main',
  cancelled: 'bg-neutral-200 text-secondary-light',
  inactive: 'bg-neutral-200 text-secondary-light',
}

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toLowerCase()
  const cls = STYLES[key] || 'bg-neutral-200 text-primary-light'
  const text = label || String(status || '').replace(/_/g, ' ')
  return (
    <span className={`badge ${cls} px-12 py-6 radius-6 fw-medium text-capitalize`}>
      {text}
    </span>
  )
}
