import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext";

const ADMIN_EMAILS = ["harshppathak8423@gmail.com"];

export default function AdminRoute({ children }) {
  const { user, authLoading } = useAuth();

  if (authLoading) return <p>Checking access...</p>;

  const isAdmin = user && ADMIN_EMAILS.includes(user.email);

  if (!isAdmin) return <Navigate to="/donate" replace />;

  return children;
}
