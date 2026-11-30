import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Chart from 'react-apexcharts'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLES, ROLE_LABELS, useAuth } from '../context/AuthContext'
import AttendanceBar from '../components/AttendanceBar'
import PageHeader from '../components/common/PageHeader'

export default function Dashboard() {
  const { user, refreshUser } = useAuth()
  const [taskStats, setTaskStats] = useState(null)
  const [summary, setSummary] = useState(null)
  const [leaveForm, setLeaveForm] = useState({
    from_date: '',
    to_date: '',
    leave_type: 'full',
    is_paid: 1,
    reason: '',
  })
  const [submittingLeave, setSubmittingLeave] = useState(false)

  const loadDashboard = async () => {
    try {
      const [statsRes, sumRes] = await Promise.all([
        api.get('/tasks/dashboard-stats'),
        api.get('/tasks/dashboard-summary'),
      ])
      setTaskStats(statsRes.data)
      setSummary(sumRes.data)
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const handleLeaveSubmit = async (e) => {
    e.preventDefault()
    setSubmittingLeave(true)
    try {
      await api.post('/leaves/request', leaveForm)
      toast.success('Leave request submitted!')
      setLeaveForm({ from_date: '', to_date: '', leave_type: 'full', is_paid: 1, reason: '' })
      loadDashboard()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit leave request')
    } finally {
      setSubmittingLeave(false)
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

  const isEmployee = user?.user_type !== ROLES.MASTER_ADMIN
  const isAdminOrHR = [ROLES.MASTER_ADMIN, ROLES.HR, ROLES.MANAGER].includes(user?.user_type)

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

      {isEmployee && <AttendanceBar onUpdated={refreshUser} />}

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
                  <button className="btn btn-xs btn-primary-600" onClick={handleTakePaidLeave}>
                    Use Today
                  </button>
                </div>
              ) : (
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <p className="fw-medium text-primary-light mb-1">Pending Leaves</p>
                    <h5 className="mb-0">{summary?.pending_leaves_count ?? 0}</h5>
                  </div>
                  <Link to="/leave-requests" className="btn btn-xs btn-primary-600">
                    Review
                  </Link>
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

              {isAdminOrHR && (
                <>
                  <div className="p-16 border radius-8 d-flex align-items-center justify-content-between">
                    <div>
                      <span className="text-secondary-light text-sm d-block">Pending Petty Cash Claims</span>
                      <h6 className="mb-0">{summary?.pending_petty_cash_count ?? 0}</h6>
                    </div>
                    <Link to="/petty-cash" className="btn btn-sm btn-outline-primary">Open Ledger</Link>
                  </div>
                  <div className="p-16 border radius-8 d-flex align-items-center justify-content-between">
                    <div>
                      <span className="text-secondary-light text-sm d-block">EOD Reports Submitted Today</span>
                      <h6 className="mb-0">{summary?.today_eods_count ?? 0}</h6>
                    </div>
                    <Link to="/eod/list" className="btn btn-sm btn-outline-primary">View All EODs</Link>
                  </div>
                </>
              )}

              {user?.user_type === ROLES.MASTER_ADMIN && (
                <div className="d-flex flex-wrap gap-2">
                  <Link to="/admin/report" className="btn btn-primary-600">Company Salary Report</Link>
                  <Link to="/admin/attendance" className="btn btn-outline-primary">Manage Attendance</Link>
                  <Link to="/users" className="btn btn-outline-secondary">Staff Directory</Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Employee Leave Request Form */}
      {isEmployee && (
        <div className="card radius-12">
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
                  onChange={(e) => setLeaveForm({ ...leaveForm, from_date: e.target.value })}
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
                  <option value="full">Full Day</option>
                  <option value="half">Half Day</option>
                  <option value="short">Short Leave</option>
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label">Type</label>
                <select
                  className="form-select"
                  value={leaveForm.is_paid}
                  onChange={(e) => setLeaveForm({ ...leaveForm, is_paid: Number(e.target.value) })}
                >
                  <option value={1}>Paid Leave</option>
                  <option value={0}>Unpaid (LOP)</option>
                </select>
              </div>
              <div className="col-12">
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
              <div className="col-12">
                <button type="submit" className="btn btn-primary-600" disabled={submittingLeave}>
                  {submittingLeave ? 'Submitting...' : 'Submit Leave Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
