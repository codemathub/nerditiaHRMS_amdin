import React, { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import LoadingState, { EmptyState } from '../components/common/LoadingState'
import { exportToExcel, exportToPdf } from '../utils/exportReports'

function getCurrentMonthStr() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export default function HRPerformance() {
  const [month, setMonth] = useState(getCurrentMonthStr())
  const [departmentId, setDepartmentId] = useState('')
  const [search, setSearch] = useState('')
  const [quickFilter, setQuickFilter] = useState('all') // 'all' | 'zero_leave' | 'low_break' | 'punctual' | 'attention'
  const [sortKey, setSortKey] = useState('least_leaves')
  const [sortAsc, setSortAsc] = useState(true)

  const [departments, setDepartments] = useState([])
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  // Detail modal
  const [detailLoading, setDetailLoading] = useState(false)
  const [selectedDetail, setSelectedDetail] = useState(null)

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const [perfRes, deptRes] = await Promise.all([
        api.get('/performance/summary', {
          params: {
            month,
            ...(departmentId ? { department_id: Number(departmentId) } : {}),
          },
        }),
        departments.length === 0 ? api.get('/departments') : Promise.resolve({ data: departments }),
      ])
      setData(perfRes.data)
      if (deptRes?.data) setDepartments(deptRes.data)
    } catch (err) {
      if (!silent) toast.error(err.response?.data?.detail || 'Failed to load performance check metrics')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [month, departmentId])

  useAutoRefresh(['attendance', 'leaves', 'eod', 'tasks', 'missed_punch'], () => loadData(true))

  const openDetail = async (row) => {
    setDetailLoading(true)
    setSelectedDetail({ user_name: row.user_name, employee_id: row.employee_id, days: [] })
    try {
      const res = await api.get(`/performance/employee/${encodeURIComponent(row.employee_id)}`, {
        params: { month },
      })
      setSelectedDetail(res.data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to load employee daily breakdown')
      setSelectedDetail(null)
    } finally {
      setDetailLoading(false)
    }
  }

  const filteredAndSorted = useMemo(() => {
    const raw = data?.items || []
    const q = search.trim().toLowerCase()
    const filtered = raw.filter((r) => {
      if (q) {
        const match = `${r.user_name} ${r.employee_id} ${r.department_name || ''} ${r.designation || ''}`
          .toLowerCase()
          .includes(q)
        if (!match) return false
      }
      if (quickFilter === 'zero_leave') {
        return (
          r.working_days > 0 &&
          r.full_leave_days === 0 &&
          r.half_day_count === 0 &&
          r.short_leave_count === 0 &&
          r.absent_days === 0
        )
      }
      if (quickFilter === 'low_break') {
        return r.punched_days > 0 && (r.zero_break_days > 0 || r.avg_break_minutes <= 20)
      }
      if (quickFilter === 'punctual') {
        return r.punched_days > 0 && r.late_days === 0 && r.missed_punch_warnings === 0
      }
      if (quickFilter === 'attention') {
        return r.absent_days > 0 || r.late_days > 0 || r.missed_punch_warnings > 0
      }
      return true
    })

    const sorted = [...filtered].sort((a, b) => {
      let diff = 0
      switch (sortKey) {
        case 'least_leaves':
          diff =
            (a.absent_days + a.full_leave_days + a.half_day_count * 0.5 + a.short_leave_count * 0.25) -
            (b.absent_days + b.full_leave_days + b.half_day_count * 0.5 + b.short_leave_count * 0.25)
          if (diff === 0) diff = b.present_days - a.present_days
          break
        case 'full_leave_days':
          diff = a.full_leave_days - b.full_leave_days
          break
        case 'half_day_count':
          diff = a.half_day_count - b.half_day_count
          break
        case 'short_leave_count':
          diff = a.short_leave_count - b.short_leave_count
          break
        case 'absent_days':
          diff = a.absent_days - b.absent_days
          break
        case 'avg_break_minutes':
          diff = a.avg_break_minutes - b.avg_break_minutes
          break
        case 'zero_break_days':
          diff = a.zero_break_days - b.zero_break_days
          break
        case 'present_days':
          diff = a.present_days - b.present_days
          break
        case 'late_days':
          diff = a.late_days - b.late_days
          break
        case 'productive_hours':
          diff = a.productive_hours - b.productive_hours
          break
        case 'eod_rate_pct':
          diff = a.eod_rate_pct - b.eod_rate_pct
          break
        case 'task_rate_pct':
          diff = a.task_rate_pct - b.task_rate_pct
          break
        default:
          diff = a.user_name.localeCompare(b.user_name)
      }
      return sortAsc ? diff : -diff
    })
    return sorted
  }, [data, search, quickFilter, sortKey, sortAsc])

  const toggleSort = (key, defaultAsc = true) => {
    if (sortKey === key) {
      setSortAsc((v) => !v)
    } else {
      setSortKey(key)
      setSortAsc(defaultAsc)
    }
  }

  const buildPerfExport = () => {
    const headers = [
      'Employee ID',
      'Name',
      'Department',
      'Present Days',
      'Full Leave',
      'Half Days',
      'Short Leaves',
      'Absent Days',
      'Avg Break (min)',
      'Zero-Break Days',
      'On Time',
      'Late Days',
      'Hours Worked',
      'Missed Punch-Out',
      'EOD Submitted',
      'EOD %',
      'Tasks Done',
      'Tasks Total',
    ]
    const rows = filteredAndSorted.map((r) => [
      r.employee_id,
      r.user_name,
      r.department_name || '-',
      r.present_days,
      r.full_leave_days,
      r.half_day_count,
      r.short_leave_count,
      r.absent_days,
      r.avg_break_minutes,
      r.zero_break_days,
      r.on_time_days,
      r.late_days,
      r.worked_hours,
      r.missed_punch_hits || 0,
      `${r.eod_submitted_days}/${r.punched_days}`,
      `${r.eod_rate_pct}%`,
      r.tasks_completed,
      r.tasks_total,
    ])
    return { headers, rows }
  }

  const handleExportExcel = () => {
    if (!filteredAndSorted.length) {
      toast.error('No rows to export')
      return
    }
    const { headers, rows } = buildPerfExport()
    exportToExcel({
      fileName: `performance_check_${month}`,
      sheetName: `Performance ${month}`,
      headers,
      rows,
    })
  }

  const handleExportPdf = () => {
    if (!filteredAndSorted.length) {
      toast.error('No rows to export')
      return
    }
    const { headers, rows } = buildPerfExport()
    exportToPdf({
      fileName: `performance_check_${month}`,
      title: 'Employee Performance Check Report',
      subtitle: `Month: ${month} | Employees: ${filteredAndSorted.length}`,
      headers,
      rows,
    })
  }

  const exportCsv = () => {
    if (!filteredAndSorted.length) {
      toast.error('No rows to export')
      return
    }
    const headers = [
      'Employee ID',
      'Name',
      'Department',
      'Present Days',
      'Working Days',
      'Full Leaves',
      'Half Days',
      'Short Leaves',
      'Short Leave Hours',
      'Absent Days',
      'Avg Break (Min)',
      'Zero Break Days',
      'Unused Break %',
      'On-Time Days',
      'Late Days',
      'Avg Late (Min)',
      'Hours Worked (Excl. Break)',
      'Missed Punch-Out Hits',
      'Missed Punch Warnings',
      'Missed Punch Penalties',
      'EOD Reports',
      'EOD Rate %',
      'Tasks Done',
      'Tasks Total',
      'Task Rate %',
    ]
    const esc = (v) => {
      const s = v === null || v === undefined ? '' : String(v)
      return `"${s.replace(/"/g, '""')}"`
    }
    const rows = filteredAndSorted.map((r) =>
      [
        r.employee_id,
        r.user_name,
        r.department_name || '',
        r.present_days,
        r.working_days,
        r.full_leave_days,
        r.half_day_count,
        r.short_leave_count,
        r.short_leave_hours,
        r.absent_days,
        r.avg_break_minutes,
        r.zero_break_days,
        r.unused_break_pct,
        r.on_time_days,
        r.late_days,
        r.avg_late_minutes,
        r.worked_hours,
        r.missed_punch_hits || 0,
        r.missed_punch_warnings,
        r.missed_punch_penalties || 0,
        r.eod_submitted_days,
        r.eod_rate_pct,
        r.tasks_completed,
        r.tasks_total,
        r.task_rate_pct,
      ]
        .map(esc)
        .join(',')
    )
    const csv = [headers.map(esc).join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `performance_check_${month}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const highlights = data?.highlights || {}
  const zeroLeaveList = highlights.zero_leave_employees || []
  const todayNow = new Date()
  const currentMonthStr = `${todayNow.getFullYear()}-${String(todayNow.getMonth() + 1).padStart(2, '0')}`
  const isHighlightsUnlocked = month < currentMonthStr || (month === currentMonthStr && todayNow.getDate() >= 15)
  const [showZeroLeaveDropdown, setShowZeroLeaveDropdown] = useState(false)
  const lowBreakList = highlights.lowest_break_employees || []
  const punctualList = highlights.most_punctual_employees || []

  return (
    <div>
      <PageHeader
        title="Performance Check"
        breadcrumb="Performance Check"
        actions={
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <input
              type="month"
              className="form-control form-control-sm w-auto"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
            <select
              className="form-select form-select-sm w-auto"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-sm btn-outline-success" onClick={handleExportExcel}>
              Export Excel
            </button>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={handleExportPdf}>
              Export PDF
            </button>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={exportCsv}>
              CSV
            </button>
          </div>
        }
      />

      {loading ? (
        <LoadingState text="Analyzing attendance, breaks, leaves, EODs & tasks..." />
      ) : (
        <>
          {/* Factual Top Highlights (unlocks after 15 days of the month) */}
          {isHighlightsUnlocked ? (
            <div className="card radius-12 border mb-20">
              <div className="card-body p-16">
                <button
                  type="button"
                  className="btn btn-link p-0 text-decoration-none w-100 d-flex justify-content-between align-items-center"
                  onClick={() => setShowZeroLeaveDropdown((v) => !v)}
                >
                  <span className="fw-semibold text-sm text-success-main">
                    Zero Leaves &amp; Top Performance Staff ({zeroLeaveList.length})
                  </span>
                  <span className="badge bg-success-focus text-success-main">
                    {showZeroLeaveDropdown ? 'Hide List ▲' : 'Show All ▼'}
                  </span>
                </button>
                {showZeroLeaveDropdown && (
                  <div className="mt-12 pt-12 border-top d-flex flex-wrap gap-2">
                    {zeroLeaveList.length === 0 ? (
                      <small className="text-secondary-light">No staff with zero leaves this month.</small>
                    ) : (
                      zeroLeaveList.map((e) => (
                        <button
                          key={e.employee_id}
                          type="button"
                          className="btn btn-xs btn-outline-success"
                          onClick={() => openDetail(e)}
                        >
                          {e.user_name} ({e.present_days} days • {e.avg_break_minutes}m brk)
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="alert alert-info py-8 px-14 mb-20 text-sm">
              Monthly zero-leave &amp; top performance highlights unlock after day 15 of the month.
            </div>
          )}

          {/* Search, Quick Filter & Sort Bar */}
          <div className="card radius-12 mb-20">
            <div className="card-body p-16 d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div className="d-flex flex-wrap gap-2">
                {[
                  { id: 'all', label: `All (${data?.total_employees || 0})` },
                  { id: 'zero_leave', label: 'Zero Leaves' },
                  { id: 'low_break', label: 'Low / Zero Breaks' },
                  { id: 'punctual', label: 'Always On-Time' },
                  { id: 'attention', label: 'Absences / Late / Warnings' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`btn btn-sm ${quickFilter === f.id ? 'btn-primary-600' : 'btn-outline-secondary'}`}
                    onClick={() => setQuickFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="d-flex flex-wrap gap-2 align-items-center">
                <input
                  type="text"
                  className="form-control form-control-sm w-auto"
                  placeholder="Search name / ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="form-select form-select-sm w-auto"
                  value={sortKey}
                  onChange={(e) => {
                    const k = e.target.value
                    setSortKey(k)
                    setSortAsc(
                      !['present_days', 'zero_break_days', 'productive_hours', 'eod_rate_pct', 'task_rate_pct'].includes(k)
                    )
                  }}
                >
                  <option value="least_leaves">Sort: Fewest Leaves &amp; Absents</option>
                  <option value="full_leave_days">Sort: Full Leaves</option>
                  <option value="half_day_count">Sort: Half Days</option>
                  <option value="short_leave_count">Sort: Short Leaves</option>
                  <option value="absent_days">Sort: Absents</option>
                  <option value="avg_break_minutes">Sort: Avg Break Minutes</option>
                  <option value="zero_break_days">Sort: Zero-Break Days</option>
                  <option value="present_days">Sort: Present Days</option>
                  <option value="late_days">Sort: Late Arrivals</option>
                  <option value="productive_hours">Sort: Productive Hours</option>
                  <option value="eod_rate_pct">Sort: EOD Submission Rate</option>
                  <option value="task_rate_pct">Sort: Task Completion Rate</option>
                </select>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setSortAsc((v) => !v)}
                  title="Toggle ascending/descending"
                >
                  {sortAsc ? '↑ Asc' : '↓ Desc'}
                </button>
              </div>
            </div>
          </div>

          {/* Real Metrics Table */}
          <div className="card radius-12">
            <div className="card-body table-responsive p-0">
              {filteredAndSorted.length === 0 ? (
                <div className="p-24">
                  <EmptyState title="No employees match the current filter" />
                </div>
              ) : (
                <table className="table bordered-table table-hover mb-0 text-sm">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th role="button" onClick={() => toggleSort('present_days', false)}>Present</th>
                      <th role="button" onClick={() => toggleSort('full_leave_days', true)}>Leaves &amp; Absent</th>
                      <th role="button" onClick={() => toggleSort('late_days', true)}>Arrival</th>
                      <th role="button" onClick={() => toggleSort('avg_break_minutes', true)}>Breaks</th>
                      <th role="button" onClick={() => toggleSort('worked_hours', false)}>Hours Worked</th>
                      <th role="button" onClick={() => toggleSort('missed_punch_hits', true)}>Missed OUT</th>
                      <th role="button" onClick={() => toggleSort('eod_rate_pct', false)}>EOD &amp; Tasks</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAndSorted.map((r) => (
                      <tr key={r.employee_id}>
                        <td>
                          <div className="fw-semibold">{r.user_name}</div>
                          <small className="text-secondary-light">
                            {r.employee_id}
                            {r.department_name ? ` • ${r.department_name}` : ''}
                          </small>
                        </td>
                        <td>
                          <strong>{r.present_days} days</strong>
                          <small className="d-block text-secondary-light">{r.attendance_pct}%</small>
                        </td>
                        <td>
                          <div className="d-flex flex-wrap gap-1">
                            <span className={`badge ${r.full_leave_days === 0 ? 'bg-success-focus text-success-main' : 'bg-warning-focus text-warning-main'}`}>
                              {r.full_leave_days} Full
                            </span>
                            {r.half_day_count > 0 && (
                              <span className="badge bg-info-focus text-info-main">{r.half_day_count} Half</span>
                            )}
                            {r.short_leave_count > 0 && (
                              <span className="badge bg-primary-light text-primary-600">{r.short_leave_count} Short</span>
                            )}
                            {r.absent_days > 0 && (
                              <span className="badge bg-danger-focus text-danger-main">{r.absent_days} Absent</span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className="text-success-main fw-semibold">{r.on_time_days}</span>
                          {' / '}
                          <span className={r.late_days > 0 ? 'text-danger-main fw-semibold' : 'text-secondary-light'}>
                            {r.late_days} late
                          </span>
                          {r.late_days > 0 && (
                            <small className="d-block text-secondary-light">avg +{r.avg_late_minutes}m</small>
                          )}
                        </td>
                        <td>
                          <strong>{r.avg_break_minutes}m</strong>/day
                          <small className="d-block text-secondary-light">
                            {r.zero_break_days} zero-brk • {Math.round(r.total_break_minutes)}m tot
                          </small>
                        </td>
                        <td>
                          <strong>{r.worked_hours}h</strong>
                          <small className="d-block text-secondary-light">Excl. break</small>
                        </td>
                        <td>
                          <span className={`badge ${(r.missed_punch_hits || 0) === 0 ? 'bg-neutral-100 text-secondary-light' : 'bg-danger-focus text-danger-main'}`}>
                            {r.missed_punch_hits || 0} hit(s)
                          </span>
                          {(r.missed_punch_warnings > 0 || r.missed_punch_penalties > 0) && (
                            <small className="d-block text-secondary-light">
                              {r.missed_punch_warnings} warn
                              {r.missed_punch_penalties > 0 ? ` • -${r.missed_punch_penalty_hours}h` : ''}
                            </small>
                          )}
                        </td>
                        <td>
                          <div>EOD: <strong>{r.eod_submitted_days}/{r.punched_days}</strong> ({r.eod_rate_pct}%)</div>
                          <small className="text-secondary-light">
                            Tasks: {r.tasks_completed}/{r.tasks_total}{r.tasks_total > 0 ? ` (${r.task_rate_pct}%)` : ''}
                          </small>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-xs btn-outline-primary"
                            onClick={() => openDetail(r)}
                          >
                            Daily Log
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}

      {/* Daily Drill-Down Modal */}
      {selectedDetail && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-xl modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h6 className="modal-title mb-0">
                  {selectedDetail.user_name} ({selectedDetail.employee_id}) — {month} Daily Performance Log
                </h6>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSelectedDetail(null)}
                ></button>
              </div>
              <div className="modal-body">
                {detailLoading ? (
                  <LoadingState text="Loading daily log..." />
                ) : (
                  <div className="table-responsive">
                    <table className="table bordered-table table-sm mb-0 text-xs">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Status</th>
                          <th>Punch IN</th>
                          <th>Punch OUT</th>
                          <th>Arrival</th>
                          <th>Break Time</th>
                          <th>Hours Worked</th>
                          <th>EOD</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selectedDetail.days || []).map((d) => (
                          <tr key={d.date}>
                            <td className="fw-medium">
                              {d.date} <small className="text-secondary-light">({d.day_name})</small>
                            </td>
                            <td>
                              {d.status_label}
                              {(d.missed_punch_hit || d.missed_punch_warning) && (
                                <span className="badge bg-danger-focus text-danger-main ms-1">
                                  Missed OUT
                                  {d.missed_punch_warning_no > 0 ? ` #${d.missed_punch_warning_no}` : ''}
                                  {d.missed_punch_penalty_hours > 0 ? ` (-${d.missed_punch_penalty_hours}h)` : ''}
                                </span>
                              )}
                              {d.missed_punch_request_status && d.missed_punch_request_status !== 'none' && (
                                <small className="d-block text-secondary-light">
                                  Fix: {d.missed_punch_request_status}
                                  {d.missed_punch_requested_out ? ` (${d.missed_punch_requested_out})` : ''}
                                </small>
                              )}
                              {d.missed_punch_warning_note && (
                                <small className="d-block text-muted">{d.missed_punch_warning_note}</small>
                              )}
                            </td>
                            <td>{d.in_time || '-'}</td>
                            <td>{d.out_time || '-'}</td>
                            <td>
                              {d.is_on_time === null ? (
                                '-'
                              ) : d.is_on_time ? (
                                <span className="text-success-main fw-semibold">On Time</span>
                              ) : (
                                <span className="text-danger-main fw-semibold">Late +{d.late_minutes}m</span>
                              )}
                            </td>
                            <td>
                              <strong>{d.breaks_minutes}m</strong> ({d.lunch_minutes}/{d.power1_minutes}/{d.power2_minutes})
                            </td>
                            <td>{d.worked_hours}h</td>
                            <td>
                              {d.eod_submitted ? (
                                <span className="badge bg-success-focus text-success-main">Yes</span>
                              ) : (
                                <span className="text-secondary-light">No</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
