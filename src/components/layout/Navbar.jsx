import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../api/client'
import { ROLE_LABELS, useAuth } from '../../context/AuthContext'
import { useAutoRefresh } from '../../context/SyncContext'
import { getNotificationTarget } from '../../utils/notificationNav'

export default function Navbar({ onToggleSidebar, onToggleMobileSidebar }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifications, setNotifications] = useState([])
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light')
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  const fetchNotifications = async () => {
    try {
      const [countRes, listRes] = await Promise.all([
        api.get('/notifications/unread-count'),
        api.get('/notifications'),
      ])
      setUnreadCount(countRes.data.unread_count || 0)
      setNotifications(listRes.data.slice(0, 5))
    } catch {
      // ignore polling error
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  useAutoRefresh(['notifications', 'leaves', 'tasks', 'missed_punch'], fetchNotifications)

  const handleDismiss = async (id, e) => {
    e.preventDefault()
    e.stopPropagation()
    await api.post(`/notifications/${id}/dismiss`)
    fetchNotifications()
  }

  const handleOpenNotification = (n) => {
    if (n.is_read === 0) {
      api.post(`/notifications/${n.id}/read`).catch(() => {})
    }
    const menuEl = document.querySelector('.navbar-header .dropdown-menu.show')
    if (menuEl) menuEl.classList.remove('show')
    navigate(getNotificationTarget(n, user))
  }

  const handleLogout = async () => {
    setShowLogoutConfirm(false)
    await logout()
    navigate('/login')
  }

  const avatarSrc = user?.profile_image
    ? user.profile_image.startsWith('http')
      ? user.profile_image
      : `/uploads/${user.profile_image.replace(/^\/?uploads\//, '')}`
    : '/assets/images/user.png'

  return (
    <div className="navbar-header">
      <div className="row align-items-center justify-content-between">
        <div className="col-auto">
          <div className="d-flex flex-wrap align-items-center gap-4">
            <button type="button" className="sidebar-toggle" onClick={onToggleSidebar}>
              <iconify-icon icon="heroicons:bars-3-solid" className="icon text-2xl non-active"></iconify-icon>
            </button>
            <button type="button" className="sidebar-mobile-toggle" onClick={onToggleMobileSidebar}>
              <iconify-icon icon="heroicons:bars-3-solid" className="icon"></iconify-icon>
            </button>
          </div>
        </div>

        <div className="col-auto">
          <div className="d-flex flex-wrap align-items-center gap-3">
            {/* Theme Toggle */}
            <button
              type="button"
              data-theme-toggle
              aria-label={theme}
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className="w-40-px h-40-px bg-neutral-200 rounded-circle d-flex justify-content-center align-items-center"
            >
              <iconify-icon
                icon={theme === 'dark' ? 'solar:sun-outline' : 'solar:moon-outline'}
                className="text-xl"
              ></iconify-icon>
            </button>

            {/* Notifications Dropdown */}
            <div className="dropdown">
              <button
                className="has-indicator w-40-px h-40-px bg-neutral-200 rounded-circle d-flex justify-content-center align-items-center position-relative"
                type="button"
                data-bs-toggle="dropdown"
              >
                <iconify-icon icon="iconoir:bell" className="text-primary-light text-xl"></iconify-icon>
                {unreadCount > 0 && (
                  <span className="position-absolute top-0 end-0 translate-middle badge rounded-pill bg-danger-600 text-xs">
                    {unreadCount}
                  </span>
                )}
              </button>
              <div className="dropdown-menu to-top dropdown-menu-lg p-0">
                <div className="m-16 py-12 px-16 radius-8 bg-primary-50 mb-16 d-flex align-items-center justify-content-between gap-2">
                  <div>
                    <h6 className="text-lg text-primary-light fw-semibold mb-0">Notifications</h6>
                  </div>
                  <span className="text-primary-600 fw-semibold text-lg w-40-px h-40-px rounded-circle bg-base d-flex justify-content-center align-items-center">
                    {unreadCount}
                  </span>
                </div>

                <div className="max-h-400-px overflow-y-auto scroll-sm pe-4">
                  {notifications.length === 0 ? (
                    <p className="text-center text-secondary-light py-16 mb-0">No unread notifications</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleOpenNotification(n)}
                        onKeyDown={(e) => e.key === 'Enter' && handleOpenNotification(n)}
                        style={{ cursor: 'pointer' }}
                        className={`px-24 py-12 d-flex align-items-start gap-3 mb-2 justify-content-between border-bottom ${
                          n.is_read === 0 ? 'bg-primary-50' : ''
                        }`}
                      >
                        <div className="flex-grow-1">
                          <h6 className="text-md fw-semibold mb-4 d-flex align-items-center gap-2">
                            <span>{n.title}</span>
                            {n.is_read === 0 && (
                              <span className="badge bg-primary-600 text-white" style={{ fontSize: 9 }}>New</span>
                            )}
                          </h6>
                          <p className="mb-0 text-sm text-secondary-light">{n.message}</p>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={(e) => handleDismiss(n.id, e)}
                          title="Dismiss"
                        >
                          ×
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="text-center py-12 px-16">
                  <Link to="/notifications" className="text-primary-600 fw-semibold text-md">
                    See All Notifications
                  </Link>
                </div>
              </div>
            </div>

            {/* Profile Dropdown */}
            <div className="dropdown">
              <button
                className="d-flex justify-content-center align-items-center rounded-circle gap-2"
                type="button"
                data-bs-toggle="dropdown"
              >
                <img
                  src={avatarSrc}
                  alt="avatar"
                  className="w-40-px h-40-px object-fit-cover rounded-circle"
                />
                <div className="d-none d-md-block text-start">
                  <span className="d-block fw-semibold text-sm text-primary-light">{user?.user_name}</span>
                  <span className="d-block text-xs text-secondary-light">
                    {ROLE_LABELS[user?.user_type] || 'Staff'}
                  </span>
                </div>
              </button>
              <div className="dropdown-menu to-top dropdown-menu-sm">
                <div className="py-12 px-16 radius-8 bg-primary-50 mb-16 d-flex align-items-center justify-content-between gap-2">
                  <div>
                    <h6 className="text-lg text-primary-light fw-semibold mb-2">{user?.user_name}</h6>
                    <span className="text-secondary-light fw-medium text-sm">{user?.employee_id}</span>
                  </div>
                </div>
                <ul className="to-top-list">
                  <li>
                    <Link
                      className="dropdown-item text-black px-0 py-8 hover-bg-transparent hover-text-primary d-flex align-items-center gap-3"
                      to="/profile"
                    >
                      <iconify-icon icon="solar:user-linear" className="icon text-xl"></iconify-icon> My Profile
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="dropdown-item text-black px-0 py-8 hover-bg-transparent hover-text-primary d-flex align-items-center gap-3"
                      to="/password-reset"
                    >
                      <iconify-icon icon="solar:lock-password-outline" className="icon text-xl"></iconify-icon> Reset Password
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setShowLogoutConfirm(true)}
                      className="dropdown-item text-black px-0 py-8 hover-bg-transparent hover-text-danger d-flex align-items-center gap-3 w-100 border-0 bg-transparent"
                    >
                      <iconify-icon icon="lucide:power" className="icon text-xl"></iconify-icon> Log Out
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showLogoutConfirm && (
        <div
          className="modal show d-block"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1060 }}
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div className="modal-dialog modal-dialog-centered modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content radius-16 border-0 shadow-lg p-20 text-center">
              <div
                className="w-48-px h-48-px rounded-circle bg-danger-focus text-danger-main d-flex align-items-center justify-content-center mx-auto mb-12"
              >
                <iconify-icon icon="lucide:power" className="text-2xl"></iconify-icon>
              </div>
              <h6 className="fw-bold mb-6" style={{ color: '#0F172A' }}>Sign Out</h6>
              <p className="text-secondary-light text-sm mb-20">
                Are you sure you want to log out of Nerditia HRMS?
              </p>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary flex-fill radius-8"
                  onClick={() => setShowLogoutConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger flex-fill radius-8"
                  onClick={handleLogout}
                >
                  Yes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
