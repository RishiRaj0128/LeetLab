import React, { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { motion } from "framer-motion";
import { toast } from "react-toastify";
import { ThemeContext } from "../context/ThemeContext.jsx";
import "./Dashboard.css";

const Dashboard = () => {
  const navigate = useNavigate();
  const { darkMode, toggleTheme } = useContext(ThemeContext);

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get("/api/v1/auth/me", { withCredentials: true });

        if (res.data?.user) {
          setUser(res.data.user);
          toast.success(`Welcome back, ${res.data.user.name}!`, { autoClose: 1500 });
        } else {
          throw new Error("User data not found");
        }
      } catch (err) {
        console.error("[DASHBOARD] Session error:", err.message);
        toast.error("Session expired. Please login again.");
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await axios.post("/api/v1/auth/logout", {}, { withCredentials: true });
      toast.info("Logged out successfully");
      navigate("/");
    } catch (error) {
      console.error("[LOGOUT] Failed:", error);
      toast.error("Logout failed");
    }
  };

  if (loading) return <div className="loading">Loading your dashboard...</div>;
  if (!user) return null;

  return (
    <div className={`dashboard-container ${darkMode ? "dark" : ""}`}>
      <header className="dashboard-header">
        <div className="profile-info">
          <img
            src={`https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`}
            alt="avatar"
            className="profile-avatar"
          />
          <div>
            <h1>Hi, {user.name} 👋</h1>
            <p>{user.email} — <strong>{user.role}</strong></p>
          </div>
        </div>

        <div className="header-actions">
          <button onClick={toggleTheme} className="theme-toggle-btn">
            {darkMode ? "🌞 Light" : "🌙 Dark"}
          </button>
          <button className="logout-btn" onClick={handleLogout}>
            🚪 Logout
          </button>
        </div>
      </header>

      <motion.h2
        className="dashboard-heading"
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        🔥 Your Dashboard
      </motion.h2>

      <div className="dashboard-grid">
        {["Your Progress", "Recommendations", "Community", "Resources"].map((title, i) => (
          <motion.div
            className="dashboard-card"
            key={i}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.2 }}
          >
            <h3>{title}</h3>
            <p>This is dynamic content from your dashboard.</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
