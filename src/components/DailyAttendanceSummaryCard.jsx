import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useAutoRefresh } from '../context/SyncContext'
import { getLocalDateString } from '../utils/date'

export default function DailyAttendanceSummaryCard({ showTable = true }) {
  const { hasPermission } = useAuth()
  const navigate = useNavigate()
  const canView = hasPermission('view_other_attendance')
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString())
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')

  const load = useCallback(
    async (silent = false) => {
      if (!canView) return
      if (!silent) setLoading(true)
      try {
        const res = await api.get('/admin/attendance/daily-summary', {
          params: { date: selectedDate },
        })
        setSummary(res.data || null)
      } catch {
        // Ignore transient network errors
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [canView, selectedDate]
  )

  useEffect(() => {
    load()
  }, [load])

  useAutoRefresh(
    ['attendance', 'leaves', 'missed_punch', 'holidays', 'users'],
    () => load(true),
    canView
  )

  if (!canView) return null

  const c = summary?.counts || {}
  const employees = summary?.employees || []
  const filtered = employees.filter((e) => {
    if (statusFilter === 'all') return true
    if (statusFilter === 'present') return Boolean(e.in_time) && e.status_code !== 'absent'
    if (statusFilter === 'absent') return e.status_code === 'absent'
    if (statusFilter === 'leave') return ['leave', 'half_leave', 'short_leave'].includes(e.status_code)
    if (statusFilter === 'on_break') return Boolean(e.active_break_type)
    if (statusFilter === 'missed') return Boolean(e.missed_punch_out)
    if (statusFilter === 'not_marked') return e.status_code === 'not_marked'
    return true
  })

  return (
    <div className="card radius-12 border-0 shadow-sm mb-24">
      <div className="card-header bg-base border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2 py-12 px-20">
        <div>
          <h6 className="mb-2 fw-semibold">
            Daily Attendance Report {summary?.is_today ? '(Live Today)' : `(${selectedDate})`}
          </h6>
          <small className="text-secondary-light">
            {summary?.holiday_name
              ? `Holiday: ${summary.holiday_name}`
              : summary?.is_week_off
                ? 'Configured Week Off'
                : 'Real-time team attendance breakdown — select any past date to inspect history.'}
          </small>
        </div>
        <div className="d-flex align-items-center gap-2">
          <input
            type="date"
            className="form-control form-control-sm"
            style={{ width: 160 }}
            value={selectedDate}
            max={getLocalDateString()}
            onChange={(e) => setSelectedDate(e.target.value || getLocalDateString())}
          />
          {selectedDate !== getLocalDateString() && (
            <button
              type="button"
              className="btn btn-xs btn-outline-primary"
              onClick={() => setSelectedDate(getLocalDateString())}
            >
              Today
            </button>
          )}
        </div>
      </div>

      <div className="card-body p-20">
        {loading && !summary ? (
          <div className="text-center py-16 text-secondary-light">Loading daily report...</div>
        ) : (
          <>
            <div className="row g-3 mb-16">
              {[
                { key: 'all', label: 'Total Staff', val: c.total_staff ?? 0, cls: 'bg-neutral-100 text-dark', route: '/users', perm: 'manage_users' },
                { key: 'present', label: 'Present', val: c.present ?? 0, cls: 'bg-success-focus text-success-main', route: '/admin/attendance', perm: 'view_other_attendance' },
                { key: 'absent', label: 'Absent', val: c.absent ?? 0, cls: 'bg-danger-focus text-danger-main', route: '/admin/attendance', perm: 'view_other_attendance' },
                { key: 'leave', label: 'Leave / Half / Short', val: (c.on_leave ?? 0) + (c.half_day ?? 0) + (c.short_leave ?? 0), cls: 'bg-warning-focus text-warning-main', route: '/leave-requests', perm: 'manage_leaves' },
                { key: 'on_break', label: 'On Break Now', val: c.on_break ?? 0, cls: 'bg-info-focus text-info-main', route: '/break-queue', perm: 'view_break_queue' },
                { key: 'missed', label: 'Missed OUT', val: c.missed_punch_out ?? 0, cls: 'bg-danger-focus text-danger-main', route: '/missed-punch-queue', perm: 'manage_missed_punch' },
                { key: 'not_marked', label: 'Not Marked', val: c.not_marked ?? 0, cls: 'bg-neutral-100 text-secondary-light', route: '/admin/attendance', perm: 'view_other_attendance' },
              ].map((stat) => (
                <div className="col-6 col-md-4 col-xl" key={stat.key}>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter(stat.key)
                      if (stat.route && (!stat.perm || hasPermission(stat.perm))) {
                        navigate(stat.route)
                      }
                    }}
                    className={`w-100 text-start p-12 radius-10 border ${statusFilter === stat.key ? 'border-primary-600' : 'border-transparent'} ${stat.cls}`}
                  >
                    <div className="text-xs fw-medium opacity-75">{stat.label}</div>
                    <div className="fs-5 fw-bold mt-2">{stat.val}</div>
                  </button>
                </div>
              ))}
            </div>

            {((c.yesterday_missed_out ?? 0) > 0 || (c.pending_missed_fix_requests ?? 0) > 0) && (
              <div className="alert alert-danger py-8 px-14 mb-16 d-flex flex-wrap align-items-center justify-content-between gap-2">
                <span className="text-sm fw-medium">
                  Yesterday Missed Punch-Out: <strong>{c.yesterday_missed_out ?? 0}</strong> • Pending Fix Requests:{' '}
                  <strong>{c.pending_missed_fix_requests ?? 0}</strong>
                </span>
                {hasPermission('manage_missed_punch') && (
                  <button
                    type="button"
                    className="btn btn-xs btn-danger"
                    onClick={() => navigate('/missed-punch-queue')}
                  >
                    Open Missed Punch-Out Queue
                  </button>
                )}
              </div>
            )}

            {showTable && (
              <div className="table-responsive" style={{ maxHeight: 320 }}>
                <table className="table bordered-table table-sm mb-0">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Status</th>
                      <th>Punch IN</th>
                      <th>Punch OUT</th>
                      <th>Worked</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center text-secondary-light py-16">
                          No employees match this filter for {selectedDate}.
                        </td>
                      </tr>
                    ) : (
                      filtered.map((emp) => (
                        <tr key={emp.employee_id}>
                          <td>
                            <div className="fw-semibold">{emp.user_name}</div>
                            <small className="text-secondary-light">
                              {emp.employee_id}
                              {emp.department_name ? ` • ${emp.department_name}` : ''}
                            </small>
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                emp.in_time
                                  ? 'bg-success-focus text-success-main'
                                  : emp.status_code === 'absent'
                                    ? 'bg-danger-focus text-danger-main'
                                    : 'bg-warning-focus text-warning-main'
                              }`}
                            >
                              {emp.status_label}
                            </span>
                          </td>
                          <td>{emp.in_time || '-'}</td>
                          <td>{emp.out_time || '-'}</td>
                          <td>{emp.worked_hours ? `${emp.worked_hours}h` : '-'}</td>
                          <td>
                            {emp.active_break_type && (
                              <span className="badge bg-info-focus text-info-main me-1">
                                On {emp.active_break_type}
                              </span>
                            )}
                            {emp.missed_punch_out && (
                              <span className="badge bg-danger-focus text-danger-main">Missed OUT</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
