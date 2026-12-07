import React, { useEffect, useState } from 'react'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import LocationBadge from '../components/common/LocationBadge'
import { LoadingState, EmptyState } from '../components/common/LoadingState'
import { getLocalDateString } from '../utils/date'

export default function BreakQueue() {
  const [rows, setRows] = useState([])
  const [date, setDate] = useState(() => getLocalDateString())
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const res = await api.get(`/attendance/break-queue?scope=all&date=${date}`)
      setRows(res.data)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => { load() }, [date])
  useAutoRefresh(['attendance', 'leaves'], () => load(true))

  const filtered = rows.filter((r) =>
    `${r.user_name} ${r.employee_id}`.toLowerCase().includes(search.toLowerCase())
  )

  const fmtDur = (sec, fallbackMin = 0) => {
    const totalSec = sec > 0 ? sec : (fallbackMin || 0) * 60
    if (totalSec <= 0) return '0m'
    const m = Math.floor(totalSec / 60)
    const s = totalSec % 60
    if (m === 0) return `${s}s`
    return s > 0 ? `${m}m ${s}s` : `${m}m`
  }

  return (
    <div>
      <PageHeader
        title="Live Attendance & Break Queue"
        breadcrumb="Break Queue"
        actions={
          <div className="d-flex flex-wrap gap-2">
            <input
              type="text"
              className="form-control w-auto"
              placeholder="Search employee..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <input type="date" className="form-control w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        }
      />

      {loading ? (
        <LoadingState text="Loading queue..." />
      ) : (
        <div className="card radius-12">
          <div className="card-body table-responsive">
            {filtered.length === 0 ? (
              <EmptyState title="No attendance entries for this date" />
            ) : (
              <table className="table bordered-table mb-0">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>IN</th>
                    <th>IN Location</th>
                    <th>OUT</th>
                    <th>OUT Location</th>
                    <th>Lunch</th>
                    <th>Power 1</th>
                    <th>Power 2</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.user_name}</strong>
                        <br />
                        <small className="text-secondary-light">{r.employee_id}</small>
                      </td>
                      <td className="text-nowrap">{r.in_time ? new Date(r.in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '-'}</td>
                      <td>{r.in_time ? <LocationBadge location={r.in_location} /> : '-'}</td>
                      <td className="text-nowrap">{r.out_time ? new Date(r.out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '-'}</td>
                      <td>{r.out_time ? <LocationBadge location={r.out_location} /> : '-'}</td>
                      <td>{fmtDur(r.lunch_seconds, r.lunch_minutes)}</td>
                      <td>{fmtDur(r.power1_seconds, r.power1_minutes)}</td>
                      <td>{fmtDur(r.power2_seconds, r.power2_minutes)}</td>
                      <td>
                        {r.on_break_now ? (
                          <span className="badge bg-warning-focus text-warning-main">
                            On Break ({Math.ceil(r.break_remaining_seconds / 60)}m left)
                          </span>
                        ) : r.out_time ? (
                          <span className="badge bg-neutral-200 text-secondary-light">Punched Out</span>
                        ) : (
                          <span className="badge bg-success-focus text-success-main">Working</span>
                        )}
                      </td>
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
