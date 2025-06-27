import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Particles from "react-tsparticles";
import { loadFull } from "tsparticles";
import "./LandingPage.css";

const LandingPage = () => {
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(false);

  const toggleTheme = () => {
    setDarkMode((prev) => !prev);
    document.body.classList.toggle("dark-mode", !darkMode);
  };

  const particlesInit = useCallback(async (engine) => {
    await loadFull(engine);
  }, []);

  const particlesOptions = {
    fullScreen: { enable: true, zIndex: 0 },
    background: { color: darkMode ? "#0f172a" : "#f8fafc" },
    particles: {
      number: { value: 60 },
      size: { value: 3 },
      move: { enable: true, speed: 1 },
      color: { value: darkMode ? "#38bdf8" : "#6366f1" },
      links: {
        enable: true,
        color: darkMode ? "#38bdf8" : "#6366f1",
        distance: 150,
      },
    },
  };

  useEffect(() => {
    document.body.classList.toggle("dark-mode", darkMode);
  }, [darkMode]);

  return (
    <div className={`landing-container ${darkMode ? "dark" : "light"}`}>
      <Particles id="tsparticles" init={particlesInit} options={particlesOptions} />

      <div className="landing-content">
        <button onClick={toggleTheme} className="theme-toggle">
          {darkMode ? "🌞 Light Mode" : "🌙 Dark Mode"}
        </button>
        <h1 className="title">LeetLab</h1>
        <p className="subtitle">
          Your Personalized Coding Companion — Practice, Learn & Grow.
        </p>
        <div className="button-group">
          <button className="btn login" onClick={() => navigate("/login")}>🚀 Login</button>
          <button className="btn register" onClick={() => navigate("/register")}>✍️ Register</button>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;