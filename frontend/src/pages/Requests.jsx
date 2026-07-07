import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card, StatusBadge } from '../components/ui';

const categories = ['сантехніка', 'електрика', 'опалення', 'прибирання', 'ліфт', 'інше'];
const statusOptions = [
  { value: 'new', label: 'Нова' },
  { value: 'in_progress', label: 'В роботі' },
  { value: 'completed', label: 'Виконано' },
  { value: 'closed', label: 'Закрито' },
];

export default function Requests() {
  const { isAdmin } = useAuth();
  const [requests, setRequests] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [form, setForm] = useState({ category: 'інше', title: '', description: '' });
  const [file, setFile] = useState(null);
  const [filters, setFilters] = useState({ status: '', q: '' });

  async function load() {
    const params = {};
    if (isAdmin) {
      if (filters.status) params.status = filters.status;
      if (filters.q) params.q = filters.q;
    }
    const { data } = await api.get('/requests', { params });
    setRequests(data);
    if (isAdmin && admins.length === 0) {
      const { data: users } = await api.get('/users', { params: { status: 'approved' } });
      setAdmins(users.filter((u) => u.role === 'admin'));
    }
  }

  useEffect(() => { load(); }, [filters.status]);

  async function handleSubmit(e) {
    e.preventDefault();
    const formData = new FormData();
    formData.append('category', form.category);
    formData.append('title', form.title);
    formData.append('description', form.description);
    if (file) formData.append('attachment', file);
    await api.post('/requests', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    setForm({ category: 'інше', title: '', description: '' });
    setFile(null);
    load();
  }

  async function updateStatus(id, status) {
    await api.put(`/requests/${id}/status`, { status });
    load();
  }

  async function assign(id, assigned_to) {
    await api.put(`/requests/${id}/assign`, { assigned_to: assigned_to || null });
    load();
  }

  function downloadAttachment(id) {
    window.open(`/api/requests/${id}/attachment`, '_blank');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-brand-dark">{isAdmin ? 'Заявки мешканців' : 'Мої заявки'}</h1>
        <p className="text-muted mt-1">Звернення щодо обслуговування будинку</p>
      </div>

      <Card title="Нова заявка">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-4 gap-3">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="px-2 py-1.5 rounded-md border border-border bg-bg text-sm">
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input placeholder="Тема звернення" required value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="col-span-3 px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
          </div>
          <textarea placeholder="Опис проблеми (необов'язково)" value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" rows={2} />
          <div className="flex items-center gap-3">
            <input type="file" onChange={(e) => setFile(e.target.files[0])} className="text-sm" />
            <button className="bg-brand hover:bg-brand-dark text-white text-sm font-medium px-4 py-1.5 rounded-md">
              Подати заявку
            </button>
          </div>
        </form>
      </Card>

      {isAdmin && (
        <div className="flex gap-2 items-center">
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="text-sm border border-border rounded-md px-2 py-1.5 bg-surface">
            <option value="">Усі статуси</option>
            {statusOptions.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <input placeholder="Пошук за назвою..." value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            className="text-sm border border-border rounded-md px-2 py-1.5 bg-surface flex-1" />
          <button onClick={load} className="text-sm text-brand-dark hover:underline">Пошук</button>
        </div>
      )}

      <Card title={`Заявки (${requests.length})`}>
        <ul className="space-y-3">
          {requests.map((r) => (
            <li key={r.id} className="border-b border-border last:border-0 pb-3 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium text-sm">{r.title}</div>
                  <div className="text-xs text-muted mt-0.5">
                    {r.category} {r.apartment_number ? `· кв. ${r.apartment_number}` : ''} · {r.created_at?.slice(0, 10)}
                    {isAdmin && r.creator_name && ` · ${r.creator_name}`}
                    {isAdmin && r.assignee_name && ` · відповідальний: ${r.assignee_name}`}
                  </div>
                  {r.description && <p className="text-sm text-ink-soft mt-1">{r.description}</p>}
                  {r.attachment_filename && (
                    <button onClick={() => downloadAttachment(r.id)} className="text-xs text-brand-dark hover:underline mt-1">
                      📎 {r.attachment_original_name || 'Вкладення'}
                    </button>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <StatusBadge status={r.status} />
                  {isAdmin && (
                    <div className="flex gap-1">
                      <select value={r.status} onChange={(e) => updateStatus(r.id, e.target.value)}
                        className="text-xs border border-border rounded-md px-1.5 py-1 bg-bg">
                        {statusOptions.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                      <select value={r.assigned_to || ''} onChange={(e) => assign(r.id, e.target.value)}
                        className="text-xs border border-border rounded-md px-1.5 py-1 bg-bg">
                        <option value="">Не призначено</option>
                        {admins.map((a) => <option key={a.id} value={a.id}>{a.full_name}</option>)}
                      </select>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
          {requests.length === 0 && <p className="text-muted text-sm">Заявок ще немає</p>}
        </ul>
      </Card>
    </div>
  );
}
