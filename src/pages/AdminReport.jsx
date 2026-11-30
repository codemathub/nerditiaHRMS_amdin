import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import PageHeader from '../components/common/PageHeader'
import LocationBadge from '../components/common/LocationBadge'
import StatusBadge from '../components/common/StatusBadge'
import { LoadingState, EmptyState } from '../components/common/LoadingState'

export default function AdminReport() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [search, setSearch] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedEmp, setSelectedEmp] = useState(null)

  const load = async (m) => {
    setLoading(true)
    try {
      const res = await api.get(`/reports/admin-report?month=${m}`)
      setData(res.data)
    } catch {
      toast.error('Failed to load company salary report')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(month)
  }, [month])

  const filtered = (data?.employees || []).filter((e) =>
    `${e.user_name} ${e.employee_id} ${e.designation || ''}`.toLowerCase().includes(search.toLowerCase())
  )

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
          </div>
        }
      />

      {loading ? (
        <LoadingState text="Generating monthly payroll..." />
      ) : data ? (
        <>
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
                      <th>Per Hour</th>
                      <th>Present</th>
                      <th>Paid Leave</th>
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
                        <td>₹{e.per_hour_salary}</td>
                        <td>{e.present_days}</td>
                        <td>{e.paid_leave_days}</td>
                        <td>{e.absent_days}</td>
                        <td>{e.total_worked}h</td>
                        <td>{e.total_ot}h</td>
                        <td>{e.total_payable_hours}h</td>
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
                            <td>{d.worked}h</td>
                            <td>{d.ot_hours}h</td>
                            <td>{d.payable_hours}h</td>
                            <td>
                              {d.is_holiday ? (
                                <StatusBadge status="holiday" label={d.holiday_title} />
                              ) : d.is_paid_leave ? (
                                <StatusBadge status="paid_leave" label="Paid Leave" />
                              ) : d.is_absent ? (
                                <StatusBadge status="absent" />
                              ) : d.in_time ? (
                                <StatusBadge status="present" />
                              ) : (
                                '-'
                              )}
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
