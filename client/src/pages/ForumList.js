import React, { useState, useEffect } from "react";
import { registrationApi } from "../services/api";
import Navbar from "../components/Navbar";
import {
  formatDateTime,
  hasTimeConflict,
  isRegistered,
  isWaiting,
} from "../utils/formatters";
import { loadForumListData } from "../utils/dataLoaders";

export default function ForumList() {
  const [forums, setForums] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [selectedForums, setSelectedForums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { forums: f, myRegistrations: mr } = await loadForumListData();
      setForums(f);
      setMyRegistrations(mr);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleForum = (forumId) => {
    setSelectedForums((prev) => {
      if (prev.includes(forumId)) {
        return prev.filter((id) => id !== forumId);
      }
      return [...prev, forumId];
    });
    setMessage("");
    setMessageType("info");
  };

  const handleSubmit = async () => {
    if (selectedForums.length === 0) {
      setMessage("请至少选择一场论坛");
      setMessageType("error");
      return;
    }

    const conflictForums = selectedForums.filter((fid) => {
      const forum = forums.find((f) => f.id === fid);
      return (
        forum && hasTimeConflict(forum, myRegistrations, selectedForums, forums)
      );
    });
    if (conflictForums.length > 0) {
      const conflictNames = conflictForums
        .map((fid) => {
          const f = forums.find((forum) => forum.id === fid);
          return f ? `「${f.title}」` : "";
        })
        .filter(Boolean)
        .join("、");
      setMessage(`以下论坛存在时间冲突：${conflictNames}，请取消选择后重试`);
      setMessageType("error");
      return;
    }

    setSubmitting(true);
    setMessage("");
    setMessageType("info");
    try {
      const res = await registrationApi.register(selectedForums);
      const successes = res.data.filter((r) => r.success);
      const failures = res.data.filter((r) => !r.success);
      const registered = successes.filter((r) => r.status === "registered");
      const waiting = successes.filter((r) => r.status === "waiting");

      let msg = "";
      if (registered.length > 0 && waiting.length > 0) {
        msg = `报名完成！成功报名${registered.length}场，${waiting.length}场已加入候补队列`;
      } else if (waiting.length > 0) {
        msg = `已加入候补队列！${waiting.map((w) => w.message).join("； ")}`;
      } else if (registered.length > 0) {
        msg = `报名成功！已报名${registered.length}场论坛`;
      }

      if (failures.length > 0) {
        msg += `，失败${failures.length}场：${failures.map((f) => f.error).join("； ")}`;
        setMessageType("warning");
      } else {
        setMessageType("success");
      }
      setMessage(msg);
      setSelectedForums([]);
      loadData();
    } catch (err) {
      let errorMsg = "报名失败，请重试";
      if (err.response?.data?.error) {
        errorMsg = err.response.data.error;
      } else if (err.response?.status === 400) {
        errorMsg = err.response.data.error || "提交的数据有误，请检查后重试";
      } else if (err.response?.status === 409) {
        errorMsg = err.response.data.error || "存在冲突，请检查选择的论坛";
      }
      setMessage(errorMsg);
      setMessageType("error");
    } finally {
      setSubmitting(false);
    }
  };

  const mainForums = forums.filter((f) => f.type === "main");
  const subForums = forums.filter((f) => f.type === "sub");

  if (loading)
    return <div style={{ padding: 50, textAlign: "center" }}>加载中...</div>;

  return (
    <div>
      <Navbar />
      <div style={{ padding: 30, maxWidth: 1200, margin: "0 auto" }}>
        <h1 style={{ color: "#8B4513", marginBottom: 10 }}>论坛议程</h1>
        <p style={{ color: "#666", marginBottom: 30 }}>
          选择您想参加的分论坛，系统会自动检查时间冲突
        </p>

        {message && (
          <div
            style={{
              padding: 15,
              borderRadius: 8,
              marginBottom: 20,
              background:
                messageType === "success"
                  ? "#e8f5e9"
                  : messageType === "error"
                    ? "#ffebee"
                    : messageType === "warning"
                      ? "#fff3e0"
                      : "#f0f8ff",
              border:
                messageType === "success"
                  ? "1px solid #a5d6a7"
                  : messageType === "error"
                    ? "1px solid #ef9a9a"
                    : messageType === "warning"
                      ? "1px solid #ffcc80"
                      : "1px solid #b8d4e8",
              color:
                messageType === "success"
                  ? "#2e7d32"
                  : messageType === "error"
                    ? "#c62828"
                    : messageType === "warning"
                      ? "#ef6c00"
                      : "#1565c0",
            }}
          >
            {message}
          </div>
        )}

        <h2 style={{ color: "#333", marginBottom: 20 }}>主论坛</h2>
        <div style={{ display: "grid", gap: 20, marginBottom: 40 }}>
          {mainForums.map((forum) => {
            const registered = isRegistered(forum.id, myRegistrations);
            const waiting = isWaiting(forum.id, myRegistrations);
            const full = forum.remaining <= 0;
            return (
              <div
                key={forum.id}
                style={{
                  background: "white",
                  borderRadius: 12,
                  padding: 25,
                  boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
                  border: registered
                    ? "2px solid #4CAF50"
                    : waiting
                      ? "2px solid #FF9800"
                      : "none",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: "0 0 10px 0", color: "#333" }}>
                      {forum.title}
                    </h3>
                    <p style={{ color: "#666", margin: "0 0 15px 0" }}>
                      {forum.description}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        gap: 20,
                        color: "#888",
                        fontSize: 14,
                      }}
                    >
                      <span>📍 {forum.venue}</span>
                      <span>
                        📅 {formatDateTime(forum.start_time)} -{" "}
                        {formatDateTime(forum.end_time).split(" ")[1]}
                      </span>
                      <span>
                        👥 {forum.registered_count}/{forum.capacity}人
                      </span>
                    </div>
                    {forum.speakers?.length > 0 && (
                      <div
                        style={{
                          marginTop: 15,
                          paddingTop: 15,
                          borderTop: "1px solid #eee",
                        }}
                      >
                        <h4
                          style={{
                            margin: "0 0 10px 0",
                            fontSize: 14,
                            color: "#666",
                          }}
                        >
                          演讲嘉宾
                        </h4>
                        {forum.speakers.map((s) => (
                          <div key={s.id} style={{ marginBottom: 8 }}>
                            <strong>{s.name}</strong>{" "}
                            {s.title && `- ${s.title}`}
                            {s.organization && ` (${s.organization})`}
                            {s.topic && (
                              <div
                                style={{
                                  color: "#666",
                                  fontSize: 13,
                                  marginTop: 3,
                                }}
                              >
                                题目：{s.topic}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: "right" }}>
                    {registered ? (
                      <span
                        style={{
                          background: "#4CAF50",
                          color: "white",
                          padding: "8px 16px",
                          borderRadius: 6,
                          display: "inline-block",
                        }}
                      >
                        ✓ 已报名
                      </span>
                    ) : waiting ? (
                      <span
                        style={{
                          background: "#FF9800",
                          color: "white",
                          padding: "8px 16px",
                          borderRadius: 6,
                          display: "inline-block",
                        }}
                      >
                        ⏳ 候补中
                      </span>
                    ) : (
                      <label
                        style={{
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedForums.includes(forum.id)}
                          onChange={() => toggleForum(forum.id)}
                          style={{ width: 20, height: 20 }}
                        />
                        <span>{full ? "加入候补" : "报名参加"}</span>
                      </label>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <h2 style={{ color: "#333", marginBottom: 20 }}>分论坛</h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))",
            gap: 20,
            marginBottom: 30,
          }}
        >
          {subForums.map((forum) => {
            const registered = isRegistered(forum.id, myRegistrations);
            const waiting = isWaiting(forum.id, myRegistrations);
            const full = forum.remaining <= 0;
            const conflict = hasTimeConflict(
              forum,
              myRegistrations,
              selectedForums,
              forums,
            );
            const canSelect = !registered && !waiting && !conflict;

            return (
              <div
                key={forum.id}
                style={{
                  background: "white",
                  borderRadius: 12,
                  padding: 20,
                  boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
                  border: registered
                    ? "2px solid #4CAF50"
                    : waiting
                      ? "2px solid #FF9800"
                      : conflict
                        ? "2px solid #ff9800"
                        : "none",
                  opacity:
                    !canSelect && !selectedForums.includes(forum.id) && !waiting
                      ? 0.6
                      : 1,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 15,
                  }}
                >
                  <h3 style={{ margin: 0, color: "#333", fontSize: 16 }}>
                    {forum.title}
                  </h3>
                  {conflict && !registered && !waiting && (
                    <span
                      style={{
                        background: "#fff3e0",
                        color: "#e65100",
                        padding: "2px 8px",
                        borderRadius: 4,
                        fontSize: 12,
                      }}
                    >
                      时间冲突
                    </span>
                  )}
                  {full && !registered && !waiting && (
                    <span
                      style={{
                        background: "#fff3e0",
                        color: "#e65100",
                        padding: "2px 8px",
                        borderRadius: 4,
                        fontSize: 12,
                      }}
                    >
                      可候补
                    </span>
                  )}
                  {waiting && (
                    <span
                      style={{
                        background: "#FFF3E0",
                        color: "#E65100",
                        padding: "2px 8px",
                        borderRadius: 4,
                        fontSize: 12,
                      }}
                    >
                      候补中
                    </span>
                  )}
                </div>
                <p
                  style={{ color: "#666", margin: "0 0 15px 0", fontSize: 13 }}
                >
                  {forum.description}
                </p>
                <div style={{ color: "#888", fontSize: 12, marginBottom: 15 }}>
                  <div>📍 {forum.venue}</div>
                  <div>
                    📅 {formatDateTime(forum.start_time)} -{" "}
                    {formatDateTime(forum.end_time).split(" ")[1]}
                  </div>
                  <div>
                    👥 {forum.registered_count}/{forum.capacity}人 (剩余
                    {forum.remaining}席)
                  </div>
                </div>
                {forum.speakers?.length > 0 && (
                  <div style={{ marginBottom: 15, fontSize: 12 }}>
                    {forum.speakers.map((s) => (
                      <div key={s.id} style={{ marginBottom: 5 }}>
                        <strong>{s.name}</strong>：{s.topic}
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ textAlign: "right" }}>
                  {registered ? (
                    <span
                      style={{
                        background: "#4CAF50",
                        color: "white",
                        padding: "6px 12px",
                        borderRadius: 6,
                        fontSize: 14,
                      }}
                    >
                      ✓ 已报名
                    </span>
                  ) : waiting ? (
                    <span
                      style={{
                        background: "#FF9800",
                        color: "white",
                        padding: "6px 12px",
                        borderRadius: 6,
                        fontSize: 14,
                      }}
                    >
                      ⏳ 候补中
                    </span>
                  ) : (
                    <label
                      style={{ cursor: canSelect ? "pointer" : "not-allowed" }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedForums.includes(forum.id)}
                        onChange={() => canSelect && toggleForum(forum.id)}
                        disabled={!canSelect}
                        style={{ width: 18, height: 18 }}
                      />
                      <span style={{ marginLeft: 6 }}>
                        {full ? "加入候补" : "选择"}
                      </span>
                    </label>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {selectedForums.length > 0 && (
          <div
            style={{
              position: "fixed",
              bottom: 0,
              left: 0,
              right: 0,
              background: "white",
              padding: "20px 30px",
              boxShadow: "0 -2px 20px rgba(0,0,0,0.1)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              已选择 <strong>{selectedForums.length}</strong> 场论坛
            </div>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              style={{
                background: "#8B4513",
                color: "white",
                border: "none",
                padding: "12px 30px",
                borderRadius: 8,
                fontSize: 16,
                cursor: "pointer",
              }}
            >
              {submitting ? "提交中..." : "确认报名"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
