import React, { useState } from "react";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./register.css";

// Zod schema (password removed — backend handles it)
const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  username: z.string().min(3, "Username must be at least 3 characters"),
  email: z.string().email("Invalid email address"),
});

// Optional: Password strength UI helper
const getPasswordStrength = (password) => {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  const levels = ["Very Weak", "Weak", "Moderate", "Strong", "Very Strong"];
  return { label: levels[score], score };
};

const Register = () => {
  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState(null);
  const [passwordStrength, setPasswordStrength] = useState({ label: "", score: 0 });
  const [darkMode, setDarkMode] = useState(false);
  const navigate = useNavigate();

  const toggleMode = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle("dark", !darkMode);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });

    if (name === "password") {
      setPasswordStrength(getPasswordStrength(value));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBanner(null);
    setErrors({});

    const result = schema.safeParse(form);
    if (!result.success) {
      const fieldErrors = {};
      result.error.issues.forEach((issue) => {
        fieldErrors[issue.path[0]] = issue.message;
      });
      setErrors(fieldErrors);
      setBanner({ type: "error", message: "Please correct the errors below." });
      return;
    }

    try {
      const res = await axios.post("http://localhost:8080/api/v1/auth/register", form, {
        withCredentials: true,
      });

      setBanner({
        type: "success",
        message: res.data.message || "Registration successful! Redirecting...",
      });
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setBanner({
        type: "error",
        message: err.response?.data?.message || "Registration failed",
      });
    }
  };

  return (
    <div className={`register-container ${darkMode ? "dark" : ""}`}>
      <div className="form-card">
        <button className="toggle-mode" onClick={toggleMode}>
          {darkMode ? "🌞 Light Mode" : "🌙 Dark Mode"}
        </button>

        <h2>Create Your Account</h2>

        {banner && (
          <div className={`validation-banner ${banner.type}`}>
            {banner.message}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <input
            name="name"
            type="text"
            placeholder="Full Name"
            value={form.name}
            onChange={handleChange}
          />
          {errors.name && <div className="input-error">{errors.name}</div>}

          <input
            name="username"
            type="text"
            placeholder="Username"
            value={form.username}
            onChange={handleChange}
          />
          {errors.username && <div className="input-error">{errors.username}</div>}

          <input
            name="email"
            type="email"
            placeholder="Email Address"
            value={form.email}
            onChange={handleChange}
          />
          {errors.email && <div className="input-error">{errors.email}</div>}

          <input
            name="password"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
          />

          {form.password && (
            <div className="password-strength">
              Password Strength: {passwordStrength.label}
            </div>
          )}

          <button type="submit" className="register-btn">
            Register
          </button>
        </form>
      </div>
    </div>
  );
};

export default Register;
