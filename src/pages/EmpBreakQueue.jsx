import React, { useEffect, useState } from 'react'
import api from '../api/client'

export default function EmpBreakQueue() {
  const [rows, setRows] = useState([])

  useEffect(() => {
    api.get('/attendance/break-queue?scope=my').then((res) => setRows(res.data))
  }, [])

  return (
    <div>
      <h6 className="fw-semibold mb-24">My Today&apos;s Break Log</h6>
      <div className="card">
        <div className="card-body table-responsive">
          <table className="table bordered-table mb-0">
            <thead>
              <tr><th>Date</th><th>Lunch</th><th>Power 1</th><th>Power 2</th><th>Total Break</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.att_date}</td>
                  <td>{r.lunch_minutes}m</td>
                  <td>{r.power1_minutes}m</td>
                  <td>{r.power2_minutes}m</td>
                  <td>{Math.round(r.break_total_seconds / 60)} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
