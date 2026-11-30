import React from 'react'
import { Link } from 'react-router-dom'

export default function PageHeader({ title, subtitle, breadcrumb, actions }) {
  const renderBreadcrumb = () => {
    if (!breadcrumb) return null
    if (typeof breadcrumb === 'string') return breadcrumb
    if (Array.isArray(breadcrumb)) {
      return breadcrumb
        .map((b) => (typeof b === 'object' && b !== null ? b.label || '' : String(b)))
        .filter(Boolean)
        .join(' / ')
    }
    return typeof breadcrumb === 'object' ? breadcrumb.label || '' : String(breadcrumb)
  }

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-24">
      <div>
        <h6 className="fw-semibold mb-1">{title}</h6>
        {subtitle && <p className="text-secondary-light text-sm mb-0">{subtitle}</p>}
      </div>
      <div className="d-flex flex-wrap align-items-center gap-3">
        {actions}
        {breadcrumb && (
          <ul className="d-flex align-items-center gap-2 mb-0">
            <li className="fw-medium">
              <Link to="/" className="d-flex align-items-center gap-1 hover-text-primary">
                <iconify-icon icon="solar:home-smile-angle-outline" className="icon text-lg"></iconify-icon>
                Dashboard
              </Link>
            </li>
            <li>-</li>
            <li className="fw-medium text-secondary-light">{renderBreadcrumb()}</li>
          </ul>
        )}
      </div>
    </div>
  )
}
