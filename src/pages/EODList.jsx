import React, { useEffect, useState } from 'react'
import api from '../api/client'
import PageHeader from '../components/common/PageHeader'
import { LoadingState, EmptyState } from '../components/common/LoadingState'

export default function EODList() {
  const [rows, setRows] = useState([])
  const [reportDate, setReportDate] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const q = reportDate ? `?report_date=${reportDate}` : ''
      const res = await api.get(`/eod/all${q}`)
      setRows(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [reportDate])

  const filtered = rows.filter((r) =>
    `${r.user_name} ${r.employee_id} ${r.work_done}`.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <PageHeader
        title="All Employee EOD Reports"
        breadcrumb="EOD Reports"
        actions={
          <div className="d-flex flex-wrap gap-2">
            <input
              type="text"
              className="form-control w-auto"
              placeholder="Search employee or work..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <input type="date" className="form-control w-auto" value={reportDate} onChange={(e) => setReportDate(e.target.value)} />
            {reportDate && (
              <button className="btn btn-sm btn-outline-secondary" onClick={() => setReportDate('')}>Clear Date</button>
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
              <EmptyState title="No EOD reports found" />
            ) : (
              <table className="table bordered-table mb-0">
                <thead><tr><th>Date</th><th>Employee</th><th>Work Done</th></tr></thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id}>
                      <td className="text-nowrap">{r.report_date}</td>
                      <td className="text-nowrap">
                        <strong>{r.user_name}</strong>
                        <small className="d-block text-secondary-light">{r.employee_id}</small>
                      </td>
                      <td style={{ whiteSpace: 'pre-wrap' }}>{r.work_done}</td>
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
