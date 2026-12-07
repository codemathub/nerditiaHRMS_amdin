import { useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useAutoRefresh } from '../context/SyncContext'
import { getNotificationTarget } from '../utils/notificationNav'

export default function WebNotificationWatcher() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const seenIdsRef = useRef(null)
  const userKeyRef = useRef(null)

  const checkNotifications = useCallback(async () => {
    if (!user?.employee_id) return
    try {
      const res = await api.get('/notifications', { __silentSync: true })
      const items = Array.isArray(res.data) ? res.data : []

      if (userKeyRef.current !== user.employee_id) {
        userKeyRef.current = user.employee_id
        const storageKey = `nerditia_seen_notifs_${user.employee_id}`
        let stored = null
        try {
          const raw = sessionStorage.getItem(storageKey)
          if (raw) stored = new Set(JSON.parse(raw))
        } catch {}
        seenIdsRef.current = stored || new Set(items.map((n) => n.id))
        try {
          sessionStorage.setItem(storageKey, JSON.stringify([...seenIdsRef.current].slice(-200)))
        } catch {}
        return
      }

      const seen = seenIdsRef.current || new Set()
      const freshUnread = items.filter((n) => !n.is_read && !seen.has(n.id))
      if (!freshUnread.length) return

      for (const n of freshUnread) {
        seen.add(n.id)
      }
      seenIdsRef.current = seen
      try {
        sessionStorage.setItem(
          `nerditia_seen_notifs_${user.employee_id}`,
          JSON.stringify([...seen].slice(-200))
        )
      } catch {}

      for (const n of freshUnread.slice(0, 3)) {
        if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
          toast(n.title || 'New Notification', { icon: '🔔', duration: 4000 })
        }
        try {
          if (typeof window !== 'undefined' && 'Notification' in window) {
            if (Notification.permission === 'granted') {
              const browserNotif = new Notification(n.title || 'Nerditia HRMS', {
                body: n.message || '',
                tag: `nerditia-notif-${n.id}`,
              })
              browserNotif.onclick = () => {
                try {
                  window.focus()
                } catch {}
                api.post(`/notifications/${n.id}/read`).catch(() => {})
                navigate(getNotificationTarget(n, user))
                browserNotif.close()
              }
            }
          }
        } catch {
          // Ignore unsupported browser Notification errors
        }
      }
    } catch {
      // Ignore transient network errors
    }
  }, [user, navigate])

  useEffect(() => {
    if (!user?.employee_id) {
      seenIdsRef.current = null
      userKeyRef.current = null
      return
    }
    try {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {})
      }
    } catch {}
    checkNotifications()
  }, [user?.employee_id, checkNotifications])

  useAutoRefresh(['notifications'], checkNotifications, Boolean(user?.employee_id))

  return null
}
