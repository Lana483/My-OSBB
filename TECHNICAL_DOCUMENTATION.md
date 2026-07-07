# Технічна документація — ОСББ (система управління будинком)

Версія документа: 1.0
Дата: липень 2026

---

## 1. Огляд системи

Веб-застосунок для управління багатоквартирним будинком ОСББ. Складається з двох незалежних частин:

- **Backend** — REST API на Node.js/Express, дані зберігаються в SQLite.
- **Frontend** — односторінковий застосунок (SPA) на React, збирається через Vite.

Дві частини спілкуються по HTTP через JSON API з авторизацією на основі JWT-токенів.

```
┌─────────────────┐        HTTPS/JSON         ┌──────────────────┐
│   React SPA      │ ────────────────────────▶ │  Express API      │
│  (Vite, port 5173)│ ◀──────────────────────── │ (Node.js, port 4000)│
└─────────────────┘                            └─────────┬────────┘
                                                            │
                                                            ▼
                                                   ┌──────────────────┐
                                                   │  SQLite (osbb.db) │
                                                   └──────────────────┘
```

---

## 2. Технологічний стек

| Шар | Технологія | Призначення |
|---|---|---|
| Backend runtime | Node.js 22+ | виконання сервера |
| Web-фреймворк | Express 4 | маршрутизація, middleware |
| База даних | better-sqlite3 | синхронний драйвер SQLite, файлова БД |
| Автентифікація | jsonwebtoken, bcryptjs | JWT-токени, хешування паролів |
| Завантаження файлів | multer | документи, вкладення заявок |
| Frontend framework | React 19 | UI |
| Збірка | Vite 8 | dev-сервер, production build |
| Маршрутизація | react-router-dom | клієнтський роутинг |
| HTTP-клієнт | axios | звернення до API |
| Стилі | Tailwind CSS v4 | утилітарні класи, дизайн-токени через `@theme` |

---

## 3. Структура репозиторію

```
osbb-app/
├── backend/
│   ├── server.js              # точка входу Express, монтування роутів
│   ├── db.js                  # підключення SQLite + DDL-схема (CREATE TABLE)
│   ├── middleware/
│   │   └── auth.js            # authRequired, roleRequired(...roles)
│   ├── routes/
│   │   ├── auth.js             # /api/auth — логін, реєстрація, /me
│   │   ├── users.js            # /api/users — адміністрування користувачів
│   │   ├── apartments.js       # /api/apartments — квартири та мешканці
│   │   ├── finance.js          # /api/finance — тарифи, нарахування, платежі
│   │   ├── requests.js         # /api/requests — заявки на обслуговування
│   │   ├── meetings.js         # /api/meetings — збори, порядок денний, голосування
│   │   ├── documents.js        # /api/documents — файли ОСББ
│   │   └── announcements.js    # /api/announcements — оголошення
│   ├── data/
│   │   └── seed.js             # наповнення БД демо-даними (npm run seed)
│   └── uploads/                # завантажені файли (документи, вкладення заявок)
└── frontend/
    └── src/
        ├── main.jsx / App.jsx  # точка входу, роутинг, охоронці маршрутів
        ├── api/client.js       # axios-інстанс з автопідстановкою JWT
        ├── context/AuthContext.jsx  # стан авторизації, login()/logout()
        ├── components/
        │   ├── Layout.jsx       # сайдбар + навігація, залежна від ролі
        │   ├── BuildingMark.jsx # логотип + візуалізація статусу квартир
        │   └── ui.jsx           # Card, StatusBadge
        └── pages/
            ├── Login.jsx, Register.jsx
            ├── Dashboard.jsx
            ├── Users.jsx        # адмін: підтвердження реєстрацій
            ├── Apartments.jsx, Finance.jsx, MyFinance.jsx
            ├── Requests.jsx, Meetings.jsx
            ├── Documents.jsx, Announcements.jsx
```

---

## 4. Модель даних

### 4.1 users
| Поле | Тип | Опис |
|---|---|---|
| id | INTEGER PK | |
| full_name | TEXT | ПІБ |
| email | TEXT UNIQUE | логін |
| phone | TEXT | телефон |
| telegram_id | TEXT | ID Telegram-акаунту (для майбутньої бот-інтеграції) |
| password_hash | TEXT | bcrypt-хеш пароля |
| role | TEXT | `admin` \| `user` |
| registration_status | TEXT | `pending` \| `approved` \| `rejected` |
| apartment_id | INTEGER FK → apartments.id | прив'язка до квартири |
| created_at | TEXT | дата реєстрації |

### 4.2 apartments
id, number, entrance, floor, area, owner_share (частка власності для голосування), created_at.

### 4.3 tariffs
id, name, rate_per_m2, active_from.

### 4.4 accruals (нарахування)
id, apartment_id → apartments, period (напр. `2026-07`), tariff_id → tariffs, amount, description, created_at.

### 4.5 payments (платежі)
id, apartment_id → apartments, amount, paid_at, method, note.

### 4.6 requests (заявки на обслуговування)
| Поле | Тип | Опис |
|---|---|---|
| id | INTEGER PK | |
| apartment_id | FK → apartments | необов'язково |
| created_by | FK → users | автор заявки |
| assigned_to | FK → users | відповідальний адміністратор |
| category | TEXT | сантехніка / електрика / опалення / ... |
| title, description | TEXT | |
| attachment_filename | TEXT | ім'я файлу на диску (uuid) |
| attachment_original_name | TEXT | оригінальна назва для скачування |
| status | TEXT | `new` \| `in_progress` \| `completed` \| `closed` |
| created_at, updated_at | TEXT | |

### 4.7 meetings / agenda_items / votes
- `meetings`: id, title, description, meeting_date, status (`scheduled`\|`open_voting`\|`closed`).
- `agenda_items`: id, meeting_id → meetings, question.
- `votes`: id, agenda_item_id → agenda_items, apartment_id → apartments, choice (`for`\|`against`\|`abstain`), voted_at. **Унікальність** `(agenda_item_id, apartment_id)` — одна квартира голосує один раз за питання; результати зважуються за `owner_share`.

### 4.8 documents
id, title, description, filename (uuid на диску), original_name, category, uploaded_by → users, uploaded_at.

### 4.9 announcements
id, title, body, created_by → users, created_at.

### ER-зв'язки (спрощено)
```
apartments 1───* users
apartments 1───* accruals
apartments 1───* payments
apartments 1───* requests
apartments 1───* votes
users      1───* requests (created_by, assigned_to)
users      1───* documents (uploaded_by)
meetings   1───* agenda_items 1───* votes
tariffs    1───* accruals
```

---

## 5. Ролі та права доступу

Система використовує 2 ролі:

| Дія | admin | user |
|---|---|---|
| Перегляд/скачування документів | ✅ | ✅ |
| Створення/редагування/видалення документів | ✅ | ❌ |
| Створення заявки | ✅ | ✅ |
| Перегляд усіх заявок / фільтри / пошук | ✅ | ❌ (бачить лише свої) |
| Зміна статусу / призначення заявки | ✅ | ❌ |
| Керування квартирами, тарифами, нарахуваннями, платежами | ✅ | ❌ |
| Перегляд свого рахунку (нарахування/оплати) | — | ✅ |
| Створення зборів, зміна їх статусу, перегляд результатів | ✅ | ❌ |
| Голосування по відкритих зборах | ❌ (адмін не голосує) | ✅ |
| Публікація оголошень | ✅ | ❌ (тільки перегляд) |
| Підтвердження/відхилення реєстрацій, керування ролями | ✅ | ❌ |

Перевірка прав реалізована через middleware `roleRequired('admin')`, який підключається до потрібних маршрутів у `routes/*.js`.

### Життєвий цикл реєстрації користувача
```
[Форма /register] → registration_status = 'pending'
        │
        ▼
Адмін відкриває "Користувачі" → бачить заявку
        │
   ┌────┴─────┐
   ▼          ▼
Підтвердити   Відхилити
(approved,    (rejected)
 можна одразу
 призначити
 квартиру/роль)
        │
        ▼
Логін дозволено лише при registration_status = 'approved'
```

---

## 6. API — довідник ендпоінтів

Базовий шлях: `/api`. Усі захищені маршрути очікують заголовок `Authorization: Bearer <token>`.

### 6.1 Auth (`/api/auth`)
| Метод | Шлях | Доступ | Опис |
|---|---|---|---|
| POST | `/login` | публічний | `{email, password}` → `{token, user}`. Відхиляє, якщо `registration_status` не `approved` |
| POST | `/register` | публічний | створює користувача зі статусом `pending`, токен не видається |
| GET | `/me` | авторизований | поточний профіль |

### 6.2 Users (`/api/users`) — лише admin
| Метод | Шлях | Опис |
|---|---|---|
| GET | `/?status=pending\|approved\|rejected` | список користувачів з фільтром |
| PUT | `/:id/approve` | підтвердити реєстрацію, опційно `{role, apartment_id}` |
| PUT | `/:id/reject` | відхилити реєстрацію |
| PUT | `/:id` | редагувати `{full_name, phone, telegram_id, role, apartment_id}` |
| PUT | `/:id/reset-password` | скинути пароль |
| DELETE | `/:id` | видалити (не можна видалити себе) |

### 6.3 Apartments (`/api/apartments`)
| Метод | Шлях | Доступ | Опис |
|---|---|---|---|
| GET | `/` | усі | список з розрахованим балансом (нараховано − сплачено) |
| GET | `/:id` | усі | картка квартири + мешканці |
| POST | `/` | admin | створити квартиру |
| PUT | `/:id` | admin | редагувати |
| DELETE | `/:id` | admin | видалити |
| POST | `/:id/residents` | admin | створити обліковий запис мешканця (одразу `approved`) |

### 6.4 Finance (`/api/finance`)
| Метод | Шлях | Доступ | Опис |
|---|---|---|---|
| GET/POST | `/tariffs` | усі / admin | тарифи (грн/м²) |
| GET | `/accruals?apartment_id=` | усі (user — лише свої) | нарахування |
| POST | `/accruals` | admin | одиничне нарахування |
| POST | `/accruals/bulk` | admin | масове нарахування по тарифу на всі квартири за період |
| GET | `/payments?apartment_id=` | усі (user — лише свої) | платежі |
| POST | `/payments` | admin | реєстрація платежу |
| GET | `/summary` | admin | загальні суми + топ боржників |

### 6.5 Requests (`/api/requests`)
| Метод | Шлях | Доступ | Опис |
|---|---|---|---|
| GET | `/?status=&category=&q=` | усі (user бачить лише свої, admin — усі з фільтрами) | список |
| GET | `/:id` | автор або admin | картка заявки |
| POST | `/` (multipart, поле `attachment`) | усі | створення заявки з опційним файлом |
| PUT | `/:id/status` | admin | `new`/`in_progress`/`completed`/`closed` |
| PUT | `/:id/assign` | admin | призначити відповідального |
| GET | `/:id/attachment` | автор або admin | скачати вкладення |

### 6.6 Meetings (`/api/meetings`)
| Метод | Шлях | Доступ | Опис |
|---|---|---|---|
| GET | `/` | усі | збори з порядком денним |
| POST | `/` | admin | створити збори + `agenda: string[]` |
| PUT | `/:id/status` | admin | `scheduled`/`open_voting`/`closed` |
| GET | `/:id/results` | усі | результати голосування, зважені за `owner_share` |
| POST | `/agenda/:agendaItemId/vote` | усі | `{choice: 'for'|'against'|'abstain'}`, upsert по квартирі |

### 6.7 Documents (`/api/documents`)
| Метод | Шлях | Доступ | Опис |
|---|---|---|---|
| GET | `/` | усі | список |
| POST | `/` (multipart, поле `file`) | admin | завантажити |
| PUT | `/:id` | admin | редагувати метадані |
| GET | `/:id/download` | усі | скачати файл |
| DELETE | `/:id` | admin | видалити |

### 6.8 Announcements (`/api/announcements`)
| Метод | Шлях | Доступ |
|---|---|---|
| GET | `/` | усі |
| POST | `/` | admin |
| DELETE | `/:id` | admin |

---

## 7. Авторизація та безпека

- **JWT**: підписується `SECRET` (`process.env.JWT_SECRET`, за замовчуванням dev-значення в `middleware/auth.js` — **обов'язково змінити перед продакшеном**), термін дії 7 днів. Payload: `{id, role, apartment_id, full_name}`.
- **Паролі**: хешуються `bcryptjs` (10 раундів) перед збереженням, у відкритому вигляді ніде не зберігаються.
- **Middleware**:
  - `authRequired` — перевіряє заголовок `Authorization: Bearer`, кладе розшифрований payload у `req.user`.
  - `roleRequired(...roles)` — повертає 403, якщо роль користувача не входить у дозволені.
- **Файли**: `multer` зберігає файли під випадковим UUID-ім'ям на диску (`backend/uploads/`), оригінальна назва зберігається окремим полем у БД — унеможливлює directory traversal та колізії імен.
- **CORS**: увімкнено без обмежень (`cors()`) — для продакшену слід звузити до конкретного домену фронтенду.

---

## 8. Frontend — архітектура

- **AuthContext** (`context/AuthContext.jsx`) зберігає `user` у `localStorage` (`osbb_token`, `osbb_user`) та надає `login()`, `logout()`, `isAdmin`.
- **api/client.js** — axios-інстанс з інтерцептором, що підставляє токен у кожен запит і робить редірект на `/login` при 401.
- **Роутинг** (`App.jsx`):
  - `/login`, `/register` — публічні.
  - Усе інше обгорнуто в `ProtectedRoute` (вимагає авторизації) і рендериться всередині `Layout`.
  - Маршрути, чутливі до ролі (`/users`, `/apartments`, `/finance`), додатково обгорнуті в `AdminRoute`.
- **Layout.jsx** — сайдбар з пунктами меню, що відрізняються для admin/user (масиви `adminLinks` / `residentLinks`).
- **Дизайн-система**: кольори, шрифти та інші токени визначені через Tailwind v4 `@theme` у `src/index.css` (змінні `--color-brand`, `--color-accent`, `--font-display` тощо), завдяки чому класи на кшталт `bg-brand`, `text-danger`, `font-display` генеруються автоматично.
- **BuildingMark.jsx** — сигнатурний візуальний компонент: `BuildingMark` (логотип-будиночок) і `BuildingGrid` (сітка квартир, зафарбована за статусом балансу — використовується на дашборді).

---

## 9. Розгортання та запуск

### Розробка
```bash
# Backend
cd backend
npm install
npm run seed     # одноразово: демо-дані
npm run dev       # http://localhost:4000 (--watch, автоперезапуск)

# Frontend
cd frontend
npm install
npm run dev       # http://localhost:5173, проксі /api → localhost:4000
```

### Production-збірка фронтенда
```bash
cd frontend
npm run build      # dist/ — статичні файли для будь-якого веб-сервера/CDN
```

### Змінні середовища (backend/.env)
```
PORT=4000
JWT_SECRET=<довгий_випадковий_рядок>
```

### Рекомендації для продакшену
1. Замінити `JWT_SECRET` на криптостійке значення, не комітити `.env`.
2. Звузити CORS до домену фронтенду.
3. За зростання навантаження — мігрувати з SQLite на PostgreSQL (схема легко переноситься, оскільки запити написані на стандартному SQL без специфічних для SQLite конструкцій, окрім `datetime('now')`).
4. Винести `uploads/` на окреме сховище (S3-сумісне) при масштабуванні понад один інстанс сервера.
5. Додати rate-limiting на `/api/auth/login` та `/api/auth/register`.
6. Налаштувати HTTPS (реверс-проксі — nginx/Caddy) перед публічним доступом.

---

## 10. Дорожня карта (наступні етапи, поза межами поточної реалізації)

- Голосування/збори — розширення: анонімне голосування, нагадування.
- Модуль **Сбір коштів** (fundraising): цільові суми, прогрес-бар, підтвердження внесків.
- Повноцінні **Рахунки/Інвойси** з генерацією PDF на основі завантажених розрахунків комунальних послуг.
- **Telegram-бот**: прив'язка акаунту через `telegram_id`, сповіщення про нові документи/рахунки/збори/зміну статусу заявки, голосування прямо в Telegram.
- Ролі `Chairman` / `Accountant` / `Board Member` — якщо знадобиться більш гранульований розподіл прав, ніж поточні `admin`/`user`.

---

## 11. Демо-доступи (після `npm run seed`)

| Роль | Email | Пароль |
|---|---|---|
| Адміністратор | admin@osbb.ua | admin123 |
| Користувач | ivan@example.com | user123 |
| Користувач | olena@example.com | user123 |
| Очікує підтвердження | maria@example.com | user123 (не увійде, доки адмін не схвалить) |
