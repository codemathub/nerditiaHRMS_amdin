import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLES, useAuth } from '../context/AuthContext'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import StatusBadge from '../components/common/StatusBadge'
import ImagePreviewModal, { isImageFile } from '../components/common/ImagePreviewModal'

export default function TaskSingleView() {
  const { id } = useParams()
  const { user } = useAuth()
  const [task, setTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [previewImg, setPreviewImg] = useState(null)

  // Revision form state (Admin)
  const [revNote, setRevNote] = useState('')
  const [revFiles, setRevFiles] = useState([])
  const [sendingRev, setSendingRev] = useState(false)

  // Submit with Proof form state (Employee)
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [submitLink, setSubmitLink] = useState('')
  const [submitNote, setSubmitNote] = useState('')
  const [submitFile, setSubmitFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [submittingProof, setSubmittingProof] = useState(false)

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const res = await api.get(`/tasks/${id}`)
      setTask(res.data)
    } catch {
      if (!silent) toast.error('Failed to load task details')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [id])

  useAutoRefresh(['tasks'], () => load(true))

  const updateStatus = async (status) => {
    try {
      await api.patch(`/tasks/${id}/status`, { status })
      toast.success(`Task status moved to ${status.replace('_', ' ')}`)
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update status')
    }
  }

  const submitRevision = async (e) => {
    e.preventDefault()
    if (!revNote.trim()) {
      toast.error('Revision note is required')
      return
    }
    setSendingRev(true)
    try {
      const fd = new FormData()
      fd.append('revision_note', revNote.trim())
      for (const f of revFiles) fd.append('files', f)
      await api.patch(`/tasks/${id}/revision`, fd)
      toast.success('Revision requested successfully!')
      setRevNote('')
      setRevFiles([])
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to request revision')
    } finally {
      setSendingRev(false)
    }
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

  const handleSendProofSubmission = async (e) => {
    e.preventDefault()
    setSubmittingProof(true)
    try {
      const fd = new FormData()
      if (submitNote.trim()) fd.append('submission_note', submitNote.trim())
      if (submitLink.trim()) fd.append('proof_link', submitLink.trim())
      if (submitFile) fd.append('files', submitFile)

      await api.post(`/tasks/${id}/submit`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      toast.success('Task submitted with proof for review!')
      setShowSubmitModal(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit proof')
    } finally {
      setSubmittingProof(false)
    }
  }

  if (loading) {
    return (
      <div className="card radius-12 p-24 text-center">
        <span className="spinner-border spinner-border-sm me-2"></span>
        <span>Loading task details...</span>
      </div>
    )
  }

  if (!task) return null

  const isAdmin = user?.user_type === ROLES.MASTER_ADMIN || user?.user_type === ROLES.MANAGER || user?.user_type === ROLES.HR
  const isImage = isImageFile

  const resolveDocHref = (doc) => {
    if (doc.startsWith('http://') || doc.startsWith('https://')) return doc
    if (doc.startsWith('/uploads/')) return doc
    return `/uploads/${doc}`
  }

  return (
    <div>
      <PageHeader
        title={`Task #${task.task_id}: ${task.task_title}`}
        breadcrumb="Task Details"
        actions={
          <Link to={isAdmin ? '/tasks' : '/my-tasks'} className="btn btn-sm btn-outline-secondary radius-8">
            ← Back to Tasks
          </Link>
        }
      />

      <div className="row gy-4">
        {/* Main Details */}
        <div className="col-lg-8">
          <div className="card radius-12 mb-24">
            <div className="card-header py-16 px-24 d-flex justify-content-between align-items-center border-bottom">
              <h6 className="mb-0 fw-bold">{task.task_title}</h6>
              <StatusBadge status={task.status} />
            </div>

            <div className="card-body p-24">
              <div className="mb-20">
                <span className="text-xs text-secondary-light text-uppercase fw-semibold d-block mb-2">
                  Task Description &amp; Instructions
                </span>
                <div className="p-16 radius-8 bg-neutral-50 text-dark" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                  {task.task_description || 'No description provided.'}
                </div>
              </div>

              {/* Revision Alert if in revision */}
              {(task.revision_note || (task.revision_documents && task.revision_documents.length > 0)) && (
                <div className="alert alert-danger radius-8 p-16 mb-20">
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <iconify-icon icon="solar:danger-triangle-bold" className="text-lg"></iconify-icon>
                    <strong className="text-sm">Revision Requested by Manager</strong>
                  </div>
                  {task.revision_note && (
                    <p className="mb-0 text-sm" style={{ whiteSpace: 'pre-wrap' }}>
                      {task.revision_note}
                    </p>
                  )}
                  {task.revision_documents && task.revision_documents.length > 0 && (
                    <div className="d-flex flex-wrap gap-2 mt-10">
                      {task.revision_documents.map((doc, idx) => {
                        const href = resolveDocHref(doc)
                        return isImage(doc) ? (
                          <button
                            key={idx}
                            type="button"
                            className="btn btn-xs btn-outline-danger"
                            onClick={() => setPreviewImg(href)}
                          >
                            Preview Ref #{idx + 1}
                          </button>
                        ) : (
                          <a
                            key={idx}
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-xs btn-outline-danger"
                          >
                            Ref Doc #{idx + 1}
                          </a>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Attached Documents / Proof Links */}
              <div className="mb-24">
                <span className="text-xs text-secondary-light text-uppercase fw-semibold d-block mb-3">
                  Attached Proof, Documents &amp; Deliverables ({task.documents?.length || 0})
                </span>

                {task.documents && task.documents.length > 0 ? (
                  <div className="row gy-3">
                    {task.documents.map((doc, idx) => {
                      const href = resolveDocHref(doc)
                      const isImg = isImage(doc)
                      const isExternal = doc.startsWith('http://') || doc.startsWith('https://')

                      return (
                        <div className="col-md-6" key={idx}>
                          <div className="p-12 radius-8 border bg-white d-flex align-items-center gap-3 shadow-sm h-100">
                            {isImg ? (
                              <button
                                type="button"
                                onClick={() => setPreviewImg(href)}
                                className="btn p-0 border-0 bg-transparent"
                                title="Click to preview image"
                              >
                                <img
                                  src={href}
                                  alt="Proof document"
                                  className="w-56-px h-56-px radius-8 object-fit-cover border"
                                  onError={(e) => { e.target.style.display = 'none' }}
                                />
                              </button>
                            ) : (
                              <div className="w-48-px h-48-px radius-8 bg-primary-50 text-primary-600 d-flex align-items-center justify-content-center flex-shrink-0">
                                <iconify-icon icon={isExternal ? 'solar:link-bold' : 'solar:document-bold'} className="text-2xl"></iconify-icon>
                              </div>
                            )}

                            <div className="overflow-hidden flex-grow-1">
                              <span className="fw-semibold text-sm d-block text-truncate text-dark" title={doc}>
                                {isExternal ? doc : doc.split('/').pop()}
                              </span>
                              {isImg ? (
                                <button
                                  type="button"
                                  onClick={() => setPreviewImg(href)}
                                  className="btn btn-link p-0 text-xs text-primary-600 fw-semibold d-inline-flex align-items-center gap-1 mt-1 text-decoration-none"
                                >
                                  <span>Preview Image</span>
                                  <iconify-icon icon="solar:eye-outline"></iconify-icon>
                                </button>
                              ) : (
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs text-primary-600 fw-semibold d-inline-flex align-items-center gap-1 mt-1"
                                >
                                  <span>{isExternal ? 'Open Link' : 'Open PDF / Document'}</span>
                                  <iconify-icon icon="solar:arrow-right-up-outline"></iconify-icon>
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-secondary-light text-sm italic mb-0">No documents or proof attached yet.</p>
                )}
              </div>

              {/* Employee Action Buttons */}
              {!isAdmin && (
                <div className="d-flex flex-wrap gap-2 pt-16 border-top">
                  {task.status === 'assigned' && (
                    <button
                      className="btn btn-warning-600 radius-8 px-20 py-8 d-inline-flex align-items-center gap-2"
                      onClick={() => updateStatus('in_progress')}
                    >
                      <iconify-icon icon="solar:play-bold"></iconify-icon>
                      <span>Start Task (In Progress)</span>
                    </button>
                  )}
                  {(task.status === 'in_progress' || task.status === 'revision') && (
                    <button
                      className="btn btn-success-600 radius-8 px-20 py-8 d-inline-flex align-items-center gap-2"
                      onClick={() => setShowSubmitModal(true)}
                    >
                      <iconify-icon icon="solar:cloud-upload-bold"></iconify-icon>
                      <span>Submit Task with Proof</span>
                    </button>
                  )}
                  {task.status === 'submitted' && (
                    <span className="badge bg-purple-50 text-purple-600 border border-purple-200 px-12 py-8 radius-8 text-sm">
                      ✓ Submitted for Manager Review
                    </span>
                  )}
                </div>
              )}

              {/* Admin Completion Action */}
              {isAdmin && task.status === 'submitted' && (
                <div className="d-flex gap-2 pt-16 border-top">
                  <button
                    className="btn btn-success-600 radius-8 px-20 py-8 d-inline-flex align-items-center gap-2"
                    onClick={() => updateStatus('completed')}
                  >
                    <iconify-icon icon="solar:check-circle-bold"></iconify-icon>
                    <span>Mark Completed &amp; Approved</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Admin Request Revision Box */}
          {isAdmin && task.status !== 'completed' && (
            <div className="card radius-12 border border-danger-200">
              <div className="card-header py-14 px-20 bg-danger-50 border-bottom border-danger-200">
                <h6 className="mb-0 fw-semibold text-danger-700">Request Revision / Changes</h6>
              </div>
              <div className="card-body p-20">
                <form onSubmit={submitRevision} className="d-flex flex-column gap-14">
                  <div>
                    <label className="form-label text-xs fw-semibold text-secondary-light">
                      Revision Instructions *
                    </label>
                    <textarea
                      className="form-control radius-8"
                      rows="3"
                      placeholder="Explain what needs to be changed or corrected..."
                      value={revNote}
                      onChange={(e) => setRevNote(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label text-xs fw-semibold text-secondary-light">
                      Attach Reference Files (Optional)
                    </label>
                    <input
                      type="file"
                      multiple
                      className="form-control radius-8"
                      onChange={(e) => setRevFiles(Array.from(e.target.files))}
                    />
                  </div>
                  <div>
                    <button
                      type="submit"
                      className="btn btn-danger-600 radius-8 px-20 py-8 d-inline-flex align-items-center gap-2"
                      disabled={sendingRev}
                    >
                      {sendingRev ? (
                        <>
                          <span className="spinner-border spinner-border-sm" role="status"></span>
                          <span>Sending Revision...</span>
                        </>
                      ) : (
                        <>
                          <iconify-icon icon="solar:repeat-bold"></iconify-icon>
                          <span>Send for Revision</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Info */}
        <div className="col-lg-4">
          <div className="card radius-12 p-20">
            <h6 className="fw-semibold mb-16 border-bottom pb-12">Task Metadata</h6>
            <div className="d-flex flex-column gap-12">
              <div>
                <span className="text-xs text-secondary-light text-uppercase fw-semibold d-block">Assigned To</span>
                <span className="fw-semibold text-dark fs-6">{task.assigned_to_name || task.assigned_to || 'Unassigned'}</span>
              </div>
              <div>
                <span className="text-xs text-secondary-light text-uppercase fw-semibold d-block">Due Date</span>
                <span className="fw-semibold text-dark">{task.due_date || 'Ongoing / No Deadline'}</span>
              </div>
              <div>
                <span className="text-xs text-secondary-light text-uppercase fw-semibold d-block">Status</span>
                <span className="mt-1 d-inline-block"><StatusBadge status={task.status} /></span>
              </div>
              <div>
                <span className="text-xs text-secondary-light text-uppercase fw-semibold d-block">Assigned Date</span>
                <span className="text-secondary-light">{task.created_at ? new Date(task.created_at).toLocaleDateString() : '—'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Employee Submit Proof Modal */}
      {showSubmitModal && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)' }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content radius-16 shadow">
              <div className="modal-header py-16 px-24 border-bottom">
                <h6 className="modal-title fw-bold text-dark mb-0">Submit Task with Proof</h6>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowSubmitModal(false)}
                  disabled={submittingProof}
                ></button>
              </div>

              <form onSubmit={handleSendProofSubmission}>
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
                    onClick={() => setShowSubmitModal(false)}
                    disabled={submittingProof}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-success-600 radius-8 px-24 d-inline-flex align-items-center gap-2"
                    disabled={submittingProof}
                  >
                    {submittingProof ? (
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
      <ImagePreviewModal
        imageUrl={previewImg}
        title="Task Attachment Preview"
        onClose={() => setPreviewImg(null)}
      />
    </div>
  )
}
