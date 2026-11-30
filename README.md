# Nerditia HRMS — Admin & HR Web Portal

Single-Page Application (SPA) for **Nerditia HRMS** administrators and HR personnel built with React 18, Vite, and Bootstrap 5 (WowDash theme).

## Tech Stack
- **Framework:** React 18
- **Build Tool:** Vite 6
- **Routing:** React Router v6
- **State & Context:** React Context API + Axios
- **UI Theme:** WowDash (Bootstrap 5 + Solar / Remix Icons)

## Features
- **Office & Attendance Settings:** Configure shift timings, grace minutes, break durations, target productive hours, and office GPS coordinates with geofence radius.
- **Departments & Designations:** Create and manage company departments and assignable job designations.
- **User Management & Strict RBAC:** Role-based management for Admin, HR, and Employees.
- **Attendance & Salary Management:** Manage employee daily punches, view automated overtime and salary deductions, and export reports.
- **Leave Requests & Holidays:** Review, approve, and reject employee leave applications; manage national and company paid holidays.
- **Tasks & EOD Reports:** Assign work, monitor deadlines, and review daily End-of-Day submissions.
- **Petty Cash:** Track deposits, review employee expense claims, and manage owner expenses.

## Getting Started

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Run Development Server:**
   ```bash
   npm run dev
   ```
   Server runs on `http://localhost:5173`. Proxies `/api` and `/uploads` to `http://127.0.0.1:8080`.

3. **Build for Production:**
   ```bash
   npm run build
   ```
