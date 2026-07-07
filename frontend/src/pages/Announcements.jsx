import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui';

export default function Announcements() {
  const { isAdmin } = useAuth();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title: '', body: '' });

  async function load() {
    const { data } = await api.get('/announcements');
    setItems(data);
  }

  useEffect(() => { load(); }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    await api.post('/announcements', form);
    setForm({ title: '', body: '' });
    load();
  }

  async function remove(id) {
    await api.delete(`/announcements/${id}`);
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-brand-dark">Оголошення</h1>
        <p className="text-muted mt-1">Важливі новини від правління ОСББ</p>
      </div>

      {isAdmin && (
        <Card title="Нове оголошення">
          <form onSubmit={handleSubmit} className="space-y-3">
            <input placeholder="Заголовок" required value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
            <textarea placeholder="Текст оголошення" required value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" rows={3} />
            <button className="bg-brand hover:bg-brand-dark text-white text-sm font-medium px-4 py-1.5 rounded-md">
              Опублікувати
            </button>
          </form>
        </Card>
      )}

      <div className="space-y-4">
        {items.map((a) => (
          <Card key={a.id}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-lg">{a.title}</h3>
                <p className="text-sm text-ink-soft mt-1 whitespace-pre-wrap">{a.body}</p>
                <p className="text-xs text-muted mt-2">{a.author_name || 'Правління'} · {a.created_at?.slice(0, 10)}</p>
              </div>
              {isAdmin && (
                <button onClick={() => remove(a.id)} className="text-xs text-danger hover:underline shrink-0">Видалити</button>
              )}
            </div>
          </Card>
        ))}
        {items.length === 0 && <p className="text-muted text-sm">Оголошень ще немає</p>}
      </div>
    </div>
  );
}
