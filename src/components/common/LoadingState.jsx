import React from 'react'

export function LoadingState({ text = 'Loading...' }) {
  return (
    <div className="card radius-12 p-32 text-center">
      <div className="d-flex flex-column align-items-center justify-content-center gap-3 py-24">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">{text}</span>
        </div>
        <span className="text-secondary-light text-sm">{text}</span>
      </div>
    </div>
  )
}

export function EmptyState({ icon = 'solar:inbox-outline', title = 'No records found', subtitle }) {
  return (
    <div className="text-center py-40 px-16">
      <iconify-icon icon={icon} className="text-4xl text-secondary-light mb-12"></iconify-icon>
      <h6 className="mb-4 text-md fw-semibold">{title}</h6>
      {subtitle && <p className="text-secondary-light text-sm mb-0">{subtitle}</p>}
    </div>
  )
}

export default LoadingState
