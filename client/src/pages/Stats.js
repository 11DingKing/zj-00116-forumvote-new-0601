import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import { formatTime, renderStars, getStatusColor } from "../utils/formatters";
import { loadStatsData } from "../utils/dataLoaders";

export default function Stats() {
  const [stats, setStats] = useState(null);
  const [hotReports, setHotReports] = useState([]);
  const [hotByQuestions, setHotByQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await loadStatsData();
      setStats(data.stats);
      setHotReports(data.hotReports);
      setHotByQuestions(data.hotByQuestions);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading)
    return <div style={{ padding: 50, textAlign: "center" }}>加载中...</div>;

  return (
    <div>
      <Navbar />
      <div style={{ padding: 30, maxWidth: 1400, margin: "0 auto" }}>
        <h1 style={{ color: "#8B4513", marginBottom: 30 }}>运营看板</h1>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 20,
            marginBottom: 40,
          }}
        >
          <div
            style={{
              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              color: "white",
              padding: 25,
              borderRadius: 12,
            }}
          >
            <div style={{ fontSize: 14, opacity: 0.9, marginBottom: 10 }}>
              总报名人次
            </div>
            <div style={{ fontSize: 36, fontWeight: "bold" }}>
              {stats?.totalRegistrations || 0}
            </div>
          </div>
          <div
            style={{
              background: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
              color: "white",
              padding: 25,
              borderRadius: 12,
            }}
          >
            <div style={{ fontSize: 14, opacity: 0.9, marginBottom: 10 }}>
              参会人数
            </div>
            <div style={{ fontSize: 36, fontWeight: "bold" }}>
              {stats?.totalAttendees || 0}
            </div>
          </div>
          <div
            style={{
              background: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
              color: "white",
              padding: 25,
              borderRadius: 12,
            }}
          >
            <div style={{ fontSize: 14, opacity: 0.9, marginBottom: 10 }}>
              签到核销
            </div>
            <div style={{ fontSize: 36, fontWeight: "bold" }}>
              {stats?.checkedInCount || 0}
            </div>
          </div>
          <div
            style={{
              background: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
              color: "white",
              padding: 25,
              borderRadius: 12,
            }}
          >
            <div style={{ fontSize: 14, opacity: 0.9, marginBottom: 10 }}>
              注册用户
            </div>
            <div style={{ fontSize: 36, fontWeight: "bold" }}>
              {stats?.totalUsers || 0}
            </div>
          </div>
        </div>

        <div
          style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 30 }}
        >
          <div>
            <h2 style={{ color: "#333", marginBottom: 20 }}>各论坛上座情况</h2>
            <div
              style={{
                background: "white",
                borderRadius: 12,
                padding: 25,
                boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
              }}
            >
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f5f5f5" }}>
                    <th style={{ padding: 15, textAlign: "left" }}>论坛名称</th>
                    <th style={{ padding: 15, textAlign: "center" }}>类型</th>
                    <th style={{ padding: 15, textAlign: "center" }}>会场</th>
                    <th style={{ padding: 15, textAlign: "center" }}>
                      报名/容量
                    </th>
                    <th style={{ padding: 15, textAlign: "center" }}>上座率</th>
                    <th style={{ padding: 15, textAlign: "center" }}>签到率</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.forumStats?.map((forum) => (
                    <tr key={forum.id}>
                      <td
                        style={{ padding: 15, borderBottom: "1px solid #eee" }}
                      >
                        {forum.title}
                      </td>
                      <td
                        style={{
                          padding: 15,
                          borderBottom: "1px solid #eee",
                          textAlign: "center",
                        }}
                      >
                        <span
                          style={{
                            background:
                              forum.type === "main" ? "#8B4513" : "#4CAF50",
                            color: "white",
                            padding: "3px 10px",
                            borderRadius: 4,
                            fontSize: 12,
                          }}
                        >
                          {forum.type === "main" ? "主论坛" : "分论坛"}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: 15,
                          borderBottom: "1px solid #eee",
                          textAlign: "center",
                        }}
                      >
                        {forum.venue}
                      </td>
                      <td
                        style={{
                          padding: 15,
                          borderBottom: "1px solid #eee",
                          textAlign: "center",
                        }}
                      >
                        {forum.registered_count}/{forum.capacity}
                      </td>
                      <td
                        style={{
                          padding: 15,
                          borderBottom: "1px solid #eee",
                          textAlign: "center",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 10,
                          }}
                        >
                          <div
                            style={{
                              width: 80,
                              height: 8,
                              background: "#eee",
                              borderRadius: 4,
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                width: `${forum.occupancyRate}%`,
                                height: "100%",
                                background: getStatusColor(forum.occupancyRate),
                              }}
                            />
                          </div>
                          <span
                            style={{
                              color: getStatusColor(forum.occupancyRate),
                              fontWeight: "bold",
                            }}
                          >
                            {forum.occupancyRate}%
                          </span>
                        </div>
                      </td>
                      <td
                        style={{
                          padding: 15,
                          borderBottom: "1px solid #eee",
                          textAlign: "center",
                        }}
                      >
                        <span
                          style={{
                            color: getStatusColor(forum.checkInRate),
                            fontWeight: "bold",
                          }}
                        >
                          {forum.checkInRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h2 style={{ color: "#333", marginBottom: 20 }}>热门报告排行</h2>
            <div
              style={{
                background: "white",
                borderRadius: 12,
                padding: 25,
                boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
              }}
            >
              {hotReports.length === 0 ? (
                <p style={{ textAlign: "center", color: "#666", padding: 40 }}>
                  暂无评分数据
                </p>
              ) : (
                <div style={{ display: "grid", gap: 15 }}>
                  {hotReports.map((report, index) => (
                    <div
                      key={report.id}
                      style={{
                        padding: 15,
                        background: index === 0 ? "#fff8e1" : "#f9f9f9",
                        borderRadius: 8,
                        borderLeft: `4px solid ${index === 0 ? "#FFD700" : index === 1 ? "#C0C0C0" : "#CD7F32"}`,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          marginBottom: 8,
                        }}
                      >
                        <span
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: "50%",
                            background:
                              index === 0
                                ? "#FFD700"
                                : index === 1
                                  ? "#C0C0C0"
                                  : "#CD7F32",
                            color: "white",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: "bold",
                            fontSize: 14,
                          }}
                        >
                          {index + 1}
                        </span>
                        <strong style={{ flex: 1 }}>{report.title}</strong>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 13,
                          color: "#666",
                        }}
                      >
                        <span>
                          平均评分：
                          <strong style={{ color: "#FF9800" }}>
                            {report.avg_score?.toFixed(1)}
                          </strong>
                        </span>
                        <span>评分人数：{report.rating_count}</span>
                        <span>参会人数：{report.attendance}</span>
                        <span>提问数：{report.question_count}</span>
                      </div>
                      <div
                        style={{ fontSize: 12, color: "#999", marginTop: 5 }}
                      >
                        {report.venue} · {formatTime(report.start_time)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <h2 style={{ color: "#333", marginBottom: 20 }}>
              各论坛评分与提问统计
            </h2>
            <div
              style={{
                background: "white",
                borderRadius: 12,
                padding: 25,
                boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
              }}
            >
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f5f5f5" }}>
                    <th style={{ padding: 15, textAlign: "left" }}>论坛名称</th>
                    <th style={{ padding: 15, textAlign: "center" }}>
                      平均评分
                    </th>
                    <th style={{ padding: 15, textAlign: "center" }}>
                      评分人数
                    </th>
                    <th style={{ padding: 15, textAlign: "center" }}>提问数</th>
                    <th style={{ padding: 15, textAlign: "center" }}>已回复</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.forumStats?.map((forum) => (
                    <tr key={forum.id}>
                      <td
                        style={{ padding: 15, borderBottom: "1px solid #eee" }}
                      >
                        {forum.title}
                      </td>
                      <td
                        style={{
                          padding: 15,
                          borderBottom: "1px solid #eee",
                          textAlign: "center",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 8,
                          }}
                        >
                          {forum.avg_score ? (
                            <>
                              <strong style={{ color: "#FF9800" }}>
                                {forum.avg_score.toFixed(1)}
                              </strong>
                              {renderStars(Math.round(forum.avg_score), 14)}
                            </>
                          ) : (
                            <span style={{ color: "#999" }}>-</span>
                          )}
                        </div>
                      </td>
                      <td
                        style={{
                          padding: 15,
                          borderBottom: "1px solid #eee",
                          textAlign: "center",
                        }}
                      >
                        {forum.rating_count || 0}
                      </td>
                      <td
                        style={{
                          padding: 15,
                          borderBottom: "1px solid #eee",
                          textAlign: "center",
                        }}
                      >
                        <span
                          style={{
                            color:
                              forum.question_count > 0 ? "#9C27B0" : "#666",
                            fontWeight:
                              forum.question_count > 0 ? "bold" : "normal",
                          }}
                        >
                          {forum.question_count || 0}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: 15,
                          borderBottom: "1px solid #eee",
                          textAlign: "center",
                        }}
                      >
                        {forum.answered_count || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 30 }}
        >
          <div>
            <h2 style={{ color: "#333", marginBottom: 20 }}>
              🔥 热门报告排行（按评分）
            </h2>
            <div
              style={{
                background: "white",
                borderRadius: 12,
                padding: 25,
                boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
              }}
            >
              {hotReports.length === 0 ? (
                <p style={{ textAlign: "center", color: "#666", padding: 40 }}>
                  暂无评分数据
                </p>
              ) : (
                <div style={{ display: "grid", gap: 15 }}>
                  {hotReports.map((report, index) => (
                    <div
                      key={report.id}
                      style={{
                        padding: 18,
                        background: index === 0 ? "#fff8e1" : "#f9f9f9",
                        borderRadius: 10,
                        borderLeft: `4px solid ${index === 0 ? "#FFD700" : index === 1 ? "#C0C0C0" : "#CD7F32"}`,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          marginBottom: 10,
                        }}
                      >
                        <span
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: "50%",
                            background:
                              index === 0
                                ? "#FFD700"
                                : index === 1
                                  ? "#C0C0C0"
                                  : "#CD7F32",
                            color: "white",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: "bold",
                            fontSize: 14,
                            flexShrink: 0,
                          }}
                        >
                          {index + 1}
                        </span>
                        <strong style={{ flex: 1, fontSize: 15 }}>
                          {report.title}
                        </strong>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontSize: 13,
                          color: "#666",
                          marginLeft: 44,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <span>
                            平均评分：
                            <strong style={{ color: "#FF9800", fontSize: 16 }}>
                              {report.avg_score?.toFixed(1)}
                            </strong>
                          </span>
                          {renderStars(Math.round(report.avg_score || 0), 14)}
                        </div>
                        <div style={{ display: "flex", gap: 15 }}>
                          <span>⭐ {report.rating_count} 评价</span>
                          <span>👥 {report.attendance || 0} 人参会</span>
                          <span>❓ {report.question_count || 0} 提问</span>
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: "#999",
                          marginLeft: 44,
                          marginTop: 8,
                        }}
                      >
                        📍 {report.venue} | 📅 {formatTime(report.start_time)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <h2 style={{ color: "#333", marginBottom: 20 }}>
              💬 热门讨论排行（按提问数）
            </h2>
            <div
              style={{
                background: "white",
                borderRadius: 12,
                padding: 25,
                boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
              }}
            >
              {hotByQuestions.filter((r) => r.question_count > 0).length ===
              0 ? (
                <p style={{ textAlign: "center", color: "#666", padding: 40 }}>
                  暂无提问数据
                </p>
              ) : (
                <div style={{ display: "grid", gap: 15 }}>
                  {hotByQuestions
                    .filter((r) => r.question_count > 0)
                    .slice(0, 10)
                    .map((report, index) => (
                      <div
                        key={report.id}
                        style={{
                          padding: 18,
                          background: index === 0 ? "#fce4ec" : "#f9f9f9",
                          borderRadius: 10,
                          borderLeft: `4px solid ${index === 0 ? "#E91E63" : index === 1 ? "#9C27B0" : "#673AB7"}`,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 12,
                            marginBottom: 10,
                          }}
                        >
                          <span
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: "50%",
                              background:
                                index === 0
                                  ? "#E91E63"
                                  : index === 1
                                    ? "#9C27B0"
                                    : "#673AB7",
                              color: "white",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: "bold",
                              fontSize: 14,
                              flexShrink: 0,
                            }}
                          >
                            {index + 1}
                          </span>
                          <strong style={{ flex: 1, fontSize: 15 }}>
                            {report.title}
                          </strong>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            fontSize: 13,
                            color: "#666",
                            marginLeft: 44,
                          }}
                        >
                          <div>
                            <span>
                              ❓ 提问数：
                              <strong
                                style={{ color: "#E91E63", fontSize: 16 }}
                              >
                                {report.question_count || 0}
                              </strong>
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: 15 }}>
                            <span>
                              ⭐ {report.avg_score?.toFixed(1) || "0.0"} 分
                            </span>
                            <span>👥 {report.attendance || 0} 人参会</span>
                          </div>
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: "#999",
                            marginLeft: 44,
                            marginTop: 8,
                          }}
                        >
                          📍 {report.venue} | 📅 {formatTime(report.start_time)}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
