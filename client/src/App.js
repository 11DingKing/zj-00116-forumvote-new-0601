import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import ForumList from "./pages/ForumList";
import MyAgenda from "./pages/MyAgenda";
import Admin from "./pages/Admin";
import Stats from "./pages/Stats";

function ProtectedRoute({ children, requireRole }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div style={{ padding: 50, textAlign: "center" }}>加载中...</div>;
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (requireRole && !requireRole.includes(user.role)) {
    return <Navigate to="/" />;
  }

  return children;
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div style={{ minHeight: "100vh", background: "#f5f5f5" }}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <ForumList />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my"
              element={
                <ProtectedRoute>
                  <MyAgenda />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireRole={["admin", "operator"]}>
                  <Admin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/stats"
              element={
                <ProtectedRoute requireRole={["admin", "operator"]}>
                  <Stats />
                </ProtectedRoute>
              }
            />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
