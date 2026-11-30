import React from 'react'
import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="card basic-data-table text-center p-40">
      <div className="card-body py-80">
        <h1 className="display-4 fw-bold text-primary-600">404</h1>
        <h6 className="mb-16">Page Not Found</h6>
        <p className="text-secondary-light mb-24">
          Sorry, the page you are looking for does not exist.
        </p>
        <Link to="/" className="btn btn-primary-600 radius-8 px-20 py-11">
          Back to Home
        </Link>
      </div>
    </div>
  )
}
