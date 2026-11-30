import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../api/client'

export default function MyNotifications() {
  const [items, setItems] = useState([])

  const load = async () => {
    const res = await api.get('/notifications')
    setItems(res.data)
  }

  useEffect(() => { load() }, [])

  const dismiss = async (id) => {
    await api.post(`/notifications/${id}/dismiss`)
    toast.success('Dismissed')
    load()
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
                <div key={n.id} className="p-16 border radius-8 d-flex justify-content-between align-items-start">
                  <div>
                    <h6 className="mb-4">{n.title}</h6>
                    <p className="mb-4 text-secondary-light">{n.message}</p>
                    <small className="text-muted">{new Date(n.created_at).toLocaleString()}</small>
                  </div>
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => dismiss(n.id)}>Dismiss</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
