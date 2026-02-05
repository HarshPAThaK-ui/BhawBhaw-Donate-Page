import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import "./Auth.css";

const ADMIN_EMAILS = ["harshppathak8423@gmail.com"];

export default function Auth() {
  const { user, login, register, logout, authLoading } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email || !password) {
      alert("Email and password are required");
      return;
    }

    setLoading(true);
    try {
      let userCred;
      if (isRegister) {
        userCred = await register(email, password);
      } else {
        userCred = await login(email, password);
      }
      const loggedInEmail = userCred?.user?.email || email;
      if (ADMIN_EMAILS.includes(loggedInEmail)) {
        navigate("/admin");
      } else {
        navigate("/donate");
      }
    } catch (error) {
      console.error("Auth error:", error);
      alert(error.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  if (authLoading) return <p>Checking session...</p>;

  if (user) {
    return (
      <div className="auth-page">
        <div className="card auth-card">
          <h2 className="auth-title">Account</h2>
          <p>Signed in as: {user.email || "Unknown"}</p>
          <button className="btn btn-primary" onClick={() => logout()}>
            Log out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h2 className="auth-title">
          {isRegister ? "Create Account" : "Login"}
        </h2>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
            />
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading
              ? "Please wait..."
              : isRegister
              ? "Create account"
              : "Login"}
          </button>
        </form>

        <button
          onClick={() => setIsRegister((v) => !v)}
          className="auth-switch"
        >
          {isRegister ? "Switch to Login" : "Switch to Register"}
        </button>
      </div>
    </div>
  );
}
