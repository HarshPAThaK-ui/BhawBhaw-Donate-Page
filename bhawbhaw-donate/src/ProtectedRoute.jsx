import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext";

export default function ProtectedRoute({ children }) {
  const { user, authLoading } = useAuth();

  if (authLoading) return <p>Checking session...</p>;

  if (!user) return <Navigate to="/auth" replace />;

  return children;
}
