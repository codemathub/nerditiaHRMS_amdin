import React, { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'

export default function UserDelete() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [user, setUser] = useState(null)

  useEffect(() => {
    api.get(`/users/${id}`).then((res) => setUser(res.data)).catch(() => toast.error('User not found'))
  }, [id])

  const handleDelete = async () => {
    try {
      await api.delete(`/users/${id}`)
      toast.success('User deleted')
      navigate('/users')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Delete failed')
    }
  }

  if (!user) return <div className="card p-24">Loading...</div>

  return (
    <div className="card border-danger">
      <div className="card-header"><h6 className="mb-0 text-danger">Delete User Confirmation</h6></div>
      <div className="card-body">
        <p>Are you sure you want to permanently delete <strong>{user.user_name}</strong> ({user.employee_id})? This will also remove their attendance records.</p>
        <div className="d-flex gap-3">
          <button className="btn btn-danger-600" onClick={handleDelete}>Yes, Delete Permanently</button>
          <Link to="/users" className="btn btn-outline-secondary">Cancel</Link>
        </div>
      </div>
    </div>
  )
}
