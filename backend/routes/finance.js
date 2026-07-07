const express = require('express');
const db = require('../db');
const { authRequired, roleRequired } = require('../middleware/auth');

const router = express.Router();

// ---- Тарифи ----
router.get('/tariffs', authRequired, (req, res) => {
  res.json(db.prepare('SELECT * FROM tariffs ORDER BY active_from DESC').all());
});

router.post('/tariffs', authRequired, roleRequired('admin'), (req, res) => {
  const { name, rate_per_m2 } = req.body;
  if (!name || !rate_per_m2) return res.status(400).json({ error: "Вкажіть назву та ставку" });
  const info = db.prepare('INSERT INTO tariffs (name, rate_per_m2) VALUES (?, ?)').run(name, rate_per_m2);
  res.status(201).json({ id: info.lastInsertRowid });
});

// ---- Нарахування ----
router.get('/accruals', authRequired, (req, res) => {
  const { apartment_id } = req.query;
  let rows;
  if (req.user.role === 'user') {
    rows = db.prepare('SELECT * FROM accruals WHERE apartment_id = ? ORDER BY period DESC').all(req.user.apartment_id);
  } else if (apartment_id) {
    rows = db.prepare('SELECT * FROM accruals WHERE apartment_id = ? ORDER BY period DESC').all(apartment_id);
  } else {
    rows = db.prepare(`
      SELECT ac.*, a.number AS apartment_number
      FROM accruals ac JOIN apartments a ON a.id = ac.apartment_id
      ORDER BY ac.period DESC LIMIT 500
    `).all();
  }
  res.json(rows);
});

// Масове нарахування на всі квартири за тарифом для періоду (напр. "2026-07")
router.post('/accruals/bulk', authRequired, roleRequired('admin'), (req, res) => {
  const { tariff_id, period, description } = req.body;
  const tariff = db.prepare('SELECT * FROM tariffs WHERE id = ?').get(tariff_id);
  if (!tariff) return res.status(404).json({ error: 'Тариф не знайдено' });

  const apartments = db.prepare('SELECT id, area FROM apartments').all();
  const insert = db.prepare(`
    INSERT INTO accruals (apartment_id, period, tariff_id, amount, description) VALUES (?, ?, ?, ?, ?)
  `);
  const insertMany = db.transaction((apts) => {
    for (const apt of apts) {
      const amount = Math.round(apt.area * tariff.rate_per_m2 * 100) / 100;
      insert.run(apt.id, period, tariff_id, amount, description || tariff.name);
    }
  });
  insertMany(apartments);
  res.json({ success: true, count: apartments.length });
});

router.post('/accruals', authRequired, roleRequired('admin'), (req, res) => {
  const { apartment_id, period, amount, description } = req.body;
  if (!apartment_id || !period || !amount) return res.status(400).json({ error: "Заповніть обов'язкові поля" });
  const info = db.prepare(`
    INSERT INTO accruals (apartment_id, period, amount, description) VALUES (?, ?, ?, ?)
  `).run(apartment_id, period, amount, description || null);
  res.status(201).json({ id: info.lastInsertRowid });
});

// ---- Платежі ----
router.get('/payments', authRequired, (req, res) => {
  const { apartment_id } = req.query;
  let rows;
  if (req.user.role === 'user') {
    rows = db.prepare('SELECT * FROM payments WHERE apartment_id = ? ORDER BY paid_at DESC').all(req.user.apartment_id);
  } else if (apartment_id) {
    rows = db.prepare('SELECT * FROM payments WHERE apartment_id = ? ORDER BY paid_at DESC').all(apartment_id);
  } else {
    rows = db.prepare(`
      SELECT p.*, a.number AS apartment_number
      FROM payments p JOIN apartments a ON a.id = p.apartment_id
      ORDER BY p.paid_at DESC LIMIT 500
    `).all();
  }
  res.json(rows);
});

router.post('/payments', authRequired, roleRequired('admin'), (req, res) => {
  const { apartment_id, amount, method, note } = req.body;
  if (!apartment_id || !amount) return res.status(400).json({ error: "Заповніть обов'язкові поля" });
  const info = db.prepare(`
    INSERT INTO payments (apartment_id, amount, method, note) VALUES (?, ?, ?, ?)
  `).run(apartment_id, amount, method || null, note || null);
  res.status(201).json({ id: info.lastInsertRowid });
});

// ---- Загальна фінансова зведення (для дашборду) ----
router.get('/summary', authRequired, roleRequired('admin'), (req, res) => {
  const totalAccrued = db.prepare('SELECT COALESCE(SUM(amount),0) AS s FROM accruals').get().s;
  const totalPaid = db.prepare('SELECT COALESCE(SUM(amount),0) AS s FROM payments').get().s;
  const apartmentsCount = db.prepare('SELECT COUNT(*) AS c FROM apartments').get().c;
  const debtors = db.prepare(`
    SELECT a.id, a.number,
      COALESCE((SELECT SUM(amount) FROM accruals WHERE apartment_id = a.id),0) -
      COALESCE((SELECT SUM(amount) FROM payments WHERE apartment_id = a.id),0) AS balance
    FROM apartments a
    HAVING balance > 0
    ORDER BY balance DESC
    LIMIT 10
  `).all();
  res.json({ totalAccrued, totalPaid, apartmentsCount, debtors });
});

module.exports = router;
