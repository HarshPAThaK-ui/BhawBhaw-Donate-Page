import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./Success.css";

export default function Success() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!location.state) {
      navigate("/donate", { replace: true });
    }
  }, [location.state, navigate]);

  if (!location.state) return null;

  const {
    donationId,
    pickupType,
    pickupDate,
    pickupTimeSlot,
    anonymousDonation,
  } = location.state;

  return (
    <div className="success-page">
      <div className="card success-card">
        <div className="success-indicator">Success</div>
        <h2 className="success-title">Thank you for your donation</h2>
        <p className="success-subtitle">
          Your donation has been recorded successfully.
        </p>

        <div className="success-block">
          <div className="success-label">Donation ID</div>
          <div className="success-value">{donationId}</div>
        </div>

        <div className="success-summary">
          <div>
            <span className="success-label">Fulfillment Type:</span>{" "}
            {pickupType === "pickup"
              ? "Pickup will be arranged"
              : pickupType === "dropoff"
              ? "Drop-off"
              : "Not specified"}
          </div>
          <div>
            <span className="success-label">Preferred Pickup Date:</span>{" "}
            {pickupType === "dropoff"
              ? "N/A (drop-off)"
              : pickupDate || "Not provided"}
            {pickupType === "pickup" &&
              pickupDate &&
              (pickupTimeSlot
                ? ` (${pickupTimeSlot})`
                : " (Time slot not selected)")}
          </div>
          <div>
            <span className="success-label">Anonymous Donation:</span>{" "}
            {typeof anonymousDonation === "boolean"
              ? anonymousDonation
                ? "Yes"
                : "No"
              : "Not specified"}
          </div>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => navigate("/my-donations")}
        >
          View My Donations
        </button>
      </div>
    </div>
  );
}
