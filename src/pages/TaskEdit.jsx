import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'

export default function TaskEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [form, setForm] = useState(null)
  const [files, setFiles] = useState([])

  useEffect(() => {
    Promise.all([api.get(`/tasks/${id}`), api.get('/users?status=1')]).then(([tRes, uRes]) => {
      setForm(tRes.data)
      setUsers(uRes.data.filter((u) => u.user_type !== 1))
    })
  }, [id])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('task_title', form.task_title)
    fd.append('task_description', form.task_description || '')
    fd.append('assigned_to', form.assigned_to || '')
    if (form.due_date) fd.append('due_date', form.due_date)
    fd.append('status', form.status)
    for (const f of files) fd.append('files', f)

    try {
      await api.put(`/tasks/${id}`, fd)
      toast.success('Task updated!')
      navigate('/tasks')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Update failed')
    }
  }

  if (!form) return <div className="card p-24">Loading...</div>

  return (
    <div className="card">
      <div className="card-header"><h6 className="mb-0">Edit Task #{id}</h6></div>
      <div className="card-body">
        <form onSubmit={handleSubmit} className="row g-3">
          <div className="col-md-6"><label className="form-label">Title</label><input className="form-control" value={form.task_title} onChange={(e) => setForm({ ...form, task_title: e.target.value })} required /></div>
          <div className="col-md-3">
            <label className="form-label">Assigned To</label>
            <select className="form-select" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}>
              {users.map((u) => <option key={u.employee_id} value={u.employee_id}>{u.user_name}</option>)}
            </select>
          </div>
          <div className="col-md-3"><label className="form-label">Due Date</label><input type="date" className="form-control" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
          <div className="col-12"><label className="form-label">Description</label><textarea className="form-control" rows="4" value={form.task_description || ''} onChange={(e) => setForm({ ...form, task_description: e.target.value })} /></div>
          <div className="col-12"><label className="form-label">Add Attachments</label><input type="file" multiple className="form-control" onChange={(e) => setFiles(Array.from(e.target.files))} /></div>
          <div className="col-12"><button type="submit" className="btn btn-primary-600">Save Changes</button></div>
        </form>
      </div>
    </div>
  )
}
