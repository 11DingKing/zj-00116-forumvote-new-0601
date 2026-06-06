const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const db = require("../database");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const {
  getForumCounts,
  getSingleForumCount,
  calculateRemaining,
  enrichForumWithCounts,
} = require("../utils/forumUtils");

router.get("/", (req, res) => {
  const { type } = req.query;
  let sql = "SELECT * FROM forums";
  let params = [];

  if (type) {
    sql += " WHERE type = ?";
    params.push(type);
  }
  sql += " ORDER BY start_time ASC";

  db.all(sql, params, (err, forums) => {
    if (err) {
      return res.status(500).json({ error: "获取论坛列表失败" });
    }

    const forumIds = forums.map((f) => f.id);
    if (forumIds.length === 0) {
      return res.json([]);
    }

    const placeholders = forumIds.map(() => "?").join(",");

    getForumCounts(forumIds, (err, { registeredMap, waitingMap }) => {
      if (err) {
        return res.status(500).json({ error: "获取报名统计失败" });
      }

      db.all(
        `SELECT * FROM speakers WHERE forum_id IN (${placeholders})`,
        forumIds,
        (err, speakers) => {
          const speakerMap = {};
          speakers.forEach((s) => {
            if (!speakerMap[s.forum_id]) speakerMap[s.forum_id] = [];
            speakerMap[s.forum_id].push(s);
          });

          const result = forums.map((f) => ({
            ...enrichForumWithCounts(f, registeredMap, waitingMap),
            speakers: speakerMap[f.id] || [],
          }));

          res.json(result);
        },
      );
    });
  });
});

router.get("/:id", (req, res) => {
  db.get("SELECT * FROM forums WHERE id = ?", [req.params.id], (err, forum) => {
    if (err || !forum) {
      return res.status(404).json({ error: "论坛不存在" });
    }

    db.all(
      "SELECT * FROM speakers WHERE forum_id = ?",
      [req.params.id],
      (err, speakers) => {
        getSingleForumCount(req.params.id, (err, counts) => {
          if (err) {
            return res.status(500).json({ error: "获取报名统计失败" });
          }
          res.json({
            ...forum,
            speakers,
            registered_count: counts.registered_count,
            waiting_count: counts.waiting_count,
            remaining: calculateRemaining(
              forum.capacity,
              counts.registered_count,
            ),
          });
        });
      },
    );
  });
});

router.post("/", authenticateToken, requireAdmin, (req, res) => {
  const { title, description, type, venue, start_time, end_time, capacity } =
    req.body;
  const id = uuidv4();

  db.run(
    `INSERT INTO forums (id, title, description, type, venue, start_time, end_time, capacity)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      title,
      description,
      type || "sub",
      venue,
      start_time,
      end_time,
      capacity,
    ],
    function (err) {
      if (err) {
        return res.status(500).json({ error: "创建论坛失败" });
      }
      res.json({ id, ...req.body });
    },
  );
});

router.put("/:id", authenticateToken, requireAdmin, (req, res) => {
  const {
    title,
    description,
    type,
    venue,
    start_time,
    end_time,
    capacity,
    status,
  } = req.body;

  db.run(
    `UPDATE forums SET title = ?, description = ?, type = ?, venue = ?, 
     start_time = ?, end_time = ?, capacity = ?, status = ? WHERE id = ?`,
    [
      title,
      description,
      type,
      venue,
      start_time,
      end_time,
      capacity,
      status,
      req.params.id,
    ],
    function (err) {
      if (err) {
        return res.status(500).json({ error: "更新论坛失败" });
      }
      res.json({ success: true });
    },
  );
});

router.delete("/:id", authenticateToken, requireAdmin, (req, res) => {
  db.run("DELETE FROM forums WHERE id = ?", [req.params.id], function (err) {
    if (err) {
      return res.status(500).json({ error: "删除论坛失败" });
    }
    res.json({ success: true });
  });
});

router.post("/:id/speakers", authenticateToken, requireAdmin, (req, res) => {
  const { name, title, topic, organization } = req.body;
  const id = uuidv4();

  db.run(
    `INSERT INTO speakers (id, forum_id, name, title, topic, organization)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, req.params.id, name, title, topic, organization],
    function (err) {
      if (err) {
        return res.status(500).json({ error: "添加演讲者失败" });
      }
      res.json({ id, ...req.body });
    },
  );
});

router.delete("/speakers/:id", authenticateToken, requireAdmin, (req, res) => {
  db.run("DELETE FROM speakers WHERE id = ?", [req.params.id], function (err) {
    if (err) {
      return res.status(500).json({ error: "删除演讲者失败" });
    }
    res.json({ success: true });
  });
});

module.exports = router;
