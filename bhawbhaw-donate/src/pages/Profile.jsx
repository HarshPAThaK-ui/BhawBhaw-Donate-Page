import { useEffect, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, timestamp } from "../firebase";
import { useAuth } from "../AuthContext";
import "./Profile.css";

export default function Profile() {
  const { user, authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [initialForm, setInitialForm] = useState({
    name: "",
    email: "",
    mobile: "",
  });
  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
  });

  useEffect(() => {
    async function fetchProfile() {
      if (authLoading) return;
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const ref = doc(db, "users", user.uid);
        const snap = await getDoc(ref);
        const data = snap.exists() ? snap.data() : {};
        setForm({
          name: data.name || "",
          email: user.email || data.email || "",
          mobile: data.mobile || "",
        });
        setInitialForm({
          name: data.name || "",
          email: user.email || data.email || "",
          mobile: data.mobile || "",
        });
        setIsEditing(false);
        setSavedMsg("");
      } catch (error) {
        console.error("Failed to load profile:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, [user, authLoading]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!user) return;

    setSavedMsg("");
    setSaving(true);
    try {
      await setDoc(
        doc(db, "users", user.uid),
        {
          name: form.name,
          email: user.email || form.email,
          mobile: form.mobile,
          updatedAt: timestamp(),
        },
        { merge: true }
      );
      setIsEditing(false);
      setSavedMsg("Profile saved successfully");
      setInitialForm({
        name: form.name,
        email: user.email || form.email,
        mobile: form.mobile,
      });
      setTimeout(() => {
        setSavedMsg("");
      }, 2500);
    } catch (error) {
      console.error("Failed to save profile:", error);
      alert("Failed to save profile. Try again.");
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || loading) return <p>Loading profile...</p>;
  if (!user) return <p>Please log in to view your profile.</p>;

  const hasChanges =
    form.name !== initialForm.name || form.mobile !== initialForm.mobile;

  return (
    <div className="profile-page">
      <h2 className="profile-title">My Profile</h2>
      <form onSubmit={handleSave} className="card profile-form">
        <div className="field">
          <label>Name</label>
          <input
            type="text"
            name="name"
            placeholder="Name"
            value={form.name}
            onChange={handleChange}
            className="input"
            disabled={!isEditing}
          />
        </div>
        <div className="field">
          <label>Email</label>
          <input
            type="email"
            name="email"
            value={form.email}
            readOnly
            className="input profile-disabled"
          />
        </div>
        <div className="field">
          <label>Mobile</label>
          <input
            type="text"
            name="mobile"
            placeholder="Mobile"
            value={form.mobile}
            onChange={handleChange}
            className="input"
            disabled={!isEditing}
          />
        </div>
        {savedMsg && (
          <div className="profile-msg" role="status" aria-live="polite">
            {savedMsg}
          </div>
        )}
        {isEditing ? (
          <button
            type="submit"
            disabled={saving || !hasChanges}
            className="btn btn-primary"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-muted"
            onClick={() => {
              setIsEditing(true);
              setSavedMsg("");
            }}
          >
            Edit Profile
          </button>
        )}
      </form>
    </div>
  );
}
