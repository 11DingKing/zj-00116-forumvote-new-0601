import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav
      style={{
        background: "#8B4513",
        padding: "15px 30px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        color: "white",
      }}
    >
      <div style={{ display: "flex", gap: 30, alignItems: "center" }}>
        <Link
          to="/"
          style={{
            color: "white",
            textDecoration: "none",
            fontSize: 20,
            fontWeight: "bold",
          }}
        >
          文化遗产日论坛
        </Link>
        <Link to="/" style={{ color: "white", textDecoration: "none" }}>
          论坛列表
        </Link>
        <Link to="/my" style={{ color: "white", textDecoration: "none" }}>
          我的议程
        </Link>
        {(user?.role === "admin" || user?.role === "operator") && (
          <Link to="/admin" style={{ color: "white", textDecoration: "none" }}>
            管理后台
          </Link>
        )}
        {(user?.role === "admin" || user?.role === "operator") && (
          <Link to="/stats" style={{ color: "white", textDecoration: "none" }}>
            运营看板
          </Link>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 15 }}>
        <span>{user?.name}</span>
        <button
          onClick={handleLogout}
          style={{
            background: "rgba(255,255,255,0.2)",
            color: "white",
            border: "1px solid rgba(255,255,255,0.3)",
            padding: "6px 15px",
            borderRadius: 4,
            cursor: "pointer",
          }}
        >
          退出
        </button>
      </div>
    </nav>
  );
}
