const express = require('express');
const db = require('../db');
const { authRequired, roleRequired } = require('../middleware/auth');

const router = express.Router();

router.get('/', authRequired, (req, res) => {
  const meetings = db.prepare('SELECT * FROM meetings ORDER BY meeting_date DESC').all();
  const withAgenda = meetings.map(m => ({
    ...m,
    agenda: db.prepare('SELECT * FROM agenda_items WHERE meeting_id = ?').all(m.id)
  }));
  res.json(withAgenda);
});

router.post('/', authRequired, roleRequired('admin'), (req, res) => {
  const { title, description, meeting_date, agenda } = req.body;
  if (!title || !meeting_date) return res.status(400).json({ error: "Вкажіть назву та дату зборів" });
  const info = db.prepare(`
    INSERT INTO meetings (title, description, meeting_date) VALUES (?, ?, ?)
  `).run(title, description || null, meeting_date);
  const meetingId = info.lastInsertRowid;
  if (Array.isArray(agenda)) {
    const insertItem = db.prepare('INSERT INTO agenda_items (meeting_id, question) VALUES (?, ?)');
    agenda.forEach(q => insertItem.run(meetingId, q));
  }
  res.status(201).json({ id: meetingId });
});

router.put('/:id/status', authRequired, roleRequired('admin'), (req, res) => {
  const { status } = req.body;
  if (!['scheduled', 'open_voting', 'closed'].includes(status)) {
    return res.status(400).json({ error: 'Невірний статус' });
  }
  db.prepare('UPDATE meetings SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ success: true });
});

// Результати голосування по кожному питанню (з урахуванням частки власності)
router.get('/:id/results', authRequired, (req, res) => {
  const items = db.prepare('SELECT * FROM agenda_items WHERE meeting_id = ?').all(req.params.id);
  const results = items.map(item => {
    const votes = db.prepare(`
      SELECT v.choice, COALESCE(a.owner_share, 1) AS share
      FROM votes v JOIN apartments a ON a.id = v.apartment_id
      WHERE v.agenda_item_id = ?
    `).all(item.id);
    const tally = { for: 0, against: 0, abstain: 0, votesCount: votes.length };
    votes.forEach(v => { tally[v.choice] += v.share; });
    return { agenda_item: item, tally };
  });
  res.json(results);
});

// Проголосувати (одна квартира = один голос по кожному питанню)
router.post('/agenda/:agendaItemId/vote', authRequired, (req, res) => {
  const { choice } = req.body;
  if (!['for', 'against', 'abstain'].includes(choice)) {
    return res.status(400).json({ error: 'Невірний варіант голосування' });
  }
  const apartment_id = req.user.role === 'user' ? req.user.apartment_id : req.body.apartment_id;
  if (!apartment_id) return res.status(400).json({ error: 'Не визначено квартиру для голосування' });

  try {
    db.prepare(`
      INSERT INTO votes (agenda_item_id, apartment_id, choice) VALUES (?, ?, ?)
      ON CONFLICT(agenda_item_id, apartment_id) DO UPDATE SET choice = excluded.choice, voted_at = datetime('now')
    `).run(req.params.agendaItemId, apartment_id, choice);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Не вдалося зберегти голос' });
  }
});

module.exports = router;
