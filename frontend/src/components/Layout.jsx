import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BuildingMark } from './BuildingMark';

const adminLinks = [
  { to: '/', label: 'Огляд', end: true },
  { to: '/users', label: 'Користувачі' },
  { to: '/apartments', label: 'Квартири' },
  { to: '/finance', label: 'Фінанси' },
  { to: '/requests', label: 'Заявки' },
  { to: '/meetings', label: 'Збори та голосування' },
  { to: '/documents', label: 'Документи' },
  { to: '/announcements', label: "Оголошення" },
];

const residentLinks = [
  { to: '/', label: 'Огляд', end: true },
  { to: '/my-finance', label: 'Мій рахунок' },
  { to: '/requests', label: 'Мої заявки' },
  { to: '/meetings', label: 'Збори та голосування' },
  { to: '/documents', label: 'Документи' },
  { to: '/announcements', label: "Оголошення" },
];

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const links = isAdmin ? adminLinks : residentLinks;

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen flex bg-bg text-ink">
      <aside className="w-64 shrink-0 bg-surface border-r border-border flex flex-col">
        <div className="flex items-center gap-2 px-5 py-5 border-b border-border">
          <BuildingMark size={30} />
          <div>
            <div className="font-display text-lg leading-tight text-brand-dark">ОСББ</div>
            <div className="text-xs text-muted leading-tight">Дім на Садовій, 12</div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-soft text-brand-dark'
                    : 'text-ink-soft hover:bg-bg hover:text-ink'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="px-5 py-4 border-t border-border">
          <div className="text-sm font-medium truncate">{user?.full_name}</div>
          <div className="text-xs text-muted mb-3">
            {user?.role === 'admin' ? 'Адміністратор' : 'Користувач'}
          </div>
          <button
            onClick={handleLogout}
            className="text-sm text-danger hover:underline"
          >
            Вийти
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-8 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
