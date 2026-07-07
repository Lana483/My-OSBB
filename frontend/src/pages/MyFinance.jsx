import { useEffect, useState } from 'react';
import api from '../api/client';
import { Card } from '../components/ui';

export default function MyFinance() {
  const [accruals, setAccruals] = useState([]);
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    async function load() {
      const [a, p] = await Promise.all([api.get('/finance/accruals'), api.get('/finance/payments')]);
      setAccruals(a.data);
      setPayments(p.data);
    }
    load();
  }, []);

  const totalAccrued = accruals.reduce((s, a) => s + a.amount, 0);
  const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
  const balance = totalAccrued - totalPaid;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-brand-dark">Мій рахунок</h1>
        <p className="text-muted mt-1">Нарахування та історія оплат по вашій квартирі</p>
      </div>

      <Card>
        <div className="text-sm text-muted mb-1">Поточний баланс</div>
        <div className={`font-mono-num text-3xl ${balance > 0 ? 'text-danger' : 'text-brand-dark'}`}>
          {balance.toFixed(2)} грн
        </div>
        <p className="text-sm text-muted mt-1">
          {balance > 0 ? 'Заборгованість — будь ласка, сплатіть найближчим часом' : 'Заборгованості немає, дякуємо!'}
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-6">
        <Card title="Нарахування">
          <ul className="text-sm space-y-2">
            {accruals.map((a) => (
              <li key={a.id} className="flex justify-between border-b border-border last:border-0 pb-2 last:pb-0">
                <div>
                  <div>{a.description || 'Нарахування'}</div>
                  <div className="text-xs text-muted">{a.period}</div>
                </div>
                <span className="font-mono-num">{a.amount.toFixed(2)} грн</span>
              </li>
            ))}
            {accruals.length === 0 && <p className="text-muted">Немає нарахувань</p>}
          </ul>
        </Card>

        <Card title="Історія оплат">
          <ul className="text-sm space-y-2">
            {payments.map((p) => (
              <li key={p.id} className="flex justify-between border-b border-border last:border-0 pb-2 last:pb-0">
                <div>
                  <div>{p.note || 'Оплата'}</div>
                  <div className="text-xs text-muted">{p.paid_at?.slice(0, 10)} · {p.method}</div>
                </div>
                <span className="font-mono-num text-brand-dark">{p.amount.toFixed(2)} грн</span>
              </li>
            ))}
            {payments.length === 0 && <p className="text-muted">Оплат ще не було</p>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
