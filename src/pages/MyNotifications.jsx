import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useAutoRefresh } from '../context/SyncContext'
import { getNotificationTarget } from '../utils/notificationNav'

export default function MyNotifications() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState([])

  const load = async () => {
    const res = await api.get('/notifications')
    setItems(res.data || [])
  }

  useEffect(() => {
    load()
  }, [])
  useAutoRefresh(['notifications', 'leaves', 'tasks', 'missed_punch'], load)

  const dismiss = async (id, e) => {
    if (e) e.stopPropagation()
    await api.post(`/notifications/${id}/dismiss`)
    toast.success('Dismissed')
    load()
  }

  const handleOpen = (n) => {
    if (n.is_read === 0) {
      api.post(`/notifications/${n.id}/read`).catch(() => {})
    }
    navigate(getNotificationTarget(n, user))
  }

  return (
    <div>
      <h6 className="fw-semibold mb-24">My Notifications</h6>
      <div className="card">
        <div className="card-body">
          {items.length === 0 ? (
            <p className="text-secondary-light mb-0">No active notifications.</p>
          ) : (
            <div className="d-flex flex-column gap-3">
              {items.map((n) => (
                <div
                  key={n.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpen(n)}
                  onKeyDown={(e) => e.key === 'Enter' && handleOpen(n)}
                  style={{ cursor: 'pointer' }}
                  className={`p-16 border radius-8 d-flex justify-content-between align-items-start gap-2 ${
                    n.is_read === 0 ? 'bg-primary-50 border-primary-200' : ''
                  }`}
                >
                  <div>
                    <h6 className="mb-4 d-flex align-items-center gap-2">
                      <span>{n.title}</span>
                      {n.is_read === 0 && (
                        <span className="badge bg-primary-600 text-white" style={{ fontSize: 10 }}>
                          Unread
                        </span>
                      )}
                    </h6>
                    <p className="mb-4 text-secondary-light">{n.message}</p>
                    <small className="text-muted d-block">{new Date(n.created_at).toLocaleString()}</small>
                    <span className="btn btn-xs btn-outline-primary mt-2 d-inline-block">
                      Open Page →
                    </span>
                  </div>
                  <button className="btn btn-sm btn-outline-secondary" onClick={(e) => dismiss(n.id, e)}>
                    Dismiss
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
