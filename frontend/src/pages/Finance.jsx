import { useEffect, useState } from 'react';
import api from '../api/client';
import { Card } from '../components/ui';

export default function Finance() {
  const [tariffs, setTariffs] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [tariffForm, setTariffForm] = useState({ name: '', rate_per_m2: '' });
  const [bulkForm, setBulkForm] = useState({ tariff_id: '', period: '', description: '' });
  const [paymentForm, setPaymentForm] = useState({ apartment_id: '', amount: '', method: 'card', note: '' });
  const [message, setMessage] = useState('');

  async function load() {
    const [t, a, p] = await Promise.all([
      api.get('/finance/tariffs'),
      api.get('/apartments'),
      api.get('/finance/payments'),
    ]);
    setTariffs(t.data);
    setApartments(a.data);
    setPayments(p.data);
  }

  useEffect(() => { load(); }, []);

  async function addTariff(e) {
    e.preventDefault();
    await api.post('/finance/tariffs', { name: tariffForm.name, rate_per_m2: +tariffForm.rate_per_m2 });
    setTariffForm({ name: '', rate_per_m2: '' });
    load();
  }

  async function runBulkAccrual(e) {
    e.preventDefault();
    const { data } = await api.post('/finance/accruals/bulk', {
      tariff_id: +bulkForm.tariff_id,
      period: bulkForm.period,
      description: bulkForm.description,
    });
    setMessage(`Нараховано для ${data.count} квартир`);
    setBulkForm({ tariff_id: '', period: '', description: '' });
    load();
  }

  async function addPayment(e) {
    e.preventDefault();
    await api.post('/finance/payments', {
      apartment_id: +paymentForm.apartment_id,
      amount: +paymentForm.amount,
      method: paymentForm.method,
      note: paymentForm.note,
    });
    setPaymentForm({ apartment_id: '', amount: '', method: 'card', note: '' });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-brand-dark">Фінанси</h1>
        <p className="text-muted mt-1">Тарифи, нарахування та облік платежів</p>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <Card title="Тарифи">
          <form onSubmit={addTariff} className="flex gap-2 mb-4">
            <input placeholder="Назва тарифу" required value={tariffForm.name}
              onChange={(e) => setTariffForm({ ...tariffForm, name: e.target.value })}
              className="flex-1 px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
            <input placeholder="грн/м²" type="number" step="0.01" required value={tariffForm.rate_per_m2}
              onChange={(e) => setTariffForm({ ...tariffForm, rate_per_m2: e.target.value })}
              className="w-28 px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
            <button className="bg-brand hover:bg-brand-dark text-white text-sm px-3 rounded-md">+</button>
          </form>
          <ul className="text-sm space-y-1">
            {tariffs.map((t) => (
              <li key={t.id} className="flex justify-between">
                <span>{t.name}</span>
                <span className="font-mono-num text-muted">{t.rate_per_m2} грн/м²</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Масове нарахування">
          <form onSubmit={runBulkAccrual} className="space-y-2">
            <select required value={bulkForm.tariff_id} onChange={(e) => setBulkForm({ ...bulkForm, tariff_id: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm">
              <option value="">Оберіть тариф</option>
              {tariffs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <input placeholder="Період (напр. 2026-07)" required value={bulkForm.period}
              onChange={(e) => setBulkForm({ ...bulkForm, period: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
            <input placeholder="Опис (необов'язково)" value={bulkForm.description}
              onChange={(e) => setBulkForm({ ...bulkForm, description: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
            <button className="bg-brand hover:bg-brand-dark text-white text-sm font-medium py-1.5 rounded-md w-full">
              Нарахувати на всі квартири
            </button>
          </form>
          {message && <p className="text-sm text-brand-dark mt-2">{message}</p>}
        </Card>
      </div>

      <Card title="Зареєструвати платіж">
        <form onSubmit={addPayment} className="grid grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs text-muted mb-1">Квартира</label>
            <select required value={paymentForm.apartment_id} onChange={(e) => setPaymentForm({ ...paymentForm, apartment_id: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm">
              <option value="">Оберіть</option>
              {apartments.map((a) => <option key={a.id} value={a.id}>№ {a.number}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-muted mb-1">Сума, грн</label>
            <input required type="number" step="0.01" value={paymentForm.amount}
              onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
          </div>
          <div>
            <label className="block text-xs text-muted mb-1">Спосіб</label>
            <select value={paymentForm.method} onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm">
              <option value="card">Картка</option>
              <option value="cash">Готівка</option>
              <option value="transfer">Переказ</option>
            </select>
          </div>
          <button className="bg-brand hover:bg-brand-dark text-white text-sm font-medium py-1.5 rounded-md">Додати платіж</button>
        </form>
      </Card>

      <Card title="Останні платежі">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted border-b border-border">
              <th className="py-2 font-medium">Квартира</th>
              <th className="font-medium">Дата</th>
              <th className="font-medium">Спосіб</th>
              <th className="font-medium text-right">Сума</th>
            </tr>
          </thead>
          <tbody>
            {payments.slice(0, 15).map((p) => (
              <tr key={p.id} className="border-b border-border last:border-0">
                <td className="py-2">№ {p.apartment_number || p.apartment_id}</td>
                <td className="text-muted">{p.paid_at?.slice(0, 10)}</td>
                <td className="text-muted">{p.method}</td>
                <td className="text-right font-mono-num text-brand-dark">{p.amount.toFixed(2)} грн</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
