// client/src/components/PrivateRoute.jsx
import { Navigate } from "react-router-dom";

export default function PrivateRoute({ children, adminOnly = false }) {
  const role = localStorage.getItem("userRole");

  if (adminOnly && role !== "ADMIN") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

