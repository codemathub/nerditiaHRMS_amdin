import React from 'react'
import { Link } from 'react-router-dom'
import { ROLE_LABELS, useAuth } from '../context/AuthContext'

export default function ViewProfile() {
  const { user } = useAuth()
  if (!user) return null

  return (
    <div className="card">
      <div className="card-header d-flex justify-content-between align-items-center">
        <h6 className="mb-0">My Profile</h6>
        <Link to={`/users/${user.user_id}/edit`} className="btn btn-sm btn-primary-600">Edit Profile</Link>
      </div>
      <div className="card-body row g-3">
        <div className="col-md-4"><strong>Name:</strong> {user.user_name}</div>
        <div className="col-md-4"><strong>Employee ID:</strong> {user.employee_id}</div>
        <div className="col-md-4"><strong>Role:</strong> {ROLE_LABELS[user.user_type]}</div>
        <div className="col-md-4"><strong>Email:</strong> {user.user_email}</div>
        <div className="col-md-4"><strong>Phone:</strong> {user.phone_no || '-'}</div>
        <div className="col-md-4"><strong>Designation:</strong> {user.designation || '-'}</div>
        <div className="col-md-4"><strong>Target Hours:</strong> {user.productive_time}h/day</div>
        <div className="col-md-4"><strong>Paid Leave Balance:</strong> {user.paid_leave_balance} days</div>
        <div className="col-md-4"><strong>Petty Cash Balance:</strong> ₹{user.petty_cash_balance}</div>
      </div>
    </div>
  )
}
