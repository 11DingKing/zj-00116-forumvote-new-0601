const express = require('express');
const router = express.Router();
const db = require('../database');
const { authenticateToken, requireOperator } = require('../middleware/auth');

router.get('/', authenticateToken, requireOperator, (req, res) => {
  const stats = {};

  db.get(
    `SELECT COUNT(*) as total_registrations,
            COUNT(DISTINCT user_id) as total_attendees
     FROM registrations WHERE status = 'registered'`,
    [],
    (err, regStats) => {
      stats.totalRegistrations = regStats.total_registrations;
      stats.totalAttendees = regStats.total_attendees;

      db.get(
        `SELECT COUNT(*) as checked_in_count FROM registrations WHERE checked_in = 1`,
        [],
        (err, ci) => {
          stats.checkedInCount = ci.checked_in_count;

          db.get(
            `SELECT COUNT(*) as total_ratings,
                    AVG(score) as avg_score
             FROM ratings`,
            [],
            (err, ratingStats) => {
              stats.totalRatings = ratingStats.total_ratings;
              stats.avgScore = ratingStats.avg_score;

              db.get(
                `SELECT COUNT(*) as total_questions,
                        SUM(CASE WHEN is_answered = 1 THEN 1 ELSE 0 END) as answered_questions
                 FROM questions`,
                [],
                (err, questionStats) => {
                  stats.totalQuestions = questionStats.total_questions;
                  stats.answeredQuestions = questionStats.answered_questions;

                  db.all(
                    `SELECT f.id, f.title, f.type, f.venue, f.capacity,
                            COUNT(DISTINCT CASE WHEN r.status = 'registered' THEN r.user_id END) as registered_count,
                            COUNT(DISTINCT CASE WHEN r.checked_in = 1 THEN r.user_id END) as checked_in_count,
                            COUNT(DISTINCT rt.id) as rating_count,
                            AVG(rt.score) as avg_score,
                            COUNT(DISTINCT q.id) as question_count,
                            COUNT(DISTINCT CASE WHEN q.is_answered = 1 THEN q.id END) as answered_count
                     FROM forums f
                     LEFT JOIN registrations r ON f.id = r.forum_id
                     LEFT JOIN ratings rt ON f.id = rt.forum_id
                     LEFT JOIN questions q ON f.id = q.forum_id
                     GROUP BY f.id
                     ORDER BY f.start_time ASC`,
                    [],
                    (err, forums) => {
                      stats.forumStats = forums.map(f => ({
                        ...f,
                        occupancyRate: f.capacity > 0 ? Math.round(f.registered_count / f.capacity * 100) : 0,
                        checkInRate: f.registered_count > 0 ? Math.round(f.checked_in_count / f.registered_count * 100) : 0
                      }));

                      db.get(
                        `SELECT COUNT(*) as total_users FROM users WHERE role = 'attendee'`,
                        [],
                        (err, userCount) => {
                          stats.totalUsers = userCount.total_users;
                          res.json(stats);
                        }
                      );
                    }
                  );
                }
              );
            }
          );
        }
      );
    }
  );
});

module.exports = router;
