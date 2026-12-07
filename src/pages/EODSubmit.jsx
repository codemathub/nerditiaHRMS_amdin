import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import PageHeader from '../components/common/PageHeader'
import { getLocalDateString } from '../utils/date'

export default function EODSubmit() {
  const navigate = useNavigate()
  const [reportDate, setReportDate] = useState(() => getLocalDateString())
  const [workedHours, setWorkedHours] = useState('')
  const [workDone, setWorkDone] = useState('')
  const [challenges, setChallenges] = useState('')
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    api.get('/attendance/today').then((res) => {
      const att = res.data?.attendance
      if (att?.worked_hours > 0) {
        setWorkedHours(String(att.worked_hours))
      } else if (att?.in_time && !att?.out_time) {
        const hrs = Math.max(0, (Date.now() - new Date(att.in_time).getTime()) / 3600000 - (att.break_total_seconds || 0) / 3600)
        setWorkedHours(hrs.toFixed(2))
      } else if (res.data?.settings?.total_productive_hours) {
        setWorkedHours(String(res.data.settings.total_productive_hours))
      }
    }).catch(() => {})
  }, [])

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0]
    if (selected) {
      setFile(selected)
      if (selected.type.startsWith('image/')) {
        setPreviewUrl(URL.createObjectURL(selected))
      } else {
        setPreviewUrl('')
      }
    }
  }

  const handleRemoveFile = () => {
    setFile(null)
    setPreviewUrl('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!workDone.trim()) {
      toast.error('Please describe your work done today.')
      return
    }

    setSubmitting(true)
    try {
      let attachment_url = null

      // Upload attachment if user selected one
      if (file) {
        const fd = new FormData()
        fd.append('file', file)
        const uploadRes = await api.post('/eod/upload-attachment', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        attachment_url = uploadRes.data?.url || null
      }

      await api.post('/eod', {
        report_date: reportDate,
        work_done: workDone.trim(),
        task_details: workDone.trim(),
        challenges: challenges.trim() || null,
        worked_hours: parseFloat(workedHours) || 8.0,
        attachment_url,
      })

      toast.success('EOD report submitted successfully!')
      navigate('/eod/my')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit EOD report')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Submit End-of-Day (EOD) Report"
        breadcrumb="Submit EOD"
      />

      <div className="card radius-12">
        <div className="card-header py-16 px-24 border-bottom">
          <div className="d-flex align-items-center gap-2">
            <iconify-icon icon="solar:document-text-bold-duotone" className="text-primary-600 text-xl"></iconify-icon>
            <h6 className="mb-0 fw-semibold">Daily Operations &amp; Task Summary</h6>
          </div>
        </div>

        <div className="card-body p-24">
          <form onSubmit={handleSubmit} className="d-flex flex-column gap-20">
            <div className="row gy-3">
              <div className="col-md-3">
                <label className="form-label fw-semibold text-secondary-light">Report Date</label>
                <input
                  type="date"
                  className="form-control radius-8"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                  required
                />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold text-secondary-light">Worked Hours</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="24"
                  className="form-control radius-8"
                  value={workedHours}
                  onChange={(e) => setWorkedHours(e.target.value)}
                  placeholder="8.0"
                />
              </div>
            </div>

            <div>
              <label className="form-label fw-semibold text-secondary-light">
                Work Done Today <span className="text-danger-600">*</span>
              </label>
              <textarea
                className="form-control radius-8"
                rows="5"
                value={workDone}
                onChange={(e) => setWorkDone(e.target.value)}
                required
                placeholder="Describe what you accomplished today (tasks completed, pull requests, designs, meetings)..."
              />
            </div>

            <div>
              <label className="form-label fw-semibold text-secondary-light">
                Blockers / Challenges (Optional)
              </label>
              <textarea
                className="form-control radius-8"
                rows="3"
                value={challenges}
                onChange={(e) => setChallenges(e.target.value)}
                placeholder="Any dependencies, blockers or challenges faced today..."
              />
            </div>

            {/* Proof / Document Attachment */}
            <div>
              <label className="form-label fw-semibold text-secondary-light">
                Proof Document / Screenshot (Optional)
              </label>
              <div className="border border-dashed radius-12 p-20 text-center bg-neutral-50 position-relative">
                <input
                  type="file"
                  id="eod-file"
                  className="d-none"
                  accept="image/*,.pdf,.doc,.docx,.txt"
                  onChange={handleFileChange}
                />
                {!file ? (
                  <label htmlFor="eod-file" className="cursor-pointer mb-0">
                    <iconify-icon icon="solar:cloud-upload-bold-duotone" className="text-4xl text-primary-600 mb-8 d-block mx-auto"></iconify-icon>
                    <span className="fw-semibold text-primary-600">Click to upload image or document</span>
                    <span className="text-xs text-secondary-light d-block mt-4">Supports PNG, JPG, WEBP, PDF, DOCX (Max 25MB)</span>
                  </label>
                ) : (
                  <div className="d-flex align-items-center justify-content-between p-12 bg-white radius-8 border">
                    <div className="d-flex align-items-center gap-3">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt="Preview"
                          className="w-48-px h-48-px radius-8 object-fit-cover border"
                        />
                      ) : (
                        <div className="w-48-px h-48-px radius-8 bg-primary-50 text-primary-600 d-flex align-items-center justify-content-center">
                          <iconify-icon icon="solar:document-bold" className="text-2xl"></iconify-icon>
                        </div>
                      )}
                      <div className="text-start">
                        <span className="fw-semibold text-sm d-block text-truncate" style={{ maxWidth: 280 }}>
                          {file.name}
                        </span>
                        <span className="text-xs text-secondary-light">
                          {(file.size / 1024).toFixed(1)} KB
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger radius-8"
                      onClick={handleRemoveFile}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="d-flex gap-3 mt-8">
              <button
                type="submit"
                className="btn btn-primary-600 px-24 py-11 radius-8 d-inline-flex align-items-center gap-2"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status"></span>
                    <span>Submitting EOD...</span>
                  </>
                ) : (
                  <>
                    <iconify-icon icon="solar:check-circle-bold" className="text-lg"></iconify-icon>
                    <span>Submit EOD Report</span>
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary px-20 py-11 radius-8"
                onClick={() => navigate('/eod/my')}
                disabled={submitting}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
