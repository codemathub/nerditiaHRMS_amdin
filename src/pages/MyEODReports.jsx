import React, { useEffect, useState } from 'react'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import { LoadingState, EmptyState } from '../components/common/LoadingState'
import ImagePreviewModal, { isImageFile } from '../components/common/ImagePreviewModal'

export default function MyEODReports() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [previewImg, setPreviewImg] = useState(null)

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
    </div>
  )
}
