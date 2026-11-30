import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'

export default function ViewLeaveRequest() {
  const { id } = useParams()
  const [leave, setLeave] = useState(null)

  const load = async () => {
    try {
      const res = await api.get(`/leaves/${id}`)
      setLeave(res.data)
    } catch {
      toast.error('Failed to load leave request')
    }
  }

  useEffect(() => { load() }, [id])

  if (!leave) return <div className="card p-24">Loading...</div>

  return (
    <div className="card">
      <div className="card-header d-flex justify-content-between align-items-center">
        <h6 className="mb-0">Leave Request #{leave.id}</h6>
        <Link to="/leave-requests" className="btn btn-sm btn-outline-secondary">Back</Link>
      </div>
      <div className="card-body">
        <p><strong>Employee:</strong> {leave.employee_name} ({leave.employee_id})</p>
        <p><strong>Dates:</strong> {leave.from_date} to {leave.to_date}</p>
        <p><strong>Duration:</strong> {leave.leave_type} ({leave.is_paid ? 'Paid' : 'Unpaid'})</p>
        <p><strong>Status:</strong> {leave.status}</p>
        <p><strong>Reason:</strong> {leave.reason}</p>
        {leave.hr_employee_id && <p><strong>Processed By:</strong> {leave.hr_employee_id}</p>}
      </div>
    </div>
  )
}
