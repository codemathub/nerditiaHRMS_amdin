import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import StatusBadge from '../components/common/StatusBadge'
import { LoadingState, EmptyState } from '../components/common/LoadingState'

export default function TaskList() {
  const [tasks, setTasks] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const q = statusFilter ? `?status=${statusFilter}` : ''
      const res = await api.get(`/tasks${q}`)
      setTasks(res.data)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => { load() }, [statusFilter])
  useAutoRefresh(['tasks'], () => load(true))

  const markStatus = async (id, status) => {
    await api.patch(`/tasks/${id}/status`, { status })
    toast.success(`Task marked ${status}`)
    load()
  }

  const filtered = tasks.filter((t) =>
    `${t.task_title} ${t.assigned_to_name || ''} ${t.assigned_to || ''}`.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <PageHeader
        title="All Tasks"
        breadcrumb="Tasks"
        actions={
          <div className="d-flex flex-wrap gap-2">
            <input
              type="text"
              className="form-control w-auto"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="form-select w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="assigned">Assigned</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="submitted">Submitted</option>
              <option value="completed">Completed</option>
              <option value="revision">Revision</option>
            </select>
            <Link to="/tasks/add" className="btn btn-primary-600">+ Add Task</Link>
          </div>
        }
      />

      {loading ? (
        <LoadingState text="Loading tasks..." />
      ) : (
        <div className="card radius-12">
          <div className="card-body table-responsive">
            {filtered.length === 0 ? (
              <EmptyState title="No tasks found" subtitle="Create a new task using the + Add Task button." />
            ) : (
              <table className="table bordered-table mb-0">
                <thead><tr><th>ID</th><th>Title</th><th>Assigned To</th><th>Due Date</th><th>Proof / Docs</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {filtered.map((t) => (
                    <tr key={t.task_id}>
                      <td>#{t.task_id}</td>
                      <td className="fw-medium">{t.task_title}</td>
                      <td>{t.assigned_to_name || t.assigned_to || '-'}</td>
                      <td>{t.due_date || '-'}</td>
                      <td>
                        {t.documents && t.documents.length > 0 ? (
                          <span className="badge bg-success-50 text-success-600 border border-success-200 px-8 py-4 radius-6 text-xs d-inline-flex align-items-center gap-1">
                            <iconify-icon icon="solar:paperclip-outline"></iconify-icon>
                            <span>{t.documents.length} Attachment{t.documents.length > 1 ? 's' : ''}</span>
                          </span>
                        ) : (
                          <span className="text-secondary-light text-sm">—</span>
                        )}
                      </td>
                      <td><StatusBadge status={t.status} /></td>
                      <td>
                        <div className="d-flex gap-2">
                          <Link to={`/tasks/${t.task_id}`} className="btn btn-xs btn-outline-info">View</Link>
                          <Link to={`/tasks/${t.task_id}/edit`} className="btn btn-xs btn-outline-primary">Edit</Link>
                          {t.status === 'submitted' && (
                            <button className="btn btn-xs btn-success-600" onClick={() => markStatus(t.task_id, 'completed')}>Complete</button>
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
