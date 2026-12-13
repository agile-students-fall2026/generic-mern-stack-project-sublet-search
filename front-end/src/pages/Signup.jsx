import { useState } from "react";
import Header from "../components/Header";
import TextField from "../components/TextField";
import {useNavigate} from "react-router-dom";
import { saveSession } from "../auth";

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD = 8;

export default function SignUp(props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSignUp(e) {
    e.preventDefault();
    setError("")

    if (!EMAIL_FORMAT.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    if (password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match!");
      return;
    }

    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Sign up failed.");
      return;
    }

    const user = saveSession(data);
    if (props.onSignUp) {
      props.onSignUp(user);
    }
    navigate("/app/explore");
  }

  return (
    <div>
      <Header />
      <div className="page">
        <div className="card">
          <h2>Sign Up</h2>
          <form onSubmit={handleSignUp}>
            <TextField 
              label="Name" 
              required
              maxLength={100}
              autoComplete="name"
              value={name} 
              onChange={(e) => setName(e.target.value)} 
            />
            <TextField 
              label="Email" 
              type="email" 
              required
              maxLength={254}
              autoComplete="email"
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
            />
            <TextField 
              label="Password" 
              type="password" 
              required
              minLength={MIN_PASSWORD}
              maxLength={72}
              autoComplete="new-password"
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
            />
            <TextField 
              label="Confirm Password" 
              type="password" 
              required
              maxLength={72}
              autoComplete="new-password"
              value={confirmPassword} 
              onChange={(e) => setConfirmPassword(e.target.value)} 
            />
            {error && <p style={{ color: "red", marginBottom: "10px" }}>{error}</p>}
            <button type="submit" className="btn primary">
              Sign Up
            </button>
          </form>
          
          <p className="switch-text">
            Already have an account?{" "}
            <button className="link" onClick={() => navigate("/")}>
              Login
            </button>
          </p>

          <div style={{ marginTop: "15px", textAlign: "center" }}>
            <button className="btn secondary" onClick={() => navigate("/app/explore")}>
              Continue as a Guest
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
