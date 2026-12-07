import React, { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { CREATION_ROLES, ROLE_LABELS, ROLES, useAuth } from '../context/AuthContext'
import PageHeader from '../components/common/PageHeader'

export default function UserEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user: currentUser, hasPermission } = useAuth()
  const [form, setForm] = useState(null)
  const [departments, setDepartments] = useState([])
  const [designations, setDesignations] = useState([])
  const [saving, setSaving] = useState(false)
  const [newPass, setNewPass] = useState('')
  const [resettingPass, setResettingPass] = useState(false)

  const canSeeSalary = hasPermission('view_employee_salary_fields') || Number(currentUser?.user_id) === Number(id)
  const canManagePolicies = hasPermission('manage_user_policies')
  const canManageUsers = hasPermission('manage_users', true)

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
    const numOrNull = (v) =>
      v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v)
    const strOrNull = (v) => (v === '' || v === null || v === undefined ? null : String(v))
    try {
      const payload = {}
      if (canManageUsers || Number(currentUser?.user_id) === Number(id)) {
        Object.assign(payload, {
          user_name: form.user_name,
          user_email: form.user_email,
          phone_no: form.phone_no,
          designation: form.designation,
          department_id: form.department_id ? Number(form.department_id) : null,
          designation_id: form.designation_id ? Number(form.designation_id) : null,
          productive_time: Number(form.productive_time),
          user_type: Number(form.user_type),
          paid_leave_balance: Number(form.paid_leave_balance),
        })
      }
      if (canSeeSalary) {
        Object.assign(payload, {
          salary: Number(form.salary),
          bank_name: form.bank_name,
          account_holder_name: form.account_holder_name,
          account_no: form.account_no,
          ifsc_code: form.ifsc_code,
        })
      }
      if (canManagePolicies) {
        Object.assign(payload, {
          half_first_work_hours: numOrNull(form.half_first_work_hours),
          half_first_start_time: strOrNull(form.half_first_start_time),
          half_first_end_time: strOrNull(form.half_first_end_time),
          half_first_allowed_breaks:
            form.half_first_allowed_breaks === null || form.half_first_allowed_breaks === undefined
              ? null
              : String(form.half_first_allowed_breaks),
          half_second_work_hours: numOrNull(form.half_second_work_hours),
          half_second_start_time: strOrNull(form.half_second_start_time),
          half_second_end_time: strOrNull(form.half_second_end_time),
          half_second_allowed_breaks:
            form.half_second_allowed_breaks === null || form.half_second_allowed_breaks === undefined
              ? null
              : String(form.half_second_allowed_breaks),
          half_day_ot_buffer_hours: numOrNull(form.half_day_ot_buffer_hours),
          short_leave_ot_buffer_hours: numOrNull(form.short_leave_ot_buffer_hours),
          short_leave_can_cover:
            form.short_leave_can_cover === '' ||
            form.short_leave_can_cover === null ||
            form.short_leave_can_cover === undefined
              ? null
              : Number(form.short_leave_can_cover),
        })
      }
      await api.put(`/users/${id}`, payload)
      toast.success('User updated successfully!')
      navigate('/users')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Update failed')
    } finally {
      setSaving(false)
    }
  }

  if (!form) return <div className="card p-24">Loading user profile...</div>
  const isMasterAdminUser = currentUser?.user_type === ROLES.MASTER_ADMIN
  const isAdmin = isMasterAdminUser || canManageUsers || canManagePolicies
  const canEditOrgFields = canManageUsers && (Number(id) !== currentUser?.user_id || isMasterAdminUser)

  const handleAdminResetPassword = async (e) => {
    e.preventDefault()
    if (newPass.trim().length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    setResettingPass(true)
    try {
      await api.post(`/users/${id}/reset-password`, { new_password: newPass.trim() })
      toast.success('User password updated!')
      setNewPass('')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Password reset failed')
    } finally {
      setResettingPass(false)
    }
  }

  return (
    <div className="dashboard-main-body">
      <PageHeader
        title={`Edit User — ${form.user_name}`}
        breadcrumb="Edit User"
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

            {canEditOrgFields && (
              <>
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Role *</label>
                  <select
                    className="form-select"
                    value={form.user_type}
                    onChange={(e) => setForm({ ...form, user_type: Number(e.target.value) })}
                  >
                    {Object.entries(CREATION_ROLES)
                      .filter(([k]) => Number(k) !== ROLES.MASTER_ADMIN || isMasterAdminUser)
                      .map(([k, v]) => (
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

                {canSeeSalary && (
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">Monthly Salary (₹)</label>
                    <input
                      type="number"
                      className="form-control"
                      value={form.salary}
                      onChange={(e) => setForm({ ...form, salary: e.target.value })}
                    />
                  </div>
                )}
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

            {canSeeSalary && (
              <>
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
              </>
            )}

            {canEditOrgFields && canManagePolicies && (
              <div className="col-12 mt-20">
                <div className="border rounded p-20 bg-neutral-50">
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-16">
                    <div>
                      <h6 className="text-md fw-semibold mb-1">
                        Individual Half-Day &amp; Short Leave Policy Override (Optional)
                      </h6>
                      <small className="text-secondary-light">
                        Leave fields blank / Default to follow Company Office Settings. Setting values here overrides rules only for {form.user_name}.
                      </small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          half_first_work_hours: null,
                          half_first_start_time: null,
                          half_first_end_time: null,
                          half_first_allowed_breaks: null,
                          half_second_work_hours: null,
                          half_second_start_time: null,
                          half_second_end_time: null,
                          half_second_allowed_breaks: null,
                          half_day_ot_buffer_hours: null,
                          short_leave_ot_buffer_hours: null,
                          short_leave_can_cover: null,
                        }))
                      }
                    >
                      Reset All to Company Default
                    </button>
                  </div>

                  <div className="row g-3 mb-16">
                    <div className="col-md-4">
                      <label className="form-label fw-semibold text-sm">Half-Day OT Buffer (Hrs)</label>
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        max="4"
                        className="form-control"
                        placeholder="Company Default"
                        value={form.half_day_ot_buffer_hours ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, half_day_ot_buffer_hours: e.target.value })
                        }
                      />
                      <small className="text-muted">0 = work above Half-Day target paid immediately</small>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label fw-semibold text-sm">Short Leave OT Buffer (Hrs)</label>
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        max="4"
                        className="form-control"
                        placeholder="Company Default"
                        value={form.short_leave_ot_buffer_hours ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, short_leave_ot_buffer_hours: e.target.value })
                        }
                      />
                      <small className="text-muted">0 = immediate OT after Short Leave work target</small>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label fw-semibold text-sm">Can Cover Short Leave?</label>
                      <select
                        className="form-select"
                        value={
                          form.short_leave_can_cover === null || form.short_leave_can_cover === undefined
                            ? ''
                            : String(form.short_leave_can_cover)
                        }
                        onChange={(e) =>
                          setForm({
                            ...form,
                            short_leave_can_cover: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                      >
                        <option value="">Use Company Default</option>
                        <option value="1">Allow Covering Short Leave Hours</option>
                        <option value="0">Do Not Allow Cover</option>
                      </select>
                    </div>
                  </div>

                  <div className="row g-3">
                    {[
                      {
                        label: '1st Half Work Shift (Morning)',
                        hoursField: 'half_first_work_hours',
                        startField: 'half_first_start_time',
                        endField: 'half_first_end_time',
                        breaksField: 'half_first_allowed_breaks',
                      },
                      {
                        label: '2nd Half Work Shift (Afternoon)',
                        hoursField: 'half_second_work_hours',
                        startField: 'half_second_start_time',
                        endField: 'half_second_end_time',
                        breaksField: 'half_second_allowed_breaks',
                      },
                    ].map((hc) => {
                      const isCustomBreaks = form[hc.breaksField] !== null && form[hc.breaksField] !== undefined
                      const brkSet = new Set(
                        String(form[hc.breaksField] || '')
                          .split(',')
                          .map((s) => s.trim().toLowerCase())
                          .filter(Boolean)
                      )
                      return (
                        <div key={hc.hoursField} className="col-md-6">
                          <div className="card border p-14 mb-0">
                            <h6 className="text-sm fw-semibold mb-10">{hc.label}</h6>
                            <div className="row g-2">
                              <div className="col-4">
                                <label className="form-label text-xs">Work Hours</label>
                                <input
                                  type="number"
                                  step="0.25"
                                  min="0.5"
                                  max="12"
                                  className="form-control form-control-sm"
                                  placeholder="Default"
                                  value={form[hc.hoursField] ?? ''}
                                  onChange={(e) => setForm({ ...form, [hc.hoursField]: e.target.value })}
                                />
                              </div>
                              <div className="col-4">
                                <label className="form-label text-xs">From</label>
                                <input
                                  type="time"
                                  className="form-control form-control-sm"
                                  value={form[hc.startField] || ''}
                                  onChange={(e) => setForm({ ...form, [hc.startField]: e.target.value })}
                                />
                              </div>
                              <div className="col-4">
                                <label className="form-label text-xs">To</label>
                                <input
                                  type="time"
                                  className="form-control form-control-sm"
                                  value={form[hc.endField] || ''}
                                  onChange={(e) => setForm({ ...form, [hc.endField]: e.target.value })}
                                />
                              </div>
                              <div className="col-12 mt-2">
                                <div className="d-flex align-items-center justify-content-between mb-1">
                                  <span className="text-xs fw-semibold">Allowed Breaks</span>
                                  <button
                                    type="button"
                                    className={`btn btn-xs ${isCustomBreaks ? 'btn-primary-600' : 'btn-outline-secondary'}`}
                                    onClick={() =>
                                      setForm((p) => ({
                                        ...p,
                                        [hc.breaksField]: isCustomBreaks ? null : '',
                                      }))
                                    }
                                  >
                                    {isCustomBreaks ? 'Custom (Click for Default)' : 'Using Company Default (Customize)'}
                                  </button>
                                </div>
                                {isCustomBreaks && (
                                  <div className="d-flex flex-wrap gap-2 mt-1">
                                    {[
                                      { key: 'lunch', label: 'Lunch' },
                                      { key: 'power1', label: 'Power 1' },
                                      { key: 'power2', label: 'Power 2' },
                                    ].map((bOpt) => (
                                      <label key={bOpt.key} className="form-check form-check-inline mb-0 text-xs">
                                        <input
                                          className="form-check-input"
                                          type="checkbox"
                                          checked={brkSet.has(bOpt.key)}
                                          onChange={() => {
                                            const next = new Set(brkSet)
                                            if (next.has(bOpt.key)) next.delete(bOpt.key)
                                            else next.add(bOpt.key)
                                            setForm((p) => ({
                                              ...p,
                                              [hc.breaksField]: ['lunch', 'power1', 'power2']
                                                .filter((k) => next.has(k))
                                                .join(','),
                                            }))
                                          }}
                                        />
                                        <span>{bOpt.label}</span>
                                      </label>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="col-12 mt-24">
              <button type="submit" className="btn btn-primary px-32" disabled={saving}>
                {saving ? 'Saving Changes...' : 'Save User Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {isMasterAdminUser && (
        <div className="card mt-24">
          <div className="card-header border-bottom bg-base py-16 px-24">
            <h6 className="text-lg fw-semibold mb-0">Master Admin — Reset User Password</h6>
          </div>
          <div className="card-body p-24">
            <form onSubmit={handleAdminResetPassword} className="row g-3 align-items-end">
              <div className="col-md-5">
                <label className="form-label fw-semibold">New Password (min 6 chars)</label>
                <input
                  type="password"
                  className="form-control"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  required
                />
              </div>
              <div className="col-md-3">
                <button type="submit" className="btn btn-warning-600" disabled={resettingPass}>
                  {resettingPass ? 'Updating...' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
