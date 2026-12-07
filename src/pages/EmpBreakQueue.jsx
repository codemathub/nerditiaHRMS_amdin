import React, { useEffect, useState } from 'react'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import { getLocalDateString } from '../utils/date'

const fmtDur = (sec, fallbackMin = 0) => {
  const totalSec = sec > 0 ? sec : (fallbackMin || 0) * 60
  if (totalSec <= 0) return '0m'
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  if (m === 0) return `${s}s`
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}

export default function EmpBreakQueue() {
  const [rows, setRows] = useState([])
  const [date, setDate] = useState(() => getLocalDateString())

  const load = () => {
    api.get(`/attendance/break-queue?scope=my&date=${date}`).then((res) => setRows(res.data || []))
  }

  useEffect(() => {
    load()
  }, [date])

  useAutoRefresh(['attendance', 'leaves'], load)

  const todayStr = getLocalDateString()

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-24">
        <h6 className="fw-semibold mb-0">My Break Log</h6>
        <div className="d-flex align-items-center gap-2">
          <input
            type="date"
            className="form-control w-auto"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          {date !== todayStr && (
            <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setDate(todayStr)}>
              Today
            </button>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-body table-responsive">
          <table className="table bordered-table mb-0">
            <thead>
              <tr>
                <th>Date</th>
                <th>Lunch</th>
                <th>Power 1</th>
                <th>Power 2</th>
                <th>Total Break (Real)</th>
                <th>Today&apos;s Shifted Bonus</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-secondary-light py-24">
                    No break or attendance activity recorded on {date}.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.att_date}</td>
                    <td>{fmtDur(r.lunch_seconds, r.lunch_minutes)}</td>
                    <td>{fmtDur(r.power1_seconds, r.power1_minutes)}</td>
                    <td>{fmtDur(r.power2_seconds, r.power2_minutes)}</td>
                    <td className="fw-semibold">{fmtDur(r.break_total_seconds)}</td>
                    <td>
                      {(r.break_carryover_seconds || 0) > 0 ? (
                        <span className="badge bg-info-focus text-info-main">
                          +{fmtDur(r.break_carryover_seconds)} shifted today
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
