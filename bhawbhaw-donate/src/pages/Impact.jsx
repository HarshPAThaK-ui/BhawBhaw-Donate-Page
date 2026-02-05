import { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, orderBy, query, where } from "firebase/firestore";
import { db } from "../firebase";
import "./Impact.css";

export default function Impact() {
  const [loading, setLoading] = useState(true);
  const [totalDonations, setTotalDonations] = useState(0);
  const [ngosSupported, setNgosSupported] = useState(0);
  const [estimatedPetsHelped, setEstimatedPetsHelped] = useState(0);
  const [error, setError] = useState("");
  const [stories, setStories] = useState([]);

  useEffect(() => {
    async function fetchImpact() {
      try {
        const statsSnap = await getDoc(doc(db, "impactStats", "public"));
        const total = statsSnap.exists() ? statsSnap.data().totalDonations || 0 : 0;

        const ngosSnap = await getDocs(collection(db, "ngos"));
        const ngosCount = ngosSnap.docs.length;

        const storiesSnap = await getDocs(
          query(
            collection(db, "impactStories"),
            where("published", "==", true),
            orderBy("createdAt", "desc")
          )
        );
        const storyRows = storiesSnap.docs.map((s) => ({
          id: s.id,
          ...s.data(),
        }));

        setTotalDonations(total);
        setEstimatedPetsHelped(total * 2);
        setNgosSupported(ngosCount);
        setStories(storyRows);
      } catch (error) {
        console.error("Failed to fetch impact snapshot:", error);
        setError("Unable to load impact snapshot. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    fetchImpact();
  }, []);

  if (loading) return <p>Loading impact snapshot...</p>;
  if (error) return <p>{error}</p>;

  return (
    <div className="impact-page">
      <div className="impact-content">
        <h2 className="impact-title">Impact Snapshot</h2>

        <div className="impact-metrics">
          <div className="impact-metric">
            <div className="impact-value">{totalDonations}</div>
            <div className="impact-label">Total donations</div>
          </div>
          <div className="impact-metric">
            <div className="impact-value">{ngosSupported}</div>
            <div className="impact-label">Partners supported</div>
          </div>
          <div className="impact-metric">
            <div className="impact-value">{estimatedPetsHelped}</div>
            <div className="impact-label">Estimated pets helped</div>
          </div>
        </div>

        <p className="impact-note">Pets helped is an estimate.</p>

        {totalDonations === 0 && (
          <p className="impact-muted">
            No donations yet. Impact will appear once donations are created.
          </p>
        )}

        {ngosSupported === 0 && (
          <p className="impact-muted">
            No NGOs found yet. Add NGOs to see supported organizations.
          </p>
        )}

        <h3 className="impact-subtitle">Donor Stories</h3>
        {stories.length === 0 ? (
          <p className="impact-muted">No stories yet.</p>
        ) : (
          <div className="impact-stories">
            {stories.map((s) => (
              <div key={s.id} className="impact-story">
                {s.imageUrl && (
                  <img src={s.imageUrl} alt={s.title} width="240" />
                )}
                <h4>{s.title}</h4>
                {s.donorName && <p className="impact-muted">By {s.donorName}</p>}
                <p className="impact-muted">{s.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
