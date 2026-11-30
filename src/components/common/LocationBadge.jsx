import React from 'react'

export default function LocationBadge({ location, emptyText = 'Not recorded' }) {
  if (!location) {
    return <span className="text-secondary-light text-xs">{emptyText}</span>
  }
  return (
    <span className="d-inline-flex align-items-center gap-1 text-xs fw-medium text-primary-light bg-neutral-100 px-8 py-4 radius-6">
      <iconify-icon icon="solar:map-point-bold" className="text-danger-600 text-sm flex-shrink-0"></iconify-icon>
      <span>{location}</span>
    </span>
  )
}
