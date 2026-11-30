import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import PageHeader from '../components/common/PageHeader'
import LocationBadge from '../components/common/LocationBadge'
import StatusBadge from '../components/common/StatusBadge'
import { LoadingState } from '../components/common/LoadingState'

export default function AdminAttendanceManage() {
  const [users, setUsers] = useState([])
  const [employeeId, setEmployeeId] = useState('')
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [grid, setGrid] = useState([])
  const [loading, setLoading] = useState(false)
  const [editingDay, setEditingDay] = useState(null)

  useEffect(() => {
    api.get('/users?status=1').then((res) => {
      const emps = res.data.filter((u) => u.user_type !== 1)
      setUsers(emps)
      if (emps.length > 0) setEmployeeId(emps[0].employee_id)
    })
  }, [])

  const loadGrid = async () => {
    if (!employeeId) return
    setLoading(true)
    try {
      const res = await api.get(`/admin/attendance?employee_id=${employeeId}&month=${month}`)
      setGrid(res.data.days)
    } catch {
      toast.error('Failed to load attendance grid')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadGrid()
  }, [employeeId, month])

  const openEdit = (d) => {
    const a = d.attendance || {}
    setEditingDay({
      date: d.date,
      in_time: a.in_time ? a.in_time.slice(0, 16) : `${d.date}T09:30`,
      out_time: a.out_time ? a.out_time.slice(0, 16) : `${d.date}T18:30`,
      lunch_minutes: a.lunch_minutes || 0,
      power1_minutes: a.power1_minutes || 0,
      power2_minutes: a.power2_minutes || 0,
      is_paid_leave: a.is_paid_leave || 0,
      leave_duration: a.leave_duration || 'full',
      is_absent: a.is_absent || 0,
    })
  }

  const handleSave = async (e) => {
    e.preventDefault()
    try {
      await api.put(`/admin/attendance/${editingDay.date}`, {
        employee_id: employeeId,
        in_time: editingDay.is_absent || editingDay.is_paid_leave ? null : editingDay.in_time,
        out_time: editingDay.is_absent || editingDay.is_paid_leave ? null : editingDay.out_time,
        lunch_minutes: Number(editingDay.lunch_minutes),
        power1_minutes: Number(editingDay.power1_minutes),
        power2_minutes: Number(editingDay.power2_minutes),
        is_paid_leave: Number(editingDay.is_paid_leave),
        leave_duration: editingDay.leave_duration,
        is_absent: Number(editingDay.is_absent),
      })
      toast.success(`Saved ${editingDay.date}`)
      setEditingDay(null)
      loadGrid()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Save failed')
    }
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
          </div>
        }
      />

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
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {grid.map((d) => {
                  const a = d.attendance
                  return (
                    <tr key={d.date}>
                      <td className="text-nowrap">{d.date}</td>
                      <td>{d.day_name}</td>
                      <td className="text-nowrap">{a?.in_time ? new Date(a.in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</td>
                      <td>{a?.in_time ? <LocationBadge location={a?.in_location} /> : '-'}</td>
                      <td className="text-nowrap">{a?.out_time ? new Date(a.out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</td>
                      <td>{a?.out_time ? <LocationBadge location={a?.out_location} /> : '-'}</td>
                      <td>{a ? `${a.worked_hours}h` : '-'}</td>
                      <td>{a ? `${a.total_ot_hours}h` : '-'}</td>
                      <td>
                        {a?.is_paid_leave ? (
                          <StatusBadge status="paid_leave" label="Paid Leave" />
                        ) : a?.is_absent ? (
                          <StatusBadge status="absent" />
                        ) : a?.in_time ? (
                          <StatusBadge status="present" />
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>
                        <button className="btn btn-sm btn-outline-primary" onClick={() => openEdit(d)}>
                          Edit
                        </button>
                      </td>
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
