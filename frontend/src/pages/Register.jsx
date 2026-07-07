import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { BuildingMark } from '../components/BuildingMark';

export default function Register() {
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', telegram_id: '', password: '', apartment_id: '' });
  const [apartments, setApartments] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Список квартир доступний без авторизації не потрібен для реєстрації —
    // якщо ендпоінт вимагає токен, просто дозволяємо ввести номер вручну.
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/auth/register', form);
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Не вдалося подати заявку на реєстрацію');
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg px-4">
        <div className="w-full max-w-sm text-center bg-surface border border-border rounded-xl p-6">
          <BuildingMark size={40} />
          <h1 className="font-display text-xl mt-3 text-brand-dark">Заявку подано</h1>
          <p className="text-sm text-ink-soft mt-2">
            Очікуйте підтвердження від адміністратора ОСББ. Після схвалення ви зможете увійти за вказаними email і паролем.
          </p>
          <Link to="/login" className="inline-block mt-4 text-sm text-brand-dark hover:underline">До входу</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-6">
          <BuildingMark size={40} />
          <h1 className="font-display text-2xl mt-3 text-brand-dark">Реєстрація мешканця</h1>
          <p className="text-sm text-muted mt-1 text-center">Обліковий запис активується після підтвердження адміністратором</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-surface border border-border rounded-xl p-6 space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">Повне ім'я *</label>
            <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full px-3 py-2 rounded-md border border-border bg-bg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email *</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-md border border-border bg-bg text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium mb-1">Телефон</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-border bg-bg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Telegram ID</label>
              <input value={form.telegram_id} onChange={(e) => setForm({ ...form, telegram_id: e.target.value })}
                placeholder="необов'язково"
                className="w-full px-3 py-2 rounded-md border border-border bg-bg text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Номер квартири</label>
            <input value={form.apartment_id} onChange={(e) => setForm({ ...form, apartment_id: e.target.value })}
              placeholder="ID квартири (уточніть в правління)"
              className="w-full px-3 py-2 rounded-md border border-border bg-bg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Пароль *</label>
            <input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2 rounded-md border border-border bg-bg text-sm" />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button className="w-full bg-brand hover:bg-brand-dark text-white font-medium py-2 rounded-md">
            Подати заявку
          </button>
          <p className="text-center text-sm text-muted">
            Вже є акаунт? <Link to="/login" className="text-brand-dark hover:underline">Увійти</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
