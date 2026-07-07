const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { authRequired, SECRET } = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Вкажіть email та пароль' });

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (!user) return res.status(401).json({ error: 'Невірний email або пароль' });

  const ok = bcrypt.compareSync(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'Невірний email або пароль' });

  if (user.registration_status === 'pending') {
    return res.status(403).json({ error: 'Ваш обліковий запис очікує підтвердження адміністратором' });
  }
  if (user.registration_status === 'rejected') {
    return res.status(403).json({ error: 'Реєстрацію відхилено. Зверніться до адміністратора ОСББ' });
  }

  const token = jwt.sign(
    { id: user.id, role: user.role, apartment_id: user.apartment_id, full_name: user.full_name },
    SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    token,
    user: {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      apartment_id: user.apartment_id
    }
  });
});

// Реєстрація нового мешканця — потребує підтвердження Головою/Адміністратором
router.post('/register', (req, res) => {
  const { full_name, email, phone, telegram_id, password, apartment_id } = req.body;
  if (!full_name || !email || !password) {
    return res.status(400).json({ error: "Заповніть обов'язкові поля" });
  }
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (exists) return res.status(409).json({ error: 'Користувач з такою поштою вже існує' });

  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare(`
    INSERT INTO users (full_name, email, phone, telegram_id, password_hash, role, registration_status, apartment_id)
    VALUES (?, ?, ?, ?, ?, 'user', 'pending', ?)
  `).run(full_name, email.toLowerCase(), phone || null, telegram_id || null, hash, apartment_id || null);

  res.status(201).json({ id: info.lastInsertRowid, message: 'Заявку подано. Очікуйте підтвердження адміністратором.' });
});

router.get('/me', authRequired, (req, res) => {
  const user = db.prepare('SELECT id, full_name, email, phone, telegram_id, role, apartment_id FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
});

module.exports = router;
