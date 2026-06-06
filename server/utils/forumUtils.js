const db = require("../database");

function getForumCounts(forumIds, callback) {
  if (!Array.isArray(forumIds) || forumIds.length === 0) {
    return callback(null, { registeredMap: {}, waitingMap: {} });
  }

  const placeholders = forumIds.map(() => "?").join(",");

  db.all(
    `SELECT forum_id, status, COUNT(*) as count 
     FROM registrations 
     WHERE forum_id IN (${placeholders}) AND status IN ('registered', 'waiting')
     GROUP BY forum_id, status`,
    forumIds,
    (err, counts) => {
      if (err) {
        return callback(err);
      }

      const registeredMap = {};
      const waitingMap = {};
      counts.forEach((c) => {
        if (c.status === "registered") {
          registeredMap[c.forum_id] = c.count;
        } else if (c.status === "waiting") {
          waitingMap[c.forum_id] = c.count;
        }
      });

      callback(null, { registeredMap, waitingMap });
    },
  );
}

function getSingleForumCount(forumId, callback) {
  db.get(
    `SELECT COUNT(*) as count FROM registrations WHERE forum_id = ? AND status = 'registered'`,
    [forumId],
    (err, registeredCount) => {
      if (err) {
        return callback(err);
      }
      db.get(
        `SELECT COUNT(*) as count FROM registrations WHERE forum_id = ? AND status = 'waiting'`,
        [forumId],
        (err, waitingCount) => {
          if (err) {
            return callback(err);
          }
          callback(null, {
            registered_count: registeredCount.count,
            waiting_count: waitingCount.count,
            remaining: 0,
          });
        },
      );
    },
  );
}

function calculateRemaining(capacity, registeredCount) {
  return capacity - (registeredCount || 0);
}

function checkTimeConflict(userId, forumId, callback) {
  db.get(
    "SELECT id, title, start_time, end_time FROM forums WHERE id = ?",
    [forumId],
    (err, targetForum) => {
      if (err || !targetForum) return callback({ hasConflict: false });

      db.all(
        `SELECT f.id, f.title, f.start_time, f.end_time 
       FROM registrations r 
       JOIN forums f ON r.forum_id = f.id 
       WHERE r.user_id = ? AND r.status = 'registered' AND r.forum_id != ?`,
        [userId, forumId],
        (err, registered) => {
          if (err) return callback({ hasConflict: false });

          const targetStart = new Date(targetForum.start_time).getTime();
          const targetEnd = new Date(targetForum.end_time).getTime();

          for (const reg of registered) {
            const regStart = new Date(reg.start_time).getTime();
            const regEnd = new Date(reg.end_time).getTime();

            if (!(targetEnd <= regStart || targetStart >= regEnd)) {
              return callback({
                hasConflict: true,
                conflictWith: reg.title,
                conflictId: reg.id,
              });
            }
          }
          callback({ hasConflict: false });
        },
      );
    },
  );
}

function enrichForumWithCounts(forum, registeredMap, waitingMap) {
  const registeredCount = registeredMap[forum.id] || 0;
  return {
    ...forum,
    registered_count: registeredCount,
    waiting_count: waitingMap[forum.id] || 0,
    remaining: calculateRemaining(forum.capacity, registeredCount),
  };
}

module.exports = {
  getForumCounts,
  getSingleForumCount,
  calculateRemaining,
  checkTimeConflict,
  enrichForumWithCounts,
};
