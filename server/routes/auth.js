const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken, SECRET_KEY } = require('../middleware/auth');

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.status(500).json({ error: '数据库错误' });
    }

    if (!user) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    const isValid = bcrypt.compareSync(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      SECRET_KEY,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
        email: user.email
      }
    });
  });
});

router.post('/register', (req, res) => {
  const { username, password, name, phone, email } = req.body;

  if (!username || !password || !name) {
    return res.status(400).json({ error: '请填写必要信息' });
  }

  db.get('SELECT id FROM users WHERE username = ?', [username], (err, existing) => {
    if (existing) {
      return res.status(400).json({ error: '用户名已存在' });
    }

    const hashedPassword = bcrypt.hashSync(password, 8);
    const id = uuidv4();

    db.run(
      `INSERT INTO users (id, username, password, role, name, phone, email)
       VALUES (?, ?, ?, 'attendee', ?, ?, ?)`,
      [id, username, hashedPassword, name, phone, email],
      function(err) {
        if (err) {
          return res.status(500).json({ error: '注册失败' });
        }

        const token = jwt.sign(
          { id, username, role: 'attendee' },
          SECRET_KEY,
          { expiresIn: '24h' }
        );

        res.json({
          token,
          user: { id, username, role: 'attendee', name, email }
        });
      }
    );
  });
});

router.get('/me', authenticateToken, (req, res) => {
  db.get(
    'SELECT id, username, role, name, phone, email FROM users WHERE id = ?',
    [req.user.id],
    (err, user) => {
      if (err || !user) {
        return res.status(404).json({ error: '用户不存在' });
      }
      res.json(user);
    }
  );
});

module.exports = router;
