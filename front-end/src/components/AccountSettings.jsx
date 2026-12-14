import { useState } from "react";
import { authHeaders, clearSession } from "../auth";

export default function AccountSettings() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");

  async function send(url, method, body) {
    const res = await fetch(url, {
      method,
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(body),
    });
    if (!res.ok) setMessage((await res.json()).error);
    return res.ok;
  }

  async function changePassword(e) {
    e.preventDefault();
    if (await send("/api/users/me/password", "PUT", { currentPassword, newPassword })) {
      setMessage("Password changed.");
    }
  }

  async function deleteAccount() {
    if (!window.confirm("Delete your account? This cannot be undone.")) return;
    if (await send("/api/users/me", "DELETE", { password: currentPassword })) {
      clearSession();
      window.location.assign("/");
    }
  }

  return (
    <form className="edit-profile-card account-card" onSubmit={changePassword}>
      <h3>Password and Account</h3>
      <input className="edit-profile-input" type="password" placeholder="Current password"
        value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
      <input className="edit-profile-input" type="password" placeholder="New password (8+ characters)"
        value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={8} required />
      {message && <p role="status">{message}</p>}
      <button type="submit" className="edit-profile-primary-btn">Change Password</button>
      <button type="button" className="edit-profile-cancel-btn" onClick={deleteAccount}>
        Delete Account
      </button>
    </form>
  );
}
