import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'

export default function HolidayManage() {
  const [holidays, setHolidays] = useState([])
  const [users, setUsers] = useState([])
  const [form, setForm] = useState({ holiday_date: '', title: '', type: 'festival' })
  const [paidForm, setPaidForm] = useState({ employee_id: '', leave_date: '', leave_duration: 'full', reason: '' })
  const [importYear, setImportYear] = useState(() => new Date().getFullYear())
  const [importing, setImporting] = useState(false)

  const handleImportPublic = async () => {
    setImporting(true)
    try {
      const res = await api.post(`/holidays/import-public?year=${importYear}&country_code=IN`)
      toast.success(`Imported ${res.data.added} new holidays for ${importYear}`)
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to import public holidays')
    } finally {
      setImporting(false)
    }
  }

  const load = async () => {
    const [hRes, uRes] = await Promise.all([api.get('/holidays'), api.get('/users?status=1')])
    setHolidays(hRes.data)
    const emps = uRes.data.filter((u) => u.user_type !== 1)
    setUsers(emps)
    if (emps.length && !paidForm.employee_id) {
      setPaidForm((p) => ({ ...p, employee_id: emps[0].employee_id }))
    }
  }

  useEffect(() => { load() }, [])
  useAutoRefresh(['holidays', 'users'], load)

  const addHoliday = async (e) => {
    e.preventDefault()
    try {
      await api.post('/holidays', form)
      toast.success('Holiday added')
      setForm({ holiday_date: '', title: '', type: 'festival' })
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed')
    }
  }

  const removeHoliday = async (id) => {
    await api.delete(`/holidays/${id}`)
    toast.success('Holiday removed')
    load()
  }

  const issuePaidLeave = async (e) => {
    e.preventDefault()
    try {
      await api.post('/leaves/issue-paid', paidForm)
      toast.success('Paid leave issued')
      setPaidForm({ ...paidForm, leave_date: '', reason: '' })
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed')
    }
  }

  return (
    <div className="row g-4">
      <div className="col-lg-6">
        <div className="card mb-24">
          <div className="card-header"><h6 className="mb-0">Add Holiday</h6></div>
          <div className="card-body">
            <form onSubmit={addHoliday} className="row g-3">
              <div className="col-md-4">
                <input type="date" className="form-control" value={form.holiday_date} onChange={(e) => setForm({ ...form, holiday_date: e.target.value })} required />
              </div>
              <div className="col-md-5">
                <input type="text" className="form-control" placeholder="Holiday Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="col-md-3">
                <select className="form-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="festival">Festival</option>
                  <option value="weekly_off">Weekly Off</option>
                  <option value="emergency">Emergency</option>
                </select>
              </div>
              <div className="col-12">
                <button type="submit" className="btn btn-primary-600">Save Holiday</button>
              </div>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h6 className="mb-0">Issue Paid Leave to Employee</h6></div>
          <div className="card-body">
            <form onSubmit={issuePaidLeave} className="row g-3">
              <div className="col-md-6">
                <select className="form-select" value={paidForm.employee_id} onChange={(e) => setPaidForm({ ...paidForm, employee_id: e.target.value })}>
                  {users.map((u) => <option key={u.employee_id} value={u.employee_id}>{u.user_name}</option>)}
                </select>
              </div>
              <div className="col-md-3">
                <input type="date" className="form-control" value={paidForm.leave_date} onChange={(e) => setPaidForm({ ...paidForm, leave_date: e.target.value })} required />
              </div>
              <div className="col-md-3">
                <select className="form-select" value={paidForm.leave_duration} onChange={(e) => setPaidForm({ ...paidForm, leave_duration: e.target.value })}>
                  <option value="full">Full</option>
                  <option value="half">Half</option>
                </select>
              </div>
              <div className="col-12">
                <input type="text" className="form-control" placeholder="Reason" value={paidForm.reason} onChange={(e) => setPaidForm({ ...paidForm, reason: e.target.value })} />
              </div>
              <div className="col-12">
                <button type="submit" className="btn btn-success-600">Issue Paid Leave</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="col-lg-6">
        <div className="card">
          <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
            <h6 className="mb-0">Holidays List</h6>
            <div className="d-flex align-items-center gap-2">
              <input
                type="number"
                className="form-control form-control-sm"
                style={{ width: 85 }}
                value={importYear}
                onChange={(e) => setImportYear(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-sm btn-outline-primary"
                disabled={importing}
                onClick={handleImportPublic}
              >
                {importing ? 'Importing...' : 'Import Public Holidays'}
              </button>
            </div>
          </div>
          <div className="card-body table-responsive">
            <table className="table bordered-table mb-0">
              <thead><tr><th>Date</th><th>Title</th><th>Type</th><th>Action</th></tr></thead>
              <tbody>
                {holidays.map((h) => (
                  <tr key={h.id}>
                    <td>{h.holiday_date}</td>
                    <td>{h.title}</td>
                    <td>{h.type}</td>
                    <td><button className="btn btn-xs btn-outline-danger" onClick={() => removeHoliday(h.id)}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
