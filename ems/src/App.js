import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './styles/toast.css';
import './styles/forms.css';

import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import AdminDashboard from "./pages/AdminDashboard";
import EmployeeDashboard from "./pages/EmployeeDashboard";
import PrivateRoutes from "./utils/PrivateRoutes";
import RoleBaseRoutes from "./utils/RoleBaseRoutes";

import AdminSummary from "./components/dashboard.js/AdminSummary";
import DepartmentsList from "./components/departments/DepartmentsList";
import AddDepartment from "./components/departments/AddDepartment";
import EditDepartment from "./components/departments/EditDepartment";

// ← add these two
import List from "./components/employee.js/List";
import Add from "./components/employee.js/Add";
import View from "./components/employee.js/View";
import Edit from "./components/employee.js/Edit";
import AddSalary from "./components/salary/AddSalary";
import ViewSalary from "./components/salary/ViewSalary";
import AdminLeaves from "./components/leave/AdminLeaves";
import AdminSettings from "./components/settings/AdminSettings";
import Attendance from "./components/attendance/Attendance";
import AttendanceReport from "./components/attendance/AttendanceReport";
import Payroll from "./components/salary/Payroll";
import LeaveSettings from "./components/leave/LeaveSettings";

// Employee Dashboard Components
import EmployeeSummary from "./components/EmployeeDashboard/Summary";
import EmployeeProfile from "./components/EmployeeDashboard/Profile";
import EmployeeSalary from "./components/EmployeeDashboard/Salary";
import EmployeeLeaves from "./components/EmployeeDashboard/Leaves";
import EmployeeSettings from "./components/EmployeeDashboard/Settings";
import MyAttendance from "./components/EmployeeDashboard/MyAttendance";

export default function App() {
  return (
    <>
      <ToastContainer />
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      <Route
        path="/admin-dashboard"
        element={
          <PrivateRoutes>
            <RoleBaseRoutes requiredRole={["admin"]}>
              <AdminDashboard />
            </RoleBaseRoutes>
          </PrivateRoutes>
        }
      >
        <Route index element={<AdminSummary />} />
        <Route path="departments" element={<DepartmentsList />} />
        <Route path="add-department" element={<AddDepartment />} />
        <Route path="department/:id" element={<EditDepartment />} />

        <Route path="employees" element={<List />} />
        <Route path="add-employee" element={<Add />} />
        <Route path="employees/:id" element={<View />} />
        <Route path="salary/add" element={<AddSalary />} />
        <Route path="employees/edit/:id" element={<Edit />} />
        <Route path="employees/salary/:id" element={<ViewSalary />} />
        <Route path="leave" element={<AdminLeaves />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="attendance-report" element={<AttendanceReport />} />
        <Route path="payroll" element={<Payroll />} />
        <Route path="leave-settings" element={<LeaveSettings />} />
      </Route>
      <Route
        path="/employee-dashboard"
        element={
          <PrivateRoutes>
            <RoleBaseRoutes requiredRole={["employee"]}>
              <EmployeeDashboard />
            </RoleBaseRoutes>
          </PrivateRoutes>
        }
      >
        <Route index element={<EmployeeSummary />} />
        <Route path="profile" element={<EmployeeProfile />} />
        <Route path="salary" element={<EmployeeSalary />} />
        <Route path="leaves" element={<EmployeeLeaves />} />
        <Route path="attendance" element={<MyAttendance />} />
        <Route path="settings" element={<EmployeeSettings />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  );
}
