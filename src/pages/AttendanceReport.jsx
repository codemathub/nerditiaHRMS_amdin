import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import PageHeader from '../components/common/PageHeader'
import LocationBadge from '../components/common/LocationBadge'
import StatusBadge from '../components/common/StatusBadge'
import { LoadingState } from '../components/common/LoadingState'

export default function AttendanceReport() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadReport = async (m) => {
    setLoading(true)
    try {
      const res = await api.get(`/reports/my-attendance?month=${m}`)
      setReport(res.data)
    } catch {
      toast.error('Failed to load attendance report')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReport(month)
  }, [month])

  return (
    <div>
      <PageHeader
        title="My Attendance & Salary Report"
        breadcrumb="Attendance Report"
        actions={
          <input
            type="month"
            className="form-control w-auto"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        }
      />

      {loading ? (
        <LoadingState text="Calculating attendance & salary..." />
      ) : report ? (
        <>
          <div className="row g-3 mb-24">
            <div className="col-sm-6 col-md-3">
              <div className="card p-16 h-100">
                <span className="text-secondary-light text-sm">Total Worked</span>
                <h5 className="mb-0 mt-4">{report.total_worked} hrs</h5>
              </div>
            </div>
            <div className="col-sm-6 col-md-3">
              <div className="card p-16 h-100">
                <span className="text-secondary-light text-sm">Total OT</span>
                <h5 className="mb-0 mt-4">{report.total_ot} hrs</h5>
              </div>
            </div>
            <div className="col-sm-6 col-md-3">
              <div className="card p-16 h-100">
                <span className="text-secondary-light text-sm">Payable Hours</span>
                <h5 className="mb-0 mt-4">{report.total_payable_hours} hrs</h5>
              </div>
            </div>
            <div className="col-sm-6 col-md-3">
              <div className="card p-16 bg-success-focus h-100">
                <span className="text-success-main text-sm">Estimated Salary</span>
                <h5 className="mb-0 mt-4 text-success-main">₹{report.total_salary.toLocaleString('en-IN')}</h5>
              </div>
            </div>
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
                      <td>{d.breaks_minutes}m</td>
                      <td>{d.worked}h</td>
                      <td>{d.ot_hours}h</td>
                      <td className="fw-semibold">{d.payable_hours}h</td>
                      <td>
                        {d.is_holiday ? (
                          <StatusBadge status="holiday" label={`Holiday (${d.holiday_title})`} />
                        ) : d.is_paid_leave ? (
                          <StatusBadge status="paid_leave" label={`Paid Leave (${d.leave_duration})`} />
                        ) : d.is_absent ? (
                          <StatusBadge status="absent" />
                        ) : d.in_time ? (
                          <StatusBadge status="present" />
                        ) : (
                          <span className="text-secondary-light">-</span>
                        )}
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
