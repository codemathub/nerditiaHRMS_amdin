import React, { useEffect, useState } from 'react'
import api from '../api/client'
import PageHeader from '../components/common/PageHeader'
import LocationBadge from '../components/common/LocationBadge'
import { LoadingState, EmptyState } from '../components/common/LoadingState'

export default function BreakQueue() {
  const [rows, setRows] = useState([])
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/attendance/break-queue?scope=all&date=${date}`)
      setRows(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [date])

  const filtered = rows.filter((r) =>
    `${r.user_name} ${r.employee_id}`.toLowerCase().includes(search.toLowerCase())
  )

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
                      <td className="text-nowrap">{r.in_time ? new Date(r.in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</td>
                      <td>{r.in_time ? <LocationBadge location={r.in_location} /> : '-'}</td>
                      <td className="text-nowrap">{r.out_time ? new Date(r.out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</td>
                      <td>{r.out_time ? <LocationBadge location={r.out_location} /> : '-'}</td>
                      <td>{r.lunch_minutes}m</td>
                      <td>{r.power1_minutes}m</td>
                      <td>{r.power2_minutes}m</td>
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
