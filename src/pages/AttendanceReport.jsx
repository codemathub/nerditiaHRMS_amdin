import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import LocationBadge from '../components/common/LocationBadge'
import { LoadingState } from '../components/common/LoadingState'
import { AttendanceStatusCell, formatDurationText, formatHoursText } from '../components/common/LeaveAttendanceCell'
import { getLocalMonthString } from '../utils/date'

export default function AttendanceReport() {
  const [month, setMonth] = useState(() => getLocalMonthString())
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadReport = async (m, silent = false) => {
    if (!silent) setLoading(true)
    try {
      const res = await api.get(`/reports/my-attendance?month=${m}`)
      setReport(res.data)
    } catch {
      if (!silent) toast.error('Failed to load attendance report')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    loadReport(month)
  }, [month])

  useAutoRefresh(['reports', 'attendance', 'leaves', 'missed_punch', 'holidays', 'settings'], () => loadReport(month, true))

  return (
    <div>
      <PageHeader
        title="My Attendance & Salary Report"
        breadcrumb="Attendance Report"
        actions={
          <div className="d-flex flex-wrap align-items-center gap-2">
            {report && (
              <span
                className={`badge px-12 py-8 radius-8 fw-bold ${
                  (report.missed_punch_warnings_count || 0) >= 3
                    ? 'bg-danger-600 text-white'
                    : (report.missed_punch_warnings_count || 0) > 0
                    ? 'bg-warning-focus text-warning-main border border-warning-200'
                    : 'bg-neutral-100 text-secondary-light border'
                }`}
                title="Missed Punch-Out Warnings this month"
              >
                {report.missed_punch_warnings_count || 0} Warnings
              </span>
            )}
            <input
              type="month"
              className="form-control w-auto"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
        }
      />

      {loading ? (
        <LoadingState text="Calculating attendance & salary..." />
      ) : report ? (
        <>
          <div className="row g-3 mb-16">
            <div className="col-sm-6 col-md-2">
              <div className="card p-16 h-100">
                <span className="text-secondary-light text-sm">1 Day Rate</span>
                <h5 className="mb-0 mt-4">₹{report.per_day_salary}</h5>
                <small className="text-secondary-light">₹{report.per_hour_salary}/hr ({report.target_productive_hours}h base)</small>
              </div>
            </div>
            <div className="col-sm-6 col-md-2">
              <div className="card p-16 h-100">
                <span className="text-secondary-light text-sm">Total Worked</span>
                <h5 className="mb-0 mt-4">{formatHoursText(report.total_worked)}</h5>
              </div>
            </div>
            <div className="col-sm-6 col-md-2">
              <div className="card p-16 h-100">
                <span className="text-secondary-light text-sm">Total OT</span>
                <h5 className="mb-0 mt-4">{formatHoursText(report.total_ot)}</h5>
              </div>
            </div>
            <div className="col-sm-6 col-md-3">
              <div className="card p-16 h-100">
                <span className="text-secondary-light text-sm">Payable Hours</span>
                <h5 className="mb-0 mt-4">{formatHoursText(report.total_payable_hours)}</h5>
              </div>
            </div>
            <div className="col-sm-6 col-md-3">
              <div className="card p-16 bg-success-focus h-100">
                <span className="text-success-main text-sm">Estimated Salary</span>
                <h5 className="mb-0 mt-4 text-success-main">₹{report.total_salary.toLocaleString('en-IN')}</h5>
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2 mb-20">
            <span className="badge bg-success-focus text-success-main px-12 py-6 radius-8">
              Present: {report.present_days || 0}
            </span>
            <span className="badge bg-primary-light text-primary-600 px-12 py-6 radius-8">
              Week Off (Paid): {report.week_off_days || 0}
            </span>
            <span className="badge bg-info-focus text-info-main px-12 py-6 radius-8">
              Holiday (Paid): {report.holiday_days || 0}
            </span>
            <span className="badge bg-warning-focus text-warning-main px-12 py-6 radius-8">
              Paid Leave: {report.paid_leave_days || 0}
            </span>
            <span className="badge bg-neutral-200 text-secondary-light px-12 py-6 radius-8">
              Unpaid Leave: {report.unpaid_leave_days || 0}
            </span>
            <span className="badge bg-danger-focus text-danger-main px-12 py-6 radius-8">
              Absent: {report.absent_days || 0}
            </span>
          </div>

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
                    <th>Breaks</th>
                    <th>Worked</th>
                    <th>OT</th>
                    <th>Payable</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {report.days.map((d) => (
                    <tr key={d.date}>
                      <td className="text-nowrap">{d.date}</td>
                      <td>{d.day_name}</td>
                      <td className="text-nowrap">{d.in_time || '-'}</td>
                      <td>{d.in_time ? <LocationBadge location={d.in_location} /> : '-'}</td>
                      <td className="text-nowrap">{d.out_time || '-'}</td>
                      <td>{d.out_time ? <LocationBadge location={d.out_location} /> : '-'}</td>
                      <td>{formatDurationText(d.breaks_seconds, d.breaks_minutes)}</td>
                      <td>
                        <div className="d-flex align-items-center gap-1">
                          <span>{formatHoursText(d.worked)}</span>
                          {(d.break_deduction_hours || 0) > 0 && (
                            <span
                              className="badge bg-danger-focus text-danger-main border px-6 py-2 radius-6 text-xs d-inline-flex align-items-center gap-1"
                              title={d.break_deduction_reason || `Break overage: -${formatHoursText(d.break_deduction_hours)} deducted from productive hours`}
                              style={{ cursor: 'help' }}
                            >
                              -{formatHoursText(d.break_deduction_hours)}
                              <iconify-icon icon="solar:info-circle-bold" className="text-sm"></iconify-icon>
                            </span>
                          )}
                        </div>
                      </td>
                      <td>{formatHoursText(d.ot_hours)}</td>
                      <td className="fw-semibold">{formatHoursText(d.payable_hours)}</td>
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
                              -{formatHoursText(d.penalty_hours)}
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
        </>
      ) : null}
    </div>
  )
}
