const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { authRequired, roleRequired } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 15 * 1024 * 1024 } });

// Список заявок. Звичайний користувач бачить лише свої (за created_by).
// Адмін бачить усі, з опційними фільтрами: ?status=, ?category=, ?q= (пошук у назві)
router.get('/', authRequired, (req, res) => {
  const { status, category, q } = req.query;

  if (req.user.role !== 'admin') {
    const rows = db.prepare('SELECT * FROM requests WHERE created_by = ? ORDER BY created_at DESC').all(req.user.id);
    return res.json(rows);
  }

  let sql = `
    SELECT r.*, a.number AS apartment_number, u.full_name AS assignee_name, c.full_name AS creator_name
    FROM requests r
    LEFT JOIN apartments a ON a.id = r.apartment_id
    LEFT JOIN users u ON u.id = r.assigned_to
    LEFT JOIN users c ON c.id = r.created_by
    WHERE 1=1
  `;
  const params = [];
  if (status) { sql += ' AND r.status = ?'; params.push(status); }
  if (category) { sql += ' AND r.category = ?'; params.push(category); }
  if (q) { sql += ' AND r.title LIKE ?'; params.push(`%${q}%`); }
  sql += ' ORDER BY r.created_at DESC';

  res.json(db.prepare(sql).all(...params));
});

router.get('/:id', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Заявку не знайдено' });
  if (req.user.role !== 'admin' && row.created_by !== req.user.id) {
    return res.status(403).json({ error: 'Немає доступу до цієї заявки' });
  }
  res.json(row);
});

router.post('/', authRequired, upload.single('attachment'), (req, res) => {
  const { category, title, description } = req.body;
  if (!title) return res.status(400).json({ error: 'Вкажіть тему звернення' });
  const apartment_id = req.user.role === 'admin' ? (req.body.apartment_id || null) : req.user.apartment_id;

  const info = db.prepare(`
    INSERT INTO requests (apartment_id, created_by, category, title, description, attachment_filename, attachment_original_name)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    apartment_id,
    req.user.id,
    category || 'інше',
    title,
    description || null,
    req.file ? req.file.filename : null,
    req.file ? req.file.originalname : null
  );
  res.status(201).json({ id: info.lastInsertRowid });
});

router.put('/:id/status', authRequired, roleRequired('admin'), (req, res) => {
  const { status } = req.body;
  if (!['new', 'in_progress', 'completed', 'closed'].includes(status)) {
    return res.status(400).json({ error: 'Невірний статус' });
  }
  db.prepare(`UPDATE requests SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(status, req.params.id);
  res.json({ success: true });
});

router.put('/:id/assign', authRequired, roleRequired('admin'), (req, res) => {
  const { assigned_to } = req.body;
  db.prepare(`UPDATE requests SET assigned_to = ?, updated_at = datetime('now') WHERE id = ?`).run(assigned_to || null, req.params.id);
  res.json({ success: true });
});

router.get('/:id/attachment', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!row || !row.attachment_filename) return res.status(404).json({ error: 'Вкладення відсутнє' });
  if (req.user.role !== 'admin' && row.created_by !== req.user.id) {
    return res.status(403).json({ error: 'Немає доступу' });
  }
  res.download(path.join(__dirname, '..', 'uploads', row.attachment_filename), row.attachment_original_name || 'attachment');
});

module.exports = router;
