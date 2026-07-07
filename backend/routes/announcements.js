const express = require('express');
const db = require('../db');
const { authRequired, roleRequired } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, (req, res) => {
  res.json(db.prepare(`
    SELECT ann.*, u.full_name AS author_name
    FROM announcements ann LEFT JOIN users u ON u.id = ann.created_by
    ORDER BY ann.created_at DESC
  `).all());
});

router.post('/', authRequired, roleRequired('admin'), (req, res) => {
  const { title, body } = req.body;
  if (!title || !body) return res.status(400).json({ error: "Заповніть заголовок і текст" });
  const info = db.prepare(`
    INSERT INTO announcements (title, body, created_by) VALUES (?, ?, ?)
  `).run(title, body, req.user.id);
  res.status(201).json({ id: info.lastInsertRowid });
});

router.delete('/:id', authRequired, roleRequired('admin'), (req, res) => {
  db.prepare('DELETE FROM announcements WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
