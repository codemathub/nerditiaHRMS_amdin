import React from 'react'
import { Route, Routes } from 'react-router-dom'
import { ROLES } from './context/AuthContext'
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
import Departments from './pages/Departments'
import NotFound from './pages/NotFound'

const { MASTER_ADMIN, MANAGER, HR, GRAPHIC_EXEC, SOCIAL_EXEC } = ROLES

export default function App() {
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
        <Route path="/attendance-report" element={<AttendanceReport />} />
        <Route
          path="/admin/attendance"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN]}>
              <AdminAttendanceManage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/report"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN]}>
              <AdminReport />
            </ProtectedRoute>
          }
        />
        <Route
          path="/leave-requests"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]}>
              <LeaveRequests />
            </ProtectedRoute>
          }
        />
        <Route
          path="/leave-requests/:id"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]}>
              <ViewLeaveRequest />
            </ProtectedRoute>
          }
        />
        <Route
          path="/holidays"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]}>
              <HolidayManage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/break-queue"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, MANAGER, HR]}>
              <BreakQueue />
            </ProtectedRoute>
          }
        />
        <Route path="/my-break-queue" element={<EmpBreakQueue />} />

        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN]}>
              <AdminSettings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/departments"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]}>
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
            <ProtectedRoute roles={[MASTER_ADMIN, MANAGER, HR]}>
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
            <ProtectedRoute roles={[MASTER_ADMIN, MANAGER]}>
              <TaskList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tasks/add"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, MANAGER]}>
              <TaskAdd />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tasks/:id/edit"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, MANAGER]}>
              <TaskEdit />
            </ProtectedRoute>
          }
        />
        <Route path="/tasks/:id" element={<TaskSingleView />} />
        <Route path="/my-tasks" element={<MyTasks />} />

        <Route path="/eod/submit" element={<EODSubmit />} />
        <Route path="/eod/my" element={<MyEODReports />} />
        <Route
          path="/eod/list"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR, MANAGER]}>
              <EODList />
            </ProtectedRoute>
          }
        />

        <Route
          path="/petty-cash/add"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]}>
              <AddCash />
            </ProtectedRoute>
          }
        />
        <Route
          path="/petty-cash"
          element={
            <ProtectedRoute roles={[MASTER_ADMIN, HR]}>
              <PettyCashList />
            </ProtectedRoute>
          }
        />
        <Route path="/petty-cash/my" element={<MyPettyCash />} />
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
