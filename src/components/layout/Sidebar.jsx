import React, { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { useAuth, ROLES } from '../../context/AuthContext'

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth()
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

  return (
    <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
      <button type="button" className="sidebar-close-btn" onClick={onClose}>
        <iconify-icon icon="radix-icons:cross-2"></iconify-icon>
      </button>
      <div>
        <Link to="/" className="sidebar-logo">
          <img
            src="/uploads/logos/logo.png"
            alt="Nerditia"
            className="light-logo"
            style={{ filter: 'invert(1)', maxHeight: 40, objectFit: 'contain' }}
            onError={(e) => { e.target.onerror = null; e.target.src = '/assets/images/1logo.png' }}
          />
          <img
            src="/uploads/logos/logo.png"
            alt="Nerditia"
            className="dark-logo"
            style={{ filter: 'none', maxHeight: 40, objectFit: 'contain' }}
            onError={(e) => { e.target.onerror = null; e.target.src = '/assets/images/logo-light.png' }}
          />
          <img
            src="/uploads/logos/logo-icon.png"
            alt="Nerditia"
            className="logo-icon"
            style={{ maxHeight: 36, objectFit: 'contain' }}
            onError={(e) => { e.target.onerror = null; e.target.src = '/assets/images/logo-icon.png' }}
          />
        </Link>
      </div>

      <div className="sidebar-menu-area" onClick={(e) => {
        if (e.target.closest('a') && !e.target.closest('a[href^="#"]')) {
          onClose()
        }
      }}>
        <ul className="sidebar-menu" id="sidebar-menu">
          <li>
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'active-page' : '')}>
              <iconify-icon icon="solar:home-smile-angle-outline" className="menu-icon"></iconify-icon>
              <span>Dashboard</span>
            </NavLink>
          </li>

          <li className="sidebar-menu-group-title">Operations</li>

          {/* Attendance & Leaves */}
          <li className={`dropdown ${openMenus.attendance ? 'open' : ''}`}>
            <a href="#attendance" onClick={(e) => { e.preventDefault(); toggleMenu('attendance') }}>
              <iconify-icon icon="solar:calendar-mark-outline" className="menu-icon"></iconify-icon>
              <span>Attendance &amp; Leaves</span>
            </a>
            <ul className="sidebar-submenu" style={{ display: openMenus.attendance ? 'block' : 'none' }}>
              {isEmployee && (
                <li>
                  <NavLink to="/attendance-report">
                    <i className="ri-circle-fill circle-icon text-primary-600 w-auto"></i> My Attendance Report
                  </NavLink>
                </li>
              )}
              {isMasterAdmin && (
                <>
                  <li>
                    <NavLink to="/admin/attendance">
                      <i className="ri-circle-fill circle-icon text-warning-main w-auto"></i> Manage Attendance
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/admin/report">
                      <i className="ri-circle-fill circle-icon text-success-main w-auto"></i> Salary Report
                    </NavLink>
                  </li>
                </>
              )}
              {(isMasterAdmin || isHR) && (
                <>
                  <li>
                    <NavLink to="/leave-requests">
                      <i className="ri-circle-fill circle-icon text-info-main w-auto"></i> Leave Requests
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/holidays">
                      <i className="ri-circle-fill circle-icon text-danger-main w-auto"></i> Holiday &amp; Paid Leave
                    </NavLink>
                  </li>
                </>
              )}
              {(isMasterAdmin || isManager || isHR) && (
                <li>
                  <NavLink to="/break-queue">
                    <i className="ri-circle-fill circle-icon text-purple w-auto"></i> Break Queue (All)
                  </NavLink>
                </li>
              )}
              {isEmployee && (
                <li>
                  <NavLink to="/my-break-queue">
                    <i className="ri-circle-fill circle-icon text-secondary w-auto"></i> My Break Log
                  </NavLink>
                </li>
              )}
            </ul>
          </li>

          {/* Users & Hierarchy Management */}
          {(isMasterAdmin || isManager || isHR) && (
            <li className={`dropdown ${openMenus.users ? 'open' : ''}`}>
              <a href="#users" onClick={(e) => { e.preventDefault(); toggleMenu('users') }}>
                <iconify-icon icon="flowbite:users-group-outline" className="menu-icon"></iconify-icon>
                <span>Users &amp; Teams</span>
              </a>
              <ul className="sidebar-submenu" style={{ display: openMenus.users ? 'block' : 'none' }}>
                <li>
                  <NavLink to="/users">
                    <i className="ri-circle-fill circle-icon text-primary-600 w-auto"></i> Users List
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/users/add">
                    <i className="ri-circle-fill circle-icon text-info-main w-auto"></i> Add User
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/departments">
                    <i className="ri-circle-fill circle-icon text-success-main w-auto"></i> Departments &amp; Titles
                  </NavLink>
                </li>
              </ul>
            </li>
          )}

          {/* Admin System Settings */}
          {isMasterAdmin && (
            <li>
              <NavLink to="/admin/settings" className={({ isActive }) => (isActive ? 'active-page' : '')}>
                <iconify-icon icon="solar:settings-outline" className="menu-icon"></iconify-icon>
                <span>Office Settings</span>
              </NavLink>
            </li>
          )}

          {/* Tasks */}
          <li className={`dropdown ${openMenus.tasks ? 'open' : ''}`}>
            <a href="#tasks" onClick={(e) => { e.preventDefault(); toggleMenu('tasks') }}>
              <iconify-icon icon="solar:checklist-minimalistic-outline" className="menu-icon"></iconify-icon>
              <span>Tasks</span>
            </a>
            <ul className="sidebar-submenu" style={{ display: openMenus.tasks ? 'block' : 'none' }}>
              {(isMasterAdmin || isManager) && (
                <>
                  <li>
                    <NavLink to="/tasks">
                      <i className="ri-circle-fill circle-icon text-primary-600 w-auto"></i> All Tasks
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/tasks/add">
                      <i className="ri-circle-fill circle-icon text-success-main w-auto"></i> Add Task
                    </NavLink>
                  </li>
                </>
              )}
              {isEmployee && (
                <li>
                  <NavLink to="/my-tasks">
                    <i className="ri-circle-fill circle-icon text-warning-main w-auto"></i> My Tasks
                  </NavLink>
                </li>
              )}
            </ul>
          </li>

          {/* EOD Reports */}
          <li className={`dropdown ${openMenus.eod ? 'open' : ''}`}>
            <a href="#eod" onClick={(e) => { e.preventDefault(); toggleMenu('eod') }}>
              <iconify-icon icon="solar:document-text-outline" className="menu-icon"></iconify-icon>
              <span>EOD Reports</span>
            </a>
            <ul className="sidebar-submenu" style={{ display: openMenus.eod ? 'block' : 'none' }}>
              {isEmployee && (
                <>
                  <li>
                    <NavLink to="/eod/submit">
                      <i className="ri-circle-fill circle-icon text-primary-600 w-auto"></i> Submit EOD
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/eod/my">
                      <i className="ri-circle-fill circle-icon text-info-main w-auto"></i> My EOD Reports
                    </NavLink>
                  </li>
                </>
              )}
              {(isMasterAdmin || isHR || isManager) && (
                <li>
                  <NavLink to="/eod/list">
                    <i className="ri-circle-fill circle-icon text-success-main w-auto"></i> All EOD Reports
                  </NavLink>
                </li>
              )}
            </ul>
          </li>

          {/* Petty Cash & Owner Expenses */}
          <li className={`dropdown ${openMenus.pettyCash ? 'open' : ''}`}>
            <a href="#petty-cash" onClick={(e) => { e.preventDefault(); toggleMenu('pettyCash') }}>
              <iconify-icon icon="solar:wallet-money-outline" className="menu-icon"></iconify-icon>
              <span>Petty Cash</span>
            </a>
            <ul className="sidebar-submenu" style={{ display: openMenus.pettyCash ? 'block' : 'none' }}>
              {(isMasterAdmin || isHR) && (
                <>
                  <li>
                    <NavLink to="/petty-cash/add">
                      <i className="ri-circle-fill circle-icon text-primary-600 w-auto"></i> Add Cash / Expense
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/petty-cash">
                      <i className="ri-circle-fill circle-icon text-warning-main w-auto"></i> Petty Cash List
                    </NavLink>
                  </li>
                </>
              )}
              {isEmployee && (
                <li>
                  <NavLink to="/petty-cash/my">
                    <i className="ri-circle-fill circle-icon text-info-main w-auto"></i> My Petty Cash
                  </NavLink>
                </li>
              )}
              {isMasterAdmin && (
                <li>
                  <NavLink to="/owner-expenses">
                    <i className="ri-circle-fill circle-icon text-danger-main w-auto"></i> Owner Expenses
                  </NavLink>
                </li>
              )}
            </ul>
          </li>

          {/* Graphic Assets */}
          {(isMasterAdmin || role === ROLES.GRAPHIC_EXEC || role === ROLES.SOCIAL_EXEC) && (
            <li className={`dropdown ${openMenus.graphics ? 'open' : ''}`}>
              <a href="#graphics" onClick={(e) => { e.preventDefault(); toggleMenu('graphics') }}>
                <iconify-icon icon="solar:gallery-wide-outline" className="menu-icon"></iconify-icon>
                <span>Graphics</span>
              </a>
              <ul className="sidebar-submenu" style={{ display: openMenus.graphics ? 'block' : 'none' }}>
                {(isMasterAdmin || role === ROLES.GRAPHIC_EXEC) && (
                  <li>
                    <NavLink to="/graphics/upload">
                      <i className="ri-circle-fill circle-icon text-primary-600 w-auto"></i> Upload Graphic
                    </NavLink>
                  </li>
                )}
                <li>
                  <NavLink to="/graphics">
                    <i className="ri-circle-fill circle-icon text-success-main w-auto"></i> Graphic Gallery
                  </NavLink>
                </li>
              </ul>
            </li>
          )}

          <li className="sidebar-menu-group-title">Account</li>
          <li>
            <NavLink to="/notifications">
              <iconify-icon icon="solar:bell-outline" className="menu-icon"></iconify-icon>
              <span>Notifications</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/profile">
              <iconify-icon icon="solar:user-circle-outline" className="menu-icon"></iconify-icon>
              <span>My Profile</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/password-reset">
              <iconify-icon icon="solar:lock-password-outline" className="menu-icon"></iconify-icon>
              <span>Password Reset</span>
            </NavLink>
          </li>
        </ul>
      </div>
    </aside>
  )
}
