import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../AuthContext";
import "./MyDonations.css";

export default function MyDonations() {
  const { user, authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [donations, setDonations] = useState([]);
  const [ngoMap, setNgoMap] = useState({});
  const [kindnessPoints, setKindnessPoints] = useState(0);
  const [impact, setImpact] = useState({
    totalDonations: 0,
    petsHelped: 0,
    ngosSupported: 0,
  });

  function getBadgeTier(points) {
    if (points >= 100) return "Platinum paw";
    if (points >= 50) return "Golden paw";
    return "Silver paw";
  }

  useEffect(() => {
    async function fetchMyDonations() {
      if (authLoading) return;
      if (!user) {
        setDonations([]);
        setLoading(false);
        return;
      }

      try {
        // Fetch user's donations
        const q = query(
          collection(db, "donations"),
          where("userId", "==", user.uid)
        );
        const donationsSnap = await getDocs(q);
        const donationRows = donationsSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));

        // Fetch NGOs for name lookup
        const ngosSnap = await getDocs(collection(db, "ngos"));
        const map = {};
        ngosSnap.docs.forEach((n) => {
          const data = n.data();
          const typeLabel = data?.type
            ? `${data.type.charAt(0).toUpperCase()}${data.type.slice(1)}`
            : "";
          map[n.id] = {
            name: data?.name || "Unknown Partner",
            type: typeLabel,
            capacity: typeof data?.capacity === "number" ? data.capacity : null,
            currentLoad:
              typeof data?.currentLoad === "number" ? data.currentLoad : null,
          };
        });

        // Fetch user points
        const userSnap = await getDoc(doc(db, "users", user.uid));
        setKindnessPoints(
          userSnap.exists() ? userSnap.data().totalPoints || 0 : 0
        );

        // Compute personal impact from donations
        const petsHelped = donationRows.reduce((sum, d) => {
          const qty = Number(d.quantity || 0);
          return sum + (Number.isNaN(qty) ? 0 : qty);
        }, 0);
        const ngoIds = new Set(
          donationRows
            .map((d) => d.assignedNgoId)
            .filter((id) => typeof id === "string" && id.length > 0)
        );

        setDonations(donationRows);
        setNgoMap(map);
        setImpact({
          totalDonations: donationRows.length,
          petsHelped,
          ngosSupported: ngoIds.size,
        });
      } catch (error) {
        console.error("Failed to fetch my donations:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchMyDonations();
  }, [user, authLoading]);

  if (authLoading || loading) return <p>Loading your donations...</p>;

  if (!user) return <p>Please log in to view your donations.</p>;

  return (
    <div className="mydonations-page">
      <div className="mydonations-header">
        <h2>My Donations</h2>
        <Link to="/notifications" className="mydonations-link">
          Notifications
        </Link>
      </div>

      <div className="card mydonations-summary">
        <div>
          <strong>Kindness Points:</strong> {kindnessPoints}
        </div>
        <div>
          <strong>Reward Badge:</strong> {getBadgeTier(kindnessPoints)}
        </div>
        <div className="mydonations-muted">
          Points are non-monetary and for recognition only.
        </div>
        <div>
          <strong>Total Donations:</strong> {impact.totalDonations}
        </div>
        <div>
          <strong>Pets Helped (estimate):</strong> {impact.petsHelped}
        </div>
        <div>
          <strong>NGOs Supported:</strong> {impact.ngosSupported}
        </div>
        {impact.totalDonations === 0 && (
          <p className="mydonations-muted">
            No personal impact yet. Your impact summary will appear after your
            first donation.
          </p>
        )}
      </div>

      {donations.length === 0 ? (
        <div className="card mydonations-empty">
          <p>You have no donations yet.</p>
          <Link to="/donate">Make your first donation</Link>
        </div>
      ) : (
        <div className="mydonations-list">
          {donations.map((d) => (
            <div key={d.id} className="card mydonations-card">
              <div className="mydonations-row">
                <div>
                  <div className="mydonations-title">
                    {d.itemCategory} • {d.quantity} • {d.condition}
                  </div>
                  <div className="mydonations-id">
                    ID: {d.id}
                  </div>
                </div>
                <span className={`status-badge status-${d.status || "created"}`}>
                  {d.status || "created"}
                </span>
              </div>

              <div className="mydonations-section">
                <div>
                  <strong>Inspection Outcome:</strong>{" "}
                  {d.inspection?.outcome || "Pending"}
                </div>
                <div>
                  <strong>Assigned Partner:</strong>{" "}
                  {d.assignedNgoId
                    ? ngoMap[d.assignedNgoId]
                      ? `${ngoMap[d.assignedNgoId].name}${
                          ngoMap[d.assignedNgoId].type
                            ? ` (${ngoMap[d.assignedNgoId].type})`
                            : ""
                        }${
                          ngoMap[d.assignedNgoId].capacity !== null &&
                          ngoMap[d.assignedNgoId].currentLoad !== null
                            ? ` (${ngoMap[d.assignedNgoId].currentLoad} / ${ngoMap[d.assignedNgoId].capacity})`
                            : ""
                        }`
                      : "Unknown Partner"
                    : "Not assigned"}
                </div>
                <div>
                  <strong>Pickup / Drop-off:</strong>{" "}
                  {d.pickupType === "dropoff"
                    ? "Drop-off"
                    : d.pickupDate
                    ? `${d.pickupDate}${
                        d.pickupTimeSlot
                          ? ` (${d.pickupTimeSlot})`
                          : " (Time slot not selected)"
                      }`
                    : "Pickup date not provided"}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
