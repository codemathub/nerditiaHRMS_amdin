import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import { LoadingState, EmptyState } from '../components/common/LoadingState'
import ImagePreviewModal, { isImageFile } from '../components/common/ImagePreviewModal'
import { getLocalDateString } from '../utils/date'

export default function MyEODReports() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [previewImg, setPreviewImg] = useState(null)
  const [editingEod, setEditingEod] = useState(null)
  const [editWorkDone, setEditWorkDone] = useState('')
  const [editFile, setEditFile] = useState(null)
  const [savingEdit, setSavingEdit] = useState(false)

  const load = (silent = false) => {
    if (!silent) setLoading(true)
    api.get('/eod/my')
      .then((res) => setRows(res.data || []))
      .finally(() => {
        if (!silent) setLoading(false)
      })
  }

  useEffect(() => {
    load()
  }, [])

  useAutoRefresh(['eod'], () => load(true))

  const isImageAttachment = isImageFile

  const openEditEod = (r) => {
    setEditingEod(r)
    setEditWorkDone(r.work_done || '')
    setEditFile(null)
  }

  const handleSaveEod = async (e) => {
    e.preventDefault()
    if (!editingEod || !editWorkDone.trim()) {
      toast.error('Please enter your work summary')
      return
    }
    setSavingEdit(true)
    try {
      let attachment_url = editingEod.attachment_url ?? null
      if (editFile) {
        const fd = new FormData()
        fd.append('file', editFile)
        const upRes = await api.post('/eod/upload-attachment', fd)
        attachment_url = upRes.data?.url || attachment_url
      }
      await api.put(`/eod/${editingEod.id}`, {
        work_done: editWorkDone.trim(),
        attachment_url,
      })
      toast.success('EOD report updated!')
      setEditingEod(null)
      setEditFile(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update EOD report')
    } finally {
      setSavingEdit(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="My EOD Reports"
        breadcrumb="My EOD"
      />

      {loading ? (
        <LoadingState text="Loading your EOD reports..." />
      ) : (
        <div className="card radius-12">
          <div className="card-body table-responsive">
            {rows.length === 0 ? (
              <EmptyState title="No EOD reports submitted yet" subtitle="Submit your daily EOD report from the Submit EOD page." />
            ) : (
              <table className="table bordered-table mb-0 align-middle">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Work Done &amp; Summary</th>
                    <th>Attachment / Proof</th>
                    <th>Submitted At</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const hasAttachment = Boolean(r.attachment_url)
                    const isImg = hasAttachment && isImageAttachment(r.attachment_url)

                    return (
                      <tr key={r.id}>
                        <td className="text-nowrap fw-semibold">{r.report_date}</td>
                        <td style={{ whiteSpace: 'pre-wrap', minWidth: 260, maxWidth: 500 }}>
                          {r.work_done}
                        </td>
                        <td className="text-nowrap">
                          {hasAttachment ? (
                            isImg ? (
                              <button
                                type="button"
                                onClick={() => setPreviewImg(r.attachment_url)}
                                className="btn btn-xs btn-outline-primary d-inline-flex align-items-center gap-2 radius-6"
                              >
                                <img
                                  src={r.attachment_url}
                                  alt="Attachment"
                                  className="w-32-px h-32-px radius-6 object-fit-cover border shadow-sm"
                                  onError={(e) => { e.target.style.display = 'none' }}
                                />
                                <span>Preview Image</span>
                              </button>
                            ) : (
                              <a
                                href={r.attachment_url}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-xs btn-outline-info radius-6 d-inline-flex align-items-center gap-1"
                              >
                                <iconify-icon icon="solar:document-bold"></iconify-icon>
                                <span>View Document</span>
                              </a>
                            )
                          ) : (
                            <span className="text-secondary-light text-sm">—</span>
                          )}
                        </td>
                        <td className="text-nowrap text-secondary-light">
                          {r.created_at ? new Date(r.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
                        </td>
                        <td className="text-nowrap">
                          {r.report_date === getLocalDateString() ? (
                            <button
                              type="button"
                              className="btn btn-xs btn-outline-primary radius-6"
                              onClick={() => openEditEod(r)}
                            >
                              Edit
                            </button>
                          ) : (
                            <span className="text-secondary-light text-xs">—</span>
                          )}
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

      <ImagePreviewModal
        imageUrl={previewImg}
        title="EOD Attachment Preview"
        onClose={() => setPreviewImg(null)}
      />

      {editingEod && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(15,23,42,0.55)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content radius-12">
              <div className="modal-header">
                <h6 className="modal-title fw-bold">Edit EOD Report — {editingEod.report_date}</h6>
                <button type="button" className="btn-close" onClick={() => setEditingEod(null)}></button>
              </div>
              <form onSubmit={handleSaveEod}>
                <div className="modal-body">
                  <div className="mb-12">
                    <label className="form-label fw-semibold">Work Done &amp; Summary *</label>
                    <textarea
                      className="form-control"
                      rows="5"
                      value={editWorkDone}
                      onChange={(e) => setEditWorkDone(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label fw-semibold">Upload New Attachment (Optional)</label>
                    <input
                      type="file"
                      className="form-control"
                      onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                    />
                    {editingEod.attachment_url && !editFile && (
                      <small className="text-secondary-light d-block mt-1">
                        Existing attachment will be kept unless you choose a new file.
                      </small>
                    )}
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setEditingEod(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-sm btn-primary-600" disabled={savingEdit}>
                    {savingEdit ? 'Saving...' : 'Save Changes'}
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
