const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken, requireOperator } = require('../middleware/auth');

router.post('/', authenticateToken, (req, res) => {
  const { forum_id, speaker_id, score, comment } = req.body;
  const userId = req.user.id;

  if (!forum_id || !score || score < 1 || score > 5) {
    return res.status(400).json({ error: '评分参数无效' });
  }

  db.get(
    `SELECT * FROM registrations 
     WHERE user_id = ? AND forum_id = ? AND status = 'registered'`,
    [userId, forum_id],
    (err, reg) => {
      if (!reg) {
        return res.status(403).json({ error: '仅参会者可评分' });
      }

      db.get(
        `SELECT * FROM ratings WHERE user_id = ? AND forum_id = ?`,
        [userId, forum_id],
        (err, existingRating) => {
          if (existingRating) {
            db.run(
              `UPDATE ratings SET score = ?, comment = ?, speaker_id = ?, created_at = CURRENT_TIMESTAMP
               WHERE id = ?`,
              [score, comment || null, speaker_id || null, existingRating.id],
              function(err) {
                if (err) {
                  return res.status(500).json({ error: '更新评分失败' });
                }
                res.json({ id: existingRating.id, success: true, updated: true });
              }
            );
          } else {
            const id = uuidv4();
            db.run(
              `INSERT INTO ratings (id, user_id, forum_id, speaker_id, score, comment)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [id, userId, forum_id, speaker_id || null, score, comment || null],
              function(err) {
                if (err) {
                  return res.status(500).json({ error: '评分失败' });
                }
                res.json({ id, success: true });
              }
            );
          }
        }
      );
    }
  );
});

router.get('/mine', authenticateToken, (req, res) => {
  db.all(
    `SELECT r.*, f.title as forum_title, s.name as speaker_name
     FROM ratings r
     JOIN forums f ON r.forum_id = f.id
     LEFT JOIN speakers s ON r.speaker_id = s.id
     WHERE r.user_id = ?
     ORDER BY r.created_at DESC`,
    [req.user.id],
    (err, ratings) => {
      if (err) {
        return res.status(500).json({ error: '获取我的评分失败' });
      }
      res.json(ratings);
    }
  );
});

router.get('/mine/forum/:forumId', authenticateToken, (req, res) => {
  db.get(
    `SELECT r.*, f.title as forum_title, s.name as speaker_name
     FROM ratings r
     JOIN forums f ON r.forum_id = f.id
     LEFT JOIN speakers s ON r.speaker_id = s.id
     WHERE r.user_id = ? AND r.forum_id = ?`,
    [req.user.id, req.params.forumId],
    (err, rating) => {
      if (err) {
        return res.status(500).json({ error: '获取评分失败' });
      }
      res.json(rating || null);
    }
  );
});

router.get('/forum/:forumId', authenticateToken, (req, res) => {
  if (req.user.role === 'admin' || req.user.role === 'operator') {
    db.all(
      `SELECT r.*, u.name as user_name, u.phone as user_phone, s.name as speaker_name
       FROM ratings r
       JOIN users u ON r.user_id = u.id
       LEFT JOIN speakers s ON r.speaker_id = s.id
       WHERE r.forum_id = ?
       ORDER BY r.created_at DESC`,
      [req.params.forumId],
      (err, ratings) => {
        if (err) {
          return res.status(500).json({ error: '获取评分失败' });
        }
        res.json(ratings);
      }
    );
  } else {
    db.all(
      `SELECT r.*, s.name as speaker_name
       FROM ratings r
       LEFT JOIN speakers s ON r.speaker_id = s.id
       WHERE r.forum_id = ? AND r.user_id = ?
       ORDER BY r.created_at DESC`,
      [req.params.forumId, req.user.id],
      (err, ratings) => {
        if (err) {
          return res.status(500).json({ error: '获取评分失败' });
        }
        res.json(ratings);
      }
    );
  }
});

router.get('/forum/:forumId/summary', authenticateToken, requireOperator, (req, res) => {
  db.get(
    `SELECT 
      COUNT(*) as total_ratings,
      AVG(score) as avg_score,
      SUM(CASE WHEN score = 5 THEN 1 ELSE 0 END) as score5_count,
      SUM(CASE WHEN score = 4 THEN 1 ELSE 0 END) as score4_count,
      SUM(CASE WHEN score = 3 THEN 1 ELSE 0 END) as score3_count,
      SUM(CASE WHEN score = 2 THEN 1 ELSE 0 END) as score2_count,
      SUM(CASE WHEN score = 1 THEN 1 ELSE 0 END) as score1_count
     FROM ratings 
     WHERE forum_id = ?`,
    [req.params.forumId],
    (err, stats) => {
      if (err) {
        return res.status(500).json({ error: '获取评分统计失败' });
      }
      res.json(stats);
    }
  );
});

router.get('/hot', authenticateToken, (req, res) => {
  const limit = req.query.limit || 10;
  
  db.all(
    `SELECT f.id, f.title, f.type, f.venue, f.start_time,
            COUNT(DISTINCT r.id) as rating_count,
            AVG(r.score) as avg_score,
            COUNT(DISTINCT reg.id) as attendance,
            COUNT(DISTINCT q.id) as question_count
     FROM forums f
     LEFT JOIN ratings r ON f.id = r.forum_id
     LEFT JOIN registrations reg ON f.id = reg.forum_id AND reg.status = 'registered'
     LEFT JOIN questions q ON f.id = q.forum_id
     GROUP BY f.id
     HAVING rating_count > 0
     ORDER BY avg_score DESC, rating_count DESC, question_count DESC
     LIMIT ?`,
    [parseInt(limit)],
    (err, forums) => {
      if (err) {
        return res.status(500).json({ error: '获取热门报告失败' });
      }
      res.json(forums);
    }
  );
});

module.exports = router;
