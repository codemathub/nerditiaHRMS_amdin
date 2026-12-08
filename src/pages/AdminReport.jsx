import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import LocationBadge from '../components/common/LocationBadge'
import { LoadingState, EmptyState } from '../components/common/LoadingState'
import { AttendanceStatusCell, formatDurationText, formatHoursText } from '../components/common/LeaveAttendanceCell'
import { getLocalMonthString } from '../utils/date'
import { exportToExcel, exportToPdf } from '../utils/exportReports'

export default function AdminReport() {
  const [month, setMonth] = useState(() => getLocalMonthString())
  const [search, setSearch] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedEmp, setSelectedEmp] = useState(null)

  const load = async (m, silent = false) => {
    if (!silent) setLoading(true)
    try {
      const res = await api.get(`/reports/admin-report?month=${m}`)
      setData(res.data)
      if (selectedEmp) {
        const updated = (res.data?.employees || []).find((e) => e.employee_id === selectedEmp.employee_id)
        if (updated) setSelectedEmp(updated)
      }
    } catch {
      if (!silent) toast.error('Failed to load company salary report')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    load(month)
  }, [month])

  useAutoRefresh(['reports', 'attendance', 'leaves', 'missed_punch', 'holidays', 'settings', 'users'], () => load(month, true))

  const filtered = (data?.employees || []).filter((e) =>
    `${e.user_name} ${e.employee_id} ${e.designation || ''}`.toLowerCase().includes(search.toLowerCase())
  )

  const buildPayrollExport = () => {
    const headers = [
      'Employee ID',
      'Name',
      'Designation',
      'Base Salary',
      'Per Day',
      'Per Hour',
      'Present',
      'Week Off',
      'Holiday',
      'Paid Leave',
      'Unpaid Leave',
      'Absent',
      'Worked (h)',
      'OT (h)',
      'Payable Hrs',
      'Net Salary',
    ]
    const rows = filtered.map((e) => [
      e.employee_id,
      e.user_name,
      e.designation || '-',
      e.monthly_salary,
      e.per_day_salary,
      e.per_hour_salary,
      e.present_days,
      e.week_off_days || 0,
      e.holiday_days || 0,
      e.paid_leave_days,
      e.unpaid_leave_days || 0,
      e.absent_days,
      e.total_worked,
      e.total_ot,
      e.total_payable_hours,
      e.total_salary,
    ])
    return { headers, rows }
  }

  const handleExportExcel = () => {
    if (!filtered.length) {
      toast.error('No payroll rows to export')
      return
    }
    const { headers, rows } = buildPayrollExport()
    exportToExcel({
      fileName: `payroll_report_${month}`,
      sheetName: `Payroll ${month}`,
      headers,
      rows,
    })
  }

  const handleExportPdf = () => {
    if (!filtered.length) {
      toast.error('No payroll rows to export')
      return
    }
    const { headers, rows } = buildPayrollExport()
    exportToPdf({
      fileName: `payroll_report_${month}`,
      title: 'Monthly Payroll & Salary Report',
      subtitle: `Month: ${month} | Employees: ${filtered.length} | Grand Total: Rs. ${(data?.grand_total_salary || 0).toLocaleString('en-IN')}`,
      headers,
      rows,
    })
  }

  return (
    <div>
      <PageHeader
        title="Monthly Salary & Attendance Report"
        breadcrumb="Salary Report"
        actions={
          <div className="d-flex flex-wrap gap-2">
            <input
              type="text"
              className="form-control w-auto"
              placeholder="Search employee..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <input type="month" className="form-control w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />
            <button type="button" className="btn btn-sm btn-outline-success" onClick={handleExportExcel}>
              Export Excel
            </button>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={handleExportPdf}>
              Export PDF
            </button>
          </div>
        }
      />

      {loading ? (
        <LoadingState text="Generating monthly payroll..." />
      ) : data ? (
        <>
          <div className="alert alert-info py-10 px-16 mb-16 text-sm d-flex flex-wrap align-items-center justify-content-between gap-2">
            <span>
              <strong>Payroll Formula:</strong> {data.shift_hours}h Shift ({data.target_productive_hours}h Productive + {data.company_break_hours}h Paid Break) &bull; Hourly Rate = Monthly Salary / 30 / {data.target_productive_hours}h &bull; OT starts after +{data.ot_buffer_hours}h Buffer ({(data.shift_hours || 0) + (data.ot_buffer_hours || 0)}h total stay)
            </span>
          </div>
          <div className="row g-3 mb-24">
            <div className="col-sm-6 col-md-4">
              <div className="card p-16 h-100">
                <span className="text-secondary-light text-sm">Active Employees</span>
                <h5 className="mb-0 mt-4">{data.employee_count}</h5>
              </div>
            </div>
            <div className="col-sm-6 col-md-4">
              <div className="card p-16 h-100">
                <span className="text-secondary-light text-sm">Total OT Hours</span>
                <h5 className="mb-0 mt-4">
                  {data.employees.reduce((sum, e) => sum + (e.total_ot || 0), 0).toFixed(2)} hrs
                </h5>
              </div>
            </div>
            <div className="col-sm-12 col-md-4">
              <div className="card p-16 bg-primary-50 h-100">
                <span className="text-secondary-light text-sm">Total Payroll ({data.month})</span>
                <h5 className="mb-0 mt-4 text-primary-600">₹{data.grand_total_salary.toLocaleString('en-IN')}</h5>
              </div>
            </div>
          </div>

          <div className="card radius-12">
            <div className="card-body table-responsive">
              {filtered.length === 0 ? (
                <EmptyState title="No matching employees" />
              ) : (
                <table className="table bordered-table mb-0">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Designation</th>
                      <th>Base Salary</th>
                      <th>Per Day</th>
                      <th>Per Hour</th>
                      <th>Present</th>
                      <th>Week Off</th>
                      <th>Holiday</th>
                      <th>Paid Leave</th>
                      <th>Unpaid Leave</th>
                      <th>Absent</th>
                      <th>Worked</th>
                      <th>OT</th>
                      <th>Payable Hrs</th>
                      <th>Net Salary</th>
                      <th>Daily Log</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((e) => (
                      <tr key={e.employee_id}>
                        <td>
                          <strong>{e.user_name}</strong>
                          <br />
                          <small className="text-secondary-light">{e.employee_id}</small>
                        </td>
                        <td>{e.designation || '-'}</td>
                        <td>₹{e.monthly_salary.toLocaleString('en-IN')}</td>
                        <td>₹{e.per_day_salary}</td>
                        <td>₹{e.per_hour_salary}</td>
                        <td>{e.present_days}</td>
                        <td>{e.week_off_days || 0}</td>
                        <td>{e.holiday_days || 0}</td>
                        <td>{e.paid_leave_days}</td>
                        <td>{e.unpaid_leave_days || 0}</td>
                        <td>{e.absent_days}</td>
                        <td>{formatHoursText(e.total_worked)}</td>
                        <td>{formatHoursText(e.total_ot)}</td>
                        <td>{formatHoursText(e.total_payable_hours)}</td>
                        <td className="fw-bold text-success-main">₹{e.total_salary.toLocaleString('en-IN')}</td>
                        <td>
                          <button className="btn btn-xs btn-outline-primary" onClick={() => setSelectedEmp(e)}>
                            View Days
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Daily Breakdown Modal */}
          {selectedEmp && (
            <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
              <div className="modal-dialog modal-xl modal-dialog-scrollable">
                <div className="modal-content">
                  <div className="modal-header">
                    <h6 className="modal-title">
                      {selectedEmp.user_name} ({selectedEmp.employee_id}) — {selectedEmp.month}
                    </h6>
                    <button type="button" className="btn-close" onClick={() => setSelectedEmp(null)}></button>
                  </div>
                  <div className="modal-body table-responsive">
                    <table className="table bordered-table mb-0">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>IN</th>
                          <th>IN Location</th>
                          <th>OUT</th>
                          <th>OUT Location</th>
                          <th>Breaks</th>
                          <th>Worked</th>
                          <th>OT</th>
                          <th>Payable</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedEmp.days.map((d) => (
                          <tr key={d.date}>
                            <td className="text-nowrap">{d.date} ({d.day_name})</td>
                            <td>{d.in_time || '-'}</td>
                            <td>{d.in_time ? <LocationBadge location={d.in_location} /> : '-'}</td>
                            <td>{d.out_time || '-'}</td>
                            <td>{d.out_time ? <LocationBadge location={d.out_location} /> : '-'}</td>
                            <td>{formatDurationText(d.breaks_seconds, d.breaks_minutes)}</td>
                            <td>{formatHoursText(d.worked)}</td>
                            <td>{formatHoursText(d.ot_hours)}</td>
                            <td>{formatHoursText(d.payable_hours)}</td>
                            <td>
                              <div className="d-flex flex-wrap align-items-center gap-1">
                                <AttendanceStatusCell day={d} />
                                {d.missed_punch_warning_no > 0 && (
                                  <span
                                    className={`badge px-6 py-3 radius-6 text-xs ${
                                      d.missed_punch_warning_no > 3 ? 'bg-danger-600 text-white' : 'bg-warning-focus text-warning-main border'
                                    }`}
                                  >
                                    Warn {d.missed_punch_warning_no}
                                  </span>
                                )}
                                {d.penalty_hours > 0 && (
                                  <span className="badge bg-danger-focus text-danger-main border px-6 py-3 radius-6 text-xs">
                                    -{d.penalty_hours}h
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  )
}
