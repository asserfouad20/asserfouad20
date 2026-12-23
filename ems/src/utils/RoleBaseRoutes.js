import React from "react";
import { useAuth } from "../context/authContext";
import { Navigate } from "react-router-dom";

// Only renders children for the allowed roles. Anyone else goes to their own
// dashboard (the old version built a <Navigate> but never returned it, so it
// let everyone through).
const RoleBaseRoutes = ({ children, requiredRole }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading ....</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!requiredRole.includes(user.role)) {
    const home = user.role === "admin" ? "/admin-dashboard" : "/employee-dashboard";
    return <Navigate to={home} replace />;
  }
  return children;
};

export default RoleBaseRoutes;
