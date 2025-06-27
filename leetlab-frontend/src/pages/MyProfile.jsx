import React from "react";
import { useUser } from "../context/UserContext";
import "./MyProfile.css";

const MyProfile = () => {
  const { user } = useUser();

  return (
    <div className="profile-container">
      <div className="profile-card">
        <h2>My Profile</h2>
        <p><strong>Name:</strong> {user.name}</p>
        <p><strong>Username:</strong> {user.username}</p>
        <p><strong>Email:</strong> {user.email}</p>
      </div>
    </div>
  );
};
export default MyProfile;