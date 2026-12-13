import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./EditProfile.css";
import RequireAuth from "../components/RequireAuth";
import AccountSettings from "../components/AccountSettings";
import { authHeaders, getStoredUser, updateStoredUser } from "../auth";

function EditProfileContent() {
  const navigate = useNavigate();
  const userId = getStoredUser()?.id;

  const [form, setForm] = useState({
    name: "",
    bio: "",
    school: "",
    city: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/users/me", { headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        setForm({
          name: data.name || "",
          bio: data.bio || "",
          school: data.school || "",
          city: data.city || "",
        });
      })
      .catch(() => setError("Could not load your profile."))
      .finally(() => setLoading(false));
  }, [userId]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/users/me", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        const updated = await res.json();
        updateStoredUser({ name: updated.name, photo: updated.photo });
        navigate("/app/profile");
      } else {
        setError((await res.json()).error);
      }
    } catch {
      setError("Could not save your changes.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="edit-profile-page">Loading...</div>;

  return (
    <div className="edit-profile-page">
      <h2>Edit Profile Details</h2>
      <form className="edit-profile-card" onSubmit={handleSubmit}>
        <label className="edit-profile-label">
          Full Name
          <input
            className="edit-profile-input"
            type="text"
            name="name"
            maxLength={100}
            value={form.name}
            onChange={handleChange}
            required
          />
        </label>

        <label className="edit-profile-label">
          Bio
          <textarea
            className="edit-profile-textarea"
            name="bio"
            maxLength={500}
            rows="3"
            value={form.bio}
            onChange={handleChange}
          />
        </label>

        <label className="edit-profile-label">
          School / University
          <input
            className="edit-profile-input"
            type="text"
            name="school"
            maxLength={100}
            value={form.school}
            onChange={handleChange}
          />
        </label>

        <label className="edit-profile-label">
          City
          <input
            className="edit-profile-input"
            type="text"
            name="city"
            maxLength={100}
            value={form.city}
            onChange={handleChange}
          />
        </label>

        {error && <p className="edit-profile-error">{error}</p>}

        <div className="edit-profile-actions">
          <button
            type="submit"
            className="edit-profile-primary-btn"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
          <button
            type="button"
            className="edit-profile-cancel-btn"
            onClick={() => navigate("/app/profile")}
          >
            Cancel
          </button>
        </div>
      </form>

      <AccountSettings />
    </div>
  );
}

// Guests are sent to the login page.
export default function EditProfile() {
  return (
    <RequireAuth>
      <EditProfileContent />
    </RequireAuth>
  );
}
