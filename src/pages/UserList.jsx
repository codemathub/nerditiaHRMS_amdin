import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLE_LABELS, ROLES, useAuth } from '../context/AuthContext'
import PageHeader from '../components/common/PageHeader'
import { LoadingState, EmptyState } from '../components/common/LoadingState'

export default function UserList() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/users')
      setUsers(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const toggleStatus = async (u) => {
    await api.patch(`/users/${u.user_id}/status`, { user_status: u.user_status ? 0 : 1 })
    toast.success('Status updated')
    load()
  }

  const filtered = users.filter((u) => {
    const matchSearch = `${u.user_name} ${u.employee_id} ${u.user_email}`.toLowerCase().includes(search.toLowerCase())
    const matchRole = !roleFilter || String(u.user_type) === roleFilter
    return matchSearch && matchRole
  })

  return (
    <div>
      <PageHeader
        title="Staff Directory"
        breadcrumb="Users"
        actions={
          <div className="d-flex flex-wrap gap-2">
            <input
              type="text"
              className="form-control w-auto"
              placeholder="Search staff..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="form-select w-auto" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="">All Roles</option>
              {Object.entries(ROLE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <Link to="/users/add" className="btn btn-primary-600">+ Add User</Link>
          </div>
        }
      />

      {loading ? (
        <LoadingState text="Loading staff directory..." />
      ) : (
        <div className="card radius-12">
          <div className="card-body table-responsive">
            {filtered.length === 0 ? (
              <EmptyState title="No matching staff found" />
            ) : (
              <table className="table bordered-table mb-0">
                <thead>
                  <tr>
                    <th>Emp ID</th><th>Name</th><th>Email</th><th>Role</th><th>Salary</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => (
                    <tr key={u.user_id}>
                      <td className="fw-medium">{u.employee_id}</td>
                      <td>
                        <strong>{u.user_name}</strong>
                        {u.designation && <small className="d-block text-secondary-light">{u.designation}</small>}
                      </td>
                      <td>{u.user_email}</td>
                      <td>{ROLE_LABELS[u.user_type] || u.user_type}</td>
                      <td>₹{Number(u.salary).toLocaleString('en-IN')}</td>
                      <td>
                        <button
                          className={`btn btn-xs ${u.user_status ? 'btn-success-600' : 'btn-secondary'}`}
                          onClick={() => toggleStatus(u)}
                        >
                          {u.user_status ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td>
                        <div className="d-flex gap-2">
                          <Link to={`/users/${u.user_id}/edit`} className="btn btn-xs btn-outline-primary">Edit</Link>
                          {currentUser?.user_type === ROLES.MASTER_ADMIN && currentUser.user_id !== u.user_id && (
                            <Link to={`/users/${u.user_id}/delete`} className="btn btn-xs btn-outline-danger">Delete</Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
