import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'
import { ROLES, useAuth } from '../context/AuthContext'
import { useAutoRefresh } from '../context/SyncContext'
import PageHeader from '../components/common/PageHeader'
import StatusBadge from '../components/common/StatusBadge'
import { LoadingState, EmptyState } from '../components/common/LoadingState'

export default function GraphicList() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const res = await api.get('/graphics')
      setItems(res.data)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => { load() }, [])
  useAutoRefresh(['graphics'], () => load(true))

  const markUsed = async (id) => {
    await api.patch(`/graphics/${id}/mark-used`)
    toast.success('Marked as used')
    load()
  }

  const canMarkUsed = user?.user_type === ROLES.MASTER_ADMIN || user?.user_type === ROLES.SOCIAL_EXEC
  const filtered = items.filter((g) => !filter || g.status === filter)

  return (
    <div>
      <PageHeader
        title="Graphic Creatives Gallery"
        breadcrumb="Graphics"
        actions={
          <select className="form-select w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All Creatives</option>
            <option value="unused">Unused</option>
            <option value="used">Used</option>
          </select>
        }
      />

      {loading ? (
        <LoadingState text="Loading creatives..." />
      ) : filtered.length === 0 ? (
        <div className="card radius-12"><EmptyState title="No graphics found" /></div>
      ) : (
        <div className="row g-4">
          {filtered.map((g) => (
            <div className="col-sm-6 col-lg-4" key={g.id}>
              <div className="card h-100 radius-12 overflow-hidden">
                {g.images?.[0] ? (
                  <img
                    src={`/uploads/${g.images[0]}`}
                    alt={g.title}
                    className="card-img-top bg-neutral-100"
                    style={{ height: 200, objectFit: 'cover' }}
                    onError={(e) => {
                      e.target.onerror = null
                      e.target.src = '/assets/images/logo.png'
                      e.target.style.objectFit = 'contain'
                      e.target.style.padding = '24px'
                    }}
                  />
                ) : null}
                <div className="card-body d-flex flex-column justify-content-between">
                  <div>
                    <h6 className="mb-4">{g.title}</h6>
                    <p className="text-sm text-secondary-light mb-12">{g.remark || 'No remarks'}</p>
                  </div>
                  <div className="d-flex justify-content-between align-items-center pt-12 border-top">
                    <StatusBadge status={g.status} />
                    <div className="d-flex gap-2">
                      <a href={`${import.meta.env.VITE_API_URL || '/api'}/graphics/${g.id}/download`} className="btn btn-xs btn-outline-primary">Download</a>
                      {canMarkUsed && g.status !== 'used' && (
                        <button className="btn btn-xs btn-success-600" onClick={() => markUsed(g.id)}>Mark Used</button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
