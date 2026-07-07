import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card, StatusBadge } from '../components/ui';
import { BuildingGrid } from '../components/BuildingMark';

export default function Dashboard() {
  const { isAdmin } = useAuth();
  const [apartments, setApartments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [requests, setRequests] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const calls = [api.get('/apartments'), api.get('/requests'), api.get('/announcements')];
      if (isAdmin) calls.push(api.get('/finance/summary'));
      const results = await Promise.all(calls);
      setApartments(results[0].data);
      setRequests(results[1].data);
      setAnnouncements(results[2].data);
      if (isAdmin) setSummary(results[3].data);
      setLoading(false);
    }
    load();
  }, [isAdmin]);

  if (loading) return <p className="text-muted">Завантаження...</p>;

  const openRequests = requests.filter((r) => r.status === 'new' || r.status === 'in_progress');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-brand-dark">Огляд будинку</h1>
        <p className="text-muted mt-1">Стан справ ОСББ на сьогодні</p>
      </div>

      {isAdmin && summary && (
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <div className="text-sm text-muted mb-1">Нараховано всього</div>
            <div className="font-mono-num text-2xl text-ink">{summary.totalAccrued.toFixed(2)} грн</div>
          </Card>
          <Card>
            <div className="text-sm text-muted mb-1">Сплачено всього</div>
            <div className="font-mono-num text-2xl text-brand-dark">{summary.totalPaid.toFixed(2)} грн</div>
          </Card>
          <Card>
            <div className="text-sm text-muted mb-1">Заборгованість</div>
            <div className="font-mono-num text-2xl text-danger">
              {(summary.totalAccrued - summary.totalPaid).toFixed(2)} грн
            </div>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-3 gap-6">
        <Card title="Статус оплат по квартирах" className="col-span-2">
          <BuildingGrid apartments={apartments} />
          <div className="flex gap-4 mt-4 text-xs text-muted">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-brand-soft border border-brand inline-block" /> Оплачено</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-danger-soft border border-danger inline-block" /> Борг</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-accent-soft border border-accent inline-block" /> Переплата</span>
          </div>
        </Card>

        <Card title="Активні заявки">
          {openRequests.length === 0 && <p className="text-sm text-muted">Немає активних заявок</p>}
          <ul className="space-y-3">
            {openRequests.slice(0, 5).map((r) => (
              <li key={r.id} className="text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate">{r.title}</span>
                  <StatusBadge status={r.status} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Останні оголошення">
        {announcements.length === 0 && <p className="text-sm text-muted">Оголошень немає</p>}
        <ul className="space-y-4">
          {announcements.slice(0, 3).map((a) => (
            <li key={a.id} className="border-b border-border last:border-0 pb-3 last:pb-0">
              <div className="font-medium text-sm">{a.title}</div>
              <p className="text-sm text-ink-soft mt-1">{a.body}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
