import { useEffect, useState } from 'react';
import api from '../api/client';
import { Card } from '../components/ui';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [filter, setFilter] = useState('pending');

  async function load() {
    const [u, a] = await Promise.all([
      api.get('/users', { params: filter === 'all' ? {} : { status: filter } }),
      api.get('/apartments'),
    ]);
    setUsers(u.data);
    setApartments(a.data);
  }

  useEffect(() => { load(); }, [filter]);

  async function approve(id, apartment_id) {
    await api.put(`/users/${id}/approve`, { apartment_id: apartment_id || null });
    load();
  }

  async function reject(id) {
    if (!confirm('Відхилити цю заявку на реєстрацію?')) return;
    await api.put(`/users/${id}/reject`);
    load();
  }

  async function changeRole(id, role) {
    await api.put(`/users/${id}`, { role });
    load();
  }

  async function remove(id) {
    if (!confirm('Видалити цього користувача назавжди?')) return;
    try {
      await api.delete(`/users/${id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Не вдалося видалити');
    }
  }

  const pendingCount = users.filter((u) => u.registration_status === 'pending').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-brand-dark">Користувачі</h1>
        <p className="text-muted mt-1">Підтвердження реєстрацій та керування обліковими записами</p>
      </div>

      <div className="flex gap-2">
        {[
          { key: 'pending', label: 'Очікують підтвердження' },
          { key: 'approved', label: 'Підтверджені' },
          { key: 'rejected', label: 'Відхилені' },
          { key: 'all', label: 'Усі' },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`text-sm px-3 py-1.5 rounded-md border ${
              filter === f.key ? 'bg-brand text-white border-brand' : 'bg-surface border-border text-ink-soft'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <Card title={`Список (${users.length})`}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted border-b border-border">
              <th className="py-2 font-medium">ПІБ</th>
              <th className="font-medium">Email</th>
              <th className="font-medium">Телефон</th>
              <th className="font-medium">Квартира</th>
              <th className="font-medium">Роль</th>
              <th className="font-medium">Статус</th>
              <th className="font-medium text-right">Дії</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-border last:border-0">
                <td className="py-2">{u.full_name}</td>
                <td className="text-muted">{u.email}</td>
                <td className="text-muted">{u.phone || '—'}</td>
                <td>{u.apartment_number ? `№ ${u.apartment_number}` : '—'}</td>
                <td>
                  <select
                    value={u.role}
                    onChange={(e) => changeRole(u.id, e.target.value)}
                    className="text-xs border border-border rounded-md px-1.5 py-1 bg-bg"
                  >
                    <option value="user">Користувач</option>
                    <option value="admin">Адміністратор</option>
                  </select>
                </td>
                <td>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    u.registration_status === 'approved' ? 'bg-brand-soft text-brand-dark' :
                    u.registration_status === 'pending' ? 'bg-accent-soft text-accent' : 'bg-danger-soft text-danger'
                  }`}>
                    {u.registration_status === 'approved' ? 'Підтверджено' : u.registration_status === 'pending' ? 'Очікує' : 'Відхилено'}
                  </span>
                </td>
                <td className="text-right space-x-2 whitespace-nowrap">
                  {u.registration_status === 'pending' && (
                    <>
                      <select
                        defaultValue={u.apartment_id || ''}
                        onChange={(e) => (u._selectedApt = e.target.value)}
                        className="text-xs border border-border rounded-md px-1 py-1 bg-bg"
                      >
                        <option value="">Без квартири</option>
                        {apartments.map((a) => <option key={a.id} value={a.id}>№ {a.number}</option>)}
                      </select>
                      <button onClick={() => approve(u.id, u._selectedApt || u.apartment_id)} className="text-brand-dark hover:underline text-xs">
                        Підтвердити
                      </button>
                      <button onClick={() => reject(u.id)} className="text-danger hover:underline text-xs">Відхилити</button>
                    </>
                  )}
                  <button onClick={() => remove(u.id)} className="text-danger hover:underline text-xs">Видалити</button>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td colSpan={7} className="py-4 text-center text-muted">Немає користувачів у цій категорії</td></tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
