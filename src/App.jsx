import React from 'react'
import { Route, Routes } from 'react-router-dom'
import { ROLES, useAuth } from './context/AuthContext'
import { useAutoRefresh } from './context/SyncContext'
import ProtectedRoute from './components/ProtectedRoute'
import MainLayout from './components/layout/MainLayout'

import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import AttendanceReport from './pages/AttendanceReport'
import AdminAttendanceManage from './pages/AdminAttendanceManage'
import AdminReport from './pages/AdminReport'
import LeaveRequests from './pages/LeaveRequests'
import ViewLeaveRequest from './pages/ViewLeaveRequest'
import HolidayManage from './pages/HolidayManage'
import BreakQueue from './pages/BreakQueue'
import EmpBreakQueue from './pages/EmpBreakQueue'
import UserList from './pages/UserList'
import UserAdd from './pages/UserAdd'
import UserEdit from './pages/UserEdit'
import UserDelete from './pages/UserDelete'
import ViewProfile from './pages/ViewProfile'
import PasswordReset from './pages/PasswordReset'
import TaskList from './pages/TaskList'
import TaskAdd from './pages/TaskAdd'
import TaskEdit from './pages/TaskEdit'
import TaskSingleView from './pages/TaskSingleView'
import MyTasks from './pages/MyTasks'
import EODSubmit from './pages/EODSubmit'
import EODList from './pages/EODList'
import MyEODReports from './pages/MyEODReports'
import AddCash from './pages/AddCash'
import PettyCashList from './pages/PettyCashList'
import MyPettyCash from './pages/MyPettyCash'
import OwnerExpenseList from './pages/OwnerExpenseList'
import GraphicUpload from './pages/GraphicUpload'
import GraphicList from './pages/GraphicList'
import MyNotifications from './pages/MyNotifications'
import AdminSettings from './pages/AdminSettings'
import HRPermissions from './pages/HRPermissions'
import AuditLogs from './pages/AuditLogs'
import HRPerformance from './pages/HRPerformance'
import Departments from './pages/Departments'
import MissedPunchQueue from './pages/MissedPunchQueue'
import NotFound from './pages/NotFound'

const { MASTER_ADMIN, MANAGER, HR, TEAM_LEADER, EXECUTIVE, GRAPHIC_EXEC, SOCIAL_EXEC } = ROLES
const STAFF_ONLY_ROLES = [MANAGER, HR, TEAM_LEADER, EXECUTIVE, GRAPHIC_EXEC, SOCIAL_EXEC]

export default function App() {
  const { user, refreshUser } = useAuth()
  useAutoRefresh(['settings', 'users'], refreshUser, Boolean(user?.user_id))

  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route
          path="/attendance-report"
          element={
            <ProtectedRoute roles={STAFF_ONLY_ROLES}>
              <AttendanceReport />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/attendance"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]} featureKey="view_other_attendance">
              <AdminAttendanceManage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/report"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]} featureKey="view_salary_report">
              <AdminReport />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hr/performance"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]} featureKey="view_hr_performance">
              <HRPerformance />
            </ProtectedRoute>
          }
        />
        <Route
          path="/leave-requests"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]} featureKey="manage_leaves">
              <LeaveRequests />
            </ProtectedRoute>
          }
        />
        <Route path="/leave-requests/:id" element={<ViewLeaveRequest />} />
        <Route
          path="/holidays"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]} featureKey="manage_leaves">
              <HolidayManage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/break-queue"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, MANAGER, HR]} featureKey="view_break_queue" allowManager>
              <BreakQueue />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-break-queue"
          element={
            <ProtectedRoute roles={STAFF_ONLY_ROLES}>
              <EmpBreakQueue />
            </ProtectedRoute>
          }
        />
        <Route
          path="/missed-punch-queue"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]} featureKey="manage_missed_punch">
              <MissedPunchQueue mode="admin" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-missed-punches"
          element={
            <ProtectedRoute roles={STAFF_ONLY_ROLES}>
              <MissedPunchQueue mode="employee" />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]} featureKey="access_office_settings">
              <AdminSettings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/hr-permissions"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN]}>
              <HRPermissions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/audit-logs"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN]}>
              <AuditLogs />
            </ProtectedRoute>
          }
        />
        <Route
          path="/departments"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]} featureKey="manage_users">
              <Departments />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, MANAGER, HR]}>
              <UserList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users/add"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, MANAGER, HR]} featureKey="manage_users" allowManager>
              <UserAdd />
            </ProtectedRoute>
          }
        />
        <Route path="/users/:id/edit" element={<UserEdit />} />
        <Route
          path="/users/:id/delete"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN]}>
              <UserDelete />
            </ProtectedRoute>
          }
        />
        <Route path="/profile" element={<ViewProfile />} />
        <Route path="/password-reset" element={<PasswordReset />} />

        <Route
          path="/tasks"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, MANAGER, HR]} featureKey="manage_tasks" allowManager>
              <TaskList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tasks/add"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, MANAGER, HR]} featureKey="manage_tasks" allowManager>
              <TaskAdd />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tasks/:id/edit"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, MANAGER, HR]} featureKey="manage_tasks" allowManager>
              <TaskEdit />
            </ProtectedRoute>
          }
        />
        <Route path="/tasks/:id" element={<TaskSingleView />} />
        <Route
          path="/my-tasks"
          element={
            <ProtectedRoute roles={STAFF_ONLY_ROLES}>
              <MyTasks />
            </ProtectedRoute>
          }
        />

        <Route
          path="/eod/submit"
          element={
            <ProtectedRoute roles={STAFF_ONLY_ROLES}>
              <EODSubmit />
            </ProtectedRoute>
          }
        />
        <Route
          path="/eod/my"
          element={
            <ProtectedRoute roles={STAFF_ONLY_ROLES}>
              <MyEODReports />
            </ProtectedRoute>
          }
        />
        <Route
          path="/eod/list"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR, MANAGER]} featureKey="view_eod_reports" allowManager>
              <EODList />
            </ProtectedRoute>
          }
        />

        <Route
          path="/petty-cash/add"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]} featureKey="manage_petty_cash">
              <AddCash />
            </ProtectedRoute>
          }
        />
        <Route
          path="/petty-cash"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]} featureKey="manage_petty_cash">
              <PettyCashList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/petty-cash/my"
          element={
            <ProtectedRoute roles={STAFF_ONLY_ROLES}>
              <MyPettyCash />
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner-expenses"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN]}>
              <OwnerExpenseList />
            </ProtectedRoute>
          }
        />

        <Route
          path="/graphics/upload"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, GRAPHIC_EXEC]}>
              <GraphicUpload />
            </ProtectedRoute>
          }
        />
        <Route
          path="/graphics"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, GRAPHIC_EXEC, SOCIAL_EXEC]}>
              <GraphicList />
            </ProtectedRoute>
          }
        />
        <Route path="/notifications" element={<MyNotifications />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
