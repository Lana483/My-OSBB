const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authRequired, roleRequired } = require('../middleware/auth');

const router = express.Router();

// Список квартир з балансом (нарахування - оплати)
router.get('/', authRequired, (req, res) => {
  const rows = db.prepare(`
    SELECT a.*,
      COALESCE((SELECT SUM(amount) FROM accruals WHERE apartment_id = a.id), 0) AS total_accrued,
      COALESCE((SELECT SUM(amount) FROM payments WHERE apartment_id = a.id), 0) AS total_paid,
      (SELECT COUNT(*) FROM users WHERE apartment_id = a.id) AS residents_count
    FROM apartments a
    ORDER BY CAST(a.number AS INTEGER)
  `).all();
  const withBalance = rows.map(r => ({ ...r, balance: r.total_accrued - r.total_paid }));
  res.json(withBalance);
});

router.get('/:id', authRequired, (req, res) => {
  const apt = db.prepare('SELECT * FROM apartments WHERE id = ?').get(req.params.id);
  if (!apt) return res.status(404).json({ error: 'Квартиру не знайдено' });
  const residents = db.prepare('SELECT id, full_name, email, phone, role FROM users WHERE apartment_id = ?').all(req.params.id);
  res.json({ ...apt, residents });
});

router.post('/', authRequired, roleRequired('admin'), (req, res) => {
  const { number, entrance, floor, area, owner_share } = req.body;
  if (!number || !area) return res.status(400).json({ error: "Вкажіть номер квартири та площу" });
  const info = db.prepare(`
    INSERT INTO apartments (number, entrance, floor, area, owner_share) VALUES (?, ?, ?, ?, ?)
  `).run(number, entrance || null, floor || null, area, owner_share || 0);
  res.status(201).json({ id: info.lastInsertRowid });
});

router.put('/:id', authRequired, roleRequired('admin'), (req, res) => {
  const { number, entrance, floor, area, owner_share } = req.body;
  db.prepare(`
    UPDATE apartments SET number=?, entrance=?, floor=?, area=?, owner_share=? WHERE id=?
  `).run(number, entrance, floor, area, owner_share, req.params.id);
  res.json({ success: true });
});

router.delete('/:id', authRequired, roleRequired('admin'), (req, res) => {
  db.prepare('DELETE FROM apartments WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Додати мешканця до квартири (створює обліковий запис, одразу підтверджений адміном)
router.post('/:id/residents', authRequired, roleRequired('admin'), (req, res) => {
  const { full_name, email, phone, telegram_id, password, role } = req.body;
  if (!full_name || !email || !password) return res.status(400).json({ error: "Заповніть обов'язкові поля" });
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (exists) return res.status(409).json({ error: 'Ця пошта вже використовується' });
  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare(`
    INSERT INTO users (full_name, email, phone, telegram_id, password_hash, role, registration_status, apartment_id)
    VALUES (?, ?, ?, ?, ?, ?, 'approved', ?)
  `).run(full_name, email.toLowerCase(), phone || null, telegram_id || null, hash, role || 'user', req.params.id);
  res.status(201).json({ id: info.lastInsertRowid });
});

module.exports = router;
