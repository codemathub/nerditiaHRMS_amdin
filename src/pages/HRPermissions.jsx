import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLES, useAuth } from '../context/AuthContext'
import PageHeader from '../components/common/PageHeader'
import LoadingState from '../components/common/LoadingState'

const CATEGORY_ORDER = [
  'Office & Policies',
  'Attendance',
  'Payroll & Users',
  'Analytics & Operations',
]

export default function HRPermissions() {
  const { user, refreshUser } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [permissions, setPermissions] = useState({})
  const [catalog, setCatalog] = useState([])

  const isMasterAdmin = Number(user?.user_type) === ROLES.MASTER_ADMIN

  const loadPermissions = async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/hr-permissions')
      setPermissions(res.data?.permissions || {})
      setCatalog(res.data?.catalog || [])
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to load HR permissions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isMasterAdmin) loadPermissions()
    else setLoading(false)
  }, [isMasterAdmin])

  const toggleKey = (key) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const applyPreset = (mode) => {
    const next = {}
    for (const item of catalog) {
      if (mode === 'all') {
        next[item.key] = true
      } else if (mode === 'readonly') {
        next[item.key] = [
          'view_other_attendance',
          'view_break_queue',
          'view_salary_report',
          'view_hr_performance',
          'view_eod_reports',
        ].includes(item.key)
      } else {
        next[item.key] = Boolean(item.default)
      }
    }
    setPermissions(next)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await api.put('/admin/hr-permissions', { permissions })
      setPermissions(res.data?.permissions || permissions)
      toast.success('HR feature permissions saved & applied!')
      refreshUser().catch(() => {})
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save HR permissions')
    } finally {
      setSaving(false)
    }
  }

  if (!isMasterAdmin) {
    return (
      <div className="alert alert-danger m-24">
        Only Master Admin can configure HR permissions and access controls.
      </div>
    )
  }

  if (loading) return <LoadingState text="Loading HR feature controls..." />

  const enabledCount = Object.values(permissions).filter(Boolean).length

  return (
    <div>
      <PageHeader
        title="HR Permissions & Feature Access"
        breadcrumb="HR Access Control"
        actions={
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() => applyPreset('default')}
            >
              Recommended Default
            </button>
            <button
              type="button"
              className="btn btn-outline-info btn-sm"
              onClick={() => applyPreset('readonly')}
            >
              View-Only HR
            </button>
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              onClick={() => applyPreset('all')}
            >
              Enable All ({catalog.length})
            </button>
            <button
              type="button"
              className="btn btn-primary-600 btn-sm d-inline-flex align-items-center gap-2"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? (
                <>
                  <span className="spinner-border spinner-border-sm"></span>
                  Saving...
                </>
              ) : (
                <>
                  <iconify-icon icon="solar:diskette-bold"></iconify-icon>
                  Save Permissions ({enabledCount}/{catalog.length})
                </>
              )}
            </button>
          </div>
        }
      />

      <div className="alert alert-info py-12 px-16 mb-24 text-sm">
        <strong>Master Admin Control:</strong> Decide exactly what HR can access across Office Settings, Attendance logs, Salary reports, Payroll fields, Leave approvals, User management, and Performance analytics. Non-Admin/non-HR employees are always blocked from Office Settings &amp; HR pages.
      </div>

      <div className="row gy-4">
        {CATEGORY_ORDER.map((category) => {
          const items = catalog.filter((c) => c.category === category)
          if (items.length === 0) return null
          return (
            <div key={category} className="col-lg-6">
              <div className="card radius-12 h-100">
                <div className="card-header border-bottom d-flex align-items-center justify-content-between">
                  <h6 className="mb-0 fw-semibold">{category}</h6>
                  <span className="badge bg-primary-light text-primary-600 px-10 py-4">
                    {items.filter((i) => permissions[i.key]).length} / {items.length} Enabled
                  </span>
                </div>
                <div className="card-body p-20 d-flex flex-column gap-3">
                  {items.map((item) => {
                    const checked = Boolean(permissions[item.key])
                    const isSensitive =
                      item.key === 'access_office_settings' || item.key === 'edit_other_attendance'
                    return (
                      <div
                        key={item.key}
                        className={`p-14 border radius-8 d-flex align-items-start justify-content-between gap-3 ${
                          checked ? 'bg-primary-50 border-primary-subtle' : 'bg-neutral-50'
                        }`}
                      >
                        <div className="flex-grow-1">
                          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                            <span className="fw-semibold text-sm">{item.label}</span>
                            {isSensitive && (
                              <span className="badge bg-warning-focus text-warning-main text-xs">
                                Admin Sensitive
                              </span>
                            )}
                          </div>
                          <small className="text-secondary-light d-block">
                            {item.description}
                          </small>
                        </div>
                        <div className="form-check form-switch m-0 pt-1">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            id={`hr_perm_${item.key}`}
                            checked={checked}
                            onChange={() => toggleKey(item.key)}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
