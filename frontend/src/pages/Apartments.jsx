import { useEffect, useState } from 'react';
import api from '../api/client';
import { Card } from '../components/ui';

const emptyForm = { number: '', entrance: '', floor: '', area: '', owner_share: '' };

export default function Apartments() {
  const [apartments, setApartments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  async function load() {
    const { data } = await api.get('/apartments');
    setApartments(data);
  }

  useEffect(() => { load(); }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/apartments', { ...form, floor: form.floor ? +form.floor : null, area: +form.area, owner_share: +form.owner_share || 0 });
      setForm(emptyForm);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Помилка збереження');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-brand-dark">Квартири</h1>
        <p className="text-muted mt-1">Реєстр квартир і баланс по кожній</p>
      </div>

      <Card title="Додати квартиру">
        <form onSubmit={handleSubmit} className="grid grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs text-muted mb-1">Номер</label>
            <input required value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
          </div>
          <div>
            <label className="block text-xs text-muted mb-1">Під'їзд</label>
            <input value={form.entrance} onChange={(e) => setForm({ ...form, entrance: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
          </div>
          <div>
            <label className="block text-xs text-muted mb-1">Поверх</label>
            <input type="number" value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
          </div>
          <div>
            <label className="block text-xs text-muted mb-1">Площа, м²</label>
            <input required type="number" step="0.1" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
          </div>
          <button className="bg-brand hover:bg-brand-dark text-white text-sm font-medium py-1.5 rounded-md">Додати</button>
        </form>
        {error && <p className="text-sm text-danger mt-2">{error}</p>}
      </Card>

      <Card title={`Список квартир (${apartments.length})`}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted border-b border-border">
              <th className="py-2 font-medium">№</th>
              <th className="font-medium">Під'їзд</th>
              <th className="font-medium">Поверх</th>
              <th className="font-medium">Площа</th>
              <th className="font-medium">Мешканців</th>
              <th className="font-medium text-right">Баланс</th>
            </tr>
          </thead>
          <tbody>
            {apartments.map((a) => (
              <tr key={a.id} className="border-b border-border last:border-0">
                <td className="py-2 font-medium">{a.number}</td>
                <td>{a.entrance || '—'}</td>
                <td>{a.floor ?? '—'}</td>
                <td className="font-mono-num">{a.area} м²</td>
                <td>{a.residents_count}</td>
                <td className={`text-right font-mono-num ${a.balance > 0 ? 'text-danger' : 'text-brand-dark'}`}>
                  {a.balance.toFixed(2)} грн
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
