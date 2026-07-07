import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui';

const categories = ['протокол', 'договір', 'фінансовий звіт', 'статут', 'тариф', 'оголошення', 'інше'];

export default function Documents() {
  const { isAdmin } = useAuth();
  const [docs, setDocs] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('протокол');
  const [file, setFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', description: '', category: '' });

  async function load() {
    const { data } = await api.get('/documents');
    setDocs(data);
  }

  useEffect(() => { load(); }, []);

  async function handleUpload(e) {
    e.preventDefault();
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title || file.name);
    formData.append('description', description);
    formData.append('category', category);
    await api.post('/documents', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    setTitle(''); setDescription(''); setFile(null);
    load();
  }

  function download(doc) {
    window.open(`/api/documents/${doc.id}/download`, '_blank');
  }

  function startEdit(doc) {
    setEditingId(doc.id);
    setEditForm({ title: doc.title, description: doc.description || '', category: doc.category });
  }

  async function saveEdit(id) {
    await api.put(`/documents/${id}`, editForm);
    setEditingId(null);
    load();
  }

  async function remove(id) {
    if (!confirm('Видалити цей документ назавжди?')) return;
    await api.delete(`/documents/${id}`);
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-brand-dark">Документи</h1>
        <p className="text-muted mt-1">Протоколи зборів, статут, договори, тарифи та інші файли ОСББ</p>
      </div>

      {isAdmin && (
        <Card title="Завантажити документ">
          <form onSubmit={handleUpload} className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <input placeholder="Назва документа" value={title} onChange={(e) => setTitle(e.target.value)}
                className="col-span-2 px-2 py-1.5 rounded-md border border-border bg-bg text-sm" />
              <select value={category} onChange={(e) => setCategory(e.target.value)}
                className="px-2 py-1.5 rounded-md border border-border bg-bg text-sm">
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <textarea placeholder="Опис (необов'язково)" value={description} onChange={(e) => setDescription(e.target.value)}
              className="w-full px-2 py-1.5 rounded-md border border-border bg-bg text-sm" rows={2} />
            <input type="file" onChange={(e) => setFile(e.target.files[0])} className="text-sm" />
            <button className="bg-brand hover:bg-brand-dark text-white text-sm font-medium py-1.5 px-4 rounded-md">
              Завантажити
            </button>
          </form>
        </Card>
      )}

      <Card title={`Файли (${docs.length})`}>
        <ul className="divide-y divide-border">
          {docs.map((d) => (
            <li key={d.id} className="py-3">
              {editingId === d.id ? (
                <div className="space-y-2">
                  <input value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full px-2 py-1 rounded-md border border-border bg-bg text-sm" />
                  <textarea value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    className="w-full px-2 py-1 rounded-md border border-border bg-bg text-sm" rows={2} />
                  <select value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    className="px-2 py-1 rounded-md border border-border bg-bg text-sm">
                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <div className="space-x-2">
                    <button onClick={() => saveEdit(d.id)} className="text-sm text-brand-dark hover:underline">Зберегти</button>
                    <button onClick={() => setEditingId(null)} className="text-sm text-muted hover:underline">Скасувати</button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-sm">{d.title}</div>
                    <div className="text-xs text-muted">
                      {d.category} · {d.uploaded_at?.slice(0, 10)} {d.author_name && `· ${d.author_name}`}
                    </div>
                    {d.description && <p className="text-sm text-ink-soft mt-1">{d.description}</p>}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button onClick={() => download(d)} className="text-sm text-brand-dark hover:underline">Завантажити</button>
                    {isAdmin && (
                      <>
                        <button onClick={() => startEdit(d)} className="text-sm text-ink-soft hover:underline">Редагувати</button>
                        <button onClick={() => remove(d.id)} className="text-sm text-danger hover:underline">Видалити</button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </li>
          ))}
          {docs.length === 0 && <p className="text-muted text-sm py-2">Документів ще немає</p>}
        </ul>
      </Card>
    </div>
  );
}
