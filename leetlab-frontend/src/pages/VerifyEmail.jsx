import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import "./VerifyEmail.css"; // Make sure this file is created and linked

const VerifyEmail = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const verify = async () => {
      try {
        const res = await axios.get(`http://localhost:8080/api/v1/auth/verify/${token}`);
        if (res.status === 200) {
          setStatus("success");
          setTimeout(() => navigate("/"), 3000); // Redirect after success
        } else {
          setStatus("error");
        }
      } catch (err) {
        setStatus("error");
      }
    };

    if (token) verify();
  }, [token, navigate]);

  return (
    <div className="verify-container">
      {status === "loading" && (
        <div className="loader-wrapper">
          <div className="loader"></div>
          <p>Verifying your email, please wait...</p>
        </div>
      )}

      {status === "success" && (
        <div className="success-wrapper">
          <div className="checkmark-circle">
            <div className="background"></div>
            <div className="checkmark draw"></div>
          </div>
          <h2>Email Verified Successfully!</h2>
          <p>Redirecting to login...</p>
        </div>
      )}

      {status === "error" && (
        <div className="error-wrapper">
          <h2>⚠️ Verification Failed</h2>
          <p>The verification link is invalid or has expired.</p>
        </div>
      )}
    </div>
  );
};

export default VerifyEmail;
