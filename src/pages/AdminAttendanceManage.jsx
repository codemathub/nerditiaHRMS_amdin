import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import LocationBadge from '../components/common/LocationBadge'
import { LoadingState } from '../components/common/LoadingState'
import { AttendanceStatusCell } from '../components/common/LeaveAttendanceCell'
import DailyAttendanceSummaryCard from '../components/DailyAttendanceSummaryCard'
import { getLocalMonthString } from '../utils/date'
import { exportToExcel, exportToPdf } from '../utils/exportReports'

export default function AdminAttendanceManage() {
  const { hasPermission } = useAuth()
  const canEditAttendance = hasPermission('edit_other_attendance')
  const [users, setUsers] = useState([])
  const [employeeId, setEmployeeId] = useState('')
  const [month, setMonth] = useState(() => getLocalMonthString())
  const [statusFilter, setStatusFilter] = useState('all')
  const [grid, setGrid] = useState([])
  const [shiftSettings, setShiftSettings] = useState(null)
  const [loading, setLoading] = useState(false)
  const [editingDay, setEditingDay] = useState(null)
  const [showTodayReport, setShowTodayReport] = useState(false)

  useEffect(() => {
    api.get('/users?status=1').then((res) => {
      const emps = res.data.filter((u) => u.user_type !== 1)
      setUsers(emps)
      if (emps.length > 0) setEmployeeId(emps[0].employee_id)
    })
    api.get('/admin/settings/current').then((res) => {
      if (res.data) setShiftSettings(res.data)
    }).catch(() => {})
  }, [])

  const loadGrid = async (silent = false) => {
    if (!employeeId) return
    if (!silent) setLoading(true)
    try {
      const res = await api.get(`/admin/attendance?employee_id=${employeeId}&month=${month}`)
      setGrid(res.data.days)
    } catch {
      if (!silent) toast.error('Failed to load attendance grid')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    loadGrid()
  }, [employeeId, month])

  useAutoRefresh(['attendance', 'leaves', 'missed_punch'], () => loadGrid(true), Boolean(employeeId && !editingDay))

  const openEdit = (d) => {
    if (!canEditAttendance) return
    const a = d.attendance || {}
    const defIn = shiftSettings?.check_in_time || '09:30'
    const defOut = shiftSettings?.check_out_time || '18:30'
    setEditingDay({
      date: d.date,
      in_time: a.in_time ? a.in_time.slice(0, 16) : `${d.date}T${defIn}`,
      out_time: a.out_time ? a.out_time.slice(0, 16) : `${d.date}T${defOut}`,
      lunch_minutes: a.lunch_minutes || 0,
      power1_minutes: a.power1_minutes || 0,
      power2_minutes: a.power2_minutes || 0,
      is_paid_leave: a.is_paid_leave || 0,
      leave_duration: a.leave_duration || 'full',
      half_slot: a.half_slot || 'first_half',
      short_start_time: a.short_start_time || '',
      short_end_time: a.short_end_time || '',
      short_leave_hours: a.short_leave_hours || 0,
      leave_status: a.leave_status || '',
      is_absent: a.is_absent || 0,
    })
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const isFullLeaveOrAbsent =
      Number(editingDay.is_absent) === 1 ||
      (Number(editingDay.is_paid_leave) === 1 && editingDay.leave_duration === 'full')

    try {
      await api.put(`/admin/attendance/${editingDay.date}`, {
        employee_id: employeeId,
        in_time: isFullLeaveOrAbsent ? null : editingDay.in_time || null,
        out_time: isFullLeaveOrAbsent ? null : editingDay.out_time || null,
        lunch_minutes: Number(editingDay.lunch_minutes),
        power1_minutes: Number(editingDay.power1_minutes),
        power2_minutes: Number(editingDay.power2_minutes),
        is_paid_leave: Number(editingDay.is_paid_leave),
        leave_duration: editingDay.leave_duration,
        half_slot: editingDay.leave_duration === 'half' ? editingDay.half_slot : null,
        short_start_time: editingDay.leave_duration === 'short' ? editingDay.short_start_time || null : null,
        short_end_time: editingDay.leave_duration === 'short' ? editingDay.short_end_time || null : null,
        short_leave_hours: editingDay.leave_duration === 'short' ? Number(editingDay.short_leave_hours || 0) : 0,
        leave_status: Number(editingDay.is_paid_leave) ? 'approved' : editingDay.leave_status || null,
        is_absent: Number(editingDay.is_absent),
      })
      toast.success(`Saved ${editingDay.date}`)
      setEditingDay(null)
      loadGrid()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Save failed')
    }
  }

  const getFilteredAttendanceDays = () =>
    (Array.isArray(grid) ? grid : grid?.days || []).filter((d) => {
      const code = d.status_code || ''
      if (statusFilter === 'present') return code === 'present'
      if (statusFilter === 'leave') return code === 'leave' || code === 'half_leave' || code === 'short_leave'
      if (statusFilter === 'week_off') return code === 'week_off'
      if (statusFilter === 'holiday') return code === 'holiday'
      if (statusFilter === 'absent') return code === 'absent' || Boolean(d.is_absent)
      return true
    })

  const buildAttendanceExport = () => {
    const selectedUser = users.find((u) => u.employee_id === employeeId)
    const empLabel = selectedUser ? `${selectedUser.user_name} (${selectedUser.employee_id})` : employeeId
    const filteredDays = getFilteredAttendanceDays()
    const headers = [
      'Date',
      'Day',
      'IN Time',
      'IN Location',
      'OUT Time',
      'OUT Location',
      'Worked (h)',
      'OT (h)',
      'Payable (h)',
      'Status',
    ]
    const rows = filteredDays.map((d) => {
      const a = d.attendance
      return [
        d.date,
        d.day_name || '-',
        a?.in_time ? new Date(a.in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '-',
        a?.in_time ? (a?.in_location || '-') : '-',
        a?.out_time ? new Date(a.out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '-',
        a?.out_time ? (a?.out_location || '-') : '-',
        a ? a.worked_hours : '-',
        a ? a.total_ot_hours : '-',
        d.payable_hours ?? 0,
        d.status_label || d.status_code || '-',
      ]
    })
    return { empLabel, headers, rows }
  }

  const handleExportExcel = () => {
    const { headers, rows } = buildAttendanceExport()
    if (!rows.length) {
      toast.error('No attendance records to export')
      return
    }
    exportToExcel({
      fileName: `attendance_${employeeId}_${month}`,
      sheetName: `Attendance ${month}`,
      headers,
      rows,
    })
  }

  const handleExportPdf = () => {
    const { empLabel, headers, rows } = buildAttendanceExport()
    if (!rows.length) {
      toast.error('No attendance records to export')
      return
    }
    exportToPdf({
      fileName: `attendance_${employeeId}_${month}`,
      title: `Attendance Sheet — ${empLabel}`,
      subtitle: `Month: ${month} | Filter: ${statusFilter}`,
      headers,
      rows,
    })
  }

  return (
    <div>
      <PageHeader
        title="Manage Employee Attendance"
        breadcrumb="Manage Attendance"
        actions={
          <div className="d-flex flex-wrap gap-2">
            <select className="form-select w-auto" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
              {users.map((u) => (
                <option key={u.employee_id} value={u.employee_id}>
                  {u.user_name} ({u.employee_id})
                </option>
              ))}
            </select>
            <input type="month" className="form-control w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />
            <select className="form-select w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Days</option>
              <option value="present">Present</option>
              <option value="leave">Leave</option>
              <option value="week_off">Week Off</option>
              <option value="holiday">Holiday</option>
              <option value="absent">Absent</option>
            </select>
            <button
              type="button"
              className="btn btn-sm btn-outline-success"
              onClick={handleExportExcel}
            >
              Export Excel
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              onClick={handleExportPdf}
            >
              Export PDF
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary-600"
              onClick={() => setShowTodayReport(true)}
            >
              Today Report
            </button>
          </div>
        }
      />

      {showTodayReport && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}
          onClick={() => setShowTodayReport(false)}
        >
          <div className="modal-dialog modal-xl modal-dialog-scrollable" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content radius-12">
              <div className="modal-header">
                <h6 className="modal-title fw-semibold">Daily Attendance Report</h6>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowTodayReport(false)}
                />
              </div>
              <div className="modal-body p-16">
                <DailyAttendanceSummaryCard showTable={true} />
              </div>
            </div>
          </div>
        </div>
      )}

      {editingDay && (
        <div className="card mb-24 border-primary radius-12">
          <div className="card-header d-flex justify-content-between align-items-center">
            <h6 className="mb-0">Edit Attendance — {editingDay.date}</h6>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => setEditingDay(null)}>
              Close
            </button>
          </div>
          <div className="card-body">
            <form onSubmit={handleSave} className="row g-3">
              <div className="col-md-3">
                <label className="form-label">IN Time</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  value={editingDay.in_time}
                  onChange={(e) => setEditingDay({ ...editingDay, in_time: e.target.value })}
                />
              </div>
              <div className="col-md-3">
                <label className="form-label">OUT Time</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  value={editingDay.out_time}
                  onChange={(e) => setEditingDay({ ...editingDay, out_time: e.target.value })}
                />
              </div>
              <div className="col-md-2">
                <label className="form-label">Lunch (m)</label>
                <input
                  type="number"
                  className="form-control"
                  value={editingDay.lunch_minutes}
                  onChange={(e) => setEditingDay({ ...editingDay, lunch_minutes: e.target.value })}
                />
              </div>
              <div className="col-md-2">
                <label className="form-label">Power 1 (m)</label>
                <input
                  type="number"
                  className="form-control"
                  value={editingDay.power1_minutes}
                  onChange={(e) => setEditingDay({ ...editingDay, power1_minutes: e.target.value })}
                />
              </div>
              <div className="col-md-2">
                <label className="form-label">Power 2 (m)</label>
                <input
                  type="number"
                  className="form-control"
                  value={editingDay.power2_minutes}
                  onChange={(e) => setEditingDay({ ...editingDay, power2_minutes: e.target.value })}
                />
              </div>
              <div className="col-md-2">
                <label className="form-label">Paid Leave?</label>
                <select
                  className="form-select"
                  value={editingDay.is_paid_leave}
                  onChange={(e) => setEditingDay({ ...editingDay, is_paid_leave: e.target.value })}
                >
                  <option value={0}>No</option>
                  <option value={1}>Yes</option>
                </select>
              </div>
              <div className="col-md-2">
                <label className="form-label">Leave Type</label>
                <select
                  className="form-select"
                  value={editingDay.leave_duration}
                  onChange={(e) => setEditingDay({ ...editingDay, leave_duration: e.target.value })}
                >
                  <option value="full">Full Day</option>
                  <option value="half">Half Day</option>
                  <option value="short">Short Leave</option>
                </select>
              </div>
              {editingDay.leave_duration === 'half' && (
                <div className="col-md-3">
                  <label className="form-label">Half Day Slot</label>
                  <select
                    className="form-select"
                    value={editingDay.half_slot}
                    onChange={(e) => setEditingDay({ ...editingDay, half_slot: e.target.value })}
                  >
                    <option value="first_half">1st Half</option>
                    <option value="second_half">2nd Half</option>
                  </select>
                </div>
              )}
              {editingDay.leave_duration === 'short' && (
                <>
                  <div className="col-md-2">
                    <label className="form-label">Short From</label>
                    <input
                      type="time"
                      className="form-control"
                      value={editingDay.short_start_time}
                      onChange={(e) => setEditingDay({ ...editingDay, short_start_time: e.target.value })}
                    />
                  </div>
                  <div className="col-md-2">
                    <label className="form-label">Short To</label>
                    <input
                      type="time"
                      className="form-control"
                      value={editingDay.short_end_time}
                      onChange={(e) => setEditingDay({ ...editingDay, short_end_time: e.target.value })}
                    />
                  </div>
                </>
              )}
              <div className="col-md-2">
                <label className="form-label">Absent?</label>
                <select
                  className="form-select"
                  value={editingDay.is_absent}
                  onChange={(e) => setEditingDay({ ...editingDay, is_absent: e.target.value })}
                >
                  <option value={0}>No</option>
                  <option value={1}>Yes</option>
                </select>
              </div>
              <div className="col-12">
                <button type="submit" className="btn btn-primary-600">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingState text="Loading monthly grid..." />
      ) : (
        <div className="card radius-12">
          <div className="card-body table-responsive">
            <table className="table bordered-table mb-0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Day</th>
                  <th>IN</th>
                  <th>IN Location</th>
                  <th>OUT</th>
                  <th>OUT Location</th>
                  <th>Worked</th>
                  <th>OT</th>
                  <th>Payable</th>
                  <th>Status</th>
                  {canEditAttendance && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {getFilteredAttendanceDays().map((d) => {
                  const a = d.attendance
                  const dayView = {
                    ...(a || {}),
                    ...d,
                    worked: d.worked ?? a?.worked_hours ?? 0,
                  }
                  return (
                    <tr key={d.date}>
                      <td className="text-nowrap">{d.date}</td>
                      <td>{d.day_name}</td>
                      <td className="text-nowrap">{a?.in_time ? new Date(a.in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '-'}</td>
                      <td>{a?.in_time ? <LocationBadge location={a?.in_location} /> : '-'}</td>
                      <td className="text-nowrap">{a?.out_time ? new Date(a.out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '-'}</td>
                      <td>{a?.out_time ? <LocationBadge location={a?.out_location} /> : '-'}</td>
                      <td>
                        {a ? (
                          <div className="d-flex align-items-center gap-1">
                            <span>{a.worked_hours}h</span>
                            {(d.break_deduction_hours || a.break_deduction_hours || 0) > 0 && (
                              <span
                                className="badge bg-danger-focus text-danger-main border px-6 py-2 radius-6 text-xs d-inline-flex align-items-center gap-1"
                                title={
                                  d.break_deduction_reason ||
                                  a.break_deduction_reason ||
                                  `Break overage: -${d.break_deduction_hours || a.break_deduction_hours}h deducted from productive hours`
                                }
                                style={{ cursor: 'help' }}
                              >
                                -{d.break_deduction_hours || a.break_deduction_hours}h
                                <iconify-icon icon="solar:info-circle-bold" className="text-sm"></iconify-icon>
                              </span>
                            )}
                          </div>
                        ) : '-'}
                      </td>
                      <td>{a ? `${a.total_ot_hours}h` : '-'}</td>
                      <td className="fw-semibold">{d.payable_hours ?? 0}h</td>
                      <td>
                        <AttendanceStatusCell day={dayView} />
                      </td>
                      {canEditAttendance && (
                        <td>
                          <button className="btn btn-sm btn-outline-primary" onClick={() => openEdit(d)}>
                            Edit
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
