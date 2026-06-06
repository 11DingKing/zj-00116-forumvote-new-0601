import React, { useState, useEffect } from "react";
import { registrationApi, ratingApi, questionApi } from "../services/api";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { formatDateTime, renderStarsInline } from "../utils/formatters";
import {
  loadMyAgendaData,
  getMyRatingForForum,
  getMyQuestionsForForum,
  getForumById,
  getActiveRegistrations,
  getWaitingPosition,
  checkPromotedFromWaiting,
} from "../utils/dataLoaders";

export default function MyAgenda() {
  const [registrations, setRegistrations] = useState([]);
  const [forums, setForums] = useState([]);
  const [myRatings, setMyRatings] = useState([]);
  const [myQuestions, setMyQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showRating, setShowRating] = useState(null);
  const [showQuestion, setShowQuestion] = useState(null);
  const [ratingData, setRatingData] = useState({ score: 5, comment: "" });
  const [questionData, setQuestionData] = useState({
    content: "",
    speaker_id: "",
  });
  const [activeTab, setActiveTab] = useState("agenda");
  const [promotedMessage, setPromotedMessage] = useState("");
  const { user } = useAuth();

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      loadData();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const oldRegs = [...registrations];
      const data = await loadMyAgendaData();
      const newRegs = data.registrations;

      setRegistrations(newRegs);
      setForums(data.forums);
      setMyRatings(data.myRatings);
      setMyQuestions(data.myQuestions);

      if (oldRegs.length > 0) {
        const promotedForum = checkPromotedFromWaiting(
          newRegs,
          oldRegs,
          data.forums,
        );
        if (promotedForum) {
          setPromotedMessage(
            `🎉 恭喜！您已成功候补到「${promotedForum}」的名额！`,
          );
          setTimeout(() => setPromotedMessage(""), 8000);
        }
      }
    } catch (err) {
      console.error(err);
      let errorMsg = "加载议程数据失败，请稍后重试";
      if (err.response?.data?.error) {
        errorMsg = err.response.data.error;
      } else if (err.response?.status === 401) {
        errorMsg = "登录已过期，请重新登录";
      } else if (err.response?.status === 500) {
        errorMsg = "服务器异常，请稍后重试";
      }
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (regId) => {
    if (!confirm("确定要取消报名吗？座位将被释放给其他参会者。")) return;
    try {
      const res = await registrationApi.cancel(regId);
      if (res.data.waiting_promoted) {
        alert(
          `退订成功！已自动为候补用户「${res.data.waiting_promoted.user_name}」补位。`,
        );
      } else {
        alert("退订成功！");
      }
      loadData();
    } catch (err) {
      alert("取消失败");
    }
  };

  const handleCancelWaiting = async (regId) => {
    if (!confirm("确定要取消候补吗？")) return;
    try {
      await registrationApi.cancelWaiting(regId);
      alert("已取消候补");
      loadData();
    } catch (err) {
      alert("取消失败");
    }
  };

  const handleRating = async (forumId) => {
    try {
      await ratingApi.submit({ forum_id: forumId, ...ratingData });
      alert("评分成功！");
      setShowRating(null);
      setRatingData({ score: 5, comment: "" });
      loadData();
    } catch (err) {
      alert("评分失败");
    }
  };

  const handleQuestion = async (forumId) => {
    if (!questionData.content.trim() === "") {
      alert("请输入问题内容");
      return;
    }
    try {
      await questionApi.submit({
        forum_id: forumId,
        content: questionData.content,
        speaker_id: questionData.speaker_id || undefined,
      });
      alert("提问成功！");
      setShowQuestion(null);
      setQuestionData({ content: "", speaker_id: "" });
      loadData();
    } catch (err) {
      alert("提问失败");
    }
  };

  if (loading)
    return <div style={{ padding: 50, textAlign: "center" }}>加载中...</div>;

  const activeRegs = getActiveRegistrations(registrations);

  return (
    <div>
      <Navbar />
      <div style={{ padding: 30, maxWidth: 1200, margin: "0 auto" }}>
        {error && (
          <div
            style={{
              padding: 15,
              borderRadius: 8,
              marginBottom: 20,
              background: "#ffebee",
              border: "1px solid #ef9a9a",
              color: "#c62828",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>{error}</span>
            <button
              onClick={loadData}
              style={{
                padding: "6px 16px",
                background: "#c62828",
                color: "white",
                border: "none",
                borderRadius: 4,
                cursor: "pointer",
              }}
            >
              重试
            </button>
          </div>
        )}

        {promotedMessage && (
          <div
            style={{
              padding: 15,
              borderRadius: 8,
              marginBottom: 20,
              background: "#e8f5e9",
              border: "1px solid #a5d6a7",
              color: "#2e7d32",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontWeight: "bold",
            }}
          >
            <span>{promotedMessage}</span>
            <button
              onClick={() => setPromotedMessage("")}
              style={{
                padding: "4px 12px",
                background: "#4CAF50",
                color: "white",
                border: "none",
                borderRadius: 4,
                cursor: "pointer",
                fontSize: 12,
              }}
            >
              知道了
            </button>
          </div>
        )}

        <div
          style={{
            background: "linear-gradient(135deg, #8B4513 0%, #A0522D 100%)",
            color: "white",
            padding: 30,
            borderRadius: 12,
            marginBottom: 30,
          }}
        >
          <h1 style={{ margin: "0 0 10px 0" }}>我的参会凭证</h1>
          <p style={{ margin: "0 0 20px 0", opacity: 0.9 }}>
            文化遗产日论坛 · 文物属于人民 服务人民
          </p>
          <div
            style={{
              display: "flex",
              gap: 40,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <div>
              <div style={{ fontSize: 14, opacity: 0.8 }}>参会者</div>
              <div style={{ fontSize: 20, fontWeight: "bold" }}>
                {user?.name}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 14, opacity: 0.8 }}>已报名</div>
              <div style={{ fontSize: 20, fontWeight: "bold" }}>
                {activeRegs.filter((r) => r.status === "registered").length} 场
              </div>
            </div>
            <div>
              <div style={{ fontSize: 14, opacity: 0.8 }}>候补中</div>
              <div
                style={{ fontSize: 20, fontWeight: "bold", color: "#FFD700" }}
              >
                {activeRegs.filter((r) => r.status === "waiting").length} 场
              </div>
            </div>
            <div>
              <div style={{ fontSize: 14, opacity: 0.8 }}>我的评分</div>
              <div style={{ fontSize: 20, fontWeight: "bold" }}>
                {myRatings.length} 条
              </div>
            </div>
            <div>
              <div style={{ fontSize: 14, opacity: 0.8 }}>我的提问</div>
              <div style={{ fontSize: 20, fontWeight: "bold" }}>
                {myQuestions.length} 条
              </div>
            </div>
            <div>
              <div style={{ fontSize: 14, opacity: 0.8 }}>参会编号</div>
              <div
                style={{
                  fontSize: 20,
                  fontWeight: "bold",
                  fontFamily: "monospace",
                }}
              >
                #{user?.id?.slice(0, 8).toUpperCase()}
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
            marginBottom: 30,
            borderBottom: "2px solid #eee",
          }}
        >
          {[
            { key: "agenda", label: "我的议程" },
            { key: "ratings", label: "我的评分" },
            { key: "questions", label: "我的提问" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: "12px 24px",
                border: "none",
                background: activeTab === tab.key ? "#8B4513" : "transparent",
                color: activeTab === tab.key ? "white" : "#666",
                cursor: "pointer",
                borderRadius: "8px 8px 0 0",
                fontSize: 15,
                fontWeight: activeTab === tab.key ? "bold" : "normal",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "agenda" && (
          <div>
            <h2 style={{ color: "#333", marginBottom: 20 }}>我的专属议程</h2>
            {activeRegs.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: 60,
                  background: "#f9f9f9",
                  borderRadius: 12,
                }}
              >
                <p style={{ color: "#666" }}>您还没有报名任何论坛</p>
                <button
                  onClick={() => (window.location.href = "/")}
                  style={{
                    marginTop: 15,
                    padding: "10px 25px",
                    background: "#8B4513",
                    color: "white",
                    border: "none",
                    borderRadius: 6,
                    cursor: "pointer",
                  }}
                >
                  去报名
                </button>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 20 }}>
                {activeRegs
                  .sort(
                    (a, b) => new Date(a.start_time) - new Date(b.start_time),
                  )
                  .map((reg) => {
                    const forum = getForumById(reg.forum_id, forums);
                    const myRating = getMyRatingForForum(
                      reg.forum_id,
                      myRatings,
                    );
                    const myQuestions = getMyQuestionsForForum(
                      reg.forum_id,
                      myQuestions,
                    );
                    return (
                      <div
                        key={reg.id}
                        style={{
                          background: "white",
                          borderRadius: 12,
                          padding: 25,
                          boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
                          borderLeft: `4px solid ${reg.status === "waiting" ? "#FF9800" : reg.type === "main" ? "#8B4513" : "#4CAF50"}`,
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
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 10,
                                marginBottom: 10,
                                flexWrap: "wrap",
                              }}
                            >
                              <span
                                style={{
                                  background:
                                    reg.type === "main" ? "#8B4513" : "#4CAF50",
                                  color: "white",
                                  padding: "3px 10px",
                                  borderRadius: 4,
                                  fontSize: 12,
                                }}
                              >
                                {reg.type === "main" ? "主论坛" : "分论坛"}
                              </span>
                              {reg.status === "waiting" ? (
                                <span
                                  style={{
                                    background: "#FFF3E0",
                                    color: "#E65100",
                                    padding: "3px 10px",
                                    borderRadius: 4,
                                    fontSize: 12,
                                    fontWeight: "bold",
                                  }}
                                >
                                  ⏳ 候补中 (排名第
                                  {getWaitingPosition(reg, registrations)}位)
                                </span>
                              ) : reg.checked_in ? (
                                <span
                                  style={{
                                    background: "#e8f5e9",
                                    color: "#2e7d32",
                                    padding: "3px 10px",
                                    borderRadius: 4,
                                    fontSize: 12,
                                  }}
                                >
                                  ✓ 已签到
                                </span>
                              ) : (
                                <span
                                  style={{
                                    background: "#fff3e0",
                                    color: "#ef6c00",
                                    padding: "3px 10px",
                                    borderRadius: 4,
                                    fontSize: 12,
                                  }}
                                >
                                  待签到
                                </span>
                              )}
                              {reg.status === "registered" && myRating && (
                                <span
                                  style={{
                                    background: "#e3f2fd",
                                    color: "#1565c0",
                                    padding: "3px 10px",
                                    borderRadius: 4,
                                    fontSize: 12,
                                  }}
                                >
                                  已评分 {myRating.score}★
                                </span>
                              )}
                              {reg.status === "registered" &&
                                myQuestions.length > 0 && (
                                  <span
                                    style={{
                                      background: "#f3e5f5",
                                      color: "#7b1fa2",
                                      padding: "3px 10px",
                                      borderRadius: 4,
                                      fontSize: 12,
                                    }}
                                  >
                                    已提问 {myQuestions.length}
                                  </span>
                                )}
                            </div>
                            <h3 style={{ margin: "0 0 10px 0", color: "#333" }}>
                              {reg.title}
                            </h3>
                            <div
                              style={{
                                display: "flex",
                                gap: 25,
                                color: "#666",
                                fontSize: 14,
                                marginBottom: 15,
                              }}
                            >
                              <span>📍 {reg.venue}</span>
                              <span>📅 {formatDateTime(reg.start_time)}</span>
                              <span>
                                ⏱ {formatDateTime(reg.start_time).split(" ")[1]}{" "}
                                - {formatDateTime(reg.end_time).split(" ")[1]}
                              </span>
                            </div>

                            {forum?.speakers?.length > 0 && (
                              <div
                                style={{
                                  fontSize: 13,
                                  color: "#666",
                                  marginBottom: 10,
                                }}
                              >
                                <strong>演讲嘉宾：</strong>
                                {forum.speakers.map((s) => (
                                  <span key={s.id}>
                                    {s.name}
                                    {s.title ? ` (${s.title})` : ""}
                                    {forum.speakers.indexOf(s) <
                                    forum.speakers.length - 1
                                      ? "、"
                                      : ""}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: 10,
                            }}
                          >
                            {reg.status === "registered" && (
                              <div style={{ display: "flex", gap: 10 }}>
                                <button
                                  onClick={() => {
                                    const existing = getMyRatingForForum(
                                      reg.forum_id,
                                      myRatings,
                                    );
                                    if (existing) {
                                      setRatingData({
                                        score: existing.score,
                                        comment: existing.comment || "",
                                      });
                                    }
                                    setShowRating(reg.forum_id);
                                  }}
                                  style={{
                                    padding: "8px 16px",
                                    background: myRating
                                      ? "#FF9800"
                                      : "#2196F3",
                                    color: "white",
                                    border: "none",
                                    borderRadius: 6,
                                    cursor: "pointer",
                                  }}
                                >
                                  {myRating ? "修改评分" : "评分"}
                                </button>
                                <button
                                  onClick={() => {
                                    setQuestionData({
                                      content: "",
                                      speaker_id:
                                        forum?.speakers?.[0]?.id || "",
                                    });
                                    setShowQuestion(reg.forum_id);
                                  }}
                                  style={{
                                    padding: "8px 16px",
                                    background: "#9C27B0",
                                    color: "white",
                                    border: "none",
                                    borderRadius: 6,
                                    cursor: "pointer",
                                  }}
                                >
                                  提问
                                </button>
                              </div>
                            )}
                            <button
                              onClick={() =>
                                reg.status === "waiting"
                                  ? handleCancelWaiting(reg.id)
                                  : handleCancel(reg.id)
                              }
                              style={{
                                padding: "8px 16px",
                                background: "#f5f5f5",
                                color: "#666",
                                border: "1px solid #ddd",
                                borderRadius: 6,
                                cursor: "pointer",
                              }}
                            >
                              {reg.status === "waiting"
                                ? "取消候补"
                                : "取消报名"}
                            </button>
                          </div>
                        </div>

                        {showRating === reg.forum_id && (
                          <div
                            style={{
                              marginTop: 20,
                              padding: 20,
                              background: "#f9f9f9",
                              borderRadius: 8,
                            }}
                          >
                            <h4 style={{ margin: "0 0 15px 0" }}>
                              {myRating ? "修改评分" : "为本次论坛评分"}
                            </h4>
                            <div style={{ marginBottom: 15 }}>
                              <label
                                style={{ display: "block", marginBottom: 8 }}
                              >
                                评分
                              </label>
                              <div style={{ display: "flex", gap: 5 }}>
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <button
                                    key={s}
                                    onClick={() =>
                                      setRatingData({ ...ratingData, score: s })
                                    }
                                    style={{
                                      width: 40,
                                      height: 40,
                                      borderRadius: 6,
                                      border:
                                        ratingData.score >= s
                                          ? "2px solid #FFD700"
                                          : "2px solid #ddd",
                                      background:
                                        ratingData.score >= s
                                          ? "#FFF8DC"
                                          : "white",
                                      fontSize: 20,
                                      cursor: "pointer",
                                    }}
                                  >
                                    ★
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div style={{ marginBottom: 15 }}>
                              <label
                                style={{ display: "block", marginBottom: 8 }}
                              >
                                留言（可选）
                              </label>
                              <textarea
                                value={ratingData.comment}
                                onChange={(e) =>
                                  setRatingData({
                                    ...ratingData,
                                    comment: e.target.value,
                                  })
                                }
                                style={{
                                  width: "100%",
                                  padding: 12,
                                  border: "1px solid #ddd",
                                  borderRadius: 6,
                                  minHeight: 80,
                                  boxSizing: "border-box",
                                }}
                                placeholder="分享您的感受..."
                              />
                            </div>
                            <div style={{ display: "flex", gap: 10 }}>
                              <button
                                onClick={() => handleRating(reg.forum_id)}
                                style={{
                                  padding: "10px 20px",
                                  background: "#2196F3",
                                  color: "white",
                                  border: "none",
                                  borderRadius: 6,
                                  cursor: "pointer",
                                }}
                              >
                                提交评分
                              </button>
                              <button
                                onClick={() => setShowRating(null)}
                                style={{
                                  padding: "10px 20px",
                                  background: "#f5f5f5",
                                  border: "1px solid #ddd",
                                  borderRadius: 6,
                                  cursor: "pointer",
                                }}
                              >
                                取消
                              </button>
                            </div>
                          </div>
                        )}

                        {showQuestion === reg.forum_id && (
                          <div
                            style={{
                              marginTop: 20,
                              padding: 20,
                              background: "#f9f9f9",
                              borderRadius: 8,
                            }}
                          >
                            <h4 style={{ margin: "0 0 15px 0" }}>
                              向演讲嘉宾提问
                            </h4>
                            {forum?.speakers?.length > 1 && (
                              <div style={{ marginBottom: 15 }}>
                                <label
                                  style={{ display: "block", marginBottom: 8 }}
                                >
                                  提问对象（可选）
                                </label>
                                <select
                                  value={questionData.speaker_id}
                                  onChange={(e) =>
                                    setQuestionData({
                                      ...questionData,
                                      speaker_id: e.target.value,
                                    })
                                  }
                                  style={{
                                    width: "100%",
                                    padding: 10,
                                    border: "1px solid #ddd",
                                    borderRadius: 6,
                                    boxSizing: "border-box",
                                  }}
                                >
                                  <option value="">全体嘉宾</option>
                                  {forum.speakers.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.name}
                                      {s.title ? ` - ${s.title}` : ""}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                            <div style={{ marginBottom: 15 }}>
                              <label
                                style={{ display: "block", marginBottom: 8 }}
                              >
                                问题内容
                              </label>
                              <textarea
                                value={questionData.content}
                                onChange={(e) =>
                                  setQuestionData({
                                    ...questionData,
                                    content: e.target.value,
                                  })
                                }
                                style={{
                                  width: "100%",
                                  padding: 12,
                                  border: "1px solid #ddd",
                                  borderRadius: 6,
                                  minHeight: 100,
                                  boxSizing: "border-box",
                                }}
                                placeholder="请输入您的问题..."
                              />
                            </div>
                            <div style={{ display: "flex", gap: 10 }}>
                              <button
                                onClick={() => handleQuestion(reg.forum_id)}
                                style={{
                                  padding: "10px 20px",
                                  background: "#9C27B0",
                                  color: "white",
                                  border: "none",
                                  borderRadius: 6,
                                  cursor: "pointer",
                                }}
                              >
                                提交问题
                              </button>
                              <button
                                onClick={() => setShowQuestion(null)}
                                style={{
                                  padding: "10px 20px",
                                  background: "#f5f5f5",
                                  border: "1px solid #ddd",
                                  borderRadius: 6,
                                  cursor: "pointer",
                                }}
                              >
                                取消
                              </button>
                            </div>
                          </div>
                        )}

                        {myQuestions.length > 0 && (
                          <div
                            style={{
                              marginTop: 20,
                              paddingTop: 20,
                              borderTop: "1px solid #eee",
                            }}
                          >
                            <div
                              style={{
                                fontSize: 14,
                                color: "#666",
                                marginBottom: 10,
                              }}
                            >
                              <strong>我的提问：</strong>
                            </div>
                            {myQuestions.map((q) => (
                              <div
                                key={q.id}
                                style={{
                                  padding: 15,
                                  background: q.is_answered
                                    ? "#f0f9ff"
                                    : "#fff8e1",
                                  borderRadius: 8,
                                  marginBottom: 10,
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    marginBottom: 8,
                                  }}
                                >
                                  <span
                                    style={{
                                      fontSize: 13,
                                      color: "#666",
                                    }}
                                  >
                                    {q.speaker_name
                                      ? `向 ${q.speaker_name} 提问`
                                      : "向全体嘉宾提问"}
                                  </span>
                                  <span
                                    style={{
                                      padding: "2px 8px",
                                      borderRadius: 4,
                                      fontSize: 12,
                                      background: q.is_answered
                                        ? "#e8f5e9"
                                        : "#fff3e0",
                                      color: q.is_answered
                                        ? "#2e7d32"
                                        : "#ef6c00",
                                    }}
                                  >
                                    {q.is_answered ? "已回复" : "待回复"}
                                  </span>
                                </div>
                                <div style={{ marginBottom: 8 }}>
                                  <strong>{q.content}</strong>
                                </div>
                                {q.is_answered && q.answer && (
                                  <div
                                    style={{
                                      padding: 12,
                                      background: "white",
                                      borderRadius: 6,
                                      borderLeft: "3px solid #2196F3",
                                      marginTop: 10,
                                    }}
                                  >
                                    <div
                                      style={{
                                        fontSize: 12,
                                        color: "#666",
                                        marginBottom: 5,
                                      }}
                                    >
                                      官方回复：
                                    </div>
                                    <div>{q.answer}</div>
                                  </div>
                                )}
                                <div
                                  style={{
                                    fontSize: 12,
                                    color: "#999",
                                    marginTop: 8,
                                  }}
                                >
                                  提问时间：{formatDateTime(q.created_at)}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {activeTab === "ratings" && (
          <div>
            <h2 style={{ color: "#333", marginBottom: 20 }}>我的评分记录</h2>
            {myRatings.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: 60,
                  background: "#f9f9f9",
                  borderRadius: 12,
                }}
              >
                <p style={{ color: "#666" }}>暂无评分记录</p>
                <button
                  onClick={() => setActiveTab("agenda")}
                  style={{
                    marginTop: 15,
                    padding: "10px 25px",
                    background: "#8B4513",
                    color: "white",
                    border: "none",
                    borderRadius: 6,
                    cursor: "pointer",
                  }}
                >
                  去评分
                </button>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 20 }}>
                {myRatings.map((rating) => {
                  const forum = getForumById(rating.forum_id, forums);
                  return (
                    <div
                      key={rating.id}
                      style={{
                        background: "white",
                        borderRadius: 12,
                        padding: 25,
                        boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
                        borderLeft: "4px solid #FF9800",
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
                            {rating.forum_title}
                          </h3>
                          <div style={{ marginBottom: 10 }}>
                            {renderStarsInline(rating.score)}
                          </div>
                          {rating.comment && (
                            <div
                              style={{
                                padding: 15,
                                background: "#f9f9f9",
                                borderRadius: 6,
                                marginBottom: 10,
                              }}
                            >
                              {rating.comment}
                            </div>
                          )}
                          <div style={{ fontSize: 13, color: "#999" }}>
                            评分时间：{formatDateTime(rating.created_at)}
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setRatingData({
                              score: rating.score,
                              comment: rating.comment || "",
                            });
                            setShowRating(rating.forum_id);
                            setActiveTab("agenda");
                          }}
                          style={{
                            padding: "8px 16px",
                            background: "#FF9800",
                            color: "white",
                            border: "none",
                            borderRadius: 6,
                            cursor: "pointer",
                          }}
                        >
                          修改
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "questions" && (
          <div>
            <h2 style={{ color: "#333", marginBottom: 20 }}>我的提问记录</h2>
            {myQuestions.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: 60,
                  background: "#f9f9f9",
                  borderRadius: 12,
                }}
              >
                <p style={{ color: "#666" }}>暂无提问记录</p>
                <button
                  onClick={() => setActiveTab("agenda")}
                  style={{
                    marginTop: 15,
                    padding: "10px 25px",
                    background: "#8B4513",
                    color: "white",
                    border: "none",
                    borderRadius: 6,
                    cursor: "pointer",
                  }}
                >
                  去提问
                </button>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 20 }}>
                {myQuestions.map((q) => {
                  return (
                    <div
                      key={q.id}
                      style={{
                        background: "white",
                        borderRadius: 12,
                        padding: 25,
                        boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
                        borderLeft: `4px solid ${q.is_answered ? "#4CAF50" : "#9C27B0"}`,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 15,
                        }}
                      >
                        <div>
                          <h4 style={{ margin: "0 0 5px 0", color: "#333" }}>
                            {q.forum_title}
                          </h4>
                          <span style={{ fontSize: 13, color: "#666" }}>
                            {q.speaker_name
                              ? `向 ${q.speaker_name} 提问`
                              : "向全体嘉宾提问"}
                          </span>
                        </div>
                        <span
                          style={{
                            padding: "4px 12px",
                            borderRadius: 4,
                            fontSize: 13,
                            background: q.is_answered ? "#e8f5e9" : "#fff3e0",
                            color: q.is_answered ? "#2e7d32" : "#ef6c00",
                          }}
                        >
                          {q.is_answered ? "已回复" : "待回复"}
                        </span>
                      </div>
                      <div
                        style={{
                          padding: 15,
                          background: "#f9f9f9",
                          borderRadius: 6,
                          marginBottom: 15,
                        }}
                      >
                        <strong>{q.content}</strong>
                      </div>
                      {q.is_answered && q.answer && (
                        <div
                          style={{
                            padding: 15,
                            background: "#e3f2fd",
                            borderRadius: 6,
                            borderLeft: "3px solid #2196F3",
                          }}
                        >
                          <div
                            style={{
                              fontSize: 13,
                              color: "#1565c0",
                              marginBottom: 5,
                              fontWeight: "bold",
                            }}
                          >
                            官方回复
                          </div>
                          <div>{q.answer}</div>
                          <div
                            style={{
                              fontSize: 12,
                              color: "#666",
                              marginTop: 8,
                            }}
                          >
                            回复时间：{formatDateTime(q.answered_at)}
                          </div>
                        </div>
                      )}
                      <div
                        style={{
                          fontSize: 12,
                          color: "#999",
                          marginTop: 10,
                        }}
                      >
                        提问时间：{formatDateTime(q.created_at)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
