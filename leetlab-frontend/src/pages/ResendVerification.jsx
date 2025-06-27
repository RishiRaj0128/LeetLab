import React, { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import "./ResendVerification.css";

const ResendVerification = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleResend = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post(
        "http://localhost:8080/api/v1/auth/resend-verification",
        { email },
        { withCredentials: true }
      );
      toast.success(response.data.message || "Verification email resent!");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to resend verification email"
      );
    }
    setLoading(false);
  };

  return (
    <div className="resend-verification-container">
      <form onSubmit={handleResend} className="resend-card">
        <h2>Resend Verification Email</h2>
        <p>Enter your email address to receive a new verification link.</p>

        <input
          type="email"
          placeholder="Your email address"
          value={email}
          required
          onChange={(e) => setEmail(e.target.value)}
        />

        <button type="submit" disabled={loading}>
          {loading ? "Sending..." : "Resend Email"}
        </button>
      </form>
    </div>
  );
};

export default ResendVerification;
