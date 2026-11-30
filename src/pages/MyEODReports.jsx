import React, { useEffect, useState } from 'react'
import api from '../api/client'

export default function MyEODReports() {
  const [rows, setRows] = useState([])

  useEffect(() => {
    api.get('/eod/my').then((res) => setRows(res.data))
  }, [])

  return (
    <div>
      <h6 className="fw-semibold mb-24">My EOD Reports</h6>
      <div className="card">
        <div className="card-body table-responsive">
          <table className="table bordered-table mb-0">
            <thead><tr><th>Date</th><th>Work Done</th><th>Submitted At</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.report_date}</td>
                  <td style={{ whiteSpace: 'pre-wrap' }}>{r.work_done}</td>
                  <td>{r.created_at ? new Date(r.created_at).toLocaleString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
