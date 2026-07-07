const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authRequired, roleRequired } = require('../middleware/auth');

const router = express.Router();

// Список користувачів (тільки адмін). Фільтр за статусом: ?status=pending|approved|rejected
router.get('/', authRequired, roleRequired('admin'), (req, res) => {
  const { status } = req.query;
  let rows;
  if (status) {
    rows = db.prepare(`
      SELECT u.id, u.full_name, u.email, u.phone, u.telegram_id, u.role, u.registration_status,
             u.apartment_id, a.number AS apartment_number, u.created_at
      FROM users u LEFT JOIN apartments a ON a.id = u.apartment_id
      WHERE u.registration_status = ?
      ORDER BY u.created_at DESC
    `).all(status);
  } else {
    rows = db.prepare(`
      SELECT u.id, u.full_name, u.email, u.phone, u.telegram_id, u.role, u.registration_status,
             u.apartment_id, a.number AS apartment_number, u.created_at
      FROM users u LEFT JOIN apartments a ON a.id = u.apartment_id
      ORDER BY u.created_at DESC
    `).all();
  }
  res.json(rows);
});

// Підтвердити реєстрацію
router.put('/:id/approve', authRequired, roleRequired('admin'), (req, res) => {
  const { role, apartment_id } = req.body; // адмін може одразу призначити роль/квартиру при підтвердженні
  db.prepare(`
    UPDATE users SET registration_status = 'approved',
      role = COALESCE(?, role),
      apartment_id = COALESCE(?, apartment_id)
    WHERE id = ?
  `).run(role || null, apartment_id || null, req.params.id);
  res.json({ success: true });
});

// Відхилити реєстрацію
router.put('/:id/reject', authRequired, roleRequired('admin'), (req, res) => {
  db.prepare(`UPDATE users SET registration_status = 'rejected' WHERE id = ?`).run(req.params.id);
  res.json({ success: true });
});

// Редагувати користувача
router.put('/:id', authRequired, roleRequired('admin'), (req, res) => {
  const { full_name, phone, telegram_id, role, apartment_id } = req.body;
  db.prepare(`
    UPDATE users SET
      full_name = COALESCE(?, full_name),
      phone = ?,
      telegram_id = ?,
      role = COALESCE(?, role),
      apartment_id = ?
    WHERE id = ?
  `).run(full_name || null, phone || null, telegram_id || null, role || null, apartment_id || null, req.params.id);
  res.json({ success: true });
});

// Скинути пароль користувачу (адмін)
router.put('/:id/reset-password', authRequired, roleRequired('admin'), (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 6) return res.status(400).json({ error: 'Пароль має містити щонайменше 6 символів' });
  const hash = bcrypt.hashSync(password, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, req.params.id);
  res.json({ success: true });
});

router.delete('/:id', authRequired, roleRequired('admin'), (req, res) => {
  if (+req.params.id === req.user.id) return res.status(400).json({ error: 'Не можна видалити власний обліковий запис' });
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
