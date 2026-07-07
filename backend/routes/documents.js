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

router.get('/', authRequired, (req, res) => {
  res.json(db.prepare(`
    SELECT d.*, u.full_name AS author_name
    FROM documents d LEFT JOIN users u ON u.id = d.uploaded_by
    ORDER BY d.uploaded_at DESC
  `).all());
});

router.post('/', authRequired, roleRequired('admin'), upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Файл не завантажено' });
  const { title, description, category } = req.body;
  const info = db.prepare(`
    INSERT INTO documents (title, description, filename, original_name, category, uploaded_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(title || req.file.originalname, description || null, req.file.filename, req.file.originalname, category || 'інше', req.user.id);
  res.status(201).json({ id: info.lastInsertRowid });
});

// Редагувати метадані документа (без заміни файлу)
router.put('/:id', authRequired, roleRequired('admin'), (req, res) => {
  const { title, description, category } = req.body;
  db.prepare(`
    UPDATE documents SET title = COALESCE(?, title), description = ?, category = COALESCE(?, category) WHERE id = ?
  `).run(title || null, description || null, category || null, req.params.id);
  res.json({ success: true });
});

router.get('/:id/download', authRequired, (req, res) => {
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Документ не знайдено' });
  res.download(path.join(__dirname, '..', 'uploads', doc.filename), doc.original_name || doc.title);
});

router.delete('/:id', authRequired, roleRequired('admin'), (req, res) => {
  db.prepare('DELETE FROM documents WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
