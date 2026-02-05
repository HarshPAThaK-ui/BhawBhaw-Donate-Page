import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Donate from "./pages/Donate";
import Success from "./pages/Success";
import Admin from "./pages/Admin";
import Impact from "./pages/Impact";
import Auth from "./pages/Auth";
import MyDonations from "./pages/MyDonations";
import Notifications from "./pages/Notifications";
import AdminRoute from "./AdminRoute";
import Profile from "./pages/Profile";
import ProtectedRoute from "./ProtectedRoute";
import { useAuth } from "./AuthContext";

const ADMIN_EMAILS = ["harshppathak8423@gmail.com"];

function FloatingDonate({ isAdmin }) {
  const location = useLocation();
  if (isAdmin || location.pathname === "/donate") return null;
  return (
    <Link
      to="/donate"
      style={{
        position: "fixed",
        right: "16px",
        bottom: "16px",
        padding: "10px 14px",
        background: "#111",
        color: "#fff",
        textDecoration: "none",
        borderRadius: "6px",
        fontSize: "14px",
      }}
    >
      Donate Now
    </Link>
  );
}

function App() {
  const { user, authLoading } = useAuth();
  const isAdmin =
    !authLoading && user && ADMIN_EMAILS.includes(user.email);

  return (
    <BrowserRouter>
      {!isAdmin && (
        <nav>
          <Link to="/">Home</Link> | <Link to="/donate">Donate</Link>
        </nav>
      )}
      <Routes>
        {isAdmin ? (
          <Route
            path="*"
            element={
              <AdminRoute>
                <Admin />
              </AdminRoute>
            }
          />
        ) : (
          <>
            <Route path="/" element={<Home />} />
            <Route
              path="/donate"
              element={
                <ProtectedRoute>
                  <Donate />
                </ProtectedRoute>
              }
            />
            <Route path="/success" element={<Success />} />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <Admin />
                </AdminRoute>
              }
            />
            <Route path="/impact" element={<Impact />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/my-donations" element={<MyDonations />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />
          </>
        )}
      </Routes>
      <FloatingDonate isAdmin={isAdmin} />
    </BrowserRouter>
  );
}

export default App;
