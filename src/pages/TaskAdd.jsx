import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'

export default function TaskAdd() {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [files, setFiles] = useState([])

  useEffect(() => {
    api.get('/users?status=1').then((res) => {
      const emps = res.data.filter((u) => u.user_type !== 1)
      setUsers(emps)
      if (emps.length) setAssignedTo(emps[0].employee_id)
    })
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('task_title', title)
    fd.append('task_description', description)
    fd.append('assigned_to', assignedTo)
    if (dueDate) fd.append('due_date', dueDate)
    for (const f of files) fd.append('files', f)

    try {
      await api.post('/tasks', fd)
      toast.success('Task created!')
      navigate('/tasks')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create task')
    }
  }

  return (
    <div className="card">
      <div className="card-header"><h6 className="mb-0">Add New Task</h6></div>
      <div className="card-body">
        <form onSubmit={handleSubmit} className="row g-3">
          <div className="col-md-6"><label className="form-label">Task Title</label><input className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
          <div className="col-md-3">
            <label className="form-label">Assign To</label>
            <select className="form-select" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
              {users.map((u) => <option key={u.employee_id} value={u.employee_id}>{u.user_name}</option>)}
            </select>
          </div>
          <div className="col-md-3"><label className="form-label">Due Date</label><input type="date" className="form-control" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
          <div className="col-12"><label className="form-label">Description</label><textarea className="form-control" rows="4" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <div className="col-12"><label className="form-label">Attachments</label><input type="file" multiple className="form-control" onChange={(e) => setFiles(Array.from(e.target.files))} /></div>
          <div className="col-12"><button type="submit" className="btn btn-primary-600">Create Task</button></div>
        </form>
      </div>
    </div>
  )
}
