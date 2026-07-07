import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Spin } from 'antd';
import { useAuthStore } from '@/stores/auth';
import MainLayout from '@/layouts/MainLayout';

// ─── Lazy-loaded pages ───────────────────────────────
const LoginPage = lazy(() => import('@/pages/login/LoginPage'));
const Dashboard = lazy(() => import('@/pages/dashboard/Dashboard'));
const UserList = lazy(() => import('@/pages/user/UserList'));
const RoleList = lazy(() => import('@/pages/role/RoleList'));
const EmployeeList = lazy(() => import('@/pages/employee/EmployeeList'));
const OrgTreePage = lazy(() => import('@/pages/organization/OrgTree'));
const PositionList = lazy(() => import('@/pages/position/PositionList'));
const ProcessDesigner = lazy(() => import('@/pages/workflow/ProcessDesigner'));
const LeavePage = lazy(() => import('@/pages/oa/LeavePage'));
const ExpensePage = lazy(() => import('@/pages/oa/ExpensePage'));
const ApprovalTasks = lazy(() => import('@/pages/oa/ApprovalTasks'));
const ShiftManagement = lazy(() => import('@/pages/attendance/ShiftManagement'));
const AttendanceRecords = lazy(() => import('@/pages/attendance/AttendanceRecords'));
const AttendanceDashboard = lazy(() => import('@/pages/attendance/AttendanceDashboard'));
const IntegrationPage = lazy(() => import('@/pages/integration/IntegrationPage'));

// ─── Loading fallback ────────────────────────────────
const PageLoading = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
    <Spin size="large" />
  </div>
);

// ─── Route Guard: redirect to login if not authenticated
const AuthGuard = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <MainLayout><Suspense fallback={<PageLoading />}><Outlet /></Suspense></MainLayout>;
};

// ─── Guest Guard: redirect to dashboard if already logged in
const GuestGuard = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Suspense fallback={<PageLoading />}><Outlet /></Suspense>;
};

// ─── Routes ──────────────────────────────────────────
const AppRouter = () => {
  return (
    <Routes>
      {/* Public routes */}
      <Route element={<GuestGuard />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Protected routes */}
      <Route element={<AuthGuard />}>
        <Route path="/dashboard" element={<Dashboard />} />
        {/* HR */}
        <Route path="/employees" element={<EmployeeList />} />
        <Route path="/organizations" element={<OrgTreePage />} />
        <Route path="/positions" element={<PositionList />} />
        {/* OA */}
        <Route path="/workflow/designer" element={<ProcessDesigner />} />
        <Route path="/oa/leaves" element={<LeavePage />} />
        <Route path="/oa/expenses" element={<ExpensePage />} />
        <Route path="/oa/approvals" element={<ApprovalTasks />} />
        {/* Attendance */}
        <Route path="/attendance/dashboard" element={<AttendanceDashboard />} />
        <Route path="/attendance/records" element={<AttendanceRecords />} />
        <Route path="/attendance/shifts" element={<ShiftManagement />} />
        {/* Integration */}
        <Route path="/integration" element={<IntegrationPage />} />
        {/* System */}
        <Route path="/users" element={<UserList />} />
        <Route path="/roles" element={<RoleList />} />
      </Route>

      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default AppRouter;
