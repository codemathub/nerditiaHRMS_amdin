import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLE_LABELS, ROLES, useAuth } from '../context/AuthContext'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import { LoadingState, EmptyState } from '../components/common/LoadingState'

export default function UserList() {
  const { user: currentUser, hasPermission } = useAuth()
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)

  const canSeeSalary = hasPermission('view_employee_salary_fields')
  const canManageUsers = hasPermission('manage_users', true)

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const res = await api.get('/users')
      setUsers(res.data)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => { load() }, [])
  useAutoRefresh(['users'], () => load(true))

  const toggleStatus = async (u) => {
    await api.patch(`/users/${u.user_id}/status`, { user_status: u.user_status ? 0 : 1 })
    toast.success('Status updated')
    load()
  }

  const filtered = users.filter((u) => {
    const matchSearch = `${u.user_name} ${u.employee_id} ${u.user_email}`.toLowerCase().includes(search.toLowerCase())
    const matchRole = !roleFilter || String(u.user_type) === roleFilter
    const matchStatus = !statusFilter || String(u.user_status) === statusFilter
    return matchSearch && matchRole && matchStatus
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
            <select className="form-select w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Status</option>
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
            {canManageUsers && <Link to="/users/add" className="btn btn-primary-600">+ Add User</Link>}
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
                    <th>Emp ID</th><th>Name</th><th>Email</th><th>Role</th>{canSeeSalary && <th>Salary</th>}<th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => (
                    <tr key={u.user_id}>
                      <td className="fw-medium">{u.employee_id}</td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          {u.profile_image ? (
                            <img
                              src={u.profile_image.startsWith('http') ? u.profile_image : `/uploads/${u.profile_image.replace(/^\/?uploads\//, '')}`}
                              alt={u.user_name}
                              className="rounded-circle object-fit-cover flex-shrink-0"
                              style={{ width: 34, height: 34, border: '1px solid #E2E8F0' }}
                            />
                          ) : (
                            <div
                              className="rounded-circle bg-primary-50 text-primary-600 d-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                              style={{ width: 34, height: 34, fontSize: 12 }}
                            >
                              {(u.user_name || 'U').substring(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <strong>{u.user_name}</strong>
                            {u.designation && <small className="d-block text-secondary-light">{u.designation}</small>}
                          </div>
                        </div>
                      </td>
                      <td>{u.user_email}</td>
                      <td>{ROLE_LABELS[u.user_type] || u.user_type}</td>
                      {canSeeSalary && <td>₹{Number(u.salary).toLocaleString('en-IN')}</td>}
                      <td>
                        <button
                          className={`btn btn-xs ${u.user_status ? 'btn-success-600' : 'btn-secondary'}`}
                          disabled={(u.user_type === ROLES.MASTER_ADMIN && currentUser?.user_type !== ROLES.MASTER_ADMIN) || u.user_id === currentUser?.user_id}
                          onClick={() => toggleStatus(u)}
                        >
                          {u.user_status ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td>
                        <div className="d-flex gap-2">
                          {(u.user_type !== ROLES.MASTER_ADMIN || currentUser?.user_type === ROLES.MASTER_ADMIN) && (
                            <Link to={`/users/${u.user_id}/edit`} className="btn btn-xs btn-outline-primary">Edit</Link>
                          )}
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
