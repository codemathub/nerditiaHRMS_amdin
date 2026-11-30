import React, { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { CREATION_ROLES, ROLE_LABELS, ROLES, useAuth } from '../context/AuthContext'
import PageHeader from '../components/common/PageHeader'

export default function UserEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const [form, setForm] = useState(null)
  const [departments, setDepartments] = useState([])
  const [designations, setDesignations] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([api.get(`/users/${id}`), api.get('/departments')])
      .then(([userRes, deptsRes]) => {
        const userData = userRes.data
        const deptsData = deptsRes.data || []
        setForm(userData)
        setDepartments(deptsData)
        if (userData.department_id) {
          const dept = deptsData.find((d) => d.id === userData.department_id)
          if (dept) setDesignations(dept.designations || [])
        }
      })
      .catch(() => toast.error('Failed to load user or department details'))
  }, [id])

  const handleDepartmentChange = (deptId) => {
    const dept = departments.find((d) => String(d.id) === String(deptId))
    const desigs = dept ? dept.designations || [] : []
    setDesignations(desigs)
    setForm((prev) => ({
      ...prev,
      department_id: deptId ? Number(deptId) : null,
      designation_id: '',
      designation: '',
    }))
  }

  const handleDesignationChange = (desigId) => {
    const desig = designations.find((d) => String(d.id) === String(desigId))
    setForm((prev) => ({
      ...prev,
      designation_id: desigId ? Number(desigId) : null,
      designation: desig ? desig.name : '',
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put(`/users/${id}`, {
        user_name: form.user_name,
        user_email: form.user_email,
        phone_no: form.phone_no,
        designation: form.designation,
        department_id: form.department_id ? Number(form.department_id) : null,
        designation_id: form.designation_id ? Number(form.designation_id) : null,
        salary: Number(form.salary),
        productive_time: Number(form.productive_time),
        user_type: Number(form.user_type),
        paid_leave_balance: Number(form.paid_leave_balance),
        bank_name: form.bank_name,
        account_holder_name: form.account_holder_name,
        account_no: form.account_no,
        ifsc_code: form.ifsc_code,
      })
      toast.success('User updated successfully!')
      navigate('/users')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Update failed')
    } finally {
      setSaving(false)
    }
  }

  if (!form) return <div className="card p-24">Loading user profile...</div>
  const isAdmin = currentUser?.user_type === ROLES.MASTER_ADMIN || currentUser?.user_type === ROLES.MANAGER

  return (
    <div className="dashboard-main-body">
      <PageHeader
        title={`Edit User — ${form.user_name}`}
        breadcrumb={[{ label: 'Users', path: '/users' }, { label: 'Edit', active: true }]}
      />

      <div className="card">
        <div className="card-header border-bottom bg-base py-16 px-24 d-flex align-items-center justify-content-between">
          <h6 className="text-lg fw-semibold mb-0">Employee Code: {form.employee_id}</h6>
          <Link to="/departments" className="btn btn-sm btn-outline-secondary">
            Manage Departments
          </Link>
        </div>
        <div className="card-body p-24">
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-md-4">
              <label className="form-label fw-semibold">Full Name *</label>
              <input
                className="form-control"
                value={form.user_name || ''}
                onChange={(e) => setForm({ ...form, user_name: e.target.value })}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Email *</label>
              <input
                type="email"
                className="form-control"
                value={form.user_email || ''}
                onChange={(e) => setForm({ ...form, user_email: e.target.value })}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">Phone</label>
              <input
                className="form-control"
                value={form.phone_no || ''}
                onChange={(e) => setForm({ ...form, phone_no: e.target.value })}
              />
            </div>

            {isAdmin && (
              <>
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Role *</label>
                  <select
                    className="form-select"
                    value={form.user_type}
                    onChange={(e) => setForm({ ...form, user_type: Number(e.target.value) })}
                  >
                    {Object.entries(CREATION_ROLES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                    {/* Preserve existing role if legacy */}
                    {!(form.user_type in CREATION_ROLES) && (
                      <option value={form.user_type}>{ROLE_LABELS[form.user_type] || `Role ${form.user_type}`}</option>
                    )}
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-semibold">Department</label>
                  <select
                    className="form-select"
                    value={form.department_id || ''}
                    onChange={(e) => handleDepartmentChange(e.target.value)}
                  >
                    <option value="">-- Select Department --</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-semibold">Designation</label>
                  {designations.length > 0 ? (
                    <select
                      className="form-select"
                      value={form.designation_id || ''}
                      onChange={(e) => handleDesignationChange(e.target.value)}
                    >
                      <option value="">-- Select Designation --</option>
                      {designations.map((desig) => (
                        <option key={desig.id} value={desig.id}>
                          {desig.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      className="form-control"
                      value={form.designation || ''}
                      onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    />
                  )}
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-semibold">Monthly Salary (₹)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.salary}
                    onChange={(e) => setForm({ ...form, salary: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Target Hrs/Day</label>
                  <input
                    type="number"
                    step="0.5"
                    className="form-control"
                    value={form.productive_time}
                    onChange={(e) => setForm({ ...form, productive_time: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Paid Leave Balance</label>
                  <input
                    type="number"
                    step="0.5"
                    className="form-control"
                    value={form.paid_leave_balance}
                    onChange={(e) => setForm({ ...form, paid_leave_balance: e.target.value })}
                  />
                </div>
              </>
            )}

            <div className="col-12 mt-16">
              <h6 className="text-sm fw-semibold text-secondary-light">Banking &amp; Payroll Info</h6>
            </div>
            <div className="col-md-3">
              <label className="form-label">Bank Name</label>
              <input
                className="form-control"
                value={form.bank_name || ''}
                onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Account Holder</label>
              <input
                className="form-control"
                value={form.account_holder_name || ''}
                onChange={(e) => setForm({ ...form, account_holder_name: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Account No</label>
              <input
                className="form-control"
                value={form.account_no || ''}
                onChange={(e) => setForm({ ...form, account_no: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">IFSC Code</label>
              <input
                className="form-control"
                value={form.ifsc_code || ''}
                onChange={(e) => setForm({ ...form, ifsc_code: e.target.value })}
              />
            </div>

            <div className="col-12 mt-24">
              <button type="submit" className="btn btn-primary px-32" disabled={saving}>
                {saving ? 'Saving Changes...' : 'Save User Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
