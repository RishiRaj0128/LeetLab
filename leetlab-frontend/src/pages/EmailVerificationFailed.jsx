import React from "react";
import { useNavigate } from "react-router-dom";
import "./EmailVerificationFailed.css";

const EmailVerificationFailed = () => {
  const navigate = useNavigate();

  return (
    <div className="verification-failed-container">
      <div className="failed-card">
        <div className="icon">❌</div>
        <h2>Verification Failed</h2>
        <p>Your email verification link may have expired or is invalid.</p>
        <button onClick={() => navigate("/resend-verification")}>
          Resend Verification Email
        </button>
      </div>
    </div>
  );
};

export default EmailVerificationFailed;
