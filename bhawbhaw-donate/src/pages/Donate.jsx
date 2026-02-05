import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { db, storage, timestamp } from "../firebase";
import { collection, addDoc, doc, getDoc, setDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import "./Donate.css";

export default function Donate() {
  const navigate = useNavigate();
  const { user, authLoading } = useAuth();

  const [form, setForm] = useState({
    itemCategory: "",
    condition: "",
    quantity: 1,
    city: "",
    pincode: "",
    name: "",
    email: "",
    pickupType: "",
    pickupDate: "",
    pickupTimeSlot: "",
    anonymousDonation: false,
    status: "created",
    expiryDate: "",
    mobileNumber: "",
  });

  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    const nextValue = type === "checkbox" ? checked : value;
    const nextForm = {
      ...form,
      [name]: nextValue,
    };
    if (name === "anonymousDonation" && nextValue === true) {
      nextForm.mobileNumber = "";
      nextForm.name = "";
      nextForm.email = user?.email || "";
      setErrors((prev) => ({
        ...prev,
        name: "",
        email: "",
        mobileNumber: "",
      }));
    }
    setForm(nextForm);
  }

  useEffect(() => {
    async function loadProfile() {
      if (authLoading) return;
      if (!user) return;

      try {
        const ref = doc(db, "users", user.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data();
          setForm((prev) => ({
            ...prev,
            name: data.name || prev.name,
            email: user.email || data.email || prev.email,
            mobileNumber: data.mobile || prev.mobileNumber,
          }));
        }
      } catch (error) {
        console.error("Failed to load profile:", error);
      }
    }

    loadProfile();
  }, [user, authLoading]);

  async function handleSubmit(e) {
    e.preventDefault();

    const newErrors = {};

    if (!form.itemCategory) newErrors.itemCategory = "Category is required.";
    if (!form.condition) newErrors.condition = "Condition is required.";
    if (!form.quantity || Number(form.quantity) <= 0) {
      newErrors.quantity = "Quantity must be greater than 0.";
    }
    if (!form.city) newErrors.city = "City is required.";
    if (!form.pincode) newErrors.pincode = "Pincode is required.";
    if (!form.pickupType) newErrors.pickupType = "Pickup type is required.";

    if (form.pickupType === "pickup" && !form.pickupTimeSlot) {
      newErrors.pickupTimeSlot = "Please select a pickup time slot.";
    }

    if (!form.anonymousDonation) {
      if (!form.name) {
        newErrors.name = "Name is required.";
      }
      if (!form.email) {
        newErrors.email = "Email is required.";
      } else if (!/^\S+@\S+\.\S+$/.test(form.email)) {
        newErrors.email = "Enter a valid email.";
      }
      if (!form.mobileNumber) {
        newErrors.mobileNumber = "Mobile number is required.";
      } else if (!/^\d{10}$/.test(form.mobileNumber)) {
        newErrors.mobileNumber = "Mobile number must be 10 digits.";
      }
    } else if (form.mobileNumber && !/^\d{10}$/.test(form.mobileNumber)) {
      newErrors.mobileNumber = "Mobile number must be 10 digits.";
    }

    if (form.itemCategory === "food") {
      if (!form.expiryDate) {
        newErrors.expiryDate = "Expiry date is required for food.";
      } else {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const expiry = new Date(form.expiryDate);
        if (expiry <= today) {
          newErrors.expiryDate = "Expiry date must be in the future.";
        }
      }
      if (form.condition !== "new") {
        newErrors.condition = "Food must be new (unopened).";
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});

    setLoading(true);

    try {
      let imageUrl = "";
      const userId = authLoading ? null : user?.uid || null;

      if (imageFile) {
        const imageRef = ref(
          storage,
          `donations/${Date.now()}-${imageFile.name}`
        );
        await uploadBytes(imageRef, imageFile);
        imageUrl = await getDownloadURL(imageRef);
      }

      const docRef = await addDoc(collection(db, "donations"), {
        ...form,
        quantity: Number(form.quantity),
        imageUrl,
        userId,
        expiryDate: form.itemCategory === "food" ? form.expiryDate : null,
        status: "created",
        createdAt: timestamp(),
      });

      if (userId && !form.anonymousDonation) {
        await setDoc(
          doc(db, "users", userId),
          {
            name: form.name || "",
            email: user?.email || "",
            mobile: form.mobileNumber || "",
            updatedAt: timestamp(),
          },
          { merge: true }
        );
      }

      navigate("/success", {
        state: {
          donationId: docRef.id,
          pickupType: form.pickupType,
          pickupDate: form.pickupDate || "",
          pickupTimeSlot: form.pickupTimeSlot || "",
          anonymousDonation: !!form.anonymousDonation,
        },
      });
    } catch (error) {
      console.error(error);
      alert("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="donate-page">
      <section className="donate-hero">
        <p className="donate-hero-tagline">Because love should never go to waste</p>
        <h2>Donate Pet Product</h2>
        <p className="donate-hero-subtext">
          Your pet’s old comfort, another pet’s new hope
        </p>
        <p className="donate-hero-note">Luxury with heart.</p>
      </section>

      <div className="donate-links">
        <Link to="/auth">Login or Register</Link>
        <span>•</span>
        <Link to="/my-donations">My Donations</Link>
      </div>

      <form onSubmit={handleSubmit} className="card">
        <div className="form-section">
          <h3 className="form-title">Item Details</h3>
          <select name="itemCategory" onChange={handleChange} className="input">
            <option value="">Select Category</option>
            <option value="bed">Bed</option>
            <option value="bowl">Bowl</option>
            <option value="leash">Leash</option>
            <option value="toy">Toy</option>
            <option value="carrier">Carrier</option>
            <option value="grooming">Grooming</option>
            <option value="food">Food</option>
          </select>
          {errors.itemCategory && (
            <p className="error">{errors.itemCategory}</p>
          )}

          <div className="radio-group">
            <label>
              <input
                type="radio"
                name="condition"
                value="new"
                onChange={handleChange}
              />{" "}
              New
            </label>
            <label>
              <input
                type="radio"
                name="condition"
                value="good"
                onChange={handleChange}
              />{" "}
              Good
            </label>
            <label>
              <input
                type="radio"
                name="condition"
                value="usable"
                onChange={handleChange}
              />{" "}
              Usable
            </label>
          </div>
          {errors.condition && <p className="error">{errors.condition}</p>}

          <input
            type="number"
            name="quantity"
            min="1"
            value={form.quantity}
            onChange={handleChange}
            placeholder="Quantity"
            className="input"
          />
          {errors.quantity && <p className="error">{errors.quantity}</p>}

          <input
            type="text"
            name="city"
            placeholder="City"
            onChange={handleChange}
            className="input"
          />
          {errors.city && <p className="error">{errors.city}</p>}

          <input
            type="text"
            name="pincode"
            placeholder="Pincode"
            onChange={handleChange}
            className="input"
          />
          {errors.pincode && <p className="error">{errors.pincode}</p>}
        </div>

        <div className="form-section">
          <h3 className="form-title">Pickup / Drop-off</h3>
          <div className="radio-group">
            <label>
              <input
                type="radio"
                name="pickupType"
                value="pickup"
                onChange={handleChange}
              />{" "}
              Pickup
            </label>
            <label>
              <input
                type="radio"
                name="pickupType"
                value="dropoff"
                onChange={handleChange}
              />{" "}
              Dropoff
            </label>
          </div>
          {errors.pickupType && <p className="error">{errors.pickupType}</p>}

          <input
            type="date"
            name="pickupDate"
            onChange={handleChange}
            disabled={form.status !== "created"}
            className="input"
          />

          {form.pickupType === "pickup" && (
            <select
              name="pickupTimeSlot"
              onChange={handleChange}
              disabled={form.status !== "created"}
              className="input"
            >
              <option value="">Select Pickup Time Slot</option>
              <option value="9–12">9–12</option>
              <option value="12–3">12–3</option>
              <option value="3–6">3–6</option>
            </select>
          )}
          {errors.pickupTimeSlot && (
            <p className="error">{errors.pickupTimeSlot}</p>
          )}
          {form.status !== "created" && (
            <p>Pickup date/time can’t be changed after inspection.</p>
          )}

          {form.itemCategory === "food" && (
            <div className="field">
              <label>
                Expiry Date (Food only)
                <input
                  type="date"
                  name="expiryDate"
                  min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
                  onChange={handleChange}
                  className="input"
                />
              </label>
              {errors.expiryDate && (
                <p className="error">{errors.expiryDate}</p>
              )}
            </div>
          )}
        </div>

        <div className="form-section">
          <h3 className="form-title">Donor Details</h3>
          <label>
            <input
              type="checkbox"
              name="anonymousDonation"
              onChange={handleChange}
            />{" "}
            Donate Anonymously
          </label>

          <input
            type="text"
            name="name"
            placeholder="Full Name"
            value={form.name}
            onChange={handleChange}
            className="input"
          />
          {errors.name && <p className="error">{errors.name}</p>}

          <input
            type="email"
            name="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            readOnly={!!user}
            className="input"
          />
          {errors.email && <p className="error">{errors.email}</p>}

          <input
            type="text"
            name="mobileNumber"
            placeholder="Mobile Number"
            value={form.mobileNumber}
            onChange={handleChange}
            disabled={form.anonymousDonation}
            className="input"
          />
          {errors.mobileNumber && <p className="error">{errors.mobileNumber}</p>}

          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImageFile(e.target.files[0])}
            className="input"
          />
        </div>

        <div className="donate-actions">
          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? "Submitting..." : "Donate Now"}
          </button>
        </div>
      </form>
    </div>
  );
}
