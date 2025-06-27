import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

// Pages
import LandingPage from "./pages/LandingPage.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";
import EmailVerificationFailed from "./pages/EmailVerificationFailed.jsx";
import ResendVerification from "./pages/ResendVerification.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import ChangePassword from "./pages/ChangePassword.jsx";
import MyProfile from "./pages/MyProfile.jsx";
import PublicProfile from "./pages/PublicProfile.jsx";

// Context and Components
import { ThemeProvider } from "./context/ThemeContext";
import { UserProvider } from "./context/UserContext"; // ✅ Optional: add only if using useUser()
import ProtectedRoute from "./components/ProtectedRoute.jsx";

// Toastify
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function App() {
  return (
    <ThemeProvider>
      <UserProvider> {/* ✅ Optional: Remove if not using useUser() */}
        <Router>
          <div className="app">
            <Routes>
              {/* 🔵 Public: Landing */}
              <Route path="/" element={<LandingPage />} />

              {/* 🔐 Auth */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/verify/:token" element={<VerifyEmail />} />
              <Route path="/email-verification-failed" element={<EmailVerificationFailed />} />
              <Route path="/resend-verification" element={<ResendVerification />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password/:token" element={<ResetPassword />} />

              {/* 🔒 Protected */}
              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } />
              <Route path="/change-password" element={
                <ProtectedRoute>
                  <ChangePassword />
                </ProtectedRoute>
              } />
              <Route path="/profile" element={
                <ProtectedRoute>
                  <MyProfile />
                </ProtectedRoute>
              } />

              {/* 🌍 Public Profile */}
              <Route path="/public-profile/:id" element={<PublicProfile />} />

              {/* ❌ 404 Not Found */}
              <Route
                path="*"
                element={
                  <div style={{ padding: "4rem", textAlign: "center" }}>
                    <h1>404 - Page Not Found</h1>
                    <p>The page you’re looking for doesn’t exist.</p>
                  </div>
                }
              />
            </Routes>

            <ToastContainer
              position="top-right"
              autoClose={3000}
              hideProgressBar={false}
              newestOnTop
              pauseOnFocusLoss
              draggable
              pauseOnHover
              theme="colored"
            />
          </div>
        </Router>
      </UserProvider>
    </ThemeProvider>
  );
}

export default App;
