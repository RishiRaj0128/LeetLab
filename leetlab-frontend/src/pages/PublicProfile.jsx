import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import "./PublicProfile.css";

const PublicProfile = () => {
  const { id } = useParams();
  const [user, setUser] = useState(null);

  useEffect(() => {
    axios.get(`http://localhost:8080/api/v1/users/${id}`)
      .then((res) => setUser(res.data.user))
      .catch((err) => console.error(err));
  }, [id]);

  if (!user) return <div className="loading">Loading...</div>;

  return (
    <div className="public-profile-container">
      <div className="public-card">
        <img src={user.image || "/default-avatar.png"} alt={user.name} className="avatar" />
        <h3>{user.name}</h3>
        <p>@{user.username}</p>
        <p>{user.bio}</p>
      </div>
    </div>
  );
};
export default PublicProfile;
