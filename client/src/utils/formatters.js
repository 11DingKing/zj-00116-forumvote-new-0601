export const formatDateTime = (dt) => {
  const d = new Date(dt);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export const formatTime = (timeStr) => {
  if (!timeStr) return "";
  return formatDateTime(timeStr);
};

export const renderStars = (score, size = 20) => {
  return (
    <span style={{ letterSpacing: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          style={{
            color: i <= score ? "#FFD700" : "#ddd",
            fontSize: size,
          }}
        >
          ★
        </span>
      ))}
    </span>
  );
};

export const renderStarsInline = (score, size = 20) => {
  return (
    <div style={{ display: "flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span
          key={s}
          style={{
            fontSize: size,
            color: s <= score ? "#FFD700" : "#ddd",
          }}
        >
          ★
        </span>
      ))}
    </div>
  );
};

export const hasTimeConflict = (forum, myRegistrations, selectedForums, forums) => {
  if (forum.type === "main") return false;
  const fStart = new Date(forum.start_time).getTime();
  const fEnd = new Date(forum.end_time).getTime();

  for (const reg of myRegistrations) {
    if (reg.type === "main") continue;
    if (reg.status !== "registered") continue;
    const rStart = new Date(reg.start_time).getTime();
    const rEnd = new Date(reg.end_time).getTime();
    if (!(fEnd <= rStart || fStart >= rEnd)) {
      return true;
    }
  }
  for (const fid of selectedForums) {
    if (fid === forum.id) continue;
    const selected = forums.find((f) => f.id === fid);
    if (!selected || selected.type === "main") continue;
    const sStart = new Date(selected.start_time).getTime();
    const sEnd = new Date(selected.end_time).getTime();
    if (!(fEnd <= sStart || fStart >= sEnd)) {
      return true;
    }
  }
  return false;
};

export const isRegistered = (forumId, myRegistrations) => {
  return myRegistrations.some(
    (r) => r.forum_id === forumId && r.status === "registered",
  );
};

export const isWaiting = (forumId, myRegistrations) => {
  return myRegistrations.some(
    (r) => r.forum_id === forumId && r.status === "waiting",
  );
};

export const getStatusColor = (rate) => {
  if (rate >= 90) return "#4CAF50";
  if (rate >= 70) return "#FF9800";
  return "#f44336";
};
