import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BuildingMark } from '../components/BuildingMark';

export default function Login() {
  const [email, setEmail] = useState('admin@osbb.ua');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Не вдалося увійти');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <BuildingMark size={44} />
          <h1 className="font-display text-2xl mt-3 text-brand-dark">ОСББ Дім на Садовій</h1>
          <p className="text-sm text-muted mt-1">Особистий кабінет мешканця та правління</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-surface border border-border rounded-xl p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-md border border-border bg-bg focus:bg-surface"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Пароль</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-md border border-border bg-bg focus:bg-surface"
            />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand hover:bg-brand-dark text-white font-medium py-2 rounded-md transition-colors disabled:opacity-60"
          >
            {loading ? 'Вхід...' : 'Увійти'}
          </button>
        </form>

        <div className="mt-4 text-xs text-muted text-center leading-relaxed">
          Демо-доступи: admin@osbb.ua / admin123 · ivan@example.com / user123
        </div>
        <p className="mt-3 text-center text-sm">
          <Link to="/register" className="text-brand-dark hover:underline">Зареєструватись як новий мешканець</Link>
        </p>
      </div>
    </div>
  );
}
