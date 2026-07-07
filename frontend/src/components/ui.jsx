export function Card({ title, action, children, className = '' }) {
  return (
    <div className={`bg-surface border border-border rounded-xl p-5 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between mb-4">
          {title && <h2 className="font-display text-lg text-brand-dark">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

const statusMap = {
  new: { label: 'Нова', cls: 'bg-accent-soft text-accent' },
  in_progress: { label: 'В роботі', cls: 'bg-brand-soft text-brand-dark' },
  done: { label: 'Виконано', cls: 'bg-brand-soft text-brand-dark' },
  rejected: { label: 'Відхилено', cls: 'bg-danger-soft text-danger' },
  scheduled: { label: 'Заплановано', cls: 'bg-accent-soft text-accent' },
  open_voting: { label: 'Голосування відкрито', cls: 'bg-brand-soft text-brand-dark' },
  closed: { label: 'Завершено', cls: 'bg-border text-ink-soft' },
};

export function StatusBadge({ status }) {
  const s = statusMap[status] || { label: status, cls: 'bg-border text-ink-soft' };
  return <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${s.cls}`}>{s.label}</span>;
}
