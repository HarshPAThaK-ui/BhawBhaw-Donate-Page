import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  deleteDoc,
  getDoc,
  getDocs,
  increment,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, storage, timestamp } from "../firebase";
import { useAuth } from "../AuthContext";
import "./Admin.css";

export default function Admin() {
  const { user, logout } = useAuth();
  const [donations, setDonations] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [originalMap, setOriginalMap] = useState({});
  const [storyForm, setStoryForm] = useState({
    title: "",
    description: "",
    donorName: "",
    donationId: "",
    published: false,
  });
  const [storyImageFile, setStoryImageFile] = useState(null);
  const [storySaving, setStorySaving] = useState(false);
  const [stories, setStories] = useState([]);
  const [filters, setFilters] = useState({
    status: "",
    pickupType: "",
  });
  const [idSearch, setIdSearch] = useState("");
  const [partnerForm, setPartnerForm] = useState({
    name: "",
    type: "ngo",
    city: "",
    capacity: "",
  });
  const [partnerSaving, setPartnerSaving] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const [donationsSnap, ngosSnap, storiesSnap] = await Promise.all([
          getDocs(collection(db, "donations")),
          getDocs(collection(db, "ngos")),
          getDocs(collection(db, "impactStories")),
        ]);

        const donationRows = donationsSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ...data,
            status: data.status || "created",
            assignedNgoId: data.assignedNgoId || "",
            pickupDate: data.pickupDate || data.preferredPickupDate || "",
            inspection: {
              notes: data.inspection?.notes || "",
              hygieneChecked: data.inspection?.hygieneChecked || false,
              outcome: data.inspection?.outcome || "",
            },
            deliveredAt: data.deliveredAt || null,
            _dirty: false,
          };
        });

        const ngoRows = ngosSnap.docs.map((n) => ({
          id: n.id,
          ...n.data(),
        }));

        const storyRows = storiesSnap.docs.map((s) => ({
          id: s.id,
          ...s.data(),
        }));

        setDonations(donationRows);
        setNgos(ngoRows);
        setStories(storyRows);
        setOriginalMap(
          donationRows.reduce((acc, d) => {
            acc[d.id] = {
              status: d.status || "created",
              assignedNgoId: d.assignedNgoId || "",
              pickupDate: d.pickupDate || "",
              pickupTimeSlot: d.pickupTimeSlot || "",
              deliveredAt: d.deliveredAt || null,
              inspection: {
                notes: d.inspection?.notes || "",
                hygieneChecked: d.inspection?.hygieneChecked || false,
                outcome: d.inspection?.outcome || "",
              },
            };
            return acc;
          }, {})
        );
      } catch (error) {
        console.error("Failed to fetch admin data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  if (loading) return <p>Loading donations...</p>;

  function updateField(id, field, value) {
    setDonations((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        if (field === "inspection.notes") {
          return { ...d, inspection: { ...d.inspection, notes: value }, _dirty: true };
        }
        if (field === "inspection.hygieneChecked") {
          return {
            ...d,
            inspection: { ...d.inspection, hygieneChecked: value },
            _dirty: true,
          };
        }
        if (field === "inspection.outcome") {
          return { ...d, inspection: { ...d.inspection, outcome: value }, _dirty: true };
        }
        return { ...d, [field]: value, _dirty: true };
      })
    );
  }

  async function updateUserPoints(userId) {
    // Recalculate points from delivered donations to avoid double-counting
    const deliveredQuery = query(
      collection(db, "donations"),
      where("userId", "==", userId),
      where("status", "==", "delivered")
    );
    const deliveredSnap = await getDocs(deliveredQuery);
    const totalPoints = deliveredSnap.size * 10;

    await setDoc(
      doc(db, "users", userId),
      { totalPoints },
      { merge: true }
    );
  }

  function formatPartnerLabel(ngo) {
    if (!ngo) return "Not assigned";
    const typeLabel = ngo.type
      ? `${ngo.type.charAt(0).toUpperCase()}${ngo.type.slice(1)}`
      : "";
    const cityLabel = ngo.city ? ` (${ngo.city})` : "";
    const capacityLabel =
      typeof ngo.currentLoad === "number" && typeof ngo.capacity === "number"
        ? ` (${ngo.currentLoad} / ${ngo.capacity})`
        : "";
    const fullLabel =
      typeof ngo.currentLoad === "number" &&
      typeof ngo.capacity === "number" &&
      ngo.currentLoad >= ngo.capacity
        ? " - Full"
        : "";
    return `${ngo.name}${
      typeLabel ? ` - ${typeLabel}` : ""
    }${cityLabel}${capacityLabel}${fullLabel}`;
  }

  async function saveDonation(id) {
    const donation = donations.find((d) => d.id === id);
    if (!donation) return;

    setSavingId(id);
    try {
      const original = originalMap[id] || {
        status: "created",
        assignedNgoId: "",
        preferredPickupDate: "",
        pickupTimeSlot: "",
        deliveredAt: null,
      };
      const statusChanged = donation.status !== original.status;
      const ngoChanged = donation.assignedNgoId !== original.assignedNgoId;
      const pickupDateChanged = donation.pickupDate !== original.pickupDate;
      const pickupTimeChanged =
        donation.pickupTimeSlot !== original.pickupTimeSlot;
      const pickupChanged = pickupDateChanged || pickupTimeChanged;

      if (pickupChanged && donation.status !== "created") {
        alert("Pickup date/time can’t be changed after inspection.");
        return;
      }

      const updatePayload = {};
      if (statusChanged) {
        updatePayload.status = donation.status;
      }
      if (ngoChanged) {
        updatePayload.assignedNgoId = donation.assignedNgoId || "";
      }
      if (pickupTimeChanged) {
        updatePayload.pickupTimeSlot = donation.pickupTimeSlot || "";
      }
      if (pickupDateChanged) {
        updatePayload.pickupDate = donation.pickupDate || "";
      }
      if (
        donation.inspection?.notes !== original.inspection?.notes
      ) {
        updatePayload["inspection.notes"] =
          donation.inspection?.notes || "";
      }
      if (
        donation.inspection?.hygieneChecked !==
        original.inspection?.hygieneChecked
      ) {
        updatePayload["inspection.hygieneChecked"] =
          !!donation.inspection?.hygieneChecked;
      }
      if (
        donation.inspection?.outcome !== original.inspection?.outcome
      ) {
        updatePayload["inspection.outcome"] =
          donation.inspection?.outcome || null;
      }

      const shouldMarkDelivered =
        statusChanged &&
        donation.status === "delivered" &&
        !original.deliveredAt;

      if (shouldMarkDelivered) {
        updatePayload.deliveredAt = timestamp();
      }

      if (Object.keys(updatePayload).length > 0) {
        await updateDoc(doc(db, "donations", id), updatePayload);
      }

      if (user?.uid) {
        if (statusChanged) {
          await addDoc(collection(db, "auditLogs"), {
            adminId: user.uid,
            donationId: id,
            action: "status_change",
            timestamp: timestamp(),
          });
        }
        if (ngoChanged) {
          await addDoc(collection(db, "auditLogs"), {
            adminId: user.uid,
            donationId: id,
            action: "ngo_assignment",
            timestamp: timestamp(),
          });
        }
        if (pickupChanged) {
          await addDoc(collection(db, "auditLogs"), {
            adminId: user.uid,
            donationId: id,
            action: "pickup_change",
            timestamp: timestamp(),
          });
        }
      }

      if (donation.userId) {
        await updateUserPoints(donation.userId);
        if (statusChanged) {
          await addDoc(collection(db, "notifications"), {
            userId: donation.userId,
            donationId: id,
            message: `Your donation status is now "${donation.status}".`,
            createdAt: timestamp(),
            read: false,
          });
        }
        if (ngoChanged && donation.assignedNgoId) {
          await addDoc(collection(db, "notifications"), {
            userId: donation.userId,
            donationId: id,
            message: "An NGO has been assigned to your donation.",
            createdAt: timestamp(),
            read: false,
          });
        }
      }

      setOriginalMap((prev) => ({
        ...prev,
        [id]: {
          status: donation.status,
          assignedNgoId: donation.assignedNgoId || "",
          pickupDate: donation.pickupDate || "",
          pickupTimeSlot: donation.pickupTimeSlot || "",
          deliveredAt: shouldMarkDelivered ? "set" : original.deliveredAt,
          inspection: {
            notes: donation.inspection?.notes || "",
            hygieneChecked: donation.inspection?.hygieneChecked || false,
            outcome: donation.inspection?.outcome || "",
          },
        },
      }));

      if (shouldMarkDelivered && donation.assignedNgoId) {
        await updateDoc(doc(db, "ngos", donation.assignedNgoId), {
          currentLoad: increment(1),
        });
      }

      // Update public impact stats (admin-only)
      const totalSnap = await getDocs(collection(db, "donations"));
      const totalDonations = totalSnap.docs.length;
      await setDoc(
        doc(db, "impactStats", "public"),
        { totalDonations },
        { merge: true }
      );
      setDonations((prev) =>
        prev.map((d) => (d.id === id ? { ...d, _dirty: false } : d))
      );
    } catch (error) {
      console.error("Failed to update donation:", error);
      alert("Failed to update. Try again.");
    } finally {
      setSavingId(null);
    }
  }

  function handleFilterChange(e) {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  const filteredDonations = donations.filter((d) => {
    if (filters.status && d.status !== filters.status) return false;
    if (filters.pickupType && d.pickupType !== filters.pickupType) return false;
    if (idSearch && !d.id.toLowerCase().includes(idSearch.toLowerCase())) {
      return false;
    }
    return true;
  });

  function handleStoryChange(e) {
    const { name, value, type, checked } = e.target;
    setStoryForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function handlePartnerChange(e) {
    const { name, value } = e.target;
    setPartnerForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handlePartnerSubmit(e) {
    e.preventDefault();
    if (!partnerForm.name || !partnerForm.type || !partnerForm.city) {
      alert("Please fill all required partner fields.");
      return;
    }
    if (!partnerForm.capacity || Number(partnerForm.capacity) <= 0) {
      alert("Capacity must be greater than 0.");
      return;
    }

    setPartnerSaving(true);
    try {
      const newDoc = await addDoc(collection(db, "ngos"), {
        name: partnerForm.name,
        type: partnerForm.type,
        city: partnerForm.city,
        capacity: Number(partnerForm.capacity),
        currentLoad: 0,
        active: true,
        createdAt: timestamp(),
      });
      setNgos((prev) => [
        {
          id: newDoc.id,
          name: partnerForm.name,
          type: partnerForm.type,
          city: partnerForm.city,
          capacity: Number(partnerForm.capacity),
          currentLoad: 0,
          active: true,
        },
        ...prev,
      ]);
      setPartnerForm({ name: "", type: "ngo", city: "", capacity: "" });
    } catch (error) {
      console.error("Failed to create partner:", error);
      alert("Failed to create partner. Try again.");
    } finally {
      setPartnerSaving(false);
    }
  }

  async function handleStorySubmit(e) {
    e.preventDefault();
    if (!storyForm.title || !storyForm.description) {
      alert("Please fill title and description");
      return;
    }

    setStorySaving(true);
    try {
      let imageUrl = "";
      if (storyImageFile) {
        const imageRef = ref(
          storage,
          `impact-stories/${Date.now()}-${storyImageFile.name}`
        );
        await uploadBytes(imageRef, storyImageFile);
        imageUrl = await getDownloadURL(imageRef);
      }

      const newDoc = await addDoc(collection(db, "impactStories"), {
        title: storyForm.title,
        description: storyForm.description,
        imageUrl,
        donorName: storyForm.donorName || "",
        donationId: storyForm.donationId || "",
        published: !!storyForm.published,
        createdAt: timestamp(),
      });
      setStories((prev) => [
        {
          id: newDoc.id,
          title: storyForm.title,
          description: storyForm.description,
          imageUrl,
          donorName: storyForm.donorName || "",
          donationId: storyForm.donationId || "",
          published: !!storyForm.published,
          createdAt: new Date(),
        },
        ...prev,
      ]);
      setStoryForm({
        title: "",
        description: "",
        donorName: "",
        donationId: "",
        published: false,
      });
      setStoryImageFile(null);
      alert("Story created");
    } catch (error) {
      console.error("Failed to create story:", error);
      alert("Failed to create story. Try again.");
    } finally {
      setStorySaving(false);
    }
  }

  async function deleteStory(id) {
    try {
      await deleteDoc(doc(db, "impactStories", id));
      setStories((prev) => prev.filter((s) => s.id !== id));
    } catch (error) {
      console.error("Failed to delete story:", error);
      alert("Failed to delete story. Try again.");
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h2 className="admin-title">Admin – Donations</h2>
        <button type="button" className="admin-btn admin-btn-muted" onClick={logout}>
          Log out
        </button>
      </div>
      <div className="admin-filters">
        <input
          type="text"
          placeholder="Search by Donation ID"
          value={idSearch}
          onChange={(e) => setIdSearch(e.target.value)}
          className="admin-input"
        />
        <label>
          Status:
          <select
            name="status"
            value={filters.status}
            onChange={handleFilterChange}
          >
            <option value="">All</option>
            <option value="created">created</option>
            <option value="inspected">inspected</option>
            <option value="delivered">delivered</option>
          </select>
        </label>
        <label>
          Pickup Type:
          <select
            name="pickupType"
            value={filters.pickupType}
            onChange={handleFilterChange}
          >
            <option value="">All</option>
            <option value="pickup">pickup</option>
            <option value="dropoff">dropoff</option>
          </select>
        </label>
        <button
          type="button"
          onClick={() => setFilters({ status: "", pickupType: "" })}
          className="admin-btn admin-btn-muted"
        >
          Clear Filters
        </button>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Item Category</th>
            <th>Condition</th>
            <th>Quantity</th>
            <th>City</th>
            <th>Pincode</th>
            <th>Pickup Type</th>
            <th>Preferred Pickup Date & Time (Pickup only)</th>
            <th>Anonymous</th>
            <th>Status</th>
            <th>Inspection Notes</th>
            <th>Hygiene Checked</th>
            <th>Inspection Outcome</th>
            <th>Assign To (Shelter / NGO / Rescuer / Foster)</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredDonations.map((d) => (
            <tr key={d.id}>
              <td>{d.id}</td>
              <td>{d.itemCategory}</td>
              <td>{d.condition}</td>
              <td>{d.quantity}</td>
              <td>{d.city}</td>
              <td>{d.pincode}</td>
              <td>{d.pickupType}</td>
              <td>
                {d.pickupType === "dropoff"
                  ? "N/A (drop-off)"
                  : d.pickupDate
                  ? `${d.pickupDate}${
                      d.pickupTimeSlot
                        ? ` (${d.pickupTimeSlot})`
                        : " (Time slot not selected)"
                    }`
                  : "Not provided"}
              </td>
              <td>{d.anonymousDonation ? "Yes" : "No"}</td>
              <td>
                <div className="admin-cell-stack">
                  <select
                    value={d.status}
                    onChange={(e) => updateField(d.id, "status", e.target.value)}
                    className="admin-select"
                  >
                    <option value="created">created</option>
                    <option value="inspected">inspected</option>
                    <option value="delivered">delivered</option>
                  </select>
                  <span
                    className={`admin-badge admin-badge-${d.status || "created"}`}
                  >
                    {d.status || "created"}
                  </span>
                </div>
              </td>
              <td>
                <input
                  type="text"
                  value={d.inspection?.notes || ""}
                  onChange={(e) =>
                    updateField(d.id, "inspection.notes", e.target.value)
                  }
                  placeholder="Add notes"
                  className="admin-input"
                />
              </td>
              <td>
                <input
                  type="checkbox"
                  checked={!!d.inspection?.hygieneChecked}
                  onChange={(e) =>
                    updateField(
                      d.id,
                      "inspection.hygieneChecked",
                      e.target.checked
                    )
                  }
                />
              </td>
              <td>
                <div className="admin-cell-stack">
                  <select
                    value={d.inspection?.outcome || ""}
                    onChange={(e) =>
                      updateField(d.id, "inspection.outcome", e.target.value)
                    }
                    className="admin-select"
                  >
                    <option value="">Select outcome</option>
                    <option value="reuse">Reuse</option>
                    <option value="repair">Repair</option>
                    <option value="recycle">Recycle</option>
                  </select>
                  <span className="admin-badge admin-badge-outcome">
                    {d.inspection?.outcome || "pending"}
                  </span>
                </div>
              </td>
              <td>
                <div className="admin-cell-stack">
                  <select
                    value={d.assignedNgoId || ""}
                    onChange={(e) =>
                      updateField(d.id, "assignedNgoId", e.target.value)
                    }
                    className="admin-select"
                  >
                    <option value="">
                      {ngos.length === 0 ? "No NGOs found" : "Select NGO"}
                    </option>
                    {ngos.map((n) => (
                      <option
                        key={n.id}
                        value={n.id}
                        disabled={
                          typeof n.currentLoad === "number" &&
                          typeof n.capacity === "number" &&
                          n.currentLoad >= n.capacity
                        }
                      >
                        {formatPartnerLabel(n)}
                      </option>
                    ))}
                  </select>
                  <div className="admin-muted">
                    {formatPartnerLabel(
                      ngos.find((n) => n.id === d.assignedNgoId)
                    )}
                  </div>
                </div>
              </td>
              <td>
                {d._dirty ? (
                  <button
                    onClick={() => saveDonation(d.id)}
                    disabled={savingId === d.id}
                    className="admin-btn"
                  >
                    {savingId === d.id ? "Saving..." : "Save Changes"}
                  </button>
                ) : (
                  <span className="admin-muted">Saved</span>
                )}
              </td>
            </tr>
          ))}
          {filteredDonations.length === 0 && (
            <tr>
              <td colSpan="14">No donations found.</td>
            </tr>
          )}
        </tbody>
        </table>
      </div>

      <h3 className="admin-subtitle">Create Partner</h3>
      <form onSubmit={handlePartnerSubmit} className="admin-story-form">
        <input
          type="text"
          name="name"
          placeholder="Name"
          value={partnerForm.name}
          onChange={handlePartnerChange}
          className="admin-input"
        />
        <select
          name="type"
          value={partnerForm.type}
          onChange={handlePartnerChange}
          className="admin-select"
        >
          <option value="ngo">NGO</option>
          <option value="shelter">Shelter</option>
          <option value="rescuer">Rescuer</option>
          <option value="foster">Foster</option>
        </select>
        <input
          type="text"
          name="city"
          placeholder="City"
          value={partnerForm.city}
          onChange={handlePartnerChange}
          className="admin-input"
        />
        <input
          type="number"
          name="capacity"
          placeholder="Capacity"
          min="1"
          value={partnerForm.capacity}
          onChange={handlePartnerChange}
          className="admin-input"
        />
        <button type="submit" disabled={partnerSaving} className="admin-btn">
          {partnerSaving ? "Saving..." : "Create Partner"}
        </button>
      </form>

      <h3 className="admin-subtitle">Create Impact Story</h3>
      <form onSubmit={handleStorySubmit} className="admin-story-form">
        <input
          type="text"
          name="title"
          placeholder="Story title"
          value={storyForm.title}
          onChange={handleStoryChange}
          className="admin-input"
        />
        <input
          type="text"
          name="donorName"
          placeholder="Donor name (optional)"
          value={storyForm.donorName}
          onChange={handleStoryChange}
          className="admin-input"
        />
        <input
          type="text"
          name="donationId"
          placeholder="Donation ID (optional)"
          value={storyForm.donationId}
          onChange={handleStoryChange}
          className="admin-input"
        />
        <textarea
          name="description"
          placeholder="Story description"
          value={storyForm.description}
          onChange={handleStoryChange}
          className="admin-input"
        />
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setStoryImageFile(e.target.files[0])}
        />
        <label>
          <input
            type="checkbox"
            name="published"
            checked={!!storyForm.published}
            onChange={handleStoryChange}
          />
          Published
        </label>
        <button type="submit" disabled={storySaving} className="admin-btn">
          {storySaving ? "Saving..." : "Create Story"}
        </button>
      </form>

      <h3 className="admin-subtitle">Existing Stories</h3>
      {stories.length === 0 ? (
        <p>No stories yet.</p>
      ) : (
        <ul className="admin-story-list">
          {stories.map((s) => (
            <li key={s.id}>
              <strong>{s.title}</strong>{" "}
              <span className="admin-muted">
                {s.published ? "(Published)" : "(Unpublished)"}
              </span>
              {!s.published && (
                <button
                  type="button"
                  onClick={() => deleteStory(s.id)}
                  className="admin-btn admin-btn-muted"
                >
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
