import React, { useState } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { useAuth, ROLES, ROLE_LABELS } from '../../context/AuthContext'
import './sidebar.css'

export default function Sidebar({ isOpen, onClose, isCollapsed }) {
  const { user, logout } = useAuth()
  const location = useLocation()

  // Track dropdown open states; auto-open if current path matches children
  const [openMenus, setOpenMenus] = useState({
    attendance: true,
    users: false,
    tasks: false,
    eod: false,
    pettyCash: false,
    graphics: false,
  })

  if (!user) return null
  const role = user.user_type

  const toggleMenu = (key) => {
    setOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const isMasterAdmin = role === ROLES.MASTER_ADMIN
  const isManager = role === ROLES.MANAGER
  const isHR = role === ROLES.HR
  const isEmployee = role !== ROLES.MASTER_ADMIN

  // Generate initials for avatar
  const getInitials = (name) => {
    if (!name) return 'U'
    const parts = name.trim().split(/\s+/)
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  const displayName = user.user_name || user.login_user_name || 'User'
  const roleTitle = ROLE_LABELS[role] || user.designation || 'Staff'

  return (
    <aside
      className={`sidebar modern-sidebar ${isOpen ? 'sidebar-open' : ''} ${
        isCollapsed ? 'collapsed active' : ''
      }`}
    >
      {/* Brand Header */}
      <div className="sidebar-header">
        <Link to="/" className="brand-link">
          <img
            src="/uploads/logos/logo.png"
            alt="Nerditia"
            className="brand-logo-img light-logo"
            style={{ filter: 'invert(1)', maxHeight: 32 }}
            onError={(e) => {
              e.target.onerror = null
              e.target.src = '/assets/images/1logo.png'
            }}
          />
          <img
            src="/uploads/logos/logo.png"
            alt="Nerditia"
            className="brand-logo-img dark-logo"
            style={{ filter: 'none', maxHeight: 32 }}
            onError={(e) => {
              e.target.onerror = null
              e.target.src = '/assets/images/logo-light.png'
            }}
          />
          <span className="brand-badge">HRMS</span>
        </Link>

        {/* Mobile Close Button */}
        <button
          type="button"
          className="mobile-close-btn"
          onClick={onClose}
          aria-label="Close Sidebar"
        >
          <iconify-icon icon="radix-icons:cross-2" style={{ fontSize: 16 }}></iconify-icon>
        </button>
      </div>

      {/* Workspace Status Strip */}
      <div className="workspace-strip">
        <div className="workspace-title">
          <span className="workspace-live-dot" />
          <span>Nerditia HQ</span>
        </div>
        <span className="workspace-role-pill">{isMasterAdmin ? 'Admin' : isHR ? 'HR' : 'Member'}</span>
      </div>

      {/* Scrollable Navigation Menu */}
      <div
        className="sidebar-menu-area"
        onClick={(e) => {
          if (e.target.closest('a') && !e.target.closest('a[href^="#"]')) {
            onClose && onClose()
          }
        }}
      >
        <ul className="sidebar-menu" id="sidebar-menu">
          {/* Main Group */}
          <li className="sidebar-menu-group-title">
            <span>Main</span>
          </li>

          <li>
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'active-page' : '')}>
              <div className="nav-icon-box">
                <iconify-icon icon="solar:home-smile-angle-outline"></iconify-icon>
              </div>
              <span className="nav-item-label">Dashboard</span>
            </NavLink>
          </li>

          {/* Operations Group */}
          <li className="sidebar-menu-group-title">
            <span>Operations</span>
          </li>

          {/* Attendance & Leaves Dropdown */}
          <li className={`dropdown ${openMenus.attendance ? 'open' : ''}`}>
            <button
              type="button"
              className="dropdown-toggle-btn"
              onClick={() => toggleMenu('attendance')}
            >
              <div className="nav-icon-box">
                <iconify-icon icon="solar:calendar-mark-outline"></iconify-icon>
              </div>
              <span className="nav-item-label">Attendance &amp; Leaves</span>
              <iconify-icon
                icon="heroicons:chevron-right-20-solid"
                className="dropdown-chevron"
              ></iconify-icon>
            </button>

            <ul
              className="sidebar-submenu"
              style={{ display: openMenus.attendance ? 'block' : 'none' }}
            >
              {isEmployee && (
                <li>
                  <NavLink to="/attendance-report">
                    <span className="sub-dot dot-primary"></span>
                    <span>My Attendance Report</span>
                  </NavLink>
                </li>
              )}
              {isMasterAdmin && (
                <>
                  <li>
                    <NavLink to="/admin/attendance">
                      <span className="sub-dot dot-warning"></span>
                      <span>Manage Attendance</span>
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/admin/report">
                      <span className="sub-dot dot-success"></span>
                      <span>Salary Report</span>
                    </NavLink>
                  </li>
                </>
              )}
              {(isMasterAdmin || isHR) && (
                <>
                  <li>
                    <NavLink to="/leave-requests">
                      <span className="sub-dot dot-info"></span>
                      <span>Leave Requests</span>
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/holidays">
                      <span className="sub-dot dot-danger"></span>
                      <span>Holiday &amp; Paid Leave</span>
                    </NavLink>
                  </li>
                </>
              )}
              {(isMasterAdmin || isManager || isHR) && (
                <li>
                  <NavLink to="/break-queue">
                    <span className="sub-dot dot-purple"></span>
                    <span>Break Queue (Live)</span>
                  </NavLink>
                </li>
              )}
              {isEmployee && (
                <li>
                  <NavLink to="/my-break-queue">
                    <span className="sub-dot dot-primary"></span>
                    <span>My Break Log</span>
                  </NavLink>
                </li>
              )}
            </ul>
          </li>

          {/* Users & Teams (Admin/Manager/HR) */}
          {(isMasterAdmin || isManager || isHR) && (
            <li className={`dropdown ${openMenus.users ? 'open' : ''}`}>
              <button
                type="button"
                className="dropdown-toggle-btn"
                onClick={() => toggleMenu('users')}
              >
                <div className="nav-icon-box">
                  <iconify-icon icon="flowbite:users-group-outline"></iconify-icon>
                </div>
                <span className="nav-item-label">Users &amp; Teams</span>
                <iconify-icon
                  icon="heroicons:chevron-right-20-solid"
                  className="dropdown-chevron"
                ></iconify-icon>
              </button>

              <ul
                className="sidebar-submenu"
                style={{ display: openMenus.users ? 'block' : 'none' }}
              >
                <li>
                  <NavLink to="/users">
                    <span className="sub-dot dot-primary"></span>
                    <span>Users List</span>
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/users/add">
                    <span className="sub-dot dot-info"></span>
                    <span>Add User</span>
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/departments">
                    <span className="sub-dot dot-success"></span>
                    <span>Departments &amp; Titles</span>
                  </NavLink>
                </li>
              </ul>
            </li>
          )}

          {/* Office Settings (Master Admin) */}
          {isMasterAdmin && (
            <li>
              <NavLink
                to="/admin/settings"
                className={({ isActive }) => (isActive ? 'active-page' : '')}
              >
                <div className="nav-icon-box">
                  <iconify-icon icon="solar:settings-outline"></iconify-icon>
                </div>
                <span className="nav-item-label">Office Settings</span>
              </NavLink>
            </li>
          )}

          {/* Tasks */}
          <li className={`dropdown ${openMenus.tasks ? 'open' : ''}`}>
            <button
              type="button"
              className="dropdown-toggle-btn"
              onClick={() => toggleMenu('tasks')}
            >
              <div className="nav-icon-box">
                <iconify-icon icon="solar:checklist-minimalistic-outline"></iconify-icon>
              </div>
              <span className="nav-item-label">Tasks</span>
              <iconify-icon
                icon="heroicons:chevron-right-20-solid"
                className="dropdown-chevron"
              ></iconify-icon>
            </button>

            <ul
              className="sidebar-submenu"
              style={{ display: openMenus.tasks ? 'block' : 'none' }}
            >
              {(isMasterAdmin || isManager) && (
                <>
                  <li>
                    <NavLink to="/tasks">
                      <span className="sub-dot dot-primary"></span>
                      <span>All Tasks</span>
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/tasks/add">
                      <span className="sub-dot dot-success"></span>
                      <span>Add Task</span>
                    </NavLink>
                  </li>
                </>
              )}
              {isEmployee && (
                <li>
                  <NavLink to="/my-tasks">
                    <span className="sub-dot dot-warning"></span>
                    <span>My Tasks</span>
                  </NavLink>
                </li>
              )}
            </ul>
          </li>

          {/* EOD Reports */}
          <li className={`dropdown ${openMenus.eod ? 'open' : ''}`}>
            <button
              type="button"
              className="dropdown-toggle-btn"
              onClick={() => toggleMenu('eod')}
            >
              <div className="nav-icon-box">
                <iconify-icon icon="solar:document-text-outline"></iconify-icon>
              </div>
              <span className="nav-item-label">EOD Reports</span>
              <iconify-icon
                icon="heroicons:chevron-right-20-solid"
                className="dropdown-chevron"
              ></iconify-icon>
            </button>

            <ul
              className="sidebar-submenu"
              style={{ display: openMenus.eod ? 'block' : 'none' }}
            >
              {isEmployee && (
                <>
                  <li>
                    <NavLink to="/eod/submit">
                      <span className="sub-dot dot-primary"></span>
                      <span>Submit EOD</span>
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/eod/my">
                      <span className="sub-dot dot-info"></span>
                      <span>My EOD Reports</span>
                    </NavLink>
                  </li>
                </>
              )}
              {(isMasterAdmin || isHR || isManager) && (
                <li>
                  <NavLink to="/eod/list">
                    <span className="sub-dot dot-success"></span>
                    <span>All EOD Reports</span>
                  </NavLink>
                </li>
              )}
            </ul>
          </li>

          {/* Petty Cash */}
          <li className={`dropdown ${openMenus.pettyCash ? 'open' : ''}`}>
            <button
              type="button"
              className="dropdown-toggle-btn"
              onClick={() => toggleMenu('pettyCash')}
            >
              <div className="nav-icon-box">
                <iconify-icon icon="solar:wallet-money-outline"></iconify-icon>
              </div>
              <span className="nav-item-label">Petty Cash</span>
              <iconify-icon
                icon="heroicons:chevron-right-20-solid"
                className="dropdown-chevron"
              ></iconify-icon>
            </button>

            <ul
              className="sidebar-submenu"
              style={{ display: openMenus.pettyCash ? 'block' : 'none' }}
            >
              {(isMasterAdmin || isHR) && (
                <>
                  <li>
                    <NavLink to="/petty-cash/add">
                      <span className="sub-dot dot-primary"></span>
                      <span>Add Cash / Expense</span>
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/petty-cash">
                      <span className="sub-dot dot-warning"></span>
                      <span>Petty Cash List</span>
                    </NavLink>
                  </li>
                </>
              )}
              {isEmployee && (
                <li>
                  <NavLink to="/petty-cash/my">
                    <span className="sub-dot dot-info"></span>
                    <span>My Petty Cash</span>
                  </NavLink>
                </li>
              )}
              {isMasterAdmin && (
                <li>
                  <NavLink to="/owner-expenses">
                    <span className="sub-dot dot-danger"></span>
                    <span>Owner Expenses</span>
                  </NavLink>
                </li>
              )}
            </ul>
          </li>

          {/* Graphic Assets */}
          {(isMasterAdmin || role === ROLES.GRAPHIC_EXEC || role === ROLES.SOCIAL_EXEC) && (
            <li className={`dropdown ${openMenus.graphics ? 'open' : ''}`}>
              <button
                type="button"
                className="dropdown-toggle-btn"
                onClick={() => toggleMenu('graphics')}
              >
                <div className="nav-icon-box">
                  <iconify-icon icon="solar:gallery-wide-outline"></iconify-icon>
                </div>
                <span className="nav-item-label">Graphics</span>
                <iconify-icon
                  icon="heroicons:chevron-right-20-solid"
                  className="dropdown-chevron"
                ></iconify-icon>
              </button>

              <ul
                className="sidebar-submenu"
                style={{ display: openMenus.graphics ? 'block' : 'none' }}
              >
                {(isMasterAdmin || role === ROLES.GRAPHIC_EXEC) && (
                  <li>
                    <NavLink to="/graphics/upload">
                      <span className="sub-dot dot-primary"></span>
                      <span>Upload Graphic</span>
                    </NavLink>
                  </li>
                )}
                <li>
                  <NavLink to="/graphics">
                    <span className="sub-dot dot-success"></span>
                    <span>Graphic Gallery</span>
                  </NavLink>
                </li>
              </ul>
            </li>
          )}

          {/* Account Group */}
          <li className="sidebar-menu-group-title">
            <span>Account</span>
          </li>

          <li>
            <NavLink to="/notifications" className={({ isActive }) => (isActive ? 'active-page' : '')}>
              <div className="nav-icon-box">
                <iconify-icon icon="solar:bell-outline"></iconify-icon>
              </div>
              <span className="nav-item-label">Notifications</span>
            </NavLink>
          </li>

          <li>
            <NavLink to="/profile" className={({ isActive }) => (isActive ? 'active-page' : '')}>
              <div className="nav-icon-box">
                <iconify-icon icon="solar:user-circle-outline"></iconify-icon>
              </div>
              <span className="nav-item-label">My Profile</span>
            </NavLink>
          </li>

          <li>
            <NavLink to="/password-reset" className={({ isActive }) => (isActive ? 'active-page' : '')}>
              <div className="nav-icon-box">
                <iconify-icon icon="solar:lock-password-outline"></iconify-icon>
              </div>
              <span className="nav-item-label">Password Reset</span>
            </NavLink>
          </li>
        </ul>
      </div>

      {/* Bottom User Card & Quick Logout */}
      <div className="sidebar-user-card">
        <div className="sidebar-user-avatar">
          {getInitials(displayName)}
        </div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name" title={displayName}>
            {displayName}
          </div>
          <div className="sidebar-user-role">
            {roleTitle}
          </div>
        </div>
        <button
          type="button"
          className="sidebar-logout-btn"
          onClick={logout}
          title="Sign Out"
          aria-label="Sign Out"
        >
          <iconify-icon icon="solar:logout-2-outline" style={{ fontSize: 17 }}></iconify-icon>
        </button>
      </div>
    </aside>
  )
}
