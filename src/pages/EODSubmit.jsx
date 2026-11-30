import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'

export default function EODSubmit() {
  const navigate = useNavigate()
  const [workDone, setWorkDone] = useState('')
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().slice(0, 10))

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.post('/eod', { work_done: workDone, report_date: reportDate })
      toast.success('EOD report saved!')
      navigate('/eod/my')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save EOD')
    }
  }

  return (
    <div className="card">
      <div className="card-header"><h6 className="mb-0">Submit End-of-Day (EOD) Report</h6></div>
      <div className="card-body">
        <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
          <div className="col-md-3">
            <label className="form-label">Report Date</label>
            <input type="date" className="form-control" value={reportDate} onChange={(e) => setReportDate(e.target.value)} required />
          </div>
          <div>
            <label className="form-label">Work Done Today</label>
            <textarea className="form-control" rows="6" value={workDone} onChange={(e) => setWorkDone(e.target.value)} required placeholder="Describe what you accomplished today..." />
          </div>
          <div><button type="submit" className="btn btn-primary-600">Submit EOD Report</button></div>
        </form>
      </div>
    </div>
  )
}
