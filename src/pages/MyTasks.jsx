import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import StatusBadge from '../components/common/StatusBadge'
import { LoadingState, EmptyState } from '../components/common/LoadingState'

export default function MyTasks() {
  const [tasks, setTasks] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)

  // Submit Modal state
  const [submitTask, setSubmitTask] = useState(null)
  const [submitNote, setSubmitNote] = useState('')
  const [submitLink, setSubmitLink] = useState('')
  const [submitFile, setSubmitFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const q = statusFilter ? `?status=${statusFilter}` : ''
      const res = await api.get(`/tasks/my${q}`)
      setTasks(res.data || [])
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [statusFilter])

  useAutoRefresh(['tasks'], () => load(true))

  const handleStartTask = async (id) => {
    try {
      await api.patch(`/tasks/${id}/status`, { status: 'in_progress' })
      toast.success('Task started! Marked as In Progress.')
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to start task')
    }
  }

  const handleOpenSubmit = (task) => {
    setSubmitTask(task)
    setSubmitNote('')
    setSubmitLink('')
    setSubmitFile(null)
    setPreviewUrl('')
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setSubmitFile(file)
      if (file.type.startsWith('image/')) {
        setPreviewUrl(URL.createObjectURL(file))
      } else {
        setPreviewUrl('')
      }
    }
  }

  const handleSendSubmission = async (e) => {
    e.preventDefault()
    if (!submitTask) return

    setSubmitting(true)
    try {
      const fd = new FormData()
      if (submitNote.trim()) {
        fd.append('submission_note', submitNote.trim())
      }
      if (submitLink.trim()) {
        fd.append('proof_link', submitLink.trim())
      }
      if (submitFile) {
        fd.append('files', submitFile)
      }

      await api.post(`/tasks/${submitTask.task_id}/submit`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      toast.success(`Task #${submitTask.task_id} submitted with proof!`)
      setSubmitTask(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit task')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="My Assigned Tasks"
        breadcrumb="My Tasks"
        actions={
          <select
            className="form-select w-auto radius-8"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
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
              <table className="table bordered-table mb-0 align-middle">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Due Date</th>
                    <th>Proof / Docs</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((t) => {
                    const isCompleted = t.status === 'completed'
                    const isSubmitted = t.status === 'submitted'
                    const isInProgress = t.status === 'in_progress'
                    const isAssigned = t.status === 'assigned' || t.status === 'pending'
                    const isRevision = t.status === 'revision'

                    return (
                      <tr key={t.task_id}>
                        <td className="fw-bold text-primary-600">#{t.task_id}</td>
                        <td>
                          <div className="fw-semibold text-dark">{t.task_title}</div>
                          {t.revision_note && (
                            <div className="text-danger-600 text-xs mt-1">
                              <strong>⚠️ Revision:</strong> {t.revision_note}
                            </div>
                          )}
                          {t.revision_documents && t.revision_documents.length > 0 && (
                            <div className="text-danger-600 text-xs mt-1">
                              📎 {t.revision_documents.length} revision file(s) attached — open task to view
                            </div>
                          )}
                        </td>
                        <td className="text-nowrap">{t.due_date || '—'}</td>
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
                        <td>
                          <StatusBadge status={t.status} />
                        </td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <Link to={`/tasks/${t.task_id}`} className="btn btn-xs btn-outline-info radius-6">
                              View
                            </Link>
                            {isAssigned && !isCompleted && (
                              <button
                                className="btn btn-xs btn-warning-600 radius-6 d-inline-flex align-items-center gap-1"
                                onClick={() => handleStartTask(t.task_id)}
                              >
                                <iconify-icon icon="solar:play-outline"></iconify-icon>
                                <span>Start</span>
                              </button>
                            )}
                            {(isInProgress || isRevision) && (
                              <button
                                className="btn btn-xs btn-success-600 radius-6 d-inline-flex align-items-center gap-1"
                                onClick={() => handleOpenSubmit(t)}
                              >
                                <iconify-icon icon="solar:cloud-upload-outline"></iconify-icon>
                                <span>Submit</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Submit Task with Proof Modal (Matches Mobile capability 1:1) */}
      {submitTask && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content radius-16 shadow">
              <div className="modal-header py-16 px-24 border-bottom">
                <div>
                  <h6 className="modal-title fw-bold text-dark mb-0">Submit Task with Proof</h6>
                  <small className="text-secondary-light">
                    Task #{submitTask.task_id}: {submitTask.task_title}
                  </small>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSubmitTask(null)}
                  disabled={submitting}
                ></button>
              </div>

              <form onSubmit={handleSendSubmission}>
                <div className="modal-body p-24 d-flex flex-column gap-16">
                  <div>
                    <label className="form-label fw-semibold text-secondary-light">
                      Document / Drive / GitHub Link (Optional)
                    </label>
                    <input
                      type="url"
                      className="form-control radius-8"
                      placeholder="https://drive.google.com/... or https://github.com/..."
                      value={submitLink}
                      onChange={(e) => setSubmitLink(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="form-label fw-semibold text-secondary-light">
                      Work Summary / Notes (Optional)
                    </label>
                    <textarea
                      className="form-control radius-8"
                      rows="3"
                      placeholder="Brief note on what was finished or delivered..."
                      value={submitNote}
                      onChange={(e) => setSubmitNote(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="form-label fw-semibold text-secondary-light">
                      Upload Proof Screenshot or Document (Optional)
                    </label>
                    <input
                      type="file"
                      id="task-proof-file"
                      className="form-control radius-8"
                      accept="image/*,.pdf,.doc,.docx,.txt"
                      onChange={handleFileChange}
                    />
                    {previewUrl && (
                      <div className="mt-12 text-center">
                        <img
                          src={previewUrl}
                          alt="Proof preview"
                          className="radius-8 border shadow-sm"
                          style={{ maxHeight: 180, maxWidth: '100%', objectFit: 'contain' }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="modal-footer py-12 px-24 border-top justify-content-end gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary radius-8 px-16"
                    onClick={() => setSubmitTask(null)}
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-success-600 radius-8 px-24 d-inline-flex align-items-center gap-2"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                        <span>Uploading &amp; Submitting...</span>
                      </>
                    ) : (
                      <>
                        <iconify-icon icon="solar:check-circle-bold"></iconify-icon>
                        <span>Submit for Review</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
