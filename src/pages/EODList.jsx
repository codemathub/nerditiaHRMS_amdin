import React, { useEffect, useState } from 'react'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import { LoadingState, EmptyState } from '../components/common/LoadingState'
import ImagePreviewModal, { isImageFile } from '../components/common/ImagePreviewModal'

export default function EODList() {
  const [rows, setRows] = useState([])
  const [reportDate, setReportDate] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [previewModalImg, setPreviewModalImg] = useState(null)

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const q = reportDate ? `?report_date=${reportDate}` : ''
      const res = await api.get(`/eod/all${q}`)
      setRows(res.data || [])
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [reportDate])

  useAutoRefresh(['eod'], () => load(true))

  const filtered = rows.filter((r) =>
    `${r.user_name} ${r.employee_id} ${r.work_done}`.toLowerCase().includes(search.toLowerCase())
  )

  const isImageAttachment = isImageFile

  return (
    <div>
      <PageHeader
        title="All Employee EOD Reports"
        breadcrumb="EOD Reports"
        actions={
          <div className="d-flex flex-wrap gap-2">
            <input
              type="text"
              className="form-control w-auto radius-8"
              placeholder="Search employee or work..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <input
              type="date"
              className="form-control w-auto radius-8"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
            />
            {reportDate && (
              <button
                className="btn btn-sm btn-outline-secondary radius-8"
                onClick={() => setReportDate('')}
              >
                Clear Date
              </button>
            )}
          </div>
        }
      />

      {loading ? (
        <LoadingState text="Loading EOD reports..." />
      ) : (
        <div className="card radius-12">
          <div className="card-body table-responsive">
            {filtered.length === 0 ? (
              <EmptyState title="No EOD reports found" subtitle="Reports submitted by team members from mobile or web will appear here." />
            ) : (
              <table className="table bordered-table mb-0 align-middle">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Employee</th>
                    <th>Work Done &amp; Summary</th>
                    <th>Attachment / Proof</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => {
                    const hasAttachment = Boolean(r.attachment_url)
                    const isImg = hasAttachment && isImageAttachment(r.attachment_url)

                    return (
                      <tr key={r.id}>
                        <td className="text-nowrap fw-semibold">{r.report_date}</td>
                        <td className="text-nowrap">
                          <strong className="d-block text-primary-600">{r.user_name}</strong>
                          <small className="d-block text-secondary-light">
                            {r.designation ? `${r.designation} • ` : ''}ID: {r.employee_id}
                          </small>
                        </td>
                        <td style={{ whiteSpace: 'pre-wrap', minWidth: 260, maxWidth: 450 }}>
                          {r.work_done}
                        </td>
                        <td className="text-nowrap">
                          {hasAttachment ? (
                            isImg ? (
                              <div className="d-flex align-items-center gap-2">
                                <button
                                  type="button"
                                  className="btn p-0 border-0 bg-transparent"
                                  onClick={() => setPreviewModalImg(r.attachment_url)}
                                  title="Click to preview image"
                                >
                                  <img
                                    src={r.attachment_url}
                                    alt="Proof"
                                    className="w-44-px h-44-px radius-8 object-fit-cover border shadow-sm"
                                    onError={(e) => {
                                      e.target.style.display = 'none'
                                    }}
                                  />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-xs btn-outline-primary radius-6 d-inline-flex align-items-center gap-1"
                                  onClick={() => setPreviewModalImg(r.attachment_url)}
                                >
                                  <iconify-icon icon="solar:eye-outline"></iconify-icon>
                                  <span>Preview</span>
                                </button>
                              </div>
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
        imageUrl={previewModalImg}
        title="EOD Attachment Preview"
        onClose={() => setPreviewModalImg(null)}
      />
    </div>
  )
}
