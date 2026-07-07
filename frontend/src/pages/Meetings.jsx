import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card, StatusBadge } from '../components/ui';

export default function Meetings() {
  const { isAdmin } = useAuth();
  const [meetings, setMeetings] = useState([]);
  const [results, setResults] = useState({});
  const [form, setForm] = useState({ title: '', description: '', meeting_date: '', agendaText: '' });

  async function load() {
    const { data } = await api.get('/meetings');
    setMeetings(data);
  }

  useEffect(() => { load(); }, []);

  async function loadResults(meetingId) {
    const { data } = await api.get(`/meetings/${meetingId}/results`);
    setResults((prev) => ({ ...prev, [meetingId]: data }));
  }

  async function handleCreate(e) {
    e.preventDefault();
    const agenda = form.agendaText.split('\n').map((s) => s.trim()).filter(Boolean);
    await api.post('/meetings', { title: form.title, description: form.description, meeting_date: form.meeting_date, agenda });
    setForm({ title: '', description: '', meeting_date: '', agendaText: '' });
    load();
  }

  async function updateStatus(id, status) {
    await api.put(`/meetings/${id}/status`, { status });
    load();
  }

  async function vote(agendaItemId, choice) {
    await api.post(`/meetings/agenda/${agendaItemId}/vote`, { choice });
    alert('Ваш голос збережено');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-brand-dark">Збори та голосування</h1>
        <p className="text-muted mt-1">Загальні збори співвласників та прийняття рішень</p>
      </div>

      {isAdmin && (
        <Card title="Скликати збори">
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <input placeholder="Назва зборів" required value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="col-span-2 px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
              <input type="date" required value={form.meeting_date}
                onChange={(e) => setForm({ ...form, meeting_date: e.target.value })}
                className="px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
            </div>
            <textarea placeholder="Опис (необов'язково)" value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" rows={2} />
            <textarea placeholder="Питання порядку денного (кожне з нового рядка)" value={form.agendaText}
              onChange={(e) => setForm({ ...form, agendaText: e.target.value })}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" rows={3} />
            <button className="bg-brand hover:bg-brand-dark text-white text-sm font-medium px-4 py-1.5 rounded-md">
              Створити збори
            </button>
          </form>
        </Card>
      )}

      <div className="space-y-4">
        {meetings.map((m) => (
          <Card key={m.id}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-lg">{m.title}</h3>
                <p className="text-sm text-muted">{m.meeting_date} {m.description && `· ${m.description}`}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={m.status} />
                {isAdmin && (
                  <select value={m.status} onChange={(e) => updateStatus(m.id, e.target.value)}
                    className="text-xs border border-border rounded-md px-1.5 py-1 bg-bg">
                    <option value="scheduled">Заплановано</option>
                    <option value="open_voting">Голосування відкрито</option>
                    <option value="closed">Завершено</option>
                  </select>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {m.agenda.map((item) => (
                <div key={item.id} className="border border-border rounded-lg p-3">
                  <div className="text-sm font-medium mb-2">{item.question}</div>
                  {m.status === 'open_voting' && !isAdmin && (
                    <div className="flex gap-2">
                      <button onClick={() => vote(item.id, 'for')} className="text-xs px-3 py-1 rounded-md bg-brand-soft text-brand-dark">За</button>
                      <button onClick={() => vote(item.id, 'against')} className="text-xs px-3 py-1 rounded-md bg-danger-soft text-danger">Проти</button>
                      <button onClick={() => vote(item.id, 'abstain')} className="text-xs px-3 py-1 rounded-md bg-border text-ink-soft">Утримався</button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {isAdmin && (
              <button onClick={() => loadResults(m.id)} className="text-sm text-brand-dark hover:underline mt-3">
                Показати результати голосування
              </button>
            )}

            {results[m.id] && (
              <div className="mt-3 space-y-2 text-sm">
                {results[m.id].map((r) => (
                  <div key={r.agenda_item.id} className="bg-bg rounded-md p-2">
                    <div className="font-medium">{r.agenda_item.question}</div>
                    <div className="font-mono-num text-xs text-muted mt-1">
                      За: {(r.tally.for * 100).toFixed(1)}% · Проти: {(r.tally.against * 100).toFixed(1)}% ·
                      Утрималось: {(r.tally.abstain * 100).toFixed(1)}% · Проголосувало квартир: {r.tally.votesCount}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}
        {meetings.length === 0 && <p className="text-muted text-sm">Зборів ще не заплановано</p>}
      </div>
    </div>
  );
}
