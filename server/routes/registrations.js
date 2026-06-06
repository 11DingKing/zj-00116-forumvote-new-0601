const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const db = require("../database");
const { authenticateToken, requireOperator } = require("../middleware/auth");
const {
  getSingleForumCount,
  calculateRemaining,
  checkTimeConflict,
} = require("../utils/forumUtils");

router.get("/my", authenticateToken, (req, res) => {
  db.all(
    `SELECT r.id, r.forum_id, r.status, r.checked_in, r.created_at,
            f.title, f.type, f.venue, f.start_time, f.end_time
     FROM registrations r
     JOIN forums f ON r.forum_id = f.id
     WHERE r.user_id = ?
     ORDER BY f.start_time ASC`,
    [req.user.id],
    (err, registrations) => {
      if (err) {
        return res.status(500).json({ error: "获取报名记录失败" });
      }
      res.json(registrations);
    },
  );
});

router.post("/", authenticateToken, (req, res) => {
  const { forum_ids } = req.body;
  const userId = req.user.id;

  if (!forum_ids || !Array.isArray(forum_ids) || forum_ids.length === 0) {
    return res.status(400).json({ error: "请至少选择一场论坛" });
  }

  for (const id of forum_ids) {
    if (typeof id !== "string" || id.trim() === "") {
      return res.status(400).json({ error: "论坛ID格式不正确" });
    }
  }

  const results = [];
  let processed = 0;

  forum_ids.forEach((forumId) => {
    db.get(
      "SELECT capacity, type FROM forums WHERE id = ?",
      [forumId],
      (err, forum) => {
        if (err || !forum) {
          results.push({
            forum_id: forumId,
            success: false,
            error: "论坛不存在",
          });
          processed++;
          if (processed === forum_ids.length) res.json(results);
          return;
        }

        db.get(
          `SELECT status FROM registrations WHERE forum_id = ? AND user_id = ?`,
          [forumId, userId],
          (err, existingReg) => {
            if (existingReg) {
              if (existingReg.status === "registered") {
                results.push({
                  forum_id: forumId,
                  success: false,
                  error: "已报名过该论坛",
                });
              } else if (existingReg.status === "waiting") {
                results.push({
                  forum_id: forumId,
                  success: false,
                  error: "已在候补队列中",
                });
              } else {
                results.push({
                  forum_id: forumId,
                  success: false,
                  error: "已取消过该论坛报名",
                });
              }
              processed++;
              if (processed === forum_ids.length) res.json(results);
              return;
            }

            getSingleForumCount(forumId, (err, counts) => {
              if (err) {
                results.push({
                  forum_id: forumId,
                  success: false,
                  error: "获取报名统计失败",
                });
                processed++;
                if (processed === forum_ids.length) res.json(results);
                return;
              }
              const remaining = calculateRemaining(
                forum.capacity,
                counts.registered_count,
              );
              const isFull = remaining <= 0;

              if (forum.type === "sub") {
                checkTimeConflict(userId, forumId, (conflictResult) => {
                  if (conflictResult.hasConflict) {
                    results.push({
                      forum_id: forumId,
                      success: false,
                      error: `与「${conflictResult.conflictWith}」时间冲突，同一时段只能报名一场分论坛`,
                    });
                    processed++;
                    if (processed === forum_ids.length) res.json(results);
                    return;
                  }
                  doRegister(isFull);
                });
              } else {
                doRegister(isFull);
              }

              function doRegister(isFull) {
                const id = uuidv4();
                const status = isFull ? "waiting" : "registered";
                db.run(
                  `INSERT INTO registrations (id, user_id, forum_id, status)
                   VALUES (?, ?, ?, ?)`,
                  [id, userId, forumId, status],
                  function (err) {
                    if (err) {
                      results.push({
                        forum_id: forumId,
                        success: false,
                        error: "报名失败",
                      });
                    } else {
                      if (isFull) {
                        db.get(
                          `SELECT COUNT(*) as waiting_count FROM registrations WHERE forum_id = ? AND status = 'waiting' AND created_at <= (SELECT created_at FROM registrations WHERE id = ?)`,
                          [forumId, id],
                          (err, waitingResult) => {
                            results.push({
                              forum_id: forumId,
                              success: true,
                              registration_id: id,
                              status: "waiting",
                              waiting_position: waitingResult.waiting_count,
                              message: `已满员，已加入候补队列，当前排名第${waitingResult.waiting_count}位`,
                            });
                            processed++;
                            if (processed === forum_ids.length)
                              res.json(results);
                          },
                        );
                      } else {
                        results.push({
                          forum_id: forumId,
                          success: true,
                          registration_id: id,
                          status: "registered",
                        });
                        processed++;
                        if (processed === forum_ids.length) res.json(results);
                      }
                    }
                  },
                );
              }
            });
          },
        );
      },
    );
  });
});

function processWaitingList(forumId, callback) {
  db.get(
    `SELECT r.id, r.user_id, u.name, u.email 
     FROM registrations r 
     JOIN users u ON r.user_id = u.id 
     WHERE r.forum_id = ? AND r.status = 'waiting' 
     ORDER BY r.created_at ASC 
     LIMIT 1`,
    [forumId],
    (err, waitingUser) => {
      if (err || !waitingUser) {
        return callback(null);
      }

      db.run(
        "UPDATE registrations SET status = 'registered' WHERE id = ?",
        [waitingUser.id],
        function (err) {
          if (err) {
            return callback(null);
          }
          callback(waitingUser);
        },
      );
    },
  );
}

router.delete("/:id", authenticateToken, (req, res) => {
  db.get(
    "SELECT * FROM registrations WHERE id = ? AND user_id = ?",
    [req.params.id, req.user.id],
    (err, reg) => {
      if (err || !reg) {
        return res.status(404).json({ error: "报名记录不存在" });
      }

      const forumId = reg.forum_id;
      const wasRegistered = reg.status === "registered";

      db.run(
        "UPDATE registrations SET status = ? WHERE id = ?",
        ["cancelled", req.params.id],
        function (err) {
          if (err) {
            return res.status(500).json({ error: "取消报名失败" });
          }

          if (wasRegistered) {
            processWaitingList(forumId, (promotedUser) => {
              res.json({
                success: true,
                waiting_promoted: promotedUser
                  ? {
                      user_id: promotedUser.user_id,
                      user_name: promotedUser.name,
                      registration_id: promotedUser.id,
                    }
                  : null,
              });
            });
          } else {
            res.json({ success: true });
          }
        },
      );
    },
  );
});

router.delete("/waiting/:id", authenticateToken, (req, res) => {
  db.get(
    "SELECT * FROM registrations WHERE id = ? AND user_id = ? AND status = 'waiting'",
    [req.params.id, req.user.id],
    (err, reg) => {
      if (err || !reg) {
        return res.status(404).json({ error: "候补记录不存在" });
      }

      db.run(
        "UPDATE registrations SET status = 'cancelled' WHERE id = ?",
        [req.params.id],
        function (err) {
          if (err) {
            return res.status(500).json({ error: "取消候补失败" });
          }
          res.json({ success: true });
        },
      );
    },
  );
});

router.get(
  "/forum/:forumId",
  authenticateToken,
  requireOperator,
  (req, res) => {
    const { page = 1, pageSize = 20 } = req.query;
    const offset = (page - 1) * pageSize;

    db.all(
      `SELECT r.id, r.user_id, r.status, r.checked_in, r.created_at,
            u.name, u.phone, u.email
     FROM registrations r
     JOIN users u ON r.user_id = u.id
     WHERE r.forum_id = ?
     ORDER BY r.created_at DESC
     LIMIT ? OFFSET ?`,
      [req.params.forumId, parseInt(pageSize), offset],
      (err, registrations) => {
        if (err) {
          return res.status(500).json({ error: "获取报名列表失败" });
        }
        db.get(
          "SELECT COUNT(*) as total FROM registrations WHERE forum_id = ?",
          [req.params.forumId],
          (err, count) => {
            res.json({
              list: registrations,
              total: count.total,
              page: parseInt(page),
              pageSize: parseInt(pageSize),
            });
          },
        );
      },
    );
  },
);

router.post("/checkin/:id", authenticateToken, requireOperator, (req, res) => {
  db.run(
    "UPDATE registrations SET checked_in = 1 WHERE id = ?",
    [req.params.id],
    function (err) {
      if (err) {
        return res.status(500).json({ error: "签到失败" });
      }
      res.json({ success: true });
    },
  );
});

module.exports = router;
