import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { CREATION_ROLES, ROLES, useAuth } from '../context/AuthContext'
import PageHeader from '../components/common/PageHeader'

export default function UserAdd() {
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const [departments, setDepartments] = useState([])
  const [selectedDeptId, setSelectedDeptId] = useState('')
  const [designations, setDesignations] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [empIdManual, setEmpIdManual] = useState(false)

  const [form, setForm] = useState({
    employee_id: '',
    login_user_name: '',
    user_name: '',
    user_email: '',
    phone_no: '',
    salary: '0',
    productive_time: '8.0',
    password: '',
    user_type: 5,
    department_id: '',
    designation_id: '',
    designation: '',
    joining_date: '',
    paid_leave_balance: '0',
  })

  useEffect(() => {
    fetchDepartments()
  }, [])

  const fetchNextEmployeeId = async (deptId, joinDate, userType) => {
    try {
      const params = { user_type: userType || 5 }
      if (deptId) params.department_id = Number(deptId)
      if (joinDate) params.joining_date = joinDate
      const res = await api.get('/users/next-employee-id', { params })
      if (res.data?.employee_id) {
        setForm((prev) => ({ ...prev, employee_id: res.data.employee_id }))
      }
    } catch {
      // ignore preview error
    }
  }

  useEffect(() => {
    if (!empIdManual) {
      fetchNextEmployeeId(form.department_id, form.joining_date, form.user_type)
    }
  }, [form.department_id, form.joining_date, form.user_type, empIdManual])

  const fetchDepartments = async () => {
    try {
      const res = await api.get('/departments')
      setDepartments(res.data || [])
    } catch {
      toast.error('Failed to load departments')
    }
  }

  const handleDepartmentChange = (deptId) => {
    setSelectedDeptId(deptId)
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
    setSubmitting(true)
    try {
      await api.post('/users', {
        ...form,
        employee_id: form.employee_id.trim() || null,
        salary: Number(form.salary),
        productive_time: Number(form.productive_time),
        user_type: Number(form.user_type),
        paid_leave_balance: Number(form.paid_leave_balance),
        department_id: form.department_id ? Number(form.department_id) : null,
        designation_id: form.designation_id ? Number(form.designation_id) : null,
        designation: form.designation || null,
        joining_date: form.joining_date || null,
      })
      toast.success('User credentials created successfully!')
      navigate('/users')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create user')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="dashboard-main-body">
      <PageHeader
        title="Add New User"
        breadcrumb="Add User"
      />

      <div className="card">
        <div className="card-header border-bottom bg-base py-16 px-24 d-flex align-items-center justify-content-between">
          <h6 className="text-lg fw-semibold mb-0">Create Employee / Admin Credentials</h6>
          <Link to="/departments" className="btn btn-sm btn-outline-primary">
            + Manage Departments &amp; Designations
          </Link>
        </div>
        <div className="card-body p-24">
          <form onSubmit={handleSubmit} className="row g-3">
            {/* Primary Details */}
            <div className="col-md-4">
              <label className="form-label fw-semibold d-flex justify-content-between align-items-center">
                <span>Employee ID (Auto)</span>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none"
                  onClick={() => {
                    setEmpIdManual(false)
                    fetchNextEmployeeId(form.department_id, form.joining_date, form.user_type)
                  }}
                >
                  Auto-Generate
                </button>
              </label>
              <input
                className="form-control"
                placeholder="Auto-generated (e.g. ND-HR2612-01)"
                value={form.employee_id}
                onChange={(e) => {
                  setEmpIdManual(Boolean(e.target.value.trim()))
                  setForm({ ...form, employee_id: e.target.value })
                }}
              />
            </div>

            <div className="col-md-4">
              <label className="form-label fw-semibold">Login Username *</label>
              <input
                className="form-control"
                placeholder="Unique username for login"
                value={form.login_user_name}
                onChange={(e) => setForm({ ...form, login_user_name: e.target.value })}
                required
              />
            </div>

            <div className="col-md-4">
              <label className="form-label fw-semibold">Full Name *</label>
              <input
                className="form-control"
                placeholder="e.g. Rahul Sharma"
                value={form.user_name}
                onChange={(e) => setForm({ ...form, user_name: e.target.value })}
                required
              />
            </div>

            <div className="col-md-4">
              <label className="form-label fw-semibold">Email *</label>
              <input
                type="email"
                className="form-control"
                placeholder="employee@nerditia.com"
                value={form.user_email}
                onChange={(e) => setForm({ ...form, user_email: e.target.value })}
                required
              />
            </div>

            <div className="col-md-4">
              <label className="form-label fw-semibold">Phone Number</label>
              <input
                className="form-control"
                placeholder="10-digit mobile number"
                value={form.phone_no}
                onChange={(e) => setForm({ ...form, phone_no: e.target.value })}
              />
            </div>

            <div className="col-md-4">
              <label className="form-label fw-semibold">Password *</label>
              <input
                type="password"
                className="form-control"
                placeholder="Strong initial password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>

            {/* Role, Department & Designation Hierarchy */}
            <div className="col-md-4">
              <label className="form-label fw-semibold">System Access Role *</label>
              <select
                className="form-select"
                value={form.user_type}
                onChange={(e) => setForm({ ...form, user_type: Number(e.target.value) })}
              >
                {Object.entries(CREATION_ROLES)
                  .filter(([val]) => Number(val) !== ROLES.MASTER_ADMIN || currentUser?.user_type === ROLES.MASTER_ADMIN)
                  .map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
              </select>
              <small className="text-muted">Admin (full access), HR (people &amp; leaves), Employee (daily operations)</small>
            </div>

            <div className="col-md-4">
              <label className="form-label fw-semibold">Department *</label>
              <select
                className="form-select"
                value={selectedDeptId}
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
              <label className="form-label fw-semibold">Designation / Title *</label>
              {designations.length > 0 ? (
                <select
                  className="form-select"
                  value={form.designation_id}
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
                  placeholder={selectedDeptId ? 'No designations yet in this dept' : 'Select department first'}
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                />
              )}
            </div>

            {/* Compensation & Shift */}
            <div className="col-md-3">
              <label className="form-label fw-semibold">Monthly Salary (₹)</label>
              <input
                type="number"
                className="form-control"
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: e.target.value })}
              />
            </div>

            <div className="col-md-3">
              <label className="form-label fw-semibold">Target Productive Hrs/Day</label>
              <input
                type="number"
                step="0.5"
                className="form-control"
                value={form.productive_time}
                onChange={(e) => setForm({ ...form, productive_time: e.target.value })}
              />
            </div>

            <div className="col-md-3">
              <label className="form-label fw-semibold">Paid Leave Balance</label>
              <input
                type="number"
                step="0.5"
                className="form-control"
                value={form.paid_leave_balance}
                onChange={(e) => setForm({ ...form, paid_leave_balance: e.target.value })}
              />
            </div>

            <div className="col-md-3">
              <label className="form-label fw-semibold">Joining Date</label>
              <input
                type="date"
                className="form-control"
                value={form.joining_date}
                onChange={(e) => setForm({ ...form, joining_date: e.target.value })}
              />
            </div>

            <div className="col-12 mt-24">
              <button type="submit" className="btn btn-primary px-32" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create User Credentials'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
