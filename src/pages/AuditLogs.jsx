import React, { useCallback, useEffect, useState } from 'react'
import api from '../api/client'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import { LoadingState } from '../components/common/LoadingState'

const CATEGORIES = ['all', 'Attendance', 'Leaves', 'Office Settings', 'HR Permissions']

export default function AuditLogs() {
  const [logs, setLogs] = useState([])
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true)
      try {
        const res = await api.get('/admin/audit-logs', {
          params: { category, search: search.trim() || undefined },
        })
        setLogs(Array.isArray(res.data) ? res.data : [])
      } catch {
        // Handled globally
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [category, search]
  )

  useEffect(() => {
    load()
  }, [load])

  useAutoRefresh(['attendance', 'leaves', 'settings'], () => load(true))

  return (
    <div>
      <PageHeader
        title="Activity Log"
        subtitle="Track who updated attendance, leaves, HR permissions, or office settings."
        breadcrumb="Activity Log"
        actions={
          <div className="d-flex flex-wrap gap-2">
            <select
              className="form-select w-auto"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All Categories' : c}
                </option>
              ))}
            </select>
            <input
              type="text"
              className="form-control w-auto"
              placeholder="Search person or action..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        }
      />

      <div className="card radius-12">
        <div className="card-body p-20">
          {loading ? (
            <LoadingState text="Loading activity log..." />
          ) : logs.length === 0 ? (
            <div className="text-center py-24 text-secondary-light">No activity recorded yet.</div>
          ) : (
            <div className="table-responsive">
              <table className="table bordered-table mb-0">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Changed By</th>
                    <th>Section</th>
                    <th>What Changed</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((row) => (
                    <tr key={row.id}>
                      <td className="text-nowrap">
                        {row.created_at ? row.created_at.replace('T', ' ').slice(0, 16) : '-'}
                      </td>
                      <td>
                        <div className="fw-semibold">{row.actor_name}</div>
                        <small className="text-secondary-light">{row.actor_employee_id}</small>
                      </td>
                      <td>
                        <span className="badge bg-primary-light text-primary-600">{row.category}</span>
                      </td>
                      <td>{row.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
