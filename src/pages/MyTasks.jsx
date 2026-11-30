import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import PageHeader from '../components/common/PageHeader'
import StatusBadge from '../components/common/StatusBadge'
import { LoadingState, EmptyState } from '../components/common/LoadingState'

export default function MyTasks() {
  const [tasks, setTasks] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const q = statusFilter ? `?status=${statusFilter}` : ''
      const res = await api.get(`/tasks/my${q}`)
      setTasks(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [statusFilter])

  const updateStatus = async (id, status) => {
    await api.patch(`/tasks/${id}/status`, { status })
    toast.success(`Task marked ${status.replace('_', ' ')}`)
    load()
  }

  return (
    <div>
      <PageHeader
        title="My Assigned Tasks"
        breadcrumb="My Tasks"
        actions={
          <select className="form-select w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="submitted">Submitted</option>
            <option value="revision">Revision</option>
            <option value="completed">Completed</option>
          </select>
        }
      />

      {loading ? (
        <LoadingState text="Loading your tasks..." />
      ) : (
        <div className="card radius-12">
          <div className="card-body table-responsive">
            {tasks.length === 0 ? (
              <EmptyState title="No tasks assigned" subtitle="Tasks assigned to you will appear here." />
            ) : (
              <table className="table bordered-table mb-0">
                <thead><tr><th>ID</th><th>Title</th><th>Due Date</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {tasks.map((t) => (
                    <tr key={t.task_id}>
                      <td>#{t.task_id}</td>
                      <td className="fw-medium">{t.task_title}</td>
                      <td>{t.due_date || '-'}</td>
                      <td><StatusBadge status={t.status} /></td>
                      <td>
                        <div className="d-flex gap-2">
                          <Link to={`/tasks/${t.task_id}`} className="btn btn-xs btn-outline-info">View</Link>
                          {t.status !== 'completed' && t.status !== 'submitted' && (
                            <>
                              <button className="btn btn-xs btn-warning-600" onClick={() => updateStatus(t.task_id, 'in_progress')}>Start</button>
                              <button className="btn btn-xs btn-success-600" onClick={() => updateStatus(t.task_id, 'submitted')}>Submit</button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
