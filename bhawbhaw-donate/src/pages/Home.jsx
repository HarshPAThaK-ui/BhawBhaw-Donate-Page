import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import "./Home.css";

export default function Home() {
  const { user, authLoading, logout } = useAuth();

  return (
    <div className="home-page">
      <section className="home-donate">
        <div className="home-auth">
          {authLoading ? null : user ? (
            <>
              <Link to="/profile" className="home-auth-link">
                Profile
              </Link>
              <button type="button" className="btn btn-danger" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <Link to="/auth" className="home-auth-link">
              Login / Register
            </Link>
          )}
        </div>
        <h2>Because love should never go to waste</h2>
        <p className="home-subtext">
          Your pet’s old comfort, another pet’s new hope
        </p>
        <Link to="/donate" className="home-cta">
          <button type="button" className="btn btn-primary">
            Donate Now
          </button>
        </Link>
      </section>

      <section className="home-how">
        <h3>How it works</h3>
        <div className="home-steps">
          <div>1. Share item details</div>
          <div>2. Choose pickup or drop-off</div>
          <div>3. We route to a partner in need</div>
        </div>
      </section>

      <section className="home-impact">
        <p className="home-impact-text">
          See the collective impact from BhawBhaw donors.
        </p>
        <Link to="/impact" className="home-impact-link">
          View Impact
        </Link>
      </section>
    </div>
  );
}
