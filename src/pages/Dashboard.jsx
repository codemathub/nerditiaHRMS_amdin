import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Chart from 'react-apexcharts'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLES, ROLE_LABELS, useAuth } from '../context/AuthContext'
import { useAutoRefresh } from '../context/SyncContext'
import AttendanceBar from '../components/AttendanceBar'
import DailyAttendanceSummaryCard from '../components/DailyAttendanceSummaryCard'
import PageHeader from '../components/common/PageHeader'
import StatusBadge from '../components/common/StatusBadge'
import { formatLeaveTypeLabel } from '../components/common/LeaveAttendanceCell'
import ImagePreviewModal, { isImageFile } from '../components/common/ImagePreviewModal'
import { getLocalDateString } from '../utils/date'

function calcShortDurationHours(startStr, endStr) {
  if (!startStr || !endStr) return 0
  const [sh, sm] = startStr.split(':').map(Number)
  const [eh, em] = endStr.split(':').map(Number)
  if ([sh, sm, eh, em].some(Number.isNaN)) return 0
  const diffMin = eh * 60 + em - (sh * 60 + sm)
  return diffMin > 0 ? Number((diffMin / 60).toFixed(2)) : 0
}

function addMinutesToHHMM(hhmm, deltaMinutes) {
  const [h, m] = String(hhmm || '09:30').split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm || '09:30'
  const total = Math.max(0, Math.min(23 * 60 + 59, h * 60 + m + Math.round(deltaMinutes)))
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export default function Dashboard() {
  const { user, refreshUser, hasPermission } = useAuth()
  const [taskStats, setTaskStats] = useState(null)
  const [summary, setSummary] = useState(null)
  const [myLeaves, setMyLeaves] = useState([])
  const [shiftSettings, setShiftSettings] = useState(null)
  const [markedInToday, setMarkedInToday] = useState(false)
  const [leaveForm, setLeaveForm] = useState({
    from_date: '',
    to_date: '',
    leave_type: 'full',
    is_paid: 1,
    half_slot: 'first_half',
    short_start_time: '16:30',
    short_end_time: '18:30',
    reason: '',
  })
  const [leaveFile, setLeaveFile] = useState(null)
  const [submittingLeave, setSubmittingLeave] = useState(false)
  const [leavePreview, setLeavePreview] = useState(null)
  const [previewImg, setPreviewImg] = useState(null)
  const [todayInTime, setTodayInTime] = useState(null)

  const isEmployee = Number(user?.user_type) !== ROLES.MASTER_ADMIN
  const isAdminOrHR = [ROLES.MASTER_ADMIN, ROLES.HR, ROLES.MANAGER].includes(user?.user_type)

  const loadDashboard = async () => {
    try {
      const reqs = [
        api.get('/tasks/dashboard-stats'),
        api.get('/tasks/dashboard-summary'),
      ]
      if (isEmployee) {
        reqs.push(api.get('/leaves/my'))
        reqs.push(api.get('/attendance/today'))
      }
      const results = await Promise.all(reqs)
      setTaskStats(results[0].data)
      setSummary(results[1].data)
      if (isEmployee && results[2]) {
        setMyLeaves(results[2].data || [])
      }
      if (isEmployee && results[3]) {
        const inTimeStr = results[3].data?.attendance?.in_time || null
        const punchedIn = Boolean(inTimeStr)
        if (results[3].data?.settings) setShiftSettings(results[3].data.settings)
        setTodayInTime(inTimeStr)
        setMarkedInToday(punchedIn)
        if (punchedIn) {
          setLeaveForm((prev) => ({
            ...prev,
            leave_type: prev.leave_type === 'full' ? 'half' : prev.leave_type,
            half_slot: prev.half_slot === 'first_half' ? 'second_half' : prev.half_slot,
          }))
        }
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  useAutoRefresh(['attendance', 'leaves', 'tasks', 'missed_punch', 'holidays', 'settings'], loadDashboard)

  const shortHoursPreview = calcShortDurationHours(
    leaveForm.short_start_time,
    leaveForm.short_end_time
  )

  useEffect(() => {
    if (!isEmployee || !leaveForm.from_date || !leaveForm.to_date || leaveForm.to_date < leaveForm.from_date) {
      setLeavePreview(null)
      return
    }
    let cancelled = false
    api
      .get('/leaves/preview', {
        params: {
          from_date: leaveForm.from_date,
          to_date: leaveForm.to_date,
          leave_type: leaveForm.leave_type,
          is_paid: leaveForm.is_paid,
          short_hours: leaveForm.leave_type === 'short' ? shortHoursPreview : 0,
          ...(leaveForm.leave_type === 'short'
            ? {
                short_start_time: leaveForm.short_start_time,
                short_end_time: leaveForm.short_end_time,
              }
            : {}),
        },
      })
      .then((res) => {
        if (!cancelled) setLeavePreview(res.data)
      })
      .catch(() => {
        if (!cancelled) setLeavePreview(null)
      })
    return () => {
      cancelled = true
    }
  }, [
    isEmployee,
    leaveForm.from_date,
    leaveForm.to_date,
    leaveForm.leave_type,
    leaveForm.is_paid,
    leaveForm.short_start_time,
    leaveForm.short_end_time,
    shortHoursPreview,
  ])

  const handleLeaveSubmit = async (e) => {
    e.preventDefault()
    if (leavePreview && !leavePreview.can_submit) {
      toast.error(leavePreview.error || 'Cannot apply for leave on Saturday, Sunday (Week Off) or Holiday.')
      return
    }
    if (leaveForm.leave_type === 'short' && shortHoursPreview <= 0) {
      toast.error('Short leave end time must be after start time')
      return
    }
    setSubmittingLeave(true)
    try {
      let attachmentUrl = null
      if (leaveFile) {
        const fd = new FormData()
        fd.append('file', leaveFile)
        const upRes = await api.post('/leaves/upload-attachment', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        attachmentUrl = upRes.data?.url || null
      }

      const payload = {
        from_date: leaveForm.from_date,
        to_date: leaveForm.to_date,
        leave_type: leaveForm.leave_type,
        is_paid: leaveForm.is_paid,
        reason: leaveForm.reason,
        attachment_url: attachmentUrl,
      }
      if (leaveForm.leave_type === 'half') {
        payload.half_slot = leaveForm.half_slot
      } else if (leaveForm.leave_type === 'short') {
        payload.short_start_time = leaveForm.short_start_time
        payload.short_end_time = leaveForm.short_end_time
        payload.short_hours = shortHoursPreview
      }

      await api.post('/leaves/request', payload)
      toast.success('Leave request submitted!')
      setLeaveForm({
        from_date: '',
        to_date: '',
        leave_type: 'full',
        is_paid: 1,
        half_slot: 'first_half',
        short_start_time: '14:00',
        short_end_time: '16:00',
        reason: '',
      })
      setLeaveFile(null)
      loadDashboard()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit leave request')
    } finally {
      setSubmittingLeave(false)
    }
  }

  const handleCancelMyLeave = async (id) => {
    if (!window.confirm(`Cancel leave request #${id}? Once cancelled, it cannot be approved.`)) return
    try {
      await api.post(`/leaves/${id}/cancel`)
      toast.success('Leave request cancelled')
      loadDashboard()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not cancel leave')
    }
  }

  const handleTakePaidLeave = async () => {
    if (!window.confirm('Apply 1 Paid Leave for today?')) return
    try {
      await api.post('/leaves/take-paid', { leave_duration: 'full' })
      toast.success('Paid leave applied for today!')
      refreshUser()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not apply paid leave')
    }
  }

  const chartSeries = [
    taskStats?.assigned ?? 0,
    taskStats?.in_progress ?? 0,
    taskStats?.submitted ?? 0,
    taskStats?.completed ?? 0,
    taskStats?.revision ?? 0,
  ]
  const hasTasks = chartSeries.some((v) => v > 0)

  const chartOptions = {
    chart: { type: 'donut' },
    labels: ['Assigned', 'In Progress', 'Submitted', 'Completed', 'Revision'],
    colors: ['#94a3b8', '#0ea5e9', '#6366f1', '#22c55e', '#ef4444'],
    legend: { position: 'bottom' },
    dataLabels: { enabled: true },
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`Welcome back, ${user?.user_name} (${ROLE_LABELS[user?.user_type] || 'Staff'})`}
        breadcrumb="Overview"
      />

      {isEmployee && <AttendanceBar onUpdated={() => { refreshUser(); loadDashboard(); }} />}

      <DailyAttendanceSummaryCard showTable={true} />

      {/* Summary Cards */}
      <div className="row row-cols-xxxl-4 row-cols-lg-4 row-cols-sm-2 row-cols-1 gy-4 mb-24">
        <div className="col">
          <div className="card shadow-none border bg-gradient-start-1 h-100">
            <div className="card-body p-20 d-flex align-items-center justify-content-between">
              <div>
                <p className="fw-medium text-primary-light mb-1">Total Tasks</p>
                <h5 className="mb-0">{taskStats?.total ?? 0}</h5>
              </div>
              <span className="w-48-px h-48-px bg-primary-600 text-white rounded-circle d-flex justify-content-center align-items-center">
                <iconify-icon icon="solar:checklist-minimalistic-bold" className="text-2xl"></iconify-icon>
              </span>
            </div>
          </div>
        </div>

        <div className="col">
          <div className="card shadow-none border bg-gradient-start-2 h-100">
            <div className="card-body p-20 d-flex align-items-center justify-content-between">
              <div>
                <p className="fw-medium text-primary-light mb-1">In Progress</p>
                <h5 className="mb-0">{taskStats?.in_progress ?? 0}</h5>
              </div>
              <span className="w-48-px h-48-px bg-info-600 text-white rounded-circle d-flex justify-content-center align-items-center">
                <iconify-icon icon="solar:refresh-circle-bold" className="text-2xl"></iconify-icon>
              </span>
            </div>
          </div>
        </div>

        <div className="col">
          <div className="card shadow-none border bg-gradient-start-3 h-100">
            <div className="card-body p-20 d-flex align-items-center justify-content-between">
              <div>
                <p className="fw-medium text-primary-light mb-1">Completed Tasks</p>
                <h5 className="mb-0">{taskStats?.completed ?? 0}</h5>
              </div>
              <span className="w-48-px h-48-px bg-success-600 text-white rounded-circle d-flex justify-content-center align-items-center">
                <iconify-icon icon="solar:check-circle-bold" className="text-2xl"></iconify-icon>
              </span>
            </div>
          </div>
        </div>

        <div className="col">
          <div className="card shadow-none border bg-gradient-start-4 h-100">
            <div className="card-body p-20">
              {isEmployee ? (
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <p className="fw-medium text-primary-light mb-1">Paid Leave Balance</p>
                    <h5 className="mb-0">{user?.paid_leave_balance ?? 0} days</h5>
                  </div>
                  {markedInToday ? (
                    <span className="badge bg-warning-focus text-warning-main px-8 py-6">
                      Marked IN (Half / Short Only)
                    </span>
                  ) : (
                    <button className="btn btn-xs btn-primary-600" onClick={handleTakePaidLeave}>
                      Use Today
                    </button>
                  )}
                </div>
              ) : hasPermission('manage_leaves', true) ? (
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <p className="fw-medium text-primary-light mb-1">Pending Leaves</p>
                    <h5 className="mb-0">{summary?.pending_leaves_count ?? 0}</h5>
                  </div>
                  <Link to="/leave-requests" className="btn btn-xs btn-primary-600">
                    Review
                  </Link>
                </div>
              ) : (
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <p className="fw-medium text-primary-light mb-1">My Leave Balance</p>
                    <h5 className="mb-0">{user?.paid_leave_balance ?? 0} days</h5>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Operations Row */}
      <div className="row gy-4 mb-24">
        <div className="col-lg-5">
          <div className="card h-100 radius-12">
            <div className="card-header">
              <h6 className="mb-0 fw-semibold">Task Status Overview</h6>
            </div>
            <div className="card-body d-flex align-items-center justify-content-center">
              {hasTasks ? (
                <Chart options={chartOptions} series={chartSeries} type="donut" width="320" />
              ) : (
                <div className="text-center py-24 text-secondary-light">
                  <iconify-icon icon="solar:chart-outline" className="text-4xl mb-8"></iconify-icon>
                  <p className="mb-0 text-sm">No tasks assigned yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card h-100 radius-12">
            <div className="card-header">
              <h6 className="mb-0 fw-semibold">Quick Actions &amp; Daily Status</h6>
            </div>
            <div className="card-body d-flex flex-column gap-3 justify-content-center">
              {isEmployee && (
                <div className="p-16 border radius-8 d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div>
                    <h6 className="text-md mb-2">Today&apos;s EOD Report</h6>
                    <span className={`badge ${summary?.my_eod_submitted_today ? 'bg-success-focus text-success-main' : 'bg-warning-focus text-warning-main'}`}>
                      {summary?.my_eod_submitted_today ? 'Submitted Today ✓' : 'Not Submitted Yet'}
                    </span>
                  </div>
                  <Link to="/eod/submit" className="btn btn-sm btn-primary-600">
                    {summary?.my_eod_submitted_today ? 'Update EOD' : 'Submit EOD'}
                  </Link>
                </div>
              )}

              {hasPermission('manage_petty_cash', true) && (
                <div className="p-16 border radius-8 d-flex align-items-center justify-content-between">
                  <div>
                    <span className="text-secondary-light text-sm d-block">Pending Petty Cash Claims</span>
                    <h6 className="mb-0">{summary?.pending_petty_cash_count ?? 0}</h6>
                  </div>
                  <Link to="/petty-cash" className="btn btn-sm btn-outline-primary">Open Ledger</Link>
                </div>
              )}
              {hasPermission('view_eod_reports', true) && (
                <div className="p-16 border radius-8 d-flex align-items-center justify-content-between">
                  <div>
                    <span className="text-secondary-light text-sm d-block">EOD Reports Submitted Today</span>
                    <h6 className="mb-0">{summary?.today_eods_count ?? 0}</h6>
                  </div>
                  <Link to="/eod/list" className="btn btn-sm btn-outline-primary">View All EODs</Link>
                </div>
              )}

              <div className="d-flex flex-wrap gap-2">
                {hasPermission('view_salary_report') && (
                  <Link to="/admin/report" className="btn btn-primary-600">Company Salary Report</Link>
                )}
                {hasPermission('view_other_attendance') && (
                  <Link to="/admin/attendance" className="btn btn-outline-primary">Manage Attendance</Link>
                )}
                {hasPermission('view_hr_performance') && (
                  <Link to="/hr/performance" className="btn btn-outline-success">Performance Check</Link>
                )}
                {(hasPermission('manage_users', true) || hasPermission('view_employee_salary_fields') || hasPermission('manage_user_policies')) && (
                  <Link to="/users" className="btn btn-outline-secondary">Staff Directory</Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Employee Leave Request Form & My Leave History / Discussions */}
      {isEmployee && (
        <>
          <div className="card radius-12 mb-24">
            <div className="card-header">
              <h6 className="mb-0 fw-semibold">Apply for Leave</h6>
            </div>
            <div className="card-body">
              <form onSubmit={handleLeaveSubmit} className="row g-3">
                <div className="col-md-3">
                  <label className="form-label">From Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={leaveForm.from_date}
                    onChange={(e) =>
                      setLeaveForm({
                        ...leaveForm,
                        from_date: e.target.value,
                        to_date:
                          leaveForm.leave_type !== 'full' || !leaveForm.to_date
                            ? e.target.value
                            : leaveForm.to_date,
                      })
                    }
                    required
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label">To Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={leaveForm.to_date}
                    onChange={(e) => setLeaveForm({ ...leaveForm, to_date: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Duration</label>
                  <select
                    className="form-select"
                    value={leaveForm.leave_type}
                    onChange={(e) => setLeaveForm({ ...leaveForm, leave_type: e.target.value })}
                  >
                    {!(markedInToday && leaveForm.from_date <= getLocalDateString() && getLocalDateString() <= leaveForm.to_date) && (
                      <option value="full">Full Day</option>
                    )}
                    <option value="half">Half Day</option>
                    <option value="short">Short Leave</option>
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label">Pay Type</label>
                  <select
                    className="form-select"
                    value={leaveForm.is_paid}
                    onChange={(e) => setLeaveForm({ ...leaveForm, is_paid: Number(e.target.value) })}
                  >
                    <option value={1}>Paid Leave</option>
                    <option value={0}>Unpaid (LOP)</option>
                  </select>
                </div>

                {/* Half Day Slot Choice */}
                {leaveForm.leave_type === 'half' && (() => {
                  const todayStr = getLocalDateString()
                  const includesToday = Boolean(
                    leaveForm.from_date &&
                      leaveForm.to_date &&
                      leaveForm.from_date <= todayStr &&
                      leaveForm.to_date >= todayStr
                  )
                  let morningCheckedIn = false
                  if (todayInTime && includesToday) {
                    const secStart = shiftSettings?.half_second_start_time || '14:00'
                    const [sh, sm] = secStart.split(':').map(Number)
                    const inDt = new Date(todayInTime)
                    const inM = inDt.getHours() * 60 + inDt.getMinutes()
                    if (!Number.isNaN(sh) && !Number.isNaN(inM) && inM < sh * 60 + (sm || 0)) {
                      morningCheckedIn = true
                    }
                  }
                  const effectiveSlot =
                    morningCheckedIn && leaveForm.half_slot === 'first_half'
                      ? 'second_half'
                      : leaveForm.half_slot
                  return (
                    <div className="col-md-6">
                      <label className="form-label fw-semibold text-primary-600">Select Half Day Slot *</label>
                      <select
                        className="form-select border-primary"
                        value={effectiveSlot}
                        onChange={(e) => setLeaveForm({ ...leaveForm, half_slot: e.target.value })}
                      >
                        <option value="first_half" disabled={morningCheckedIn}>
                          1st Half Leave (Work {shiftSettings?.half_second_start_time || '14:00'}–{shiftSettings?.half_second_end_time || '18:30'}, {shiftSettings?.half_second_work_hours ?? 4}h)
                          {morningCheckedIn ? ' — Unavailable (Checked in this morning)' : ''}
                        </option>
                        <option value="second_half">
                          2nd Half Leave (Work {shiftSettings?.half_first_start_time || '09:30'}–{shiftSettings?.half_first_end_time || '13:30'}, {shiftSettings?.half_first_work_hours ?? 4}h)
                        </option>
                      </select>
                      <small className="text-secondary-light d-block mt-1">
                        Allowed Breaks:{' '}
                        {(effectiveSlot === 'first_half'
                          ? shiftSettings?.half_second_allowed_breaks ?? 'power2'
                          : shiftSettings?.half_first_allowed_breaks ?? '') || 'None'}
                      </small>
                      {morningCheckedIn && (
                        <small className="text-warning-main d-block mt-1 fw-medium">
                          You checked in this morning — only 2nd Half Leave or Short Leave is allowed for today.
                        </small>
                      )}
                    </div>
                  )
                })()}

                {/* Short Leave Timing Picker */}
                {leaveForm.leave_type === 'short' && (
                  <>
                    <div className="col-md-3">
                      <label className="form-label fw-semibold text-primary-600">From Time *</label>
                      <input
                        type="time"
                        className="form-control border-primary"
                        value={leaveForm.short_start_time}
                        onChange={(e) =>
                          setLeaveForm({ ...leaveForm, short_start_time: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label fw-semibold text-primary-600">To Time *</label>
                      <input
                        type="time"
                        className="form-control border-primary"
                        value={leaveForm.short_end_time}
                        onChange={(e) =>
                          setLeaveForm({ ...leaveForm, short_end_time: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-6 d-flex flex-wrap align-items-end gap-2">
                      {(() => {
                        const shiftIn = shiftSettings?.check_in_time || '09:30'
                        const shiftOut = shiftSettings?.check_out_time || '18:30'
                        const slMax = shiftSettings?.short_leave_max_hours ?? 2
                        const slFirstH = shiftSettings?.short_leave_first_window_hours ?? 2
                        const slLastH = shiftSettings?.short_leave_last_window_hours ?? 2
                        const slAllowMid = Boolean(shiftSettings?.short_leave_allow_mid_shift)
                        const slMonthly = shiftSettings?.short_leave_monthly_limit ?? 0
                        const firstPresetEnd = addMinutesToHHMM(shiftIn, Math.min(slMax, slFirstH) * 60)
                        const lastPresetStart = addMinutesToHHMM(shiftOut, -Math.min(slMax, slLastH) * 60)
                        return (
                          <>
                            <span className="badge bg-primary-light text-primary-600 px-12 py-10">
                              Short Leave Period: {shortHoursPreview} hrs (Max {slMax}h)
                            </span>
                            {slFirstH > 0 && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-primary"
                                onClick={() =>
                                  setLeaveForm({ ...leaveForm, short_start_time: shiftIn, short_end_time: firstPresetEnd })
                                }
                              >
                                First {Math.min(slMax, slFirstH)}h ({shiftIn}–{firstPresetEnd})
                              </button>
                            )}
                            {slLastH > 0 && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-primary"
                                onClick={() =>
                                  setLeaveForm({ ...leaveForm, short_start_time: lastPresetStart, short_end_time: shiftOut })
                                }
                              >
                                Last {Math.min(slMax, slLastH)}h ({lastPresetStart}–{shiftOut})
                              </button>
                            )}
                            <small className="text-secondary-light w-100">
                              {slAllowMid
                                ? `Allowed anytime during shift (${shiftIn}–${shiftOut}, max ${slMax}h).`
                                : `Allowed in first ${slFirstH}h or last ${slLastH}h of shift (max ${slMax}h).`}
                              {slMonthly > 0 ? ` Monthly cap: ${slMonthly}/month.` : ''} Company 1h break is included.
                            </small>
                          </>
                        )
                      })()}
                    </div>
                  </>
                )}

                <div className="col-md-8">
                  <label className="form-label">Reason</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    placeholder="Enter reason for leave..."
                    value={leaveForm.reason}
                    onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label">Supporting Proof Image / Doc (Optional)</label>
                  <input
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    className="form-control"
                    onChange={(e) => setLeaveFile(e.target.files?.[0] || null)}
                  />
                  {leaveFile && (
                    <small className="text-success-main d-block mt-1">
                      Selected: {leaveFile.name}
                    </small>
                  )}
                </div>

                {leavePreview && (
                  <div className="col-12">
                    {!leavePreview.can_submit ? (
                      <div className="alert alert-danger py-10 px-14 mb-0 text-sm fw-medium">
                        {leavePreview.error}
                      </div>
                    ) : (
                      <div className="p-12 radius-8 border bg-primary-50 d-flex flex-column gap-1 text-sm">
                        <div className="fw-semibold text-primary-600">
                          Working Leave Days: {leavePreview.working_days_count} day(s)
                          {leavePreview.excluded_off_dates?.length > 0 && (
                            <span className="text-secondary-light fw-normal ms-2">
                              (Sat/Sun/Holidays skipped automatically:{' '}
                              {leavePreview.excluded_off_dates.map((x) => `${x.date} ${x.reason}`).join(', ')})
                            </span>
                          )}
                        </div>
                        {leaveForm.is_paid === 1 ? (
                          <div className="text-dark">
                            Your Paid Balance: <strong>{leavePreview.paid_leave_balance}d</strong> →{' '}
                            <span className="text-success-main fw-semibold">
                              Paid: {leavePreview.paid_days_used}d
                            </span>
                            {leavePreview.unpaid_days_count > 0 && (
                              <span className="text-warning-main fw-semibold ms-2">
                                + Unpaid (remaining working days): {leavePreview.unpaid_days_count}d
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="text-secondary-light">
                            All {leavePreview.working_days_count} working day(s) will be marked <strong>Leave (Unpaid)</strong>.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="col-12">
                  <button
                    type="submit"
                    className="btn btn-primary-600"
                    disabled={submittingLeave || Boolean(leavePreview && !leavePreview.can_submit)}
                  >
                    {submittingLeave ? 'Submitting...' : 'Submit Leave Request'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="card radius-12">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h6 className="mb-0 fw-semibold">My Leave Requests &amp; Discussions</h6>
              <span className="badge bg-neutral-200 text-dark">{myLeaves.length} total</span>
            </div>
            <div className="card-body table-responsive">
              {myLeaves.length === 0 ? (
                <p className="text-secondary-light mb-0 text-sm">You have not submitted any leave requests yet.</p>
              ) : (
                <table className="table bordered-table mb-0">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Dates</th>
                      <th>Type &amp; Timing</th>
                      <th>Reason &amp; Proof</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myLeaves.map((l) => {
                      const isOpen = l.status === 'pending' || l.status === 'in_discussion'
                      return (
                        <tr key={l.id}>
                          <td>#{l.id}</td>
                          <td className="text-nowrap">
                            {l.from_date}
                            {l.to_date !== l.from_date ? ` → ${l.to_date}` : ''}
                          </td>
                          <td>
                            <span className="badge bg-neutral-100 text-dark border px-8 py-4 radius-6">
                              {formatLeaveTypeLabel(l)}
                            </span>
                          </td>
                          <td style={{ maxWidth: 260 }}>
                            <div>{l.reason}</div>
                            {l.attachment_url && (
                              isImageFile(l.attachment_url) ? (
                                <button
                                  type="button"
                                  onClick={() => setPreviewImg(l.attachment_url)}
                                  className="btn btn-link p-0 text-xs text-primary-600 fw-semibold text-decoration-none"
                                >
                                  Preview Image
                                </button>
                              ) : (
                                <a href={l.attachment_url} target="_blank" rel="noreferrer" className="text-xs text-primary-600 fw-semibold">
                                  Open PDF / Doc
                                </a>
                              )
                            )}
                          </td>
                          <td><StatusBadge status={l.status} /></td>
                          <td>
                            <div className="d-flex flex-wrap gap-2">
                              <Link to={`/leave-requests/${l.id}`} className="btn btn-xs btn-outline-primary">
                                {l.status === 'in_discussion'
                                  ? `Reply (${l.message_count || 0})`
                                  : `View / Chat (${l.message_count || 0})`}
                              </Link>
                              {isOpen && (
                                <button
                                  className="btn btn-xs btn-outline-warning"
                                  onClick={() => handleCancelMyLeave(l.id)}
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
      <ImagePreviewModal
        imageUrl={previewImg}
        title="Leave Proof Preview"
        onClose={() => setPreviewImg(null)}
      />
    </div>
  )
}
