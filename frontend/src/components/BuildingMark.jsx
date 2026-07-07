// Компактна версія — використовується як логотип у шапці/сайдбарі
export function BuildingMark({ size = 28 }) {
  const windows = Array.from({ length: 9 });
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="32" height="32" rx="4" fill="var(--color-brand)" />
      {windows.map((_, i) => {
        const row = Math.floor(i / 3);
        const col = i % 3;
        const lit = i === 1 || i === 4 || i === 7;
        return (
          <rect
            key={i}
            x={7 + col * 9}
            y={7 + row * 9}
            width="6"
            height="6"
            rx="1"
            fill={lit ? 'var(--color-accent)' : 'rgba(255,255,255,0.55)'}
          />
        );
      })}
    </svg>
  );
}

// Функціональна версія — сітка квартир, забарвлена за статусом оплати
// apartments: [{ id, number, balance }]
export function BuildingGrid({ apartments = [] }) {
  const cols = Math.max(3, Math.ceil(Math.sqrt(apartments.length)));
  return (
    <div
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {apartments.map((apt) => {
        const status = apt.balance > 0 ? 'debt' : apt.balance < 0 ? 'advance' : 'paid';
        const styles = {
          debt: 'bg-danger-soft border-danger text-danger',
          advance: 'bg-accent-soft border-accent text-accent',
          paid: 'bg-brand-soft border-brand text-brand-dark',
        };
        return (
          <div
            key={apt.id}
            title={`Кв. ${apt.number}: баланс ${apt.balance.toFixed(2)} грн`}
            className={`aspect-square rounded-md border flex items-center justify-center text-xs font-mono-num ${styles[status]}`}
          >
            {apt.number}
          </div>
        );
      })}
    </div>
  );
}
