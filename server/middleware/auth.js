const jwt = require('jsonwebtoken');
const SECRET_KEY = 'forumvote-secret-key-2024';

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: '未提供认证令牌' });
  }

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) {
      return res.status(403).json({ error: '令牌无效' });
    }
    req.user = user;
    next();
  });
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: '需要管理员权限' });
  }
  next();
}

function requireOperator(req, res, next) {
  if (req.user.role !== 'admin' && req.user.role !== 'operator') {
    return res.status(403).json({ error: '需要运营权限' });
  }
  next();
}

module.exports = { authenticateToken, requireAdmin, requireOperator, SECRET_KEY };
