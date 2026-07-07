const bcrypt = require('bcryptjs');
const db = require('../db');

console.log('Заповнюємо базу демо-даними...');

const apartmentsData = [
  { number: '1', entrance: '1', floor: 1, area: 45.2 },
  { number: '2', entrance: '1', floor: 1, area: 62.8 },
  { number: '3', entrance: '1', floor: 2, area: 45.2 },
  { number: '4', entrance: '1', floor: 2, area: 78.5 },
  { number: '5', entrance: '2', floor: 1, area: 54.0 },
  { number: '6', entrance: '2', floor: 1, area: 54.0 },
];

const insertApt = db.prepare(`INSERT INTO apartments (number, entrance, floor, area, owner_share) VALUES (?, ?, ?, ?, ?)`);
const totalArea = apartmentsData.reduce((s, a) => s + a.area, 0);
const aptIds = apartmentsData.map(a => insertApt.run(a.number, a.entrance, a.floor, a.area, +(a.area / totalArea).toFixed(4)).lastInsertRowid);

const insertUser = db.prepare(`
  INSERT INTO users (full_name, email, phone, telegram_id, password_hash, role, registration_status, apartment_id)
  VALUES (?, ?, ?, ?, ?, ?, 'approved', ?)
`);

insertUser.run('Адміністратор ОСББ', 'admin@osbb.ua', '+380000000000', null, bcrypt.hashSync('admin123', 10), 'admin', null);
const ivanId = insertUser.run('Іван Петренко', 'ivan@example.com', '+380671234567', '123456789', bcrypt.hashSync('user123', 10), 'user', aptIds[0]).lastInsertRowid;
insertUser.run('Олена Коваленко', 'olena@example.com', '+380671234568', null, bcrypt.hashSync('user123', 10), 'user', aptIds[1]);

// Користувач, що очікує підтвердження реєстрації (для демонстрації approval-флоу)
db.prepare(`
  INSERT INTO users (full_name, email, phone, telegram_id, password_hash, role, registration_status, apartment_id)
  VALUES (?, ?, ?, ?, ?, 'user', 'pending', ?)
`).run('Марія Сидоренко', 'maria@example.com', '+380671234569', null, bcrypt.hashSync('user123', 10), aptIds[3]);

const insertTariff = db.prepare(`INSERT INTO tariffs (name, rate_per_m2) VALUES (?, ?)`);
const tariffId = insertTariff.run('Утримання будинку', 12.5).lastInsertRowid;

const insertAccrual = db.prepare(`
  INSERT INTO accruals (apartment_id, period, tariff_id, amount, description) VALUES (?, ?, ?, ?, ?)
`);
const insertPayment = db.prepare(`INSERT INTO payments (apartment_id, amount, method, note) VALUES (?, ?, ?, ?)`);

apartmentsData.forEach((a, i) => {
  const amount = Math.round(a.area * 12.5 * 100) / 100;
  insertAccrual.run(aptIds[i], '2026-06', tariffId, amount, 'Утримання будинку, червень 2026');
  if (i % 2 === 0) insertPayment.run(aptIds[i], amount, 'card', 'Оплата через додаток');
});

const insertRequest = db.prepare(`
  INSERT INTO requests (apartment_id, created_by, category, title, description, status) VALUES (?, ?, ?, ?, ?, ?)
`);
insertRequest.run(aptIds[0], ivanId, 'сантехніка', 'Тече кран у ванній', 'Прошу направити сантехніка', 'new');
insertRequest.run(aptIds[0], ivanId, 'електрика', 'Не працює світло на сходовій клітці', '', 'in_progress');

const meetingInfo = db.prepare(`
  INSERT INTO meetings (title, description, meeting_date, status) VALUES (?, ?, ?, ?)
`).run('Загальні збори співвласників', 'Розгляд кошторису на 2026 рік', '2026-07-15', 'open_voting');
const insertAgenda = db.prepare(`INSERT INTO agenda_items (meeting_id, question) VALUES (?, ?)`);
insertAgenda.run(meetingInfo.lastInsertRowid, 'Затвердити кошторис на 2026 рік');
insertAgenda.run(meetingInfo.lastInsertRowid, 'Обрати підрядника для ремонту даху');

const insertAnnouncement = db.prepare(`INSERT INTO announcements (title, body, created_by) VALUES (?, ?, ?)`);
insertAnnouncement.run('Планове відключення води', 'Увага! 5 липня з 9:00 до 15:00 буде проводитись планове відключення холодної води у зв\'язку з ремонтними роботами.', null);

console.log('Готово! Демо-акаунти:');
console.log('  Адмін: admin@osbb.ua / admin123');
console.log('  Користувач: ivan@example.com / user123');
console.log('  Користувач: olena@example.com / user123');
console.log('  Очікує підтвердження: maria@example.com / user123 (не зможе увійти, поки адмін не схвалить)');
