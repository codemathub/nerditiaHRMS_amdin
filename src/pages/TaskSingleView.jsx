import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLES, useAuth } from '../context/AuthContext'

export default function TaskSingleView() {
  const { id } = useParams()
  const { user } = useAuth()
  const [task, setTask] = useState(null)
  const [revNote, setRevNote] = useState('')
  const [revFiles, setRevFiles] = useState([])

  const load = async () => {
    const res = await api.get(`/tasks/${id}`)
    setTask(res.data)
  }

  useEffect(() => { load() }, [id])

  const updateStatus = async (status) => {
    await api.patch(`/tasks/${id}/status`, { status })
    toast.success(`Status updated to ${status}`)
    load()
  }

  const submitRevision = async (e) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('revision_note', revNote)
    for (const f of revFiles) fd.append('files', f)
    await api.patch(`/tasks/${id}/revision`, fd)
    toast.success('Revision requested')
    setRevNote('')
    load()
  }

  if (!task) return <div className="card p-24">Loading...</div>
  const isAdmin = user?.user_type === ROLES.MASTER_ADMIN || user?.user_type === ROLES.MANAGER

  return (
    <div className="card">
      <div className="card-header d-flex justify-content-between align-items-center">
        <h6 className="mb-0">{task.task_title}</h6>
        <span className="badge bg-primary-light text-primary-600">{task.status}</span>
      </div>
      <div className="card-body">
        <p className="mb-16">{task.task_description}</p>
        <p><strong>Assigned To:</strong> {task.assigned_to_name || task.assigned_to} | <strong>Due:</strong> {task.due_date || '-'}</p>

        {task.documents?.length > 0 && (
          <div className="mb-16">
            <strong>Documents:</strong>
            <ul>
              {task.documents.map((doc, idx) => (
                <li key={idx}><a href={`/uploads/${doc}`} target="_blank" rel="noreferrer">{doc}</a></li>
              ))}
            </ul>
          </div>
        )}

        {task.revision_note && (
          <div className="alert alert-warning mb-16">
            <strong>Revision Note:</strong> {task.revision_note}
          </div>
        )}

        <div className="d-flex gap-2 mb-24">
          {!isAdmin && (
            <>
              <button className="btn btn-sm btn-warning-600" onClick={() => updateStatus('in_progress')}>In Progress</button>
              <button className="btn btn-sm btn-success-600" onClick={() => updateStatus('submitted')}>Submit for Review</button>
            </>
          )}
          {isAdmin && (
            <button className="btn btn-sm btn-success-600" onClick={() => updateStatus('completed')}>Mark Completed</button>
          )}
        </div>

        {isAdmin && (
          <form onSubmit={submitRevision} className="border-top pt-16">
            <h6>Request Revision</h6>
            <textarea className="form-control mb-12" rows="2" placeholder="Revision instructions..." value={revNote} onChange={(e) => setRevNote(e.target.value)} required />
            <input type="file" multiple className="form-control mb-12" onChange={(e) => setRevFiles(Array.from(e.target.files))} />
            <button type="submit" className="btn btn-sm btn-danger-600">Send for Revision</button>
          </form>
        )}
      </div>
    </div>
  )
}
