import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./Login.css";

const Login = () => {
  const [darkMode, setDarkMode] = useState(false);
  const navigate = useNavigate();

  const toggleMode = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle("dark", !darkMode);
  };

  const handleLogin = (e) => {
    e.preventDefault();

    toast.success("Login successful!");
    setTimeout(() => {
      navigate("/dashboard");
    }, 2000);
  };

  const handleGoogleLogin = () => {
    window.location.href = "http://localhost:8080/auth/google";
  };

  const handleDiscordLogin = () => {
    window.location.href = "http://localhost:8080/auth/discord";
  };

  return (
    <div className={`login-container ${darkMode ? "dark" : ""}`}>
      <div className="login-card">
        <button className="toggle-mode" onClick={toggleMode}>
          {darkMode ? "🌞 Light Mode" : "🌙 Dark Mode"}
        </button>

        <h2>Welcome to LeetLab</h2>
        <p>Login to continue</p>

        <form className="login-form" onSubmit={handleLogin}>
          <input type="email" placeholder="Email address" required />
          <input type="password" placeholder="Password" required />
          <button type="submit" className="login-button">Login</button>
        </form>

        <div className="divider">OR</div>

        <div className="oauth-buttons">
          <button className="oauth-btn" onClick={handleGoogleLogin}>
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/4/4a/Logo_2013_Google.png"
              alt="Google"
            />
            Sign in with Google
          </button>

          <button className="oauth-btn" onClick={handleDiscordLogin}>
            <img
              src="https://upload.wikimedia.org/wikipedia/en/9/98/Discord_logo.svg"
              alt="Discord"
            />
            Sign in with Discord
          </button>
        </div>
      </div>

      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
};

export default Login;
