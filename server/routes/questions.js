const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken, requireOperator } = require('../middleware/auth');

router.post('/', authenticateToken, (req, res) => {
  const { forum_id, speaker_id, content } = req.body;
  const userId = req.user.id;

  if (!forum_id || !content || content.trim() === '') {
    return res.status(400).json({ error: '问题内容不能为空' });
  }

  db.get(
    `SELECT * FROM registrations 
     WHERE user_id = ? AND forum_id = ? AND status = 'registered'`,
    [userId, forum_id],
    (err, reg) => {
      if (!reg) {
        return res.status(403).json({ error: '仅参会者可提问' });
      }

      const id = uuidv4();
      db.run(
        `INSERT INTO questions (id, user_id, forum_id, speaker_id, content)
         VALUES (?, ?, ?, ?, ?)`,
        [id, userId, forum_id, speaker_id || null, content.trim()],
        function(err) {
          if (err) {
            return res.status(500).json({ error: '提问失败' });
          }
          res.json({ id, success: true });
        }
      );
    }
  );
});

router.get('/my', authenticateToken, (req, res) => {
  db.all(
    `SELECT q.*, f.title as forum_title, s.name as speaker_name
     FROM questions q
     JOIN forums f ON q.forum_id = f.id
     LEFT JOIN speakers s ON q.speaker_id = s.id
     WHERE q.user_id = ?
     ORDER BY q.created_at DESC`,
    [req.user.id],
    (err, questions) => {
      if (err) {
        return res.status(500).json({ error: '获取我的提问失败' });
      }
      res.json(questions);
    }
  );
});

router.get('/forum/:forumId', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const forumId = req.params.forumId;

  if (req.user.role === 'admin' || req.user.role === 'operator') {
    db.all(
      `SELECT q.*, u.name as user_name, u.phone as user_phone, s.name as speaker_name
       FROM questions q
       JOIN users u ON q.user_id = u.id
       LEFT JOIN speakers s ON q.speaker_id = s.id
       WHERE q.forum_id = ?
       ORDER BY q.created_at DESC`,
      [forumId],
      (err, questions) => {
        if (err) {
          return res.status(500).json({ error: '获取问题列表失败' });
        }
        res.json(questions);
      }
    );
  } else {
    db.all(
      `SELECT q.*, s.name as speaker_name
       FROM questions q
       LEFT JOIN speakers s ON q.speaker_id = s.id
       WHERE q.forum_id = ? AND (q.user_id = ? OR q.is_answered = 1)
       ORDER BY q.created_at DESC`,
      [forumId, userId],
      (err, questions) => {
        if (err) {
          return res.status(500).json({ error: '获取问题列表失败' });
        }
        res.json(questions);
      }
    );
  }
});

router.get('/forum/:forumId/summary', authenticateToken, requireOperator, (req, res) => {
  const forumId = req.params.forumId;

  db.get(
    `SELECT 
      COUNT(*) as total_questions,
      SUM(CASE WHEN is_answered = 1 THEN 1 ELSE 0 END) as answered_count
     FROM questions 
     WHERE forum_id = ?`,
    [forumId],
    (err, questionStats) => {
      if (err) {
        return res.status(500).json({ error: '获取问题统计失败' });
      }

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
        [forumId],
        (err, ratingStats) => {
          if (err) {
            return res.status(500).json({ error: '获取评分统计失败' });
          }

          res.json({
            questions: questionStats,
            ratings: ratingStats
          });
        }
      );
    }
  );
});

router.put('/:id/answer', authenticateToken, requireOperator, (req, res) => {
  const { answer } = req.body;
  const questionId = req.params.id;
  const operatorId = req.user.id;

  if (!answer || answer.trim() === '') {
    return res.status(400).json({ error: '回复内容不能为空' });
  }

  db.run(
    `UPDATE questions 
     SET is_answered = 1, answer = ?, answered_at = CURRENT_TIMESTAMP, answered_by = ?
     WHERE id = ?`,
    [answer.trim(), operatorId, questionId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: '回复失败' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: '问题不存在' });
      }
      res.json({ success: true });
    }
  );
});

router.put('/:id/mark-answered', authenticateToken, requireOperator, (req, res) => {
  const questionId = req.params.id;

  db.run(
    `UPDATE questions 
     SET is_answered = 1, answered_at = CURRENT_TIMESTAMP, answered_by = ?
     WHERE id = ?`,
    [req.user.id, questionId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: '标记失败' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: '问题不存在' });
      }
      res.json({ success: true });
    }
  );
});

module.exports = router;
