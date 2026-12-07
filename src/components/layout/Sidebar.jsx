import React, { useState } from 'react'
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, ROLES, ROLE_LABELS } from '../../context/AuthContext'
import './sidebar.css'

export default function Sidebar({ isOpen, onClose, isCollapsed }) {
  const { user, logout, hasPermission } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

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
    if (isCollapsed) return
    setOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const isMasterAdmin = Number(role) === ROLES.MASTER_ADMIN
  const isManager = Number(role) === ROLES.MANAGER
  const isHR = Number(role) === ROLES.HR
  const isEmployee = Number(role) !== ROLES.MASTER_ADMIN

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
            src="/assets/images/nerditia-logo.png"
            alt="Nerditia"
            className="brand-logo-img logo-for-light"
          />
          <img
            src="/assets/images/1logo.png"
            alt="Nerditia"
            className="brand-logo-img logo-for-dark"
          />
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
              style={{ display: !isCollapsed && openMenus.attendance ? 'block' : 'none' }}
            >
              {isEmployee && (
                <li>
                  <NavLink to="/attendance-report">
                    <span className="sub-dot dot-primary"></span>
                    <span>My Attendance Report</span>
                  </NavLink>
                </li>
              )}
              {hasPermission('view_other_attendance') && (
                <li>
                  <NavLink to="/admin/attendance">
                    <span className="sub-dot dot-warning"></span>
                    <span>Manage Attendance</span>
                  </NavLink>
                </li>
              )}
              {hasPermission('view_salary_report') && (
                <li>
                  <NavLink to="/admin/report">
                    <span className="sub-dot dot-success"></span>
                    <span>Salary Report</span>
                  </NavLink>
                </li>
              )}
              {hasPermission('view_hr_performance') && (
                <li>
                  <NavLink to="/hr/performance">
                    <span className="sub-dot dot-primary"></span>
                    <span>Performance Check</span>
                  </NavLink>
                </li>
              )}
              {hasPermission('manage_leaves') && (
                <li>
                  <NavLink to="/leave-requests">
                    <span className="sub-dot dot-info"></span>
                    <span>Leave Requests</span>
                  </NavLink>
                </li>
              )}
              {hasPermission('manage_missed_punch') && (
                <li>
                  <NavLink to="/missed-punch-queue">
                    <span className="sub-dot dot-warning"></span>
                    <span>Missed Punch Queue</span>
                  </NavLink>
                </li>
              )}
              {hasPermission('manage_leaves') && (
                <li>
                  <NavLink to="/holidays">
                    <span className="sub-dot dot-danger"></span>
                    <span>Holiday &amp; Paid Leave</span>
                  </NavLink>
                </li>
              )}
              {hasPermission('view_break_queue', true) && (
                <li>
                  <NavLink to="/break-queue">
                    <span className="sub-dot dot-purple"></span>
                    <span>Break Queue (Live)</span>
                  </NavLink>
                </li>
              )}
              {isEmployee && (
                <>
                  <li>
                    <NavLink to="/my-break-queue">
                      <span className="sub-dot dot-primary"></span>
                      <span>My Break Log</span>
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/my-missed-punches">
                      <span className="sub-dot dot-warning"></span>
                      <span>Missed Punch Requests</span>
                    </NavLink>
                  </li>
                </>
              )}
            </ul>
          </li>

          {/* Discipline & Performance Check (Master Admin & Authorized HR) */}
          {hasPermission('view_hr_performance') && (
            <li>
              <NavLink
                to="/hr/performance"
                className={({ isActive }) => (isActive ? 'active-page' : '')}
              >
                <div className="nav-icon-box">
                  <iconify-icon icon="solar:chart-square-outline"></iconify-icon>
                </div>
                <span className="nav-item-label">Performance Check</span>
              </NavLink>
            </li>
          )}

          {/* Users & Teams (Admin/Manager/Authorized HR) */}
          {(isMasterAdmin || isManager || hasPermission('manage_users') || hasPermission('view_employee_salary_fields') || hasPermission('manage_user_policies')) && (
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
                style={{ display: !isCollapsed && openMenus.users ? 'block' : 'none' }}
              >
                <li>
                  <NavLink to="/users">
                    <span className="sub-dot dot-primary"></span>
                    <span>Users List</span>
                  </NavLink>
                </li>
                {hasPermission('manage_users', true) && (
                  <>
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
                  </>
                )}
              </ul>
            </li>
          )}

          {/* Office Settings (Master Admin & optionally enabled HR) */}
          {hasPermission('access_office_settings') && (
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

          {/* HR Permissions & Access Control (Master Admin Only) */}
          {isMasterAdmin && (
            <>
              <li>
                <NavLink
                  to="/admin/hr-permissions"
                  className={({ isActive }) => (isActive ? 'active-page' : '')}
                >
                  <div className="nav-icon-box">
                    <iconify-icon icon="solar:shield-user-outline"></iconify-icon>
                  </div>
                  <span className="nav-item-label">HR Permissions</span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/admin/audit-logs"
                  className={({ isActive }) => (isActive ? 'active-page' : '')}
                >
                  <div className="nav-icon-box">
                    <iconify-icon icon="solar:history-outline"></iconify-icon>
                  </div>
                  <span className="nav-item-label">Activity Log</span>
                </NavLink>
              </li>
            </>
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
              style={{ display: !isCollapsed && openMenus.tasks ? 'block' : 'none' }}
            >
              {hasPermission('manage_tasks', true) && (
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
              style={{ display: !isCollapsed && openMenus.eod ? 'block' : 'none' }}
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
              {hasPermission('view_eod_reports', true) && (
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
              style={{ display: !isCollapsed && openMenus.pettyCash ? 'block' : 'none' }}
            >
              {hasPermission('manage_petty_cash') && (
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
                style={{ display: !isCollapsed && openMenus.graphics ? 'block' : 'none' }}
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
          onClick={handleLogout}
          title="Sign Out"
          aria-label="Sign Out"
        >
          <iconify-icon icon="solar:logout-2-outline" style={{ fontSize: 17 }}></iconify-icon>
        </button>
      </div>
    </aside>
  )
}
