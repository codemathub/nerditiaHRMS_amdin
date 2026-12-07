import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Navbar from './Navbar'
import MissedPunchWarningModal from '../MissedPunchWarningModal'
import BreakAlertOverlay from '../BreakAlertOverlay'
import WebNotificationWatcher from '../WebNotificationWatcher'

export default function MainLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className={sidebarCollapsed ? 'sidebar-collapsed' : ''}>
      <Sidebar isOpen={mobileOpen} onClose={() => setMobileOpen(false)} isCollapsed={sidebarCollapsed} />
      <main className={`dashboard-main ${sidebarCollapsed ? 'active' : ''}`}>
        <Navbar
          onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
          onToggleMobileSidebar={() => setMobileOpen((o) => !o)}
        />
        <div className="dashboard-main-body">
          <Outlet />
        </div>
        <MissedPunchWarningModal />
        <BreakAlertOverlay />
        <WebNotificationWatcher />
        <footer className="d-footer">
          <div className="row align-items-center justify-content-between">
            <div className="col-auto">
              <p className="mb-0">© 2026 Nerditia. All Rights Reserved.</p>
            </div>
            <div className="col-auto">
              <p className="mb-0">
                Attendance &amp; Operations Portal <span className="text-primary-600">v2.0</span>
              </p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  )
}
